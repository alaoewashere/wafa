-- The hosted platform's pre-existing event-trigger helper need not be an RPC.
-- Revoking direct execution does not disable its owner-run event trigger.
do $$begin
  if to_regprocedure('public.rls_auto_enable()') is not null then
    revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
  end if;
end$$;
