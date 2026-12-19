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
