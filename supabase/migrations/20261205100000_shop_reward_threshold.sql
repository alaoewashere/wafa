begin;

-- Keep the current five-visit program as the default, but store each shop's
-- reward rule so cards and loyalty actions can read the same source of truth.
alter table public.shops
  add column reward_stamps integer not null default 5
  check (reward_stamps between 1 and 10);

-- The transaction-safe loyalty RPC enforces each shop's threshold. The old
-- table check was global and could not represent per-shop reward rules.
alter table public.customers drop constraint if exists customers_stamps_check;
alter table public.customers
  add constraint customers_stamps_nonnegative check (stamps >= 0);

create or replace function private.read_card(token text)
returns jsonb language sql stable security definer set search_path=''
as $$
  select jsonb_build_object(
    'name', c.name,
    'stamps', c.stamps,
    'shop_name', s.name_ar,
    'stamp_token', t.stamp_token,
    'wallet_serial', w.serial,
    'reward_stamps', s.reward_stamps
  )
  from private.customer_tokens t
  join public.customers c on c.id=t.customer_id
  join public.shops s on s.id=c.shop_id
  join public.wallet_passes w on w.customer_id=c.id
  where t.card_hash=private.hash(token)
$$;

create or replace function private.loyalty_action(
  c uuid,
  action text,
  request uuid,
  expected_version integer,
  reason text default null
) returns jsonb language plpgsql security definer set search_path=''
as $$
declare
  customer public.customers;
  shop public.shops;
  last_event public.stamp_events;
  previous public.stamp_events;
  n timestamptz := clock_timestamp();
  next_stamps integer;
  next_time timestamptz;
  ref uuid;
begin
  perform private.verified();
  select * into customer from public.customers where id=c for update;
  if customer.id is null or not private.member(customer.shop_id) then
    raise exception 'unauthorized';
  end if;

  select * into previous
  from public.stamp_events
  where shop_id=customer.shop_id and request_id=request;
  if previous.id is not null then
    if previous.customer_id<>c or previous.kind<>action then
      raise exception 'request_conflict';
    end if;
    return jsonb_build_object(
      'stamps',customer.stamps,
      'version',customer.version,
      'replayed',true
    );
  end if;
  if customer.version<>expected_version then raise exception 'stale_version'; end if;

  select * into shop from public.shops where id=customer.shop_id;
  select * into last_event
  from public.stamp_events
  where customer_id=c
  order by created_at desc,id desc
  limit 1;

  next_stamps := customer.stamps;
  next_time := customer.last_stamp_at;
  if action in ('stamp','override') then
    if customer.stamps>=shop.reward_stamps then raise exception 'reward_ready'; end if;
    if action='stamp' and customer.last_stamp_at is not null
      and n<customer.last_stamp_at+make_interval(mins=>shop.cooldown_minutes) then
      raise exception 'cooldown';
    end if;
    if action='override' and length(trim(coalesce(reason,'')))<3 then
      raise exception 'override_reason_required';
    end if;
    next_stamps := customer.stamps+1;
    next_time := n;
  elsif action='redeem' then
    if customer.stamps<shop.reward_stamps then raise exception 'not_ready'; end if;
    next_stamps := 0;
    next_time := null;
  elsif action='undo' then
    if last_event.id is null or last_event.kind not in ('stamp','override')
      or n>last_event.created_at+interval '60 seconds' then
      raise exception 'undo_expired';
    end if;
    next_stamps := last_event.previous_stamps;
    next_time := last_event.previous_stamp_at;
    ref := last_event.id;
  else
    raise exception 'invalid_action';
  end if;

  insert into public.stamp_events(
    shop_id,customer_id,actor_id,kind,reason,request_id,
    previous_stamps,previous_stamp_at,reference_id,created_at
  ) values (
    customer.shop_id,c,auth.uid(),action,left(reason,500),request,
    customer.stamps,customer.last_stamp_at,ref,n
  );
  update public.customers
  set stamps=next_stamps,last_stamp_at=next_time,version=version+1
  where id=c;
  return jsonb_build_object(
    'stamps',next_stamps,
    'version',customer.version+1,
    'replayed',false
  );
end
$$;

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
    'reward_stamps',s.reward_stamps
  )
  from public.wallet_passes w
  join public.customers c on c.id=w.customer_id
  join public.shops s on s.id=c.shop_id
  join private.customer_tokens t on t.customer_id=c.id
  where w.serial=wallet_card.serial
$$;

commit;
