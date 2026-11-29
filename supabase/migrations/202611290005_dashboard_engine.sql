-- Internal request lifecycle: requested -> pending ledger -> posted/rejected.
-- No external payment provider or crypto custody is connected by this migration.
begin;
alter table public.transactions add column status text not null default 'posted' check(status in ('pending','posted','rejected'));
alter table public.transactions add column posted_at timestamptz;
update public.transactions set posted_at=created_at where status='posted';
-- Manual ledger adjustments and other existing writers still default to posted.
create function horizon_private.set_posting_time() returns trigger language plpgsql set search_path='' as $$
begin
 if new.status='posted' then new.posted_at:=coalesce(new.posted_at,now()); else new.posted_at:=null; end if;
 return new;
end $$;
revoke all on function horizon_private.set_posting_time() from public,anon,authenticated;
create trigger horizon_ledger_posting_time before insert or update of status on public.transactions for each row execute function horizon_private.set_posting_time();
insert into public.transactions(user_id,account_kind,amount,description,category,transfer_id,created_at,status)
select t.user_id,t.from_account,-t.amount,'Transfer to '||t.beneficiary,'Transfer',t.id,t.created_at,
 case when t.status='approved' then 'posted' else t.status end
from public.transfers t where t.status in ('pending','rejected')
on conflict (transfer_id) where transfer_id is not null do nothing;
-- Invalidate older challenges, which were not bound to a verified login session.
delete from horizon_private.transfer_challenges;
alter table horizon_private.transfer_challenges add column session_id uuid not null;

create function horizon_private.validate_transfer(p_user uuid,p_draft jsonb)
returns void language plpgsql security invoker set search_path='' as $$
declare a numeric; b numeric; asset text; rail text:=p_draft->>'rail'; account text:=p_draft->>'account';
begin
 if not exists(select 1 from public.profiles where id=p_user and role='user' and application_status='approved') then raise exception 'Account unavailable'; end if;
 if rail is null or rail not in ('ach','wire','international','zelle','paypal','venmo','cashapp','revolut','wise','alipay','wechat','crypto','billpay','internal') then raise exception 'Unsupported payment method'; end if;
 if account is null or account not in ('checking','savings') then raise exception 'Unsupported account'; end if;
 a:=(p_draft->>'amount')::numeric;
 if a is null or a<=0 or a>1000000 or round(a,2)<>a then raise exception 'Invalid amount'; end if;
 if length(btrim(coalesce(p_draft->>'beneficiary',''))) not between 2 and 160 then raise exception 'Recipient is required'; end if;
 if length(coalesce(p_draft->>'note',''))>500 then raise exception 'Note is too long'; end if;
 if rail='crypto' then
   asset:=p_draft->'details'->>'asset';
   if asset is null or asset not in ('BTC','ETH','USDC') or (p_draft->'details'->>'network') is distinct from (case when asset='BTC' then 'Bitcoin' else 'Ethereum' end) then raise exception 'Unsupported asset or network'; end if;
 end if;
 select balance into b from public.accounts where user_id=p_user and kind=account for update;
 if not found then raise exception 'Account unavailable'; end if;
 if b<a then raise exception 'Insufficient available balance'; end if;
end $$;
revoke all on function horizon_private.validate_transfer(uuid,jsonb) from public,anon,authenticated;

-- Replace issuance with an explicitly session-bound function.
drop function public.horizon_issue_transfer_code(uuid,jsonb,text);
create function public.horizon_issue_transfer_code(p_user uuid,p_draft jsonb,p_verifier text,p_session uuid)
returns void language plpgsql security definer set search_path='' as $$
begin
 if not exists(select 1 from public.horizon_login_challenges where user_id=p_user and session_id=p_session and verified_at is not null) then raise exception 'Verified login required'; end if;
 perform pg_advisory_xact_lock(hashtextextended(p_user::text, 29));
 perform horizon_private.validate_transfer(p_user,p_draft);
 insert into horizon_private.transfer_challenges as c(user_id,draft,verifier,session_id)
 values(p_user,p_draft,p_verifier,p_session) on conflict(user_id) do update
 set draft=excluded.draft,verifier=excluded.verifier,session_id=excluded.session_id,created_at=now(),attempts=0
 where c.created_at < now()-interval '60 seconds';
 if not found then raise exception 'Please wait a minute before requesting another code'; end if;
end $$;
revoke all on function public.horizon_issue_transfer_code(uuid,jsonb,text,uuid) from public,anon,authenticated;
grant execute on function public.horizon_issue_transfer_code(uuid,jsonb,text,uuid) to service_role;

create or replace function public.horizon_request_transfer(p_rail text,p_amount numeric,p_beneficiary text,p_account text default 'checking',p_note text default '',p_details jsonb default '{}'::jsonb)
returns uuid language plpgsql security definer set search_path='' as $$
declare v_id uuid; v_user uuid:=auth.uid();
begin
 if v_user is null or (auth.jwt()->>'horizon_verified') is distinct from 'true' then raise exception 'Verified login required'; end if;
 perform horizon_private.validate_transfer(v_user,jsonb_build_object('rail',p_rail,'amount',p_amount,'beneficiary',p_beneficiary,'account',p_account,'note',p_note,'details',p_details));
 insert into public.transfers(user_id,rail,from_account,beneficiary,amount,note,details)
 values(v_user,p_rail,p_account,btrim(p_beneficiary),p_amount,coalesce(p_note,''),coalesce(p_details,'{}'::jsonb)) returning id into v_id;
 insert into public.transactions(user_id,account_kind,amount,description,category,transfer_id,status)
 values(v_user,p_account,-p_amount,'Transfer to '||btrim(p_beneficiary),'Transfer',v_id,'pending');
 insert into public.notifications(user_id,title,message)
 values(v_user,'Transfer request received','Your request is pending review. No external payment has been confirmed.');
 return v_id;
end $$;
revoke all on function public.horizon_request_transfer(text,numeric,text,text,text,jsonb) from public,anon,authenticated;

create or replace function public.horizon_confirm_transfer(p_code text)
returns uuid language plpgsql security definer set search_path='' as $$
declare c horizon_private.transfer_challenges; d jsonb; result uuid;
begin
 if auth.uid() is null or (auth.jwt()->>'horizon_verified') is distinct from 'true' then raise exception 'Verified login required'; end if;
 perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text, 29));
 select * into c from horizon_private.transfer_challenges where user_id=auth.uid() for update;
 if not found or c.session_id::text is distinct from (auth.jwt()->>'session_id') or c.created_at < now()-interval '10 minutes' or c.attempts>=5 then return null; end if;
 if not exists(select 1 from public.horizon_login_challenges where user_id=c.user_id and session_id=c.session_id and verified_at is not null) then return null; end if;
 update horizon_private.transfer_challenges set attempts=attempts+1 where user_id=c.user_id;
 if p_code is null or p_code !~ '^[0-9]{6}$' or c.verifier<>encode(sha256(convert_to(c.user_id::text||':'||c.session_id::text||':'||p_code,'UTF8')),'hex') then return null; end if;
 d:=c.draft;
 result:=public.horizon_request_transfer(d->>'rail',(d->>'amount')::numeric,d->>'beneficiary',d->>'account',d->>'note',d->'details');
 delete from horizon_private.transfer_challenges where user_id=c.user_id;
 return result;
end $$;
revoke all on function public.horizon_confirm_transfer(text) from public,anon;
grant execute on function public.horizon_confirm_transfer(text) to authenticated;

-- Atomic review: existing pending entry changes state; no duplicate debit.
create or replace function public.horizon_review_transfer(p_transfer_id uuid,p_action text)
returns void language plpgsql security definer set search_path='' as $$
declare t public.transfers%rowtype; b numeric; v_admin uuid:=auth.uid(); v_status text;
begin
 if v_admin is null or (auth.jwt()->>'horizon_verified') is distinct from 'true' or not public.horizon_is_admin() then raise exception 'Admin access required'; end if;
 if p_action is null or p_action not in ('approve','reject') then raise exception 'Invalid review action'; end if;
 select * into t from public.transfers where id=p_transfer_id for update;
 if not found or public.horizon_can_review(t.user_id) is not true then raise exception 'Transfer not found'; end if;
 if t.status<>'pending' then raise exception 'Transfer already reviewed'; end if;
 if p_action='approve' then
   if not exists(select 1 from public.profiles where id=t.user_id and role='user' and application_status='approved') then raise exception 'Account unavailable'; end if;
   select balance into b from public.accounts where user_id=t.user_id and kind=t.from_account for update;
   if not found or b<t.amount then raise exception 'Insufficient available balance'; end if;
   update public.accounts set balance=balance-t.amount where user_id=t.user_id and kind=t.from_account;
 end if;
 v_status:=case when p_action='approve' then 'posted' else 'rejected' end;
 insert into public.transactions(user_id,account_kind,amount,description,category,transfer_id,created_at,status)
 values(t.user_id,t.from_account,-t.amount,'Transfer to '||t.beneficiary,'Transfer',t.id,t.created_at,v_status)
 on conflict (transfer_id) where transfer_id is not null do update set status=excluded.status;
 update public.transfers set status=case when p_action='approve' then 'approved' else 'rejected' end,reviewed_by=v_admin,reviewed_at=now() where id=t.id;
 insert into public.notifications(user_id,title,message) values(t.user_id,case when p_action='approve' then 'Transfer approved' else 'Transfer declined' end,
 case when p_action='approve' then 'Your internal ledger was debited. External payment has not been confirmed.' else 'Your request was not approved. No balance was deducted.' end);
 insert into public.admin_audit(admin_id,action,target_id,details) values(v_admin,'transfer_'||p_action,t.id,jsonb_build_object('amount',t.amount,'user_id',t.user_id));
end $$;
revoke all on function public.horizon_review_transfer(uuid,text) from public,anon;
grant execute on function public.horizon_review_transfer(uuid,text) to authenticated;
commit;
