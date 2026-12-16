-- Apply after 202612140002_service.sql in the test project.
-- USD portfolio records only. All submissions still go through the existing verified challenge.
begin;
alter table public.notifications add column transfer_id uuid references public.transfers(id) on delete set null;
-- Keep the unique source entry and separately identify the matching credit.
alter table public.transactions add column incoming_transfer_id uuid unique references public.transfers(id),
  add constraint one_transfer_side check (incoming_transfer_id is null or (transfer_id is null and amount>0 and status='posted'));

create or replace function public.horizon_request_transfer(p_rail text,p_amount numeric,p_beneficiary text,p_account text default 'checking',p_note text default '',p_details jsonb default '{}'::jsonb)
returns uuid language plpgsql security definer set search_path='' as $$
declare v_id uuid; v_user uuid:=auth.uid(); reviewer uuid; destination text;
begin
 if v_user is null or (auth.jwt()->>'horizon_verified') is distinct from 'true' then raise exception 'Verified login required'; end if;
 select admin_owner_id into reviewer from public.profiles
   where id=v_user and role='user' and application_status='approved' and not view_only for share;
 if reviewer is null then raise exception 'Assigned administrator required'; end if;
 if p_rail='internal' then
   destination:=case when p_account='checking' then 'savings' else 'checking' end;
   if not exists(select 1 from public.accounts where user_id=v_user and kind=destination) then
     raise exception 'Both checking and savings are required';
   end if;
   p_beneficiary:='My '||destination;
   p_details:=jsonb_build_object('destination',destination);
 end if;
 perform horizon_private.validate_transfer(v_user,jsonb_build_object('rail',p_rail,'amount',p_amount,'beneficiary',p_beneficiary,'account',p_account,'note',p_note,'details',p_details));
 insert into public.transfers(user_id,rail,from_account,beneficiary,amount,note,details)
 values(v_user,p_rail,p_account,btrim(p_beneficiary),p_amount,coalesce(p_note,''),coalesce(p_details,'{}'::jsonb)) returning id into v_id;
 insert into public.transactions(user_id,account_kind,amount,description,category,transfer_id,status)
 values(v_user,p_account,-p_amount,'Transfer to '||btrim(p_beneficiary),'Transfer',v_id,'pending');
 insert into public.notifications(user_id,title,message,transfer_id) values
  (v_user,'Transfer request received','Your USD '||p_amount||' request is pending review.',v_id),
  (reviewer,'Transfer awaiting review',upper(p_rail)||' · USD '||p_amount||' · '||left(v_id::text,8),v_id);
 return v_id;
end $$;
revoke all on function public.horizon_request_transfer(text,numeric,text,text,text,jsonb) from public,anon,authenticated;

-- Atomic review: existing pending entry changes state; no duplicate debit.
create or replace function public.horizon_review_transfer(p_transfer_id uuid,p_action text)
returns void language plpgsql security definer set search_path='' as $$
declare t public.transfers%rowtype; b numeric; v_admin uuid:=auth.uid(); v_status text; destination text;
begin
 if v_admin is null or (auth.jwt()->>'horizon_verified') is distinct from 'true' or not public.horizon_is_admin() then raise exception 'Admin access required'; end if;
 if p_action is null or p_action not in ('approve','reject') then raise exception 'Invalid review action'; end if;
 select * into t from public.transfers where id=p_transfer_id for update;
 if not found or public.horizon_can_review(t.user_id) is not true then raise exception 'Transfer not found'; end if;
 if t.status<>'pending' then raise exception 'Transfer already reviewed'; end if;
 if p_action='approve' then
   if not exists(select 1 from public.profiles where id=t.user_id and role='user' and application_status='approved') then raise exception 'Account unavailable'; end if;
   if t.rail='internal' then
     destination:=case when t.from_account='checking' then 'savings' else 'checking' end;
     if (t.details->>'destination') is distinct from destination then raise exception 'Review destination before resubmitting'; end if;
     -- Lock both sides in a consistent order for simultaneous opposite requests.
     perform 1 from public.accounts where user_id=t.user_id order by kind for update;
     update public.accounts set balance=balance+t.amount where user_id=t.user_id and kind=destination;
     if not found then raise exception 'Destination ledger unavailable'; end if;
     insert into public.transactions(user_id,account_kind,amount,description,category,incoming_transfer_id)
       values(t.user_id,destination,t.amount,'Transfer from my '||t.from_account,'Internal transfer',t.id);
   end if;
   select balance into b from public.accounts where user_id=t.user_id and kind=t.from_account for update;
   if not found or b<t.amount then raise exception 'Insufficient available balance'; end if;
   update public.accounts set balance=balance-t.amount where user_id=t.user_id and kind=t.from_account;
 end if;
 v_status:=case when p_action='approve' then 'posted' else 'rejected' end;
 insert into public.transactions(user_id,account_kind,amount,description,category,transfer_id,created_at,status)
 values(t.user_id,t.from_account,-t.amount,'Transfer to '||t.beneficiary,'Transfer',t.id,t.created_at,v_status)
 on conflict (transfer_id) where transfer_id is not null do update set status=excluded.status;
 update public.transfers set status=case when p_action='approve' then 'approved' else 'rejected' end,reviewed_by=v_admin,reviewed_at=now() where id=t.id;
 insert into public.notifications(user_id,title,message,transfer_id) values(t.user_id,case when p_action='approve' then 'Transfer approved' else 'Transfer declined' end,
 case when p_action='reject' then 'No balance was deducted.'
      when t.rail='internal' then 'USD '||t.amount||' moved to your '||destination||' ledger.'
      else 'USD '||t.amount||' deducted from your simulated ledger. No external payment was sent.' end,t.id);
 insert into public.admin_audit(admin_id,action,target_id,details) values(v_admin,'transfer_'||p_action,t.id,jsonb_build_object('amount',t.amount,'user_id',t.user_id));
end $$;
revoke all on function public.horizon_review_transfer(uuid,text) from public,anon;
grant execute on function public.horizon_review_transfer(uuid,text) to authenticated;
-- Approval creates one ledger. The assigned reviewer can explicitly add the second.
create function public.horizon_enable_second_ledger(p_user uuid)
returns text language plpgsql security definer set search_path='' as $$
declare existing text; added text;
begin
 if public.horizon_can_review(p_user) is not true then raise exception 'Assigned administrator required'; end if;
 perform 1 from public.profiles where id=p_user and role='user' and application_status='approved' and not view_only for update;
 if not found then raise exception 'Workspace unavailable'; end if;
 select min(kind) into existing from public.accounts where user_id=p_user having count(*)=1;
 if existing is null then raise exception 'Exactly one existing ledger is required'; end if;
 added:=case when existing='checking' then 'savings' else 'checking' end;
 insert into public.accounts(user_id,kind,balance) values(p_user,added,0);
 insert into public.admin_audit(admin_id,action,target_id,details)
  values(auth.uid(),'enable_second_ledger',p_user,jsonb_build_object('kind',added));
 insert into public.notifications(user_id,title,message)
  values(p_user,'Internal transfers enabled','Your simulated '||added||' ledger is ready with a zero starting balance.');
 return added;
end $$;
revoke all on function public.horizon_enable_second_ledger(uuid) from public,anon;
grant execute on function public.horizon_enable_second_ledger(uuid) to authenticated;
commit;
