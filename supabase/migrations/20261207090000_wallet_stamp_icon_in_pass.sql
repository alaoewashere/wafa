begin;

-- Include the shop's validated stamp symbol in Wallet data for existing passes.
-- The pass keeps its serial, pass type identifier, and registration credentials.
create or replace function public.wallet_card(serial text)
returns jsonb language sql stable security definer set search_path=''
as $$
  select jsonb_build_object(
    'serial',w.serial,
    'auth_token',w.auth_token,
    'customer_id',c.id,
    'name',c.name,
    'stamps',c.stamps,
    'version',c.version,
    'shop_name',s.name_ar,
    'stamp_token',t.stamp_token,
    'reward_stamps',s.reward_stamps,
    'stamp_icon',coalesce(s.stamp_icon,'scissors'),
    'wallet_suggestion_enabled',coalesce(b.wallet_suggestion_enabled,false),
    'wallet_suggestion_latitude',b.wallet_suggestion_latitude,
    'wallet_suggestion_longitude',b.wallet_suggestion_longitude,
    'wallet_suggestion_text_ar',b.wallet_suggestion_text_ar,
    'wallet_suggestion_text_en',b.wallet_suggestion_text_en,
    'wallet_suggestion_text_tr',b.wallet_suggestion_text_tr
  )
  from public.wallet_passes w
  join public.customers c on c.id=w.customer_id
  join public.shops s on s.id=c.shop_id
  join private.customer_tokens t on t.customer_id=c.id
  left join public.branches b on b.id=coalesce(
    c.branch_id,
    (select first_branch.id from public.branches first_branch
     where first_branch.shop_id=c.shop_id
     order by first_branch.created_at,first_branch.id limit 1)
  )
  where w.serial=wallet_card.serial
$$;

commit;
