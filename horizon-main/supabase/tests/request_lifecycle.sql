-- Isolated Supabase test DB only. Run after all migrations with both admin fixtures.
-- Test the post-verification SQL boundary as the database owner. No emails are sent.
begin;
set local plpgsql.check_asserts = on;
do $$
declare
 customer uuid:=gen_random_uuid();
 reviewer uuid; other_desk uuid; request_id uuid; rejected_id uuid; chat uuid;
begin
 select admin_id into strict reviewer from horizon_private.admin_desks where desk='obs';
 select admin_id into strict other_desk from horizon_private.admin_desks where desk='blaise';
 insert into auth.users(id,email,raw_user_meta_data)
 values(customer,customer::text||'@example.test','{"first_name":"Sample","last_name":"Tester"}'::jsonb);
 assert exists(select 1 from public.profiles where id=customer and admin_owner_id=reviewer and application_status='pending');
 perform set_config('request.jwt.claims',jsonb_build_object('sub',reviewer,'role','authenticated','horizon_verified',true)::text,true);
 perform public.horizon_review_application(customer,'approved');
 perform public.horizon_enable_second_ledger(customer);
 perform public.horizon_adjust_balance(customer,'checking',100,'Test balance');
 perform set_config('request.jwt.claims',jsonb_build_object('sub',customer,'role','authenticated','horizon_verified',true)::text,true);
 chat:=public.horizon_ticket('create',null,'Sample conversation','Sample question');
 assert exists(select 1 from public.notifications where ticket_id=chat and user_id=reviewer);
 assert not exists(select 1 from public.notifications where ticket_id=chat and user_id=other_desk);
 request_id:=public.horizon_request_transfer('internal',25,'My savings','checking');
 rejected_id:=public.horizon_request_transfer('crypto',10,'Sample wallet','checking','','{"asset":"USDC","network":"Ethereum"}'::jsonb);
 assert (select count(*)=2 from public.transactions where transfer_id in (request_id,rejected_id) and status='pending');
 assert (select balance=100 from public.accounts where user_id=customer and kind='checking');
 assert exists(select 1 from public.notifications where transfer_id=request_id and user_id=reviewer);
 perform set_config('request.jwt.claims',jsonb_build_object('sub',other_desk,'role','authenticated','horizon_verified',true)::text,true);
 assert public.horizon_can_review(customer) is false;
 begin
   perform public.horizon_ticket('reply',chat,'','Wrong desk');
   raise exception 'Unexpected reply';
 exception when raise_exception then if sqlerrm<>'Ticket not found' then raise; end if; end;
 begin
   perform public.horizon_review_transfer(request_id,'approve');
   raise exception 'Unexpected approval';
 exception when raise_exception then if sqlerrm<>'Transfer not found' then raise; end if; end;
 perform set_config('request.jwt.claims',jsonb_build_object('sub',reviewer,'role','authenticated','horizon_verified',true)::text,true);
 perform public.horizon_ticket('reply',chat,'','Sample response');
 assert exists(select 1 from public.notifications where ticket_id=chat and user_id=customer);
 assert (select count(*)=2 from public.support_posts where ticket_id=chat);
 perform public.horizon_review_transfer(request_id,'approve');
 perform public.horizon_review_transfer(rejected_id,'reject');
 begin
   perform public.horizon_review_transfer(request_id,'approve');
   raise exception 'Duplicate approval';
 exception when raise_exception then if sqlerrm<>'Transfer already reviewed' then raise; end if; end;
 assert exists(select 1 from public.transactions where transfer_id=rejected_id and status='rejected' and posted_at is null);
 assert exists(select 1 from public.transactions where transfer_id=request_id and amount=-25 and status='posted' and posted_at is not null);
 assert exists(select 1 from public.transactions where incoming_transfer_id=request_id and amount=25 and status='posted');
 assert (select balance=75 from public.accounts where user_id=customer and kind='checking');
 assert (select balance=25 from public.accounts where user_id=customer and kind='savings');
 assert (select count(*)=4 from public.notifications where user_id=customer and transfer_id in (request_id,rejected_id));
 perform set_config('request.jwt.claims',jsonb_build_object('sub',customer,'role','authenticated','horizon_verified',true)::text,true);
 perform public.horizon_mark_all_read();
 assert not exists(select 1 from public.notifications where user_id=customer and read_at is null);
 assert exists(select 1 from public.notifications where user_id=reviewer and ticket_id=chat and read_at is null);
 perform public.horizon_ticket('close',chat,'','');
 perform public.horizon_ticket('reopen',chat,'','');
 assert exists(select 1 from public.support_tickets where id=chat and status='open');
end $$;
rollback;
