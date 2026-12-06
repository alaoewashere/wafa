begin;

alter table public.branches
  add column wallet_suggestion_enabled boolean not null default false,
  add column wallet_suggestion_latitude numeric(9,6),
  add column wallet_suggestion_longitude numeric(9,6),
  add column wallet_suggestion_text_ar text not null default 'إنت قريب من الصالون. افتح بطاقة الأختام.',
  add column wallet_suggestion_text_en text not null default 'You’re near the barbershop. Open your stamp card.',
  add column wallet_suggestion_text_tr text not null default 'Salona yakınsınız. Damga kartınızı açın.',
  add constraint wallet_suggestion_coordinate_pair
    check ((wallet_suggestion_latitude is null) = (wallet_suggestion_longitude is null)),
  add constraint wallet_suggestion_latitude_range
    check (wallet_suggestion_latitude is null or wallet_suggestion_latitude between -90 and 90),
  add constraint wallet_suggestion_longitude_range
    check (wallet_suggestion_longitude is null or wallet_suggestion_longitude between -180 and 180),
  add constraint wallet_suggestion_enabled_has_location
    check (not wallet_suggestion_enabled or (wallet_suggestion_latitude is not null and wallet_suggestion_longitude is not null)),
  add constraint wallet_suggestion_text_lengths
    check (
      length(trim(wallet_suggestion_text_ar)) between 1 and 120 and
      length(trim(wallet_suggestion_text_en)) between 1 and 120 and
      length(trim(wallet_suggestion_text_tr)) between 1 and 120
    );

create function private.valid_wallet_suggestion(
  enabled boolean,
  latitude numeric,
  longitude numeric,
  text_ar text,
  text_en text,
  text_tr text
) returns boolean language sql immutable set search_path=''
as $$
  select
    ((latitude is null and longitude is null) or
      (latitude between -90 and 90 and longitude between -180 and 180)) and
    (not coalesce(enabled, false) or (latitude is not null and longitude is not null)) and
    length(trim(coalesce(text_ar, ''))) between 1 and 120 and
    length(trim(coalesce(text_en, ''))) between 1 and 120 and
    length(trim(coalesce(text_tr, ''))) between 1 and 120
$$;

create function private.setup_workspace_wallet(
  en text,
  ar text,
  branch text,
  zone text,
  wallet_suggestion_enabled boolean,
  wallet_suggestion_latitude numeric,
  wallet_suggestion_longitude numeric,
  wallet_suggestion_text_ar text,
  wallet_suggestion_text_en text,
  wallet_suggestion_text_tr text
) returns uuid language plpgsql security definer set search_path=''
as $$
declare
  s uuid;
  existing_shop uuid;
begin
  perform private.verified();
  perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text, 0));
  select shop_id into existing_shop
  from public.shop_memberships
  where user_id=auth.uid() and active
  order by created_at
  limit 1;
  if existing_shop is not null then return existing_shop; end if;

  if not private.valid_wallet_suggestion(
    wallet_suggestion_enabled,
    wallet_suggestion_latitude,
    wallet_suggestion_longitude,
    wallet_suggestion_text_ar,
    wallet_suggestion_text_en,
    wallet_suggestion_text_tr
  ) then raise exception 'invalid_wallet_suggestion'; end if;

  s := private.setup_workspace(en, ar, branch, zone);
  update public.branches b set
    wallet_suggestion_enabled = setup_workspace_wallet.wallet_suggestion_enabled,
    wallet_suggestion_latitude = setup_workspace_wallet.wallet_suggestion_latitude,
    wallet_suggestion_longitude = setup_workspace_wallet.wallet_suggestion_longitude,
    wallet_suggestion_text_ar = trim(setup_workspace_wallet.wallet_suggestion_text_ar),
    wallet_suggestion_text_en = trim(setup_workspace_wallet.wallet_suggestion_text_en),
    wallet_suggestion_text_tr = trim(setup_workspace_wallet.wallet_suggestion_text_tr)
  where b.id = (
    select first_branch.id from public.branches first_branch
    where first_branch.shop_id=s
    order by first_branch.created_at,first_branch.id
    limit 1
  );
  return s;
end
$$;

create function public.setup_workspace_wallet(
  en text,
  ar text,
  branch text,
  zone text,
  wallet_suggestion_enabled boolean,
  wallet_suggestion_latitude numeric,
  wallet_suggestion_longitude numeric,
  wallet_suggestion_text_ar text,
  wallet_suggestion_text_en text,
  wallet_suggestion_text_tr text
) returns uuid language sql security invoker set search_path=''
as $$
  select private.setup_workspace_wallet(
    en, ar, branch, zone, wallet_suggestion_enabled,
    wallet_suggestion_latitude, wallet_suggestion_longitude,
    wallet_suggestion_text_ar, wallet_suggestion_text_en, wallet_suggestion_text_tr
  )
$$;

create function private.save_review_settings_wallet(
  s uuid,
  en text,
  ar text,
  branch text,
  zone text,
  cooldown integer,
  maps text,
  wallet_suggestion_enabled boolean,
  wallet_suggestion_latitude numeric,
  wallet_suggestion_longitude numeric,
  wallet_suggestion_text_ar text,
  wallet_suggestion_text_en text,
  wallet_suggestion_text_tr text
) returns void language plpgsql security definer set search_path=''
as $$
begin
  if not private.valid_wallet_suggestion(
    wallet_suggestion_enabled,
    wallet_suggestion_latitude,
    wallet_suggestion_longitude,
    wallet_suggestion_text_ar,
    wallet_suggestion_text_en,
    wallet_suggestion_text_tr
  ) then raise exception 'invalid_wallet_suggestion'; end if;

  perform private.save_review_settings(s, en, ar, branch, zone, cooldown, maps);
  update public.branches b set
    wallet_suggestion_enabled = save_review_settings_wallet.wallet_suggestion_enabled,
    wallet_suggestion_latitude = save_review_settings_wallet.wallet_suggestion_latitude,
    wallet_suggestion_longitude = save_review_settings_wallet.wallet_suggestion_longitude,
    wallet_suggestion_text_ar = trim(save_review_settings_wallet.wallet_suggestion_text_ar),
    wallet_suggestion_text_en = trim(save_review_settings_wallet.wallet_suggestion_text_en),
    wallet_suggestion_text_tr = trim(save_review_settings_wallet.wallet_suggestion_text_tr)
  where b.id = (
    select first_branch.id from public.branches first_branch
    where first_branch.shop_id=s
    order by first_branch.created_at,first_branch.id
    limit 1
  );
  if not found then raise exception 'branch_missing'; end if;
end
$$;

create function public.save_review_settings_wallet(
  s uuid,
  en text,
  ar text,
  branch text,
  zone text,
  cooldown integer,
  maps text,
  wallet_suggestion_enabled boolean,
  wallet_suggestion_latitude numeric,
  wallet_suggestion_longitude numeric,
  wallet_suggestion_text_ar text,
  wallet_suggestion_text_en text,
  wallet_suggestion_text_tr text
) returns void language sql security invoker set search_path=''
as $$
  select private.save_review_settings_wallet(
    s, en, ar, branch, zone, cooldown, maps, wallet_suggestion_enabled,
    wallet_suggestion_latitude, wallet_suggestion_longitude,
    wallet_suggestion_text_ar, wallet_suggestion_text_en, wallet_suggestion_text_tr
  )
$$;

create function private.touch_wallet_passes_for_branch_suggestion()
returns trigger language plpgsql security definer set search_path=''
as $$
begin
  if row(
    new.wallet_suggestion_enabled,
    new.wallet_suggestion_latitude,
    new.wallet_suggestion_longitude,
    new.wallet_suggestion_text_ar,
    new.wallet_suggestion_text_en,
    new.wallet_suggestion_text_tr
  ) is distinct from row(
    old.wallet_suggestion_enabled,
    old.wallet_suggestion_latitude,
    old.wallet_suggestion_longitude,
    old.wallet_suggestion_text_ar,
    old.wallet_suggestion_text_en,
    old.wallet_suggestion_text_tr
  ) then
    update public.wallet_passes w
    set update_tag=nextval('public.wallet_update_tags')
    from public.customers c
    where w.customer_id=c.id
      and c.shop_id=new.shop_id
      and (c.branch_id=new.id or c.branch_id is null);
  end if;
  return new;
end
$$;

create trigger wallet_passes_follow_branch_suggestion
after update of
  wallet_suggestion_enabled,
  wallet_suggestion_latitude,
  wallet_suggestion_longitude,
  wallet_suggestion_text_ar,
  wallet_suggestion_text_en,
  wallet_suggestion_text_tr
on public.branches
for each row execute function private.touch_wallet_passes_for_branch_suggestion();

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

revoke all on function private.valid_wallet_suggestion(boolean,numeric,numeric,text,text,text) from public,anon,authenticated;
revoke all on function private.setup_workspace_wallet(text,text,text,text,boolean,numeric,numeric,text,text,text),public.setup_workspace_wallet(text,text,text,text,boolean,numeric,numeric,text,text,text) from public,anon,authenticated;
revoke all on function private.save_review_settings_wallet(uuid,text,text,text,text,integer,text,boolean,numeric,numeric,text,text,text),public.save_review_settings_wallet(uuid,text,text,text,text,integer,text,boolean,numeric,numeric,text,text,text) from public,anon,authenticated;
revoke all on function private.touch_wallet_passes_for_branch_suggestion() from public,anon,authenticated;
revoke all on function public.wallet_card(text) from public,anon,authenticated;
grant execute on function private.setup_workspace_wallet(text,text,text,text,boolean,numeric,numeric,text,text,text),public.setup_workspace_wallet(text,text,text,text,boolean,numeric,numeric,text,text,text) to authenticated;
grant execute on function private.save_review_settings_wallet(uuid,text,text,text,text,integer,text,boolean,numeric,numeric,text,text,text),public.save_review_settings_wallet(uuid,text,text,text,text,integer,text,boolean,numeric,numeric,text,text,text) to authenticated;
grant execute on function public.wallet_card(text) to service_role;

commit;
