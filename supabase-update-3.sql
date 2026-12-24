-- Frissítés: választható szín a 3D modelleknél (üvegek, tubusok, befőttek, dobozok).
-- Futtasd le egyszer a Supabase SQL Editorban. Többször is lefuttatható, nem árt.
-- (Friss telepítésnél nem kell: már benne van a supabase.sql-ben.)
alter table public.items add column if not exists color text;
notify pgrst, 'reload schema';
