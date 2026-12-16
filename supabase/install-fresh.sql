-- Horizon fresh development database installation.
-- Existing migrations concatenated in order; not for an existing database.
-- Simulated ledger only. Configure Auth hooks separately. Untested as a combined script.

-- ===== 202611220001_horizon.sql =====
-- Horizon: Supabase-only data model. Run in the Supabase SQL Editor before using the app.
-- Important: operations are ledger/pending-approval records only, NOT real bank payouts.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null default '',
  first_name text not null default '',
  last_name text not null default '',
  phone text not null default '',
  avatar_url text,
  role text not null default 'user' check (role in ('user','admin')),
  onboarding_complete boolean not null default false,
  preferences jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('checking','savings')),
  currency text not null default 'USD' check (currency='USD'),
  balance numeric(18,2) not null default 0 check (balance >= 0),
  created_at timestamptz not null default now(),
  unique(user_id,kind)
);

create table if not exists public.transfers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  rail text not null check (rail in ('ach','wire','international','zelle','paypal','venmo','cashapp','revolut','wise','alipay','wechat','crypto','billpay','internal')),
  from_account text not null default 'checking' check(from_account in ('checking','savings')),
  beneficiary text not null check(length(btrim(beneficiary)) between 2 and 160),
  amount numeric(18,2) not null check(amount>0),
  note text not null default '',
  details jsonb not null default '{}'::jsonb,
  status text not null default 'pending' check(status in ('pending','approved','rejected')),
  reviewed_by uuid references public.profiles(id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists transfers_user_created_idx on public.transfers(user_id,created_at desc);
create index if not exists transfers_status_created_idx on public.transfers(status,created_at desc);

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  account_kind text not null check(account_kind in ('checking','savings')),
  amount numeric(18,2) not null check(amount <> 0),
  description text not null,
  category text not null default 'Transfer',
  transfer_id uuid references public.transfers(id),
  created_at timestamptz not null default now()
);
create unique index if not exists unique_transfer_transaction on public.transactions(transfer_id) where transfer_id is not null;
create index if not exists transactions_user_created_idx on public.transactions(user_id,created_at desc);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  message text not null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists notifications_user_created_idx on public.notifications(user_id,created_at desc);

create table if not exists public.admin_audit (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null references public.profiles(id),
  action text not null,
  target_id uuid,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists admin_audit_created_idx on public.admin_audit(created_at desc);

-- Creates a profile and two ZERO-balance internal ledger accounts on signup.
-- No real bank/card numbers are issued by this schema.
create or replace function public.horizon_on_auth_user_created()
returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
begin
  insert into public.profiles (id,email,first_name,last_name)
  values (new.id, coalesce(new.email,''), left(coalesce(new.raw_user_meta_data->>'first_name',''),100), left(coalesce(new.raw_user_meta_data->>'last_name',''),100))
  on conflict (id) do nothing;
  insert into public.accounts (user_id,kind) values (new.id,'checking'),(new.id,'savings')
  on conflict(user_id,kind) do nothing;
  return new;
end $$;
drop trigger if exists on_horizon_auth_user_created on auth.users;
create trigger on_horizon_auth_user_created after insert on auth.users
  for each row execute function public.horizon_on_auth_user_created();

-- Backfill profiles for users created before the migration.
insert into public.profiles(id,email,first_name,last_name)
select id,coalesce(email,''),left(coalesce(raw_user_meta_data->>'first_name',''),100),left(coalesce(raw_user_meta_data->>'last_name',''),100)
from auth.users on conflict(id) do nothing;
insert into public.accounts(user_id,kind)
select p.id,k.kind from public.profiles p cross join (values ('checking'),('savings')) k(kind)
on conflict(user_id,kind) do nothing;

create or replace function public.horizon_is_admin()
returns boolean language sql stable security definer set search_path=public,pg_temp as $$
  select exists(select 1 from public.profiles where id=auth.uid() and role='admin');
$$;
revoke all on function public.horizon_is_admin() from public;
grant execute on function public.horizon_is_admin() to authenticated;

alter table public.profiles enable row level security;
alter table public.accounts enable row level security;
alter table public.transfers enable row level security;
alter table public.transactions enable row level security;
alter table public.notifications enable row level security;
alter table public.admin_audit enable row level security;

drop policy if exists profile_read on public.profiles;
create policy profile_read on public.profiles for select to authenticated
using (id=auth.uid() or public.horizon_is_admin());
drop policy if exists profile_self_update on public.profiles;
create policy profile_self_update on public.profiles for update to authenticated
using (id=auth.uid()) with check (id=auth.uid());
drop policy if exists account_read on public.accounts;
create policy account_read on public.accounts for select to authenticated
using (user_id=auth.uid() or public.horizon_is_admin());
drop policy if exists transfer_read on public.transfers;
create policy transfer_read on public.transfers for select to authenticated
using (user_id=auth.uid() or public.horizon_is_admin());
drop policy if exists transaction_read on public.transactions;
create policy transaction_read on public.transactions for select to authenticated
using (user_id=auth.uid() or public.horizon_is_admin());
drop policy if exists notification_read on public.notifications;
create policy notification_read on public.notifications for select to authenticated
using (user_id=auth.uid() or public.horizon_is_admin());
drop policy if exists notification_self_read on public.notifications;
create policy notification_self_read on public.notifications for update to authenticated
using (user_id=auth.uid()) with check(user_id=auth.uid());
drop policy if exists audit_admin_read on public.admin_audit;
create policy audit_admin_read on public.admin_audit for select to authenticated
using(public.horizon_is_admin());

-- Restrict column-level updates; users cannot self-appoint admin or edit balances.
revoke all on public.profiles,public.accounts,public.transfers,public.transactions,public.notifications,public.admin_audit from anon,authenticated;
grant select on public.profiles,public.accounts,public.transfers,public.transactions,public.notifications,public.admin_audit to authenticated;
grant update (first_name,last_name,phone,avatar_url,preferences,onboarding_complete) on public.profiles to authenticated;
grant update (read_at) on public.notifications to authenticated;

create or replace function public.horizon_request_transfer(
  p_rail text, p_amount numeric, p_beneficiary text,
  p_account text default 'checking', p_note text default '', p_details jsonb default '{}'::jsonb
) returns uuid language plpgsql security definer set search_path=public,pg_temp as $$
declare v_id uuid; v_user uuid:=auth.uid();
begin
  if v_user is null then raise exception 'Please sign in'; end if;
  if p_rail not in ('ach','wire','international','zelle','paypal','venmo','cashapp','revolut','wise','alipay','wechat','crypto','billpay','internal')
     then raise exception 'Unsupported payment method'; end if;
  if p_account not in ('checking','savings') then raise exception 'Unsupported account'; end if;
  if p_amount is null or p_amount<=0 or p_amount>1000000 or round(p_amount,2)<>p_amount then raise exception 'Invalid amount'; end if;
  if length(btrim(coalesce(p_beneficiary,''))) not between 2 and 160 then raise exception 'Recipient is required'; end if;
  if length(coalesce(p_note,''))>500 then raise exception 'Note is too long'; end if;
  if not exists(select 1 from public.accounts where user_id=v_user and kind=p_account) then raise exception 'Account missing'; end if;
  insert into public.transfers(user_id,rail,from_account,beneficiary,amount,note,details)
  values(v_user,p_rail,p_account,btrim(p_beneficiary),p_amount,coalesce(p_note,''),coalesce(p_details,'{}'::jsonb))
  returning id into v_id;
  insert into public.notifications(user_id,title,message)
  values(v_user,'Transfer request received','Your transfer request is pending review. This is not a confirmation of payment.');
  return v_id;
end $$;

create or replace function public.horizon_review_transfer(p_transfer_id uuid,p_action text)
returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare v_transfer public.transfers%rowtype; v_balance numeric; v_admin uuid:=auth.uid();
begin
  if not public.horizon_is_admin() then raise exception 'Admin access required'; end if;
  if p_action not in ('approve','reject') then raise exception 'Invalid review action'; end if;
  select * into v_transfer from public.transfers where id=p_transfer_id for update;
  if not found then raise exception 'Transfer not found'; end if;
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
  if not public.horizon_is_admin() then raise exception 'Admin access required'; end if;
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
  if p_user_id is not null and not exists(select 1 from public.profiles where id=p_user_id) then raise exception 'User not found'; end if;
  insert into public.notifications(user_id,title,message)
  select id,btrim(p_title),btrim(p_message) from public.profiles where (p_user_id is null and role='user') or id=p_user_id;
  get diagnostics v_count=row_count;
  insert into public.admin_audit(admin_id,action,target_id,details)
  values(v_admin,'notification_sent',p_user_id,jsonb_build_object('title',p_title,'recipients',v_count));
  return v_count;
end $$;

revoke all on function public.horizon_request_transfer(text,numeric,text,text,text,jsonb) from public;
revoke all on function public.horizon_review_transfer(uuid,text) from public;
revoke all on function public.horizon_adjust_balance(uuid,text,numeric,text) from public;
revoke all on function public.horizon_send_notice(text,text,uuid) from public;
grant execute on function public.horizon_request_transfer(text,numeric,text,text,text,jsonb) to authenticated;
grant execute on function public.horizon_review_transfer(uuid,text) to authenticated;
grant execute on function public.horizon_adjust_balance(uuid,text,numeric,text) to authenticated;
grant execute on function public.horizon_send_notice(text,text,uuid) to authenticated;

-- After signing up with a REAL email and confirming it, manually grant admin access from SQL Editor:
-- update public.profiles set role='admin' where email='your-verified-admin@example.com';
-- Do not expose the service_role/secret API key in Next.js or the browser.


-- ===== 202611290001_application_review.sql =====
-- Existing profiles retain their previously granted workspace access.
alter table public.profiles add column application_status text not null default 'approved'
  check (application_status in ('pending','approved','rejected'));
alter table public.profiles alter column application_status set default 'pending';
alter table public.profiles add column requested_product text not null default 'checking'
  check (requested_product in ('checking','savings'));

create or replace function public.horizon_on_auth_user_created()
returns trigger language plpgsql security definer set search_path='' as $$
begin
  insert into public.profiles(id,email,first_name,last_name,requested_product)
  values(new.id,coalesce(new.email,''),left(coalesce(new.raw_user_meta_data->>'first_name',''),100),
    left(coalesce(new.raw_user_meta_data->>'last_name',''),100),
    case when new.raw_user_meta_data->>'requested_product'='savings' then 'savings' else 'checking' end);
  return new;
end $$;

create function public.horizon_review_application(p_id uuid,p_decision text)
returns void language plpgsql security definer set search_path='' as $$
declare product text;
begin
  if public.horizon_is_admin() is not true then raise exception 'Administrator access required'; end if;
  if p_decision is null or p_decision not in ('approved','rejected') then raise exception 'Invalid decision'; end if;
  update public.profiles set application_status=p_decision,updated_at=now()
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
revoke all on function public.horizon_review_application(uuid,text) from public,anon;
grant execute on function public.horizon_review_application(uuid,text) to authenticated;


-- ===== 202611290002_transfer_verification.sql =====
create schema if not exists horizon_private;
revoke all on schema horizon_private from public, anon, authenticated;
create table horizon_private.transfer_challenges (
  user_id uuid primary key references public.profiles on delete cascade,
  draft jsonb not null, verifier text not null, created_at timestamptz not null default now(),
  attempts integer not null default 0
);
-- Only the delivery server may issue codes. Confirmations use the signed-in user's JWT.
create function public.horizon_issue_transfer_code(p_user uuid,p_draft jsonb,p_verifier text)
returns void language plpgsql security definer set search_path='' as $$
begin
  if not exists(select from public.profiles p join public.accounts a on a.user_id=p.id
    where p.id=p_user and p.application_status='approved' and a.kind=p_draft->>'account')
    then raise exception 'Account unavailable'; end if;
  insert into horizon_private.transfer_challenges as c(user_id,draft,verifier)
    values(p_user,p_draft,p_verifier) on conflict(user_id) do update
    set draft=excluded.draft,verifier=excluded.verifier,created_at=now(),attempts=0
    where c.created_at < now()-interval '60 seconds';
  if not found then raise exception 'Please wait a minute before requesting another code'; end if;
end $$;
revoke all on function public.horizon_issue_transfer_code(uuid,jsonb,text) from public,anon,authenticated;
grant execute on function public.horizon_issue_transfer_code(uuid,jsonb,text) to service_role;

revoke all on function public.horizon_request_transfer(text,numeric,text,text,text,jsonb) from public,anon,authenticated;
create function public.horizon_confirm_transfer(p_code text)
returns uuid language plpgsql security definer set search_path='' as $$
declare c horizon_private.transfer_challenges; d jsonb; result uuid;
begin
  select * into c from horizon_private.transfer_challenges where user_id=auth.uid() for update;
  if not found or c.created_at < now()-interval '10 minutes' or c.attempts>=5 then return null; end if;
  update horizon_private.transfer_challenges set attempts=attempts+1 where user_id=c.user_id;
  if p_code is null or c.verifier<>encode(sha256(convert_to(c.user_id::text||':'||p_code,'UTF8')),'hex') then return null; end if;
  d:=c.draft;
  result:=public.horizon_request_transfer(d->>'rail',(d->>'amount')::numeric,d->>'beneficiary',d->>'account',d->>'note',d->'details');
  delete from horizon_private.transfer_challenges where user_id=c.user_id;
  return result;
end $$;
revoke all on function public.horizon_confirm_transfer(text) from public,anon;
grant execute on function public.horizon_confirm_transfer(text) to authenticated;


-- ===== 202611290003_review_desks.sql =====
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


-- ===== 202611290004_auth_flow.sql =====
-- Apply after 202611290003_review_desks.sql; enable the custom access token hook in Auth settings.
begin;
create table public.horizon_login_challenges (
 id uuid primary key,
 user_id uuid not null references auth.users(id) on delete cascade,
 session_id uuid not null unique references auth.sessions(id) on delete cascade,
 code_hash text not null,
 encrypted_refresh text not null,
 created_at timestamptz not null default now(),
 expires_at timestamptz not null default now()+interval '10 minutes',
 attempts integer not null default 0,
 verified_at timestamptz
);
create index horizon_login_user_time on public.horizon_login_challenges(user_id,created_at);
alter table public.horizon_login_challenges enable row level security;
revoke all on public.horizon_login_challenges from public,anon,authenticated;
grant select,insert,update,delete on public.horizon_login_challenges to service_role;
grant select (session_id,user_id,verified_at) on public.horizon_login_challenges to supabase_auth_admin;
create policy horizon_hook_read on public.horizon_login_challenges for select to supabase_auth_admin using (true);
-- Only the backend can open challenges; serialize the per-user rate limit.
create function public.horizon_start_login(p_id uuid,p_user uuid,p_session uuid,p_hash text,p_refresh text)
returns boolean language plpgsql security invoker set search_path='' as $$
begin
 perform pg_advisory_xact_lock(hashtextextended(p_user::text,0));
 if (select count(*) from public.horizon_login_challenges where user_id=p_user and created_at>now()-interval '15 minutes')>=5 then return false; end if;
 update public.horizon_login_challenges set expires_at=least(expires_at,now()),encrypted_refresh='',code_hash='' where user_id=p_user and verified_at is null and encrypted_refresh<>'';
 insert into public.horizon_login_challenges(id,user_id,session_id,code_hash,encrypted_refresh) values(p_id,p_user,p_session,p_hash,p_refresh);
 return true;
end $$;
-- A wrong code consumes an attempt; successful verification is atomic and single use.
create function public.horizon_finish_login(p_id uuid,p_hash text)
returns text language plpgsql security invoker set search_path='' as $$
declare c public.horizon_login_challenges%rowtype;
begin
 select * into c from public.horizon_login_challenges where id=p_id for update;
 if not found or c.verified_at is not null or c.expires_at<=now() or c.attempts>=5 then return null; end if;
 if c.code_hash<>p_hash then
   update public.horizon_login_challenges set attempts=attempts+1 where id=p_id;
   return null;
 end if;
 update public.horizon_login_challenges set verified_at=now(),code_hash='',encrypted_refresh='' where id=p_id;
 return c.encrypted_refresh;
end $$;
revoke all on function public.horizon_start_login(uuid,uuid,uuid,text,text),public.horizon_finish_login(uuid,text) from public,anon,authenticated;
grant execute on function public.horizon_start_login(uuid,uuid,uuid,text,text),public.horizon_finish_login(uuid,text) to service_role;
-- The unverified role is intentionally NOT granted to authenticator: direct Data API access
-- with a password-only, signup, recovery or invite token must fail. Auth itself can refresh it.
do $$ begin if not exists(select 1 from pg_roles where rolname='horizon_unverified') then create role horizon_unverified nologin; end if; end $$;
create function public.horizon_access_token_hook(event jsonb)
returns jsonb language plpgsql stable security invoker set search_path='' as $$
declare claims jsonb:=event->'claims'; verified boolean;
begin
 select exists(select 1 from public.horizon_login_challenges c where c.session_id=(claims->>'session_id')::uuid and c.user_id=(event->>'user_id')::uuid and c.verified_at is not null) into verified;
 claims:=jsonb_set(claims,'{horizon_verified}',to_jsonb(verified));
 claims:=jsonb_set(claims,'{role}',to_jsonb(case when verified then 'authenticated'::text else 'horizon_unverified'::text end));
 return jsonb_set(event,'{claims}',claims);
end $$;
revoke all on function public.horizon_access_token_hook(jsonb) from public,anon,authenticated;
grant usage on schema public to supabase_auth_admin;
grant execute on function public.horizon_access_token_hook(jsonb) to supabase_auth_admin;
-- Preserve Horizon's pending-application trigger; capture registration contact details only.
alter table public.profiles add column residence_country text not null default '';
create or replace function public.horizon_on_auth_user_created()
returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.profiles(id,email,first_name,last_name,phone,residence_country,requested_product)
 values(new.id,coalesce(new.email,''),left(coalesce(new.raw_user_meta_data->>'first_name',''),100),left(coalesce(new.raw_user_meta_data->>'last_name',''),100),left(coalesce(new.raw_user_meta_data->>'phone',''),40),left(coalesce(new.raw_user_meta_data->>'residence_country',''),100),case when new.raw_user_meta_data->>'requested_product'='savings' then 'savings' else 'checking' end);
 return new;
end $$;
grant select on public.profiles to service_role;
grant update (admin_owner_id,updated_at) on public.profiles to service_role;
grant insert on public.admin_audit to service_role;
-- Assign the new pending profile to the requesting admin and log creation together.
create function public.horizon_assign_invited_customer(p_admin uuid,p_user uuid)
returns void language plpgsql security invoker set search_path='' as $$
begin
 if not exists(select 1 from public.profiles where id=p_admin and role='admin') then raise exception 'Admin access required'; end if;
 update public.profiles set admin_owner_id=p_admin,updated_at=now() where id=p_user and role='user' and application_status='pending' and admin_owner_id is null;
 if not found then raise exception 'Pending customer not found'; end if;
 insert into public.admin_audit(admin_id,action,target_id,details) values(p_admin,'customer_invited',p_user,'{}');
end $$;
revoke all on function public.horizon_assign_invited_customer(uuid,uuid) from public,anon,authenticated;
grant execute on function public.horizon_assign_invited_customer(uuid,uuid) to service_role;
commit;


-- ===== 202611290005_dashboard_engine.sql =====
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


-- ===== 202611290006_two_admin_desks.sql =====
-- Apply after 005. Create/confirm the two Auth identities first (see docs/DUAL-ADMIN-UPDATE.md).
-- No passwords, Auth users, or ledger balances are created by this migration.
begin;
lock table public.profiles in share row exclusive mode;
create table horizon_private.admin_desks (
 desk text primary key check (desk in ('obs','blaise')),
 admin_id uuid not null unique references public.profiles(id) on delete restrict,
 referral_code text not null unique check (referral_code=upper(referral_code))
);
alter table horizon_private.admin_desks enable row level security;
revoke all on horizon_private.admin_desks from public,anon,authenticated;

do $$
declare obs uuid; blaise uuid;
begin
 select p.id into obs from public.profiles p join auth.users u on u.id=p.id
 where lower(u.email)='obs@horizonadmin.com' and u.email_confirmed_at is not null;
 select p.id into blaise from public.profiles p join auth.users u on u.id=p.id
 where lower(u.email)='blaise@horizonadmin.com' and u.email_confirmed_at is not null;
 if obs is null or blaise is null or obs=blaise then
  raise exception 'Create and confirm both designated Auth accounts before applying this migration';
 end if;
 if exists(select 1 from public.profiles where role='admin' and id not in (obs,blaise))
 or exists(select 1 from public.profiles where role='user' and admin_owner_id is not null and admin_owner_id not in (obs,blaise)) then
  raise exception 'Existing third desk or ownership detected; reconcile explicitly before installing';
 end if;
 if exists(select 1 from public.profiles p where p.id in (obs,blaise) and p.role='user' and
   (p.application_status<>'pending' or exists(select 1 from public.accounts a where a.user_id=p.id))) then
  raise exception 'A designated identity is already an active customer; review before promotion';
 end if;
 insert into horizon_private.admin_desks(desk,admin_id,referral_code) values ('obs',obs,'OBS-DESK'),('blaise',blaise,'BLAISE-DESK');
 update public.profiles set role='admin',admin_owner_id=null,updated_at=now() where id in (obs,blaise);
 update public.profiles set admin_owner_id=obs,updated_at=now() where role='user' and admin_owner_id is null;
end $$;

-- Existing RLS policies and approval RPCs already delegate to these predicates.
-- Neither desk receives a root bypass; a verified session is required.
create or replace function public.horizon_is_admin()
returns boolean language sql stable security definer set search_path='' as $$
 select coalesce(auth.jwt()->>'horizon_verified'='true',false) and exists (
  select 1 from horizon_private.admin_desks d join public.profiles p on p.id=d.admin_id
  where d.admin_id=auth.uid() and p.role='admin');
$$;
create or replace function public.horizon_can_review(p_user uuid)
returns boolean language sql stable security definer set search_path='' as $$
 select public.horizon_is_admin() and exists (
  select 1 from public.profiles p where p.id=p_user and p.role='user' and p.admin_owner_id=auth.uid());
$$;
revoke all on function public.horizon_is_admin(),public.horizon_can_review(uuid) from public,anon;
grant execute on function public.horizon_is_admin(),public.horizon_can_review(uuid) to authenticated;

-- Ownership is assigned on creation, not on first approval, and cannot be changed by a customer or desk.
create function horizon_private.guard_desk_owner()
returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_op='UPDATE' then
  if new.role is distinct from old.role or new.admin_owner_id is distinct from old.admin_owner_id then
   raise exception 'Profile role and desk ownership are immutable in normal operation';
  end if;
 end if;
 if new.role='user' and not exists(select 1 from horizon_private.admin_desks d where d.admin_id=new.admin_owner_id) then
  raise exception 'Customer must belong to a configured desk';
 end if;
 if new.role='admin' and (new.admin_owner_id is not null or not exists(select 1 from horizon_private.admin_desks d where d.admin_id=new.id)) then
  raise exception 'Unknown admin desk';
 end if;
 return new;
end $$;
revoke all on function horizon_private.guard_desk_owner() from public,anon,authenticated;
create trigger horizon_guard_desk_owner before insert or update on public.profiles
 for each row execute function horizon_private.guard_desk_owner();

-- Short-lived invitation ticket, issued only by the trusted backend after admin authorization.
-- User-controlled metadata alone cannot authorize ownership or create an admin.
create table public.horizon_desk_invite_tickets (
 ticket uuid primary key,
 email text not null,
 admin_id uuid not null references horizon_private.admin_desks(admin_id) on delete restrict,
 expires_at timestamptz not null default now()+interval '10 minutes'
);
alter table public.horizon_desk_invite_tickets enable row level security;
revoke all on public.horizon_desk_invite_tickets from public,anon,authenticated;
grant select,insert,delete on public.horizon_desk_invite_tickets to service_role;

create or replace function public.horizon_on_auth_user_created()
returns trigger language plpgsql security definer set search_path='' as $$
declare owner uuid; invitation text; invited boolean:=false;
begin
 invitation:=new.raw_user_meta_data->>'horizon_invite_ticket';
 if invitation is not null then
  delete from public.horizon_desk_invite_tickets t
  where t.ticket::text=invitation and t.email=lower(new.email) and t.expires_at>now()
    and exists(select 1 from public.profiles p where p.id=t.admin_id and p.role='admin')
  returning t.admin_id into owner;
  if owner is null then raise exception 'Invalid invitation ticket'; end if;
  invited:=true;
 else
  select d.admin_id into owner from horizon_private.admin_desks d
  where d.referral_code=upper(btrim(coalesce(new.raw_user_meta_data->>'referral_code','')));
  if owner is null then select d.admin_id into owner from horizon_private.admin_desks d where d.desk='obs'; end if;
 end if;
 if owner is null then raise exception 'No customer desk configured'; end if;
 insert into public.profiles(id,email,first_name,last_name,phone,residence_country,requested_product,admin_owner_id)
 values(new.id,coalesce(new.email,''),left(coalesce(new.raw_user_meta_data->>'first_name',''),100),left(coalesce(new.raw_user_meta_data->>'last_name',''),100),left(coalesce(new.raw_user_meta_data->>'phone',''),40),left(coalesce(new.raw_user_meta_data->>'residence_country',''),100),case when new.raw_user_meta_data->>'requested_product'='savings' then 'savings' else 'checking' end,owner);
 if invited then
  insert into public.admin_audit(admin_id,action,target_id,details) values(owner,'customer_invited',new.id,'{}');
 end if;
 return new;
end $$;
revoke all on function public.horizon_on_auth_user_created() from public,anon,authenticated;
-- Supersede the post-creation reassignment RPC. The new trigger is atomic.
revoke all on function public.horizon_assign_invited_customer(uuid,uuid) from public,anon,authenticated,service_role;
drop function public.horizon_assign_invited_customer(uuid,uuid);
commit;


-- ===== 202612140001_workspace_access.sql =====
begin;
alter table public.profiles add column view_only boolean not null default false;
revoke update(view_only) on public.profiles from authenticated,anon;

create function public.horizon_set_view_only(p_user uuid,p_enabled boolean,p_reason text)
returns void language plpgsql security definer set search_path='' as $$
begin
 if public.horizon_can_review(p_user) is not true then raise exception 'Assigned administrator required'; end if;
 if p_enabled is null or length(trim(coalesce(p_reason,''))) not between 5 and 300 then raise exception 'A reason is required'; end if;
 perform pg_advisory_xact_lock(hashtextextended(p_user::text,29));
 update public.profiles set view_only=p_enabled,updated_at=now()
 where id=p_user and role='user' and admin_owner_id=auth.uid() and view_only<>p_enabled;
 if not found then raise exception 'Access unchanged. Refresh and retry.'; end if;
 delete from horizon_private.transfer_challenges where user_id=p_user;
 insert into public.admin_audit(admin_id,action,target_id,details)
 values(auth.uid(),'workspace_access',p_user,jsonb_build_object('view_only',p_enabled,'reason',trim(p_reason)));
 insert into public.notifications(user_id,title,message) values(p_user,'Workspace access updated',
 case when p_enabled then 'Your workspace is view-only. You can review records and sign out.' else 'Your workspace is no longer view-only.' end);
end $$;
revoke all on function public.horizon_set_view_only(uuid,boolean,text) from public,anon;
grant execute on function public.horizon_set_view_only(uuid,boolean,text) to authenticated;

-- Keep reads and sign-out available. Serialize with access changes.
create function horizon_private.guard_workspace_write() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_table_name='profiles' then
   if auth.uid()=old.id and old.view_only then raise exception 'View-only workspace'; end if;
 elsif tg_table_name='notifications' or tg_table_name='transfer_challenges' or tg_table_name='transfers' then
   if (select view_only from public.profiles where id=new.user_id for share) then
    raise exception 'View-only workspace';
   end if;
 end if;
 return new;
end $$;
create trigger guard_profile before update on public.profiles for each row execute function horizon_private.guard_workspace_write();
create trigger guard_read_receipt before update on public.notifications for each row execute function horizon_private.guard_workspace_write();
create trigger guard_code before insert on horizon_private.transfer_challenges for each row execute function horizon_private.guard_workspace_write();
create trigger guard_request before insert on public.transfers for each row execute function horizon_private.guard_workspace_write();
create trigger guard_approval before update of status on public.transfers for each row when(new.status='approved') execute function horizon_private.guard_workspace_write();

-- Only the assigned desk can request a fixed reminder to an existing verified address.
create function public.horizon_reserve_reminder(p_user uuid)
returns uuid language plpgsql security definer set search_path='' as $$
declare ticket uuid;
begin
 if public.horizon_can_review(p_user) is not true then raise exception 'Assigned administrator required'; end if;
 perform pg_advisory_xact_lock(hashtextextended(p_user::text,37));
 if not exists(select 1 from public.notifications where user_id=p_user and read_at is null) then raise exception 'No unread messages'; end if;
 if exists(select 1 from public.admin_audit where target_id=p_user and action='reminder_requested' and created_at>now()-interval '1 hour') then raise exception 'Please wait before sending another reminder'; end if;
 insert into public.admin_audit(admin_id,action,target_id) values(auth.uid(),'reminder_requested',p_user) returning id into ticket;
 return ticket;
end $$;
revoke all on function public.horizon_reserve_reminder(uuid) from public,anon;
grant execute on function public.horizon_reserve_reminder(uuid) to authenticated;
commit;


-- ===== 202612140002_service.sql =====
begin;
alter table public.profiles add column access_reason text, add column access_event uuid;
alter table public.notifications add column ticket_id uuid;
create table public.support_tickets(
 id uuid primary key default gen_random_uuid(),user_id uuid not null references public.profiles(id) on delete cascade,
 subject text not null check(length(subject) between 3 and 120),
 status text not null check(status in ('open','answered','closed')),
 updated_at timestamptz not null default now());
create index support_owner on public.support_tickets(user_id,updated_at desc);
create table public.support_posts(
 id uuid primary key default gen_random_uuid(), ticket_id uuid not null references public.support_tickets(id) on delete cascade,
 by_staff boolean not null,body text not null check(length(body) between 1 and 2000),created_at timestamptz not null default now());
create index support_thread on public.support_posts(ticket_id,created_at);
alter table public.notifications add foreign key(ticket_id) references public.support_tickets(id) on delete set null;
alter table public.support_tickets enable row level security;
alter table public.support_posts enable row level security;
revoke all on public.support_tickets,public.support_posts from public,anon,authenticated;
grant select on public.support_tickets,public.support_posts to authenticated;
create policy tickets_read on public.support_tickets for select to authenticated using(
 auth.jwt()->>'horizon_verified'='true' and (user_id=auth.uid() or public.horizon_can_review(user_id)));
create policy posts_read on public.support_posts for select to authenticated using(
 exists(select 1 from public.support_tickets t where t.id=ticket_id));

create function public.horizon_ticket(p_action text,p_id uuid,p_subject text,p_body text)
returns uuid language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); staff boolean:=public.horizon_is_admin(); t public.support_tickets; recipient uuid;
begin
 if me is null or auth.jwt()->>'horizon_verified' is distinct from 'true' then raise exception 'Sign in required';end if;
 if not staff and not exists(select 1 from public.profiles where id=me and role='user' and application_status='approved' and not view_only for share) then raise exception 'View-only workspace';end if;
 if p_action='create' and not staff then
  insert into public.support_tickets(user_id,subject,status) values(me,trim(p_subject),'open') returning * into t;
 else
  select * into t from public.support_tickets where id=p_id for update;
  if not found or (t.user_id<>me and public.horizon_can_review(t.user_id) is not true) then raise exception 'Ticket not found';end if;
 end if;
 if p_action in ('create','reply') and t.status<>'closed' and (p_action='reply' or (not staff and p_id is null)) then
  if p_action='create' and staff then raise exception 'Invalid action';end if;
  insert into public.support_posts(ticket_id,by_staff,body) values(t.id,staff,trim(p_body));
  t.status:=case when staff then 'answered' else 'open' end;
 elsif p_action='close' and t.status<>'closed' then t.status:='closed';
 elsif p_action='reopen' and t.status='closed' then t.status:='open';
 else raise exception 'Invalid ticket action';end if;
 update public.support_tickets set status=t.status,updated_at=clock_timestamp() where id=t.id;
 select case when staff then t.user_id else admin_owner_id end into recipient from public.profiles where id=t.user_id;
 insert into public.notifications(user_id,title,message,ticket_id) values(recipient,
 case p_action when 'create' then 'New support ticket' when 'close' then 'Ticket closed' when 'reopen' then 'Ticket reopened' else 'New support reply' end,t.subject,t.id);
 if staff then insert into public.admin_audit(admin_id,action,target_id,details) values(me,'support_'||p_action,t.user_id,jsonb_build_object('ticket',t.id)); end if;
 return t.id;
end $$;

create function public.horizon_set_balance(p_user uuid,p_kind text,p_expected numeric,p_target numeric,p_reason text)
returns void language plpgsql security definer set search_path='' as $$
declare current_amount numeric;
begin
 if public.horizon_can_review(p_user) is not true then raise exception 'Assigned administrator required';end if;
 select balance into current_amount from public.accounts where user_id=p_user and kind=p_kind for update;
 if not found or current_amount is distinct from p_expected then raise exception 'Balance changed. Refresh and review the new balance.';end if;
 perform public.horizon_adjust_balance(p_user,p_kind,p_target-current_amount,p_reason);
end $$;

drop function public.horizon_set_view_only(uuid,boolean,text);
create function public.horizon_set_view_only(p_user uuid,p_enabled boolean,p_reason text,p_public text default 'Account review in progress')
returns uuid language plpgsql security definer set search_path='' as $$
declare event_id uuid:=gen_random_uuid();
begin
 if public.horizon_can_review(p_user) is not true then raise exception 'Assigned administrator required';end if;
 if p_enabled is null or length(trim(coalesce(p_reason,''))) not between 5 and 300 then raise exception 'A private reason is required';end if;
 if p_enabled and coalesce(p_public,'') not in ('Account review in progress','Unusual sign-in activity','Profile information needs review','Access paused at your request','Transfer activity under review') then raise exception 'Invalid public reason';end if;
 perform pg_advisory_xact_lock(hashtextextended(p_user::text,29));
 update public.profiles set view_only=p_enabled,access_reason=case when p_enabled then p_public end,access_event=event_id,updated_at=now()
 where id=p_user and role='user' and admin_owner_id=auth.uid() and view_only<>p_enabled;
 if not found then raise exception 'Access unchanged. Refresh and retry.';end if;
 delete from horizon_private.transfer_challenges where user_id=p_user;
 insert into public.admin_audit(id,admin_id,action,target_id,details) values(event_id,auth.uid(),'workspace_access',p_user,jsonb_build_object('view_only',p_enabled,'reason',trim(p_reason),'customer_reason',case when p_enabled then p_public end));
 insert into public.notifications(user_id,title,message) values(p_user,'Workspace access updated',case when p_enabled then 'View-only access. '||p_public||'. You can still review records and sign out.' else 'Your workspace is no longer view-only.' end);
 return event_id;
end $$;
create function public.horizon_mark_all_read() returns void language plpgsql security definer set search_path='' as $$
begin
 if auth.jwt()->>'horizon_verified' is distinct from 'true' then raise exception 'Sign in required';end if;
 update public.notifications set read_at=now() where user_id=auth.uid() and read_at is null;
end $$;
revoke all on function public.horizon_ticket(text,uuid,text,text),public.horizon_set_balance(uuid,text,numeric,numeric,text),public.horizon_set_view_only(uuid,boolean,text,text),public.horizon_mark_all_read() from public,anon;
grant execute on function public.horizon_ticket(text,uuid,text,text),public.horizon_set_balance(uuid,text,numeric,numeric,text),public.horizon_set_view_only(uuid,boolean,text,text),public.horizon_mark_all_read() to authenticated;
commit;


-- ===== 202612140003_request_links.sql =====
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
