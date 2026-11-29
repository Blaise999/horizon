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
