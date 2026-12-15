-- Existing profiles retain their previously granted workspace access.
alter table public.profiles add column application_status text not null default 'approved'
  check (application_status in ('pending','approved','rejected'));
alter table public.profiles alter column application_status set default 'pending';
alter table public.profiles add column requested_product text not null default 'checking'
  check (requested_product in ('checking','savings'));

create or replace function public.horizon_on_auth_user_created()
returns trigger language plpgsql security definer set search_path='' as $$
begin
  insert into public.profiles(id,email,first_name,last_name,requested_product)
  values(new.id,coalesce(new.email,''),left(coalesce(new.raw_user_meta_data->>'first_name',''),100),
    left(coalesce(new.raw_user_meta_data->>'last_name',''),100),
    case when new.raw_user_meta_data->>'requested_product'='savings' then 'savings' else 'checking' end);
  return new;
end $$;

create function public.horizon_review_application(p_id uuid,p_decision text)
returns void language plpgsql security definer set search_path='' as $$
declare product text;
begin
  if public.horizon_is_admin() is not true then raise exception 'Administrator access required'; end if;
  if p_decision is null or p_decision not in ('approved','rejected') then raise exception 'Invalid decision'; end if;
  update public.profiles set application_status=p_decision,updated_at=now()
    where id=p_id and role='user' and application_status='pending'
    returning requested_product into product;
  if not found then raise exception 'Application is no longer pending'; end if;
  if p_decision='approved' then
    insert into public.accounts(user_id,kind) values(p_id,product);
  end if;
  insert into public.admin_audit(admin_id,action,target_id,details)
    values(auth.uid(),'application_'||p_decision,p_id,jsonb_build_object('product',product));
  insert into public.notifications(user_id,title,message)
    values(p_id,'Application reviewed','Your Horizon workspace application was '||p_decision||'.');
end $$;
revoke all on function public.horizon_review_application(uuid,text) from public,anon;
grant execute on function public.horizon_review_application(uuid,text) to authenticated;
