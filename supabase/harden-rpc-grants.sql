begin;
revoke execute on function public.horizon_on_auth_user_created() from public,anon,authenticated;
revoke execute on function public.horizon_is_admin() from public,anon;
revoke execute on function public.horizon_request_transfer(text,numeric,text,text,text,jsonb) from public,anon;
revoke execute on function public.horizon_review_transfer(uuid,text) from public,anon;
revoke execute on function public.horizon_adjust_balance(uuid,text,numeric,text) from public,anon;
revoke execute on function public.horizon_send_notice(text,text,uuid) from public,anon;
commit;