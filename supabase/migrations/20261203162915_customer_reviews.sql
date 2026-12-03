alter table public.shops add column google_maps_url text;
create function private.valid_google_maps_url(u text) returns boolean language sql immutable set search_path='' as $$
select u is null or (length(u)<=2048 and u ~ '^https://(maps[.]app[.]goo[.]gl/[^[:space:]]+|goo[.]gl/maps/[^[:space:]]+|(www[.])?google[.]com/maps([/?][^[:space:]]*)?|maps[.]google[.]com/[^[:space:]]*|search[.]google[.]com/local/writereview[?][^[:space:]]+|g[.]page/[^[:space:]]+)$')$$;
alter table public.shops add constraint valid_google_maps_url check(private.valid_google_maps_url(google_maps_url));
create function private.save_review_settings(s uuid,en text,ar text,branch text,zone text,cooldown integer,maps text) returns void language plpgsql security definer set search_path='' as $$begin
perform private.save_settings(s,en,ar,branch,zone,cooldown);
if not private.valid_google_maps_url(nullif(trim(maps),'')) then raise exception 'invalid_maps_url';end if;
update public.shops set google_maps_url=nullif(trim(maps),'') where id=s;
end$$;
create function public.save_review_settings(s uuid,en text,ar text,branch text,zone text,cooldown integer,maps text) returns void language sql security invoker set search_path='' as $$select private.save_review_settings(s,en,ar,branch,zone,cooldown,maps)$$;
create table public.customer_reviews(
 customer_id uuid primary key, shop_id uuid not null references public.shops(id),
 rating integer not null check(rating between 1 and 5),
 tags text[] not null default '{}', comment text not null default '' check(length(comment)<=600),
 locale text not null check(locale in ('ar','en','tr')), created_at timestamptz not null default clock_timestamp(),
 foreign key(shop_id,customer_id) references public.customers(shop_id,id),
 check(cardinality(tags)<=5 and tags <@ array['easy','helpful','fast','confusing','problem']::text[])
);
create table public.google_map_opens(
 customer_id uuid primary key,shop_id uuid not null references public.shops(id),created_at timestamptz not null default clock_timestamp(),
 foreign key(shop_id,customer_id) references public.customers(shop_id,id)
);
create index customer_reviews_shop_date on public.customer_reviews(shop_id,created_at);
create index google_map_opens_shop_date on public.google_map_opens(shop_id,created_at);
alter table public.customer_reviews enable row level security;
alter table public.google_map_opens enable row level security;
revoke all on public.customer_reviews,public.google_map_opens from public,anon,authenticated;
grant select on public.customer_reviews,public.google_map_opens to authenticated;
create policy member_read on public.customer_reviews for select to authenticated using(private.member(shop_id));
create policy member_read on public.google_map_opens for select to authenticated using(private.member(shop_id));
create function private.customer_review_context(token text) returns jsonb language sql stable security definer set search_path='' as $$
select jsonb_build_object('shop_name_en',s.name_en,'google_maps_url',s.google_maps_url,'reviewed',exists(select 1 from public.customer_reviews r where r.customer_id=c.id))
from private.customer_tokens t join public.customers c on c.id=t.customer_id join public.shops s on s.id=c.shop_id where t.card_hash=private.hash(token)$$;
create function public.customer_review_context(token text) returns jsonb language sql security invoker set search_path='' as $$select private.customer_review_context(token)$$;
create function private.submit_customer_review(token text,rating integer,tags text[],comment text,locale text) returns void language plpgsql security definer set search_path='' as $$declare c public.customers;begin
select customers.* into c from public.customers customers join private.customer_tokens t on t.customer_id=customers.id where t.card_hash=private.hash(token);
if c.id is null then raise exception 'invalid_card';end if;
if rating is null or rating not between 1 and 5 or locale is null or locale not in ('ar','en','tr') or tags is null or cardinality(tags)>5 or not(tags <@ array['easy','helpful','fast','confusing','problem']::text[]) or comment is null or length(comment)>600 then raise exception 'invalid_review';end if;
insert into public.customer_reviews(customer_id,shop_id,rating,tags,comment,locale) values(c.id,c.shop_id,rating,tags,trim(comment),locale) on conflict(customer_id) do nothing;
end$$;
create function public.submit_customer_review(token text,rating integer,tags text[],comment text,locale text) returns void language sql security invoker set search_path='' as $$select private.submit_customer_review(token,rating,tags,comment,locale)$$;
create function private.open_customer_maps(token text) returns text language plpgsql security definer set search_path='' as $$declare c public.customers;url text;begin
select customers.* into c from public.customers customers join private.customer_tokens t on t.customer_id=customers.id where t.card_hash=private.hash(token);
if c.id is null then raise exception 'invalid_card';end if;
select google_maps_url into url from public.shops where id=c.shop_id;
if url is null then raise exception 'maps_not_configured';end if;
insert into public.google_map_opens(customer_id,shop_id) values(c.id,c.shop_id) on conflict(customer_id) do nothing;
return url;
end$$;
create function public.open_customer_maps(token text) returns text language sql security invoker set search_path='' as $$select private.open_customer_maps(token)$$;
create function private.review_analytics(s uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$begin
perform private.verified();if not private.member(s) then raise exception 'unauthorized';end if;
return jsonb_build_object(
 'rating',(select round(avg(rating),1) from public.customer_reviews where shop_id=s),
 'reviews',(select count(*) from public.customer_reviews where shop_id=s),
 'maps',(select count(*) from public.google_map_opens where shop_id=s),
 'wallet',(select count(distinct r.customer_id) from public.wallet_registrations r join public.customers c on c.id=r.customer_id where c.shop_id=s),
 'recent',coalesce((select jsonb_agg(row_to_json(r)) from (select rating,tags,comment,created_at from public.customer_reviews where shop_id=s order by created_at desc limit 10) r),'[]'::jsonb));
end$$;
create function public.review_analytics(s uuid) returns jsonb language sql security invoker set search_path='' as $$select private.review_analytics(s)$$;
revoke all on function private.valid_google_maps_url(text),private.save_review_settings(uuid,text,text,text,text,integer,text),public.save_review_settings(uuid,text,text,text,text,integer,text),private.customer_review_context(text),public.customer_review_context(text),private.submit_customer_review(text,integer,text[],text,text),public.submit_customer_review(text,integer,text[],text,text),private.open_customer_maps(text),public.open_customer_maps(text),private.review_analytics(uuid),public.review_analytics(uuid) from public,anon,authenticated;
grant execute on function private.save_review_settings(uuid,text,text,text,text,integer,text),public.save_review_settings(uuid,text,text,text,text,integer,text),private.review_analytics(uuid),public.review_analytics(uuid) to authenticated;
grant execute on function private.customer_review_context(text),public.customer_review_context(text),private.submit_customer_review(text,integer,text[],text,text),public.submit_customer_review(text,integer,text[],text,text),private.open_customer_maps(text),public.open_customer_maps(text) to anon,authenticated;
