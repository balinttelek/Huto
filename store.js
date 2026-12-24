// Supabase réteg, ugyanazzal a kis felülettel, amit az app használ:
// collection(name).add / onSnapshot / prune, doc("tabla/id").set / update / delete
window.hutoDB = (async () => {
  const c = window.HUTO_CONFIG || {};
  if (!c.SUPABASE_URL || !c.SUPABASE_ANON_KEY || !window.supabase) return null;
  const sb = window.supabase.createClient(c.SUPABASE_URL, c.SUPABASE_ANON_KEY);
  // state.noModel / noColor: az items.model / items.color oszlop még nincs meg az adatbázisban (nem futott le a supabase-update-2 / -3.sql)
  const state = { noModel: false, noColor: false };
  const MAP = {
    items: { toRow: d => ({ name: d.name, zone: d.zone, owner: d.owner, added_by: d.addedBy, added_at: d.addedAt, exp: d.exp,
                            model: d.model === undefined ? undefined : (d.model || null),
                            color: d.color === undefined ? undefined : (d.color || null) }),
             fromRow: r => ({ name: r.name, zone: r.zone, owner: r.owner, addedBy: r.added_by, addedAt: Number(r.added_at), exp: r.exp, model: r.model || null, color: r.color || null }) },
    members: { toRow: d => ({ name: d.name, color: d.color }), fromRow: r => ({ name: r.name, color: r.color }) },
    unknown: { toRow: d => ({ name: d.name }), fromRow: r => ({ name: r.name, at: r.created_at }) },
    removed_log: { ageCol: 'removed_at',
      toRow: d => ({ name: d.name, zone: d.zone, owner: d.owner, added_by: d.addedBy, added_at: d.addedAt, removed_by: d.removedBy, removed_at: d.removedAt, reason: d.reason }),
      fromRow: r => ({ name: r.name, zone: r.zone, owner: r.owner, addedBy: r.added_by, addedAt: Number(r.added_at), removedBy: r.removed_by, removedAt: Number(r.removed_at), reason: r.reason }) }
  };
  const partial = (t, d) => { const full = MAP[t].toRow(d), o = {}; for (const k in full) if (full[k] !== undefined) o[k] = full[k]; return o; };
  const fail = e => { const err = new Error(e.message || 'db'); err.code = e.code === '42501' ? 'permission_denied' : e.code; throw err; };
  const snap = (t, rows) => ({ docs: rows.map(r => ({ id: String(r.id), data: () => MAP[t].fromRow(r) })) });
  // Ha a model vagy color oszlop még nincs meg, a mentés nélkülük is menjen át (így a régi adatbázis sem törik el)
  const OPT = ['model', 'color'];
  const missingCol = e => { const m = (e && e.message) || ''; if (!/column|schema cache/i.test(m)) return null; return OPT.find(k => new RegExp('\\b' + k + '\\b', 'i').test(m)) || null; };
  const stripOpt = row => { const o = { ...row }; if (state.noModel) delete o.model; if (state.noColor) delete o.color; return o; };
  const tryOpt = async (t, row, send) => {
    if (t !== 'items') return send(row);
    for (let i = 0; i < 3; i++) {
      const cur = stripOpt(row);
      if (!Object.keys(cur).length) return { error: null }; // csak egy hiányzó oszlop változott: nincs mit küldeni
      const r = await send(cur);
      const col = r.error && missingCol(r.error);
      if (!col) return r;
      if (col === 'model') state.noModel = true; else state.noColor = true;
    }
    return { error: null };
  };
  const clean = (t, row) => { if (t === 'items') { if (row.model == null) delete row.model; if (row.color == null) delete row.color; } return row; }; // új sorhoz a null értékeket nem küldjük
  const collection = t => ({
    async add(d) {
      if (t === 'unknown') { const { error } = await sb.from('unknown_foods').insert(MAP[t].toRow(d)); if (error) fail(error); return {}; }
      const row = clean(t, MAP[t].toRow(d));
      const { data, error } = await tryOpt(t, row, r => sb.from(t).insert(r).select('id').single());
      if (error) fail(error); return { id: data.id };
    },
    async prune(ts) { // a naplóból törli a ts-nél régebbi sorokat
      const { error } = await sb.from(t).delete().lt(MAP[t].ageCol, ts); if (error) fail(error);
    },
    onSnapshot(next, onErr) {
      // Csak az első sikeres betöltés után iratkozunk fel az élő frissítésre. Így egy még nem létező tábla
      // (pl. a napló, amíg nem futott le az SQL) nem okoz folyamatos újracsatlakozást.
      let alive = true, timer, ch = null;
      const subscribe = () => { if (!ch && alive) ch = sb.channel('huto-' + t).on('postgres_changes', { event: '*', schema: 'public', table: t }, soon).subscribe(); };
      const load = async () => {
        const { data, error } = await sb.from(t).select('*');
        if (!alive) return;
        if (error) { onErr && onErr({ code: error.code === '42501' ? 'permission_denied' : 'unavailable', message: error.message }); return; }
        subscribe();
        next(snap(t, data));
      };
      const soon = () => { clearTimeout(timer); timer = setTimeout(load, 120); };
      const vis = () => { if (document.visibilityState === 'visible') load(); };
      document.addEventListener('visibilitychange', vis);
      addEventListener('online', load);
      load();
      return () => { alive = false; if (ch) sb.removeChannel(ch); document.removeEventListener('visibilitychange', vis); removeEventListener('online', load); };
    }
  });
  const doc = path => {
    const [t, id] = path.split('/');
    return {
      async set(d) { const { error } = await tryOpt(t, { id, ...clean(t, MAP[t].toRow(d)) }, r => sb.from(t).upsert(r)); if (error) fail(error); },
      async update(d) { const { error } = await tryOpt(t, partial(t, d), r => sb.from(t).update(r).eq('id', id)); if (error) fail(error); },
      async delete() { const { error } = await sb.from(t).delete().eq('id', id); if (error) fail(error); }
    };
  };
  return { collection, doc, state };
})();
