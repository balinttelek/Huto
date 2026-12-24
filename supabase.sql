-- Futtasd le egyszer a Supabase SQL Editorban.
create table if not exists public.items (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  zone text not null,
  owner text,
  added_by text,
  added_at bigint,
  exp text
);
create table if not exists public.members (
  id text primary key,
  name text not null,
  color text
);
alter table public.items enable row level security;
alter table public.members enable row level security;
create policy "huto items" on public.items for all to anon using (true) with check (true);
create policy "huto members" on public.members for all to anon using (true) with check (true);
alter publication supabase_realtime add table public.items, public.members;

-- Jogosultságok az anon szerepnek (az újabb Supabase projektek ezt már nem adják meg maguktól)
grant usage on schema public to anon;
grant select, insert, update, delete on public.items, public.members to anon;

-- Ismeretlen ételek naplója (amire még nincs 3D modell)
create table if not exists public.unknown_foods (
  id bigint generated always as identity primary key,
  name text not null,
  created_at timestamptz not null default now()
);
alter table public.unknown_foods enable row level security;
create policy "huto unknown insert" on public.unknown_foods for insert to anon with check (true);
create policy "huto unknown read" on public.unknown_foods for select to anon using (true);
grant select, insert on public.unknown_foods to anon;

-- 3D modell választás és napló (friss telepítéshez; meglévő adatbázisnál a supabase-update-2.sql kell)
alter table public.items add column if not exists model text;

create table if not exists public.removed_log (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  zone text,
  owner text,
  added_by text,
  added_at bigint,
  removed_by text,
  removed_at bigint not null,
  reason text
);
create index if not exists removed_log_removed_at_idx on public.removed_log (removed_at);
alter table public.removed_log enable row level security;
drop policy if exists "huto removed_log" on public.removed_log;
create policy "huto removed_log" on public.removed_log for all to anon using (true) with check (true);
grant select, insert, update, delete on public.removed_log to anon;
do $$ begin
  alter publication supabase_realtime add table public.removed_log;
exception when duplicate_object then null; end $$;
notify pgrst, 'reload schema';

-- Választható szín a 3D modelleknél (meglévő adatbázisnál a supabase-update-3.sql kell)
alter table public.items add column if not exists color text;
notify pgrst, 'reload schema';
