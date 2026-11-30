-- Staging only until both desks have enrolled, tested keys and a recovery plan.
begin;
create table public.horizon_admin_passkeys (
 credential_id text primary key, user_id uuid not null references auth.users(id) on delete cascade,
 public_key text not null, counter bigint not null check(counter>=0), created_at timestamptz not null default now()
);
create index horizon_admin_passkeys_user on public.horizon_admin_passkeys(user_id);
alter table public.horizon_admin_passkeys enable row level security;
revoke all on public.horizon_admin_passkeys from public,anon,authenticated;
grant select,insert,update,delete on public.horizon_admin_passkeys to service_role;
grant select(user_id) on public.horizon_admin_passkeys to supabase_auth_admin;
create policy horizon_passkey_hook_read on public.horizon_admin_passkeys for select to supabase_auth_admin using(true);
alter table public.horizon_login_challenges add column auth_method text not null default 'email' check(auth_method in ('email','passkey'));
alter table public.horizon_login_challenges add column webauthn_challenge text;
grant select(auth_method) on public.horizon_login_challenges to supabase_auth_admin;
create table public.horizon_passkey_enrollments (
 id uuid primary key, user_id uuid not null references auth.users(id) on delete cascade,
 session_id uuid not null references auth.sessions(id) on delete cascade, challenge text not null,
 expires_at timestamptz not null default now()+interval '5 minutes'
);
alter table public.horizon_passkey_enrollments enable row level security;
revoke all on public.horizon_passkey_enrollments from public,anon,authenticated;
grant select,insert,update,delete on public.horizon_passkey_enrollments to service_role;
create function public.horizon_start_admin_passkey(p_id uuid,p_user uuid,p_session uuid,p_challenge text,p_refresh text)
returns boolean language plpgsql security invoker set search_path='' as $$
begin
 if not exists(select 1 from public.profiles where id=p_user and role='admin')
 or not exists(select 1 from public.horizon_admin_passkeys where user_id=p_user) then return false; end if;
 if not public.horizon_start_login(p_id,p_user,p_session,'',p_refresh) then return false; end if;
 update public.horizon_login_challenges set auth_method='passkey',webauthn_challenge=p_challenge,expires_at=now()+interval '5 minutes' where id=p_id;
 return true;
end $$;
create function public.horizon_finish_admin_passkey(p_id uuid,p_challenge text,p_credential text,p_old_counter bigint,p_new_counter bigint)
returns text language plpgsql security invoker set search_path='' as $$
declare c public.horizon_login_challenges%rowtype;
begin
 select * into c from public.horizon_login_challenges where id=p_id for update;
 if not found or c.auth_method<>'passkey' or c.webauthn_challenge is distinct from p_challenge or c.verified_at is not null or c.expires_at<=now() or c.attempts>5 then return null; end if;
 if not exists(select 1 from public.profiles where id=c.user_id and role='admin') then return null; end if;
 update public.horizon_admin_passkeys set counter=p_new_counter where credential_id=p_credential and user_id=c.user_id and counter=p_old_counter and p_new_counter>=p_old_counter;
 if not found then return null; end if;
 update public.horizon_login_challenges set verified_at=now(),code_hash='',encrypted_refresh='',webauthn_challenge=null where id=p_id;
 return c.encrypted_refresh;
end $$;
create function public.horizon_finish_passkey_enrollment(p_id uuid,p_user uuid,p_session uuid,p_challenge text,p_credential text,p_key text,p_counter bigint)
returns boolean language plpgsql security invoker set search_path='' as $$
declare e public.horizon_passkey_enrollments%rowtype;
begin
 perform pg_advisory_xact_lock(hashtextextended(p_user::text,0));
 select * into e from public.horizon_passkey_enrollments where id=p_id for update;
 if not found or e.user_id<>p_user or e.session_id<>p_session or e.challenge<>p_challenge or e.expires_at<=now() then return false; end if;
 if not exists(select 1 from public.profiles where id=p_user and role='admin') then return false; end if;
 if not exists(select 1 from public.horizon_login_challenges where user_id=p_user and session_id=p_session and verified_at>now()-interval '15 minutes' and (auth_method='passkey' or not exists(select 1 from public.horizon_admin_passkeys where user_id=p_user))) then return false; end if;
 insert into public.horizon_admin_passkeys(credential_id,user_id,public_key,counter) values(p_credential,p_user,p_key,p_counter);
 delete from public.horizon_passkey_enrollments where user_id=p_user;
 return true;
end $$;
create or replace function public.horizon_finish_login(p_id uuid,p_hash text)
returns text language plpgsql security invoker set search_path='' as $$
declare c public.horizon_login_challenges%rowtype;
begin
 select * into c from public.horizon_login_challenges where id=p_id for update;
 if not found or c.auth_method<>'email' or c.verified_at is not null or c.expires_at<=now() or c.attempts>=5 then return null; end if;
 if exists(select 1 from public.horizon_admin_passkeys where user_id=c.user_id) then return null; end if;
 if c.code_hash<>p_hash then update public.horizon_login_challenges set attempts=attempts+1 where id=p_id; return null; end if;
 update public.horizon_login_challenges set verified_at=now(),code_hash='',encrypted_refresh='' where id=p_id;
 return c.encrypted_refresh;
end $$;
create or replace function public.horizon_access_token_hook(event jsonb)
returns jsonb language plpgsql stable security invoker set search_path='' as $$
declare claims jsonb:=event->'claims'; verified boolean;
begin
 select exists(select 1 from public.horizon_login_challenges c where c.session_id=(claims->>'session_id')::uuid and c.user_id=(event->>'user_id')::uuid and c.verified_at is not null and (c.auth_method='passkey' or not exists(select 1 from public.horizon_admin_passkeys k where k.user_id=c.user_id))) into verified;
 claims:=jsonb_set(claims,'{horizon_verified}',to_jsonb(verified));
 claims:=jsonb_set(claims,'{role}',to_jsonb(case when verified then 'authenticated'::text else 'horizon_unverified'::text end));
 return jsonb_set(event,'{claims}',claims);
end $$;
revoke all on function public.horizon_start_admin_passkey(uuid,uuid,uuid,text,text),public.horizon_finish_admin_passkey(uuid,text,text,bigint,bigint),public.horizon_finish_passkey_enrollment(uuid,uuid,uuid,text,text,text,bigint) from public,anon,authenticated;
grant execute on function public.horizon_start_admin_passkey(uuid,uuid,uuid,text,text),public.horizon_finish_admin_passkey(uuid,text,text,bigint,bigint),public.horizon_finish_passkey_enrollment(uuid,uuid,uuid,text,text,text,bigint) to service_role;
commit;
