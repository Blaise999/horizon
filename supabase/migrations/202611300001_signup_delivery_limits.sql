create table public.horizon_signup_delivery_limits (
  scope_hash text primary key,
  window_started_at timestamptz not null default now(),
  last_sent_at timestamptz not null default now(),
  deliveries integer not null default 1
);
alter table public.horizon_signup_delivery_limits enable row level security;
revoke all on public.horizon_signup_delivery_limits from public, anon, authenticated;

create function public.horizon_reserve_signup_delivery(p_email_hash text, p_ip_hash text)
returns boolean
language plpgsql
set search_path = ''
as $$
declare touched integer;
begin
  delete from public.horizon_signup_delivery_limits
  where window_started_at < now() - interval '1 day';

  insert into public.horizon_signup_delivery_limits as limits(scope_hash)
  values ('ip:' || p_ip_hash)
  on conflict (scope_hash) do update
  set window_started_at = case when limits.window_started_at <= now() - interval '1 hour' then now() else limits.window_started_at end,
      last_sent_at = now(),
      deliveries = case when limits.window_started_at <= now() - interval '1 hour' then 1 else limits.deliveries + 1 end
  where limits.window_started_at <= now() - interval '1 hour' or limits.deliveries < 20;
  get diagnostics touched = row_count;
  if touched = 0 then return false; end if;

  insert into public.horizon_signup_delivery_limits as limits(scope_hash)
  values ('email:' || p_email_hash)
  on conflict (scope_hash) do update
  set window_started_at = case when limits.window_started_at <= now() - interval '1 hour' then now() else limits.window_started_at end,
      last_sent_at = now(),
      deliveries = case when limits.window_started_at <= now() - interval '1 hour' then 1 else limits.deliveries + 1 end
  where limits.last_sent_at <= now() - interval '1 minute'
    and (limits.window_started_at <= now() - interval '1 hour' or limits.deliveries < 5);
  get diagnostics touched = row_count;
  return touched > 0;
end;
$$;
revoke all on function public.horizon_reserve_signup_delivery(text, text) from public, anon, authenticated;
grant execute on function public.horizon_reserve_signup_delivery(text, text) to service_role;
