-- Visits are distinct from joins and card views. All writes require verified staff.
create table public.customer_visits (
 id uuid primary key default gen_random_uuid(),
 shop_id uuid not null references public.shops(id),
 customer_id uuid not null,
 visit_day date not null,
 source text not null check(source in ('scan','manual','stamp')),
 actor_id uuid references auth.users(id),
 created_at timestamptz not null default clock_timestamp(),
 stamp_request uuid not null default gen_random_uuid() unique,
 stamped_event uuid references public.stamp_events(id),
 unique(customer_id,visit_day),
 foreign key(shop_id,customer_id) references public.customers(shop_id,id)
);
create index customer_visits_shop_day on public.customer_visits(shop_id,visit_day);
alter table public.customer_visits enable row level security;
create policy member_read on public.customer_visits for select to authenticated using(private.member(shop_id));
revoke all on public.customer_visits from anon,authenticated;
grant select on public.customer_visits to authenticated;

create function private.record_visit(c uuid,d date,scan_token text default null) returns void language plpgsql security definer set search_path='' as $$
declare customer public.customers; zone text; today date;
begin
 perform private.verified();
 select * into customer from public.customers where id=c for update;
 if customer.id is null or not private.member(customer.shop_id) then raise exception 'unauthorized'; end if;
 select timezone into zone from public.shops where id=customer.shop_id;
 today := (clock_timestamp() at time zone zone)::date;
 if d is null or d>today or d<(customer.created_at at time zone zone)::date then raise exception 'invalid_day'; end if;
 if scan_token is not null then
   if d<>today or (private.scan_customer(scan_token)->>'id')::uuid is distinct from c then raise exception 'unauthorized'; end if;
 elsif not private.member(customer.shop_id,true) then raise exception 'unauthorized'; end if;
 insert into public.customer_visits(shop_id,customer_id,visit_day,source,actor_id)
 values(customer.shop_id,c,d,case when scan_token is null then 'manual' else 'scan' end,auth.uid())
 on conflict(customer_id,visit_day) do nothing;
end $$;
create function public.record_visit(c uuid,d date,scan_token text default null) returns void language sql security invoker set search_path='' as $$select private.record_visit(c,d,scan_token)$$;

-- Every successful stamp records attendance, including ordinary single-customer stamps.
create function private.record_stamped_visit() returns trigger language plpgsql security definer set search_path='' as $$
declare d date;
begin
 if new.kind not in ('stamp','override') then return new; end if;
 select visit_day into d from public.customer_visits where stamp_request=new.request_id and customer_id=new.customer_id;
 if d is null then select (new.created_at at time zone timezone)::date into d from public.shops where id=new.shop_id; end if;
 insert into public.customer_visits(shop_id,customer_id,visit_day,source,actor_id,stamped_event)
 values(new.shop_id,new.customer_id,d,'stamp',new.actor_id,new.id)
 on conflict(customer_id,visit_day) do update set stamped_event=coalesce(customer_visits.stamped_event,excluded.stamped_event);
 return new;
end $$;
create trigger record_stamped_visit after insert on public.stamp_events for each row execute function private.record_stamped_visit();
-- Historical stamps prove attendance; historical QR-only visits cannot be reconstructed.
insert into public.customer_visits(shop_id,customer_id,visit_day,source,actor_id,created_at,stamped_event)
select distinct on(e.customer_id,(e.created_at at time zone s.timezone)::date)
e.shop_id,e.customer_id,(e.created_at at time zone s.timezone)::date,'stamp',e.actor_id,e.created_at,e.id
from public.stamp_events e join public.shops s on s.id=e.shop_id where e.kind in ('stamp','override')
order by e.customer_id,(e.created_at at time zone s.timezone)::date,e.created_at;

create function private.stamp_visit_day(s uuid,d date) returns jsonb language plpgsql security definer set search_path='' as $$
declare v public.customer_visits; c public.customers; changed jsonb:='[]'; skipped integer:=0; zone text;
begin
 perform private.verified();
 if not private.member(s,true) then raise exception 'unauthorized'; end if;
 select timezone into zone from public.shops where id=s;
 if d is null or d>(clock_timestamp() at time zone zone)::date then raise exception 'invalid_day'; end if;
 -- Customer locks use the same order and locking protocol as ordinary loyalty actions.
 for v in select * from public.customer_visits where shop_id=s and visit_day=d order by customer_id loop
   select * into c from public.customers where id=v.customer_id for update;
   select * into v from public.customer_visits where id=v.id;
   if v.stamped_event is not null or exists(select 1 from public.stamp_events e where e.customer_id=c.id and e.kind in ('stamp','override') and (e.created_at at time zone zone)::date=d) then
     skipped:=skipped+1; continue;
   end if;
   begin
     perform private.loyalty_action(c.id,'stamp',v.stamp_request,c.version,null);
     changed:=changed || jsonb_build_array(c.id);
   exception when raise_exception then
     if sqlerrm in ('cooldown','reward_ready') then skipped:=skipped+1; else raise; end if;
   end;
 end loop;
 return jsonb_build_object('customers',changed,'stamped',jsonb_array_length(changed),'skipped',skipped);
end $$;
create function public.stamp_visit_day(s uuid,d date) returns jsonb language sql security invoker set search_path='' as $$select private.stamp_visit_day(s,d)$$;
revoke all on function private.record_visit(uuid,date,text),public.record_visit(uuid,date,text),private.record_stamped_visit(),private.stamp_visit_day(uuid,date),public.stamp_visit_day(uuid,date) from public,anon,authenticated;
grant execute on function private.record_visit(uuid,date,text),public.record_visit(uuid,date,text),private.stamp_visit_day(uuid,date),public.stamp_visit_day(uuid,date) to authenticated;
