-- Run only after both designated confirmed Auth identities exist.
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


-- Horizon QA sandbox. Apply only to the Horizon development database.
-- This table is deliberately isolated: no customer ID, account ID, real destination,
-- transaction hash, or link to the financial ledger. No balance mutations occur.
begin;
create table if not exists public.horizon_qa_cases (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references public.profiles(id) on delete cascade,
 run_id uuid not null,
 scenario text not null check (scenario in ('simulated_incoming_pending','simulated_incoming_accepted','simulated_crypto_pending','simulated_crypto_rejected','simulated_internal_approved')),
 direction text not null check(direction in ('incoming','outgoing')),
 rail text not null check(rail in ('crypto','internal')),
 state text not null check(state in ('pending','approved','rejected')),
 amount numeric(10,2) not null check(amount > 0 and amount <= 1000),
 created_at timestamptz not null default now(),
 unique(owner_id,run_id,scenario)
);
alter table public.horizon_qa_cases enable row level security;
revoke all on public.horizon_qa_cases from public,anon,authenticated;
grant select, insert on public.horizon_qa_cases to authenticated;
drop policy if exists horizon_qa_owner_select on public.horizon_qa_cases;
create policy horizon_qa_owner_select on public.horizon_qa_cases for select to authenticated
 using ((select auth.uid())=owner_id and (select public.horizon_is_admin()));
drop policy if exists horizon_qa_owner_insert on public.horizon_qa_cases;
create policy horizon_qa_owner_insert on public.horizon_qa_cases for insert to authenticated
 with check ((select auth.uid())=owner_id and (select public.horizon_is_admin()));
create index if not exists horizon_qa_owner_date_idx on public.horizon_qa_cases(owner_id,created_at desc);
create or replace function public.horizon_seed_qa_cases()
returns void language plpgsql security invoker set search_path=public,pg_temp as $$
declare run uuid := gen_random_uuid(); who uuid := auth.uid();
begin
 if who is null or not public.horizon_is_admin() then raise exception 'Admin access required'; end if;
 insert into public.horizon_qa_cases(owner_id,run_id,scenario,direction,rail,state,amount)
 values
 (who,run,'simulated_incoming_pending','incoming','internal','pending',25),
 (who,run,'simulated_incoming_accepted','incoming','internal','approved',100),
 (who,run,'simulated_crypto_pending','outgoing','crypto','pending',50),
 (who,run,'simulated_crypto_rejected','outgoing','crypto','rejected',40),
 (who,run,'simulated_internal_approved','outgoing','internal','approved',75);
end $$;
revoke all on function public.horizon_seed_qa_cases() from public,anon;
grant execute on function public.horizon_seed_qa_cases() to authenticated;
commit;
-- Verification: inspect RLS and privileges; run seed function from a signed-in admin
-- development session; verify no customer ledger/account/notice changes.
