# Hűtő

Közös hűtő a lakótársakkal: 3D-ben látszik, mi van a polcokon, az ajtórekeszekben és a zöldséges fiókban, kié és mikor jár le.

## Beállítás

1. **Supabase:** a projekt SQL Editorában futtasd le a `supabase.sql` fájlt (egyszer).
2. **config.js:** írd be a projekt URL-jét és az `anon public` kulcsát (Project Settings > API).
3. **GitHub Pages:** Settings > Pages > Deploy from a branch > `main` / root.
4. **iPhone:** nyisd meg Safariban a Pages linket, Megosztás > Hozzáadás a főképernyőhöz.

## Fájlok

- `index.html`: az app (Three.js jelenet, lapok, lista nézet)
- `store.js`: Supabase réteg, élő frissítéssel
- `sw.js`, `manifest.webmanifest`, `icons/`: telepíthető, offline is megnyíló webapp

Megjegyzés: az anon kulcs és a nyitott szabályok miatt bárki írhat a hűtőbe, aki ismeri a linket és a kulcsot.
