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
