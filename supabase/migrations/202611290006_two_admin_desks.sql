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
