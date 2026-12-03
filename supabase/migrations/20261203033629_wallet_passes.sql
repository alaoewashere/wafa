begin;
create sequence public.wallet_update_tags;
revoke all on sequence public.wallet_update_tags from public,anon,authenticated;
create table public.wallet_passes (
  customer_id uuid primary key references public.customers(id) on delete cascade,
  serial text not null unique default gen_random_uuid()::text,
  auth_token text not null default encode(gen_random_bytes(32), 'hex'),
  update_tag bigint not null default nextval('public.wallet_update_tags'),
  created_at timestamptz not null default now(),
  check (length(auth_token) = 64)
);
create table public.wallet_devices (
  device_id text primary key,
  push_token text not null,
  created_at timestamptz not null default now(),
  check (length(device_id) between 16 and 256),
  check (length(push_token) between 16 and 512)
);
create table public.wallet_registrations (
  customer_id uuid not null references public.wallet_passes(customer_id) on delete cascade,
  device_id text not null references public.wallet_devices(device_id) on delete cascade,
  primary key(customer_id,device_id)
);
create index wallet_registrations_device on public.wallet_registrations(device_id);
alter table public.wallet_passes enable row level security;
alter table public.wallet_devices enable row level security;
alter table public.wallet_registrations enable row level security;
revoke all on public.wallet_passes,public.wallet_devices,public.wallet_registrations from public,anon,authenticated;
grant select,insert,update,delete on public.wallet_passes,public.wallet_devices,public.wallet_registrations to service_role;
grant usage,select on sequence public.wallet_update_tags to service_role;
create function private.create_wallet_pass() returns trigger language plpgsql security definer set search_path='' as $$
begin
  insert into public.wallet_passes(customer_id) values(new.id);
  return new;
end$$;
create trigger create_wallet_pass after insert on public.customers for each row execute function private.create_wallet_pass();
create function private.touch_wallet_pass() returns trigger language plpgsql security definer set search_path='' as $$
begin
  update public.wallet_passes set update_tag=nextval('public.wallet_update_tags') where customer_id=new.id;
  return new;
end$$;
create trigger touch_wallet_pass after update of stamps on public.customers for each row execute function private.touch_wallet_pass();
insert into public.wallet_passes(customer_id)
select id from public.customers on conflict(customer_id) do nothing;
create or replace function private.read_card(token text) returns jsonb language sql stable security definer set search_path='' as $$
select jsonb_build_object('name',c.name,'stamps',c.stamps,'shop_name',s.name_ar,
  'stamp_token',t.stamp_token,'wallet_serial',w.serial)
from private.customer_tokens t
join public.customers c on c.id=t.customer_id
join public.shops s on s.id=c.shop_id
join public.wallet_passes w on w.customer_id=c.id
where t.card_hash=private.hash(token)$$;
create function public.wallet_card(serial text) returns jsonb language sql stable security definer set search_path='' as $$
select jsonb_build_object('serial',w.serial,'auth_token',w.auth_token,'customer_id',c.id,
  'name',c.name,'stamps',c.stamps,'version',c.version,'shop_name',s.name_ar,'stamp_token',t.stamp_token)
from public.wallet_passes w join public.customers c on c.id=w.customer_id
join public.shops s on s.id=c.shop_id join private.customer_tokens t on t.customer_id=c.id
where w.serial=wallet_card.serial$$;
revoke all on function public.wallet_card(text) from public,anon,authenticated;
grant execute on function public.wallet_card(text) to service_role;
revoke all on function private.create_wallet_pass() from public,anon,authenticated;
revoke all on function private.touch_wallet_pass() from public,anon,authenticated;
commit;
