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
