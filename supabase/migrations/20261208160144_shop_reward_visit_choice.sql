begin;

-- Keep the original setup RPC intact for older clients while allowing the
-- first-workspace form to save its validated reward threshold atomically.
create function private.setup_workspace_wallet_stamp_icon(
  en text,
  ar text,
  branch text,
  zone text,
  wallet_suggestion_enabled boolean,
  wallet_suggestion_latitude numeric,
  wallet_suggestion_longitude numeric,
  wallet_suggestion_text_ar text,
  wallet_suggestion_text_en text,
  wallet_suggestion_text_tr text,
  icon_key text,
  reward_count integer
) returns uuid language plpgsql security definer set search_path=''
as $$
declare
  s uuid;
begin
  perform private.verified();
  if $11 is null or $11 not in ('scissors', 'coffee', 'flower', 'star', 'heart', 'paw') then
    raise exception 'invalid_stamp_icon';
  end if;
  if $12 is null or $12 < 2 or $12 > 9 then
    raise exception 'invalid_reward_count';
  end if;

  s := private.setup_workspace_wallet(
    $1, $2, $3, $4, $5, $6, $7, $8, $9, $10
  );
  if not private.member(s, true) then
    raise exception 'unauthorized';
  end if;

  update public.shops as shop
  set stamp_icon = $11,
      reward_stamps = $12
  where shop.id = s;
  return s;
end
$$;

create function public.setup_workspace_wallet_stamp_icon(
  en text,
  ar text,
  branch text,
  zone text,
  wallet_suggestion_enabled boolean,
  wallet_suggestion_latitude numeric,
  wallet_suggestion_longitude numeric,
  wallet_suggestion_text_ar text,
  wallet_suggestion_text_en text,
  wallet_suggestion_text_tr text,
  icon_key text,
  reward_count integer
) returns uuid language sql security invoker set search_path=''
as $$
  select private.setup_workspace_wallet_stamp_icon(
    $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12
  )
$$;

revoke all on function private.setup_workspace_wallet_stamp_icon(text,text,text,text,boolean,numeric,numeric,text,text,text,text,integer) from public, anon, authenticated;
revoke all on function public.setup_workspace_wallet_stamp_icon(text,text,text,text,boolean,numeric,numeric,text,text,text,text,integer) from public, anon, authenticated;
grant execute on function private.setup_workspace_wallet_stamp_icon(text,text,text,text,boolean,numeric,numeric,text,text,text,text,integer) to authenticated;
grant execute on function public.setup_workspace_wallet_stamp_icon(text,text,text,text,boolean,numeric,numeric,text,text,text,text,integer) to authenticated;

commit;
