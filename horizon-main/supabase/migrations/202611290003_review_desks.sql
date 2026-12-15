alter table public.profiles add column admin_owner_id uuid references public.profiles(id);
create index horizon_admin_owner on public.profiles(admin_owner_id);
-- The first designated reviewer handles unassigned applications.
create function public.horizon_can_review(p_user uuid)
returns boolean language sql stable security definer set search_path='' as $$
 select public.horizon_is_admin() and exists (
   select from public.profiles p where p.id=p_user and p.role='user' and
     coalesce(p.admin_owner_id,(select id from public.profiles where role='admin' order by created_at,id limit 1))=auth.uid()
 );
$$;
revoke all on function public.horizon_can_review(uuid) from public,anon;
grant execute on function public.horizon_can_review(uuid) to authenticated;
alter policy profile_read on public.profiles using (id=auth.uid() or public.horizon_can_review(id));
alter policy account_read on public.accounts using (user_id=auth.uid() or public.horizon_can_review(user_id));
alter policy transfer_read on public.transfers using (user_id=auth.uid() or public.horizon_can_review(user_id));
alter policy transaction_read on public.transactions using (user_id=auth.uid() or public.horizon_can_review(user_id));
alter policy notification_read on public.notifications using (user_id=auth.uid() or public.horizon_can_review(user_id));
alter policy audit_admin_read on public.admin_audit using(public.horizon_is_admin() and admin_id=auth.uid());
create or replace function public.horizon_review_application(p_id uuid,p_decision text)
returns void language plpgsql security definer set search_path='' as $$
declare product text;
begin
  if public.horizon_can_review(p_id) is not true then raise exception 'Administrator access required'; end if;
  if p_decision is null or p_decision not in ('approved','rejected') then raise exception 'Invalid decision'; end if;
  update public.profiles set admin_owner_id=auth.uid(),application_status=p_decision,updated_at=now()
    where id=p_id and role='user' and application_status='pending'
    returning requested_product into product;
  if not found then raise exception 'Application is no longer pending'; end if;
  if p_decision='approved' then
    insert into public.accounts(user_id,kind) values(p_id,product);
  end if;
  insert into public.admin_audit(admin_id,action,target_id,details)
    values(auth.uid(),'application_'||p_decision,p_id,jsonb_build_object('product',product));
  insert into public.notifications(user_id,title,message)
    values(p_id,'Application reviewed','Your Horizon workspace application was '||p_decision||'.');
end $$;
create or replace function public.horizon_review_transfer(p_transfer_id uuid,p_action text)
returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare v_transfer public.transfers%rowtype; v_balance numeric; v_admin uuid:=auth.uid();
begin
  if not public.horizon_is_admin() then raise exception 'Admin access required'; end if;
  if p_action is null or p_action not in ('approve','reject') then raise exception 'Invalid review action'; end if;
  select * into v_transfer from public.transfers where id=p_transfer_id for update;
  if not found or not public.horizon_can_review(v_transfer.user_id) then raise exception 'Transfer not found'; end if;
  if v_transfer.status<>'pending' then raise exception 'Transfer already reviewed'; end if;
  if p_action='approve' then
    select balance into v_balance from public.accounts
    where user_id=v_transfer.user_id and kind=v_transfer.from_account for update;
    if not found or v_balance<v_transfer.amount then raise exception 'Insufficient available balance'; end if;
    update public.accounts set balance=balance-v_transfer.amount where user_id=v_transfer.user_id and kind=v_transfer.from_account;
    insert into public.transactions(user_id,account_kind,amount,description,category,transfer_id)
    values(v_transfer.user_id,v_transfer.from_account,-v_transfer.amount,'Transfer to '||v_transfer.beneficiary,'Transfer',v_transfer.id);
  end if;
  update public.transfers set status=case when p_action='approve' then 'approved' else 'rejected' end,
    reviewed_by=v_admin, reviewed_at=now() where id=v_transfer.id;
  insert into public.notifications(user_id,title,message) values
    (v_transfer.user_id,case when p_action='approve' then 'Transfer approved' else 'Transfer declined' end,
     case when p_action='approve' then 'Your internal account ledger has been debited. External payment requires a provider.' else 'Your transfer request was not approved.' end);
  insert into public.admin_audit(admin_id,action,target_id,details)
  values(v_admin,'transfer_'||p_action,v_transfer.id,jsonb_build_object('amount',v_transfer.amount,'user_id',v_transfer.user_id));
end $$;
create or replace function public.horizon_adjust_balance(
  p_user_id uuid,p_account text,p_delta numeric,p_reason text
) returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare v_admin uuid:=auth.uid(); v_balance numeric;
begin
  if not public.horizon_can_review(p_user_id) then raise exception 'Admin access required'; end if;
  if p_account not in ('checking','savings') then raise exception 'Invalid account'; end if;
  if p_delta is null or p_delta=0 or abs(p_delta)>1000000 or round(p_delta,2)<>p_delta then raise exception 'Invalid adjustment'; end if;
  if length(btrim(coalesce(p_reason,'')))<5 or length(p_reason)>300 then raise exception 'A meaningful reason is required'; end if;
  select balance into v_balance from public.accounts where user_id=p_user_id and kind=p_account for update;
  if not found then raise exception 'Account not found'; end if;
  if v_balance+p_delta<0 then raise exception 'Insufficient balance'; end if;
  update public.accounts set balance=balance+p_delta where user_id=p_user_id and kind=p_account;
  insert into public.transactions(user_id,account_kind,amount,description,category)
  values(p_user_id,p_account,p_delta,btrim(p_reason),'Adjustment');
  insert into public.notifications(user_id,title,message)
  values(p_user_id,'Account adjustment',btrim(p_reason));
  insert into public.admin_audit(admin_id,action,target_id,details)
  values(v_admin,'balance_adjustment',p_user_id,jsonb_build_object('account',p_account,'delta',p_delta,'reason',p_reason));
end $$;
create or replace function public.horizon_send_notice(p_title text,p_message text,p_user_id uuid default null)
returns integer language plpgsql security definer set search_path=public,pg_temp as $$
declare v_admin uuid:=auth.uid(); v_count integer;
begin
  if not public.horizon_is_admin() then raise exception 'Admin access required'; end if;
  if length(btrim(coalesce(p_title,''))) not between 3 and 120 or length(btrim(coalesce(p_message,''))) not between 3 and 1500 then
    raise exception 'Title or message length invalid'; end if;
  if p_user_id is not null and not public.horizon_can_review(p_user_id) then raise exception 'User not found'; end if;
  insert into public.notifications(user_id,title,message)
  select id,btrim(p_title),btrim(p_message) from public.profiles where public.horizon_can_review(id) and (p_user_id is null or id=p_user_id);
  get diagnostics v_count=row_count;
  insert into public.admin_audit(admin_id,action,target_id,details)
  values(v_admin,'notification_sent',p_user_id,jsonb_build_object('title',p_title,'recipients',v_count));
  return v_count;
end $$;
