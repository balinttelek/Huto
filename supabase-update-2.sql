-- Frissítés a meglévő adatbázishoz: 3D modell választás + napló.
-- Futtasd le egyszer a Supabase SQL Editorban. Többször is lefuttatható, nem árt.
-- (Friss telepítésnél nem kell: ezek már benne vannak a supabase.sql-ben.)

-- 1) Kézzel választott 3D modell (null = automatikus, a név alapján)
alter table public.items add column if not exists model text;

-- 2) Napló: a kivett dolgok (elfogyott / kidobtuk). A bent lévőket az items tábla adja.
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

-- A Supabase API azonnal lássa az új oszlopot és táblát
notify pgrst, 'reload schema';
