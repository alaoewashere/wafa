-- Only for this initial SQL-editor bootstrap AFTER both migrations succeeded.
-- Equivalent version bookkeeping to `supabase migration repair --status applied`.
-- Do not run this in a fresh database in place of applying the migrations.
begin;
create schema if not exists supabase_migrations;
create table if not exists supabase_migrations.schema_migrations(version text primary key, statements text[], name text);
alter table supabase_migrations.schema_migrations enable row level security;
revoke all on supabase_migrations.schema_migrations from anon,authenticated;
insert into supabase_migrations.schema_migrations(version,name) values
('20261203021210','wafa_core'),('20261203022823','harden_platform_trigger')
on conflict(version) do nothing;
commit;
select version,name from supabase_migrations.schema_migrations order by version;
