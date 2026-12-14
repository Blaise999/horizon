begin;
create table public.profile_applications (
 id uuid primary key default gen_random_uuid(),
 submitted_at timestamptz not null default now(),
 email text not null, first_name text not null, last_name text not null,
 phone text not null, date_of_birth date not null, address text not null, country text not null,
 answers jsonb not null, scans jsonb not null,
 status text not null default 'pending' check(status in ('pending','approving','approved','rejected')),
 user_id uuid unique,
 check ((status='approved')=(user_id is not null))
);
create unique index one_open_application on public.profile_applications(email) where status!='rejected';
alter table public.profile_applications enable row level security;
revoke all on public.profile_applications from public,anon,authenticated;
grant select,insert,update,delete on public.profile_applications to service_role;
commit;
