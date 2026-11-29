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
