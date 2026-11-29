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
