# Hűtő

Közös hűtő a lakótársakkal: 3D-ben látszik, mi van a polcokon, az ajtórekeszekben és a zöldséges fiókban, kié és mikor jár le.

## Beállítás

1. **Supabase:** a projekt SQL Editorában futtasd le a `supabase.sql` fájlt (egyszer).
2. **config.js:** írd be a projekt URL-jét és az `anon public` kulcsát (Project Settings > API).
3. **GitHub Pages:** Settings > Pages > Deploy from a branch > `main` / root.
4. **iPhone:** nyisd meg Safariban a Pages linket, Megosztás > Hozzáadás a főképernyőhöz.

## Frissítés meglévő adatbázisnál

A 3D modell választáshoz és a naplóhoz egyszer le kell futtatni a `supabase-update-2.sql`, a színválasztáshoz a `supabase-update-3.sql` fájlt a Supabase SQL Editorában (többször is lefuttatható). Amíg ez nem történt meg, a hűtő a régi módon működik, de a kézi modell és a napló nem mentődik. Friss telepítésnél a `supabase.sql` már mindent tartalmaz.

## Funkciók

- **Szerkesztés:** a tétel lapján a név melletti ceruza részletes szerkesztőt nyit (név, 3D modell, kié, hol van, lejárat). Bárki szerkesztheti bárkiét.
- **Kié:** berakáskor bármelyik lakótárs vagy a Közös kiválasztható tulajdonosnak.
- **3D modell:** alapból Automatikus (a név alapján), de rákattintva kézzel is választható a 57 modellből.
- **Szín:** az üvegeknél, dobozoknál, tubusoknál, befőtteknél és a tejes dobozoknál a szín is választható. Alapból Auto: a névből találja ki (kóla fekete, Sprite zöld, Fanta narancs, eper rózsaszín...), de a palettából vagy egyéni színnel kézzel is megadható.
- **Napló:** a lista nézetben a Lista / Napló váltóval érhető el. A betett dolgok addig látszanak, amíg bent vannak, a kivettek (elfogyott / kidobtuk) 14 nap után törlődnek.

## Fájlok

- `index.html`: az app (Three.js jelenet, lapok, lista nézet)
- `store.js`: Supabase réteg, élő frissítéssel
- `supabase.sql`, `supabase-update-2.sql`, `supabase-update-3.sql`: adatbázis séma, illetve a meglévő adatbázis frissítése
- `sw.js`, `manifest.webmanifest`, `icons/`: telepíthető, offline is megnyíló webapp

Megjegyzés: az anon kulcs és a nyitott szabályok miatt bárki írhat a hűtőbe, aki ismeri a linket és a kulcsot.
