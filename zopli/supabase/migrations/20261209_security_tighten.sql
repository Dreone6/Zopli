-- is_zopli_admin() is only needed by signed-in admin screens.
revoke execute on function public.is_zopli_admin() from anon, public;
grant execute on function public.is_zopli_admin() to authenticated, service_role;
