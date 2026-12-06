begin;

alter table public.shops
  add column stamp_icon text not null default 'scissors',
  add constraint shops_stamp_icon_allowed
    check (stamp_icon in ('scissors', 'coffee', 'flower', 'star', 'heart', 'paw'));

create or replace function private.read_card(token text)
returns jsonb language sql stable security definer set search_path=''
as $$
  select jsonb_build_object(
    'name', c.name,
    'stamps', c.stamps,
    'shop_name', s.name_ar,
    'stamp_token', t.stamp_token,
    'wallet_serial', w.serial,
    'reward_stamps', s.reward_stamps,
    'stamp_icon', coalesce(s.stamp_icon, 'scissors')
  )
  from private.customer_tokens t
  join public.customers c on c.id=t.customer_id
  join public.shops s on s.id=c.shop_id
  join public.wallet_passes w on w.customer_id=c.id
  where t.card_hash=private.hash(token)
$$;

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
  icon_key text
) returns uuid language plpgsql security definer set search_path=''
as $$
declare
  s uuid;
begin
  perform private.verified();
  if icon_key is null or icon_key not in ('scissors', 'coffee', 'flower', 'star', 'heart', 'paw') then
    raise exception 'invalid_stamp_icon';
  end if;

  s := private.setup_workspace_wallet(
    en, ar, branch, zone, wallet_suggestion_enabled,
    wallet_suggestion_latitude, wallet_suggestion_longitude,
    wallet_suggestion_text_ar, wallet_suggestion_text_en, wallet_suggestion_text_tr
  );
  if not private.member(s, true) then
    raise exception 'unauthorized';
  end if;

  update public.shops as shop
  set stamp_icon = setup_workspace_wallet_stamp_icon.icon_key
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
  icon_key text
) returns uuid language sql security invoker set search_path=''
as $$
  select private.setup_workspace_wallet_stamp_icon(
    en, ar, branch, zone, wallet_suggestion_enabled,
    wallet_suggestion_latitude, wallet_suggestion_longitude,
    wallet_suggestion_text_ar, wallet_suggestion_text_en, wallet_suggestion_text_tr,
    icon_key
  )
$$;

revoke all on function private.setup_workspace_wallet_stamp_icon(text,text,text,text,boolean,numeric,numeric,text,text,text,text) from public, anon, authenticated;
revoke all on function public.setup_workspace_wallet_stamp_icon(text,text,text,text,boolean,numeric,numeric,text,text,text,text) from public, anon, authenticated;
grant execute on function private.setup_workspace_wallet_stamp_icon(text,text,text,text,boolean,numeric,numeric,text,text,text,text) to authenticated;
grant execute on function public.setup_workspace_wallet_stamp_icon(text,text,text,text,boolean,numeric,numeric,text,text,text,text) to authenticated;

commit;
