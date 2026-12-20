// Supabase réteg, ugyanazzal a kis felülettel, amit az app használ:
// collection(name).add / onSnapshot / prune, doc("tabla/id").set / update / delete
window.hutoDB = (async () => {
  const c = window.HUTO_CONFIG || {};
  if (!c.SUPABASE_URL || !c.SUPABASE_ANON_KEY || !window.supabase) return null;
  const sb = window.supabase.createClient(c.SUPABASE_URL, c.SUPABASE_ANON_KEY);
  // state.noModel: az items.model oszlop még nincs meg az adatbázisban (nem futott le a supabase-update-2.sql)
  const state = { noModel: false };
  const MAP = {
    items: { toRow: d => ({ name: d.name, zone: d.zone, owner: d.owner, added_by: d.addedBy, added_at: d.addedAt, exp: d.exp,
                            model: d.model === undefined ? undefined : (d.model || null) }),
             fromRow: r => ({ name: r.name, zone: r.zone, owner: r.owner, addedBy: r.added_by, addedAt: Number(r.added_at), exp: r.exp, model: r.model || null }) },
    members: { toRow: d => ({ name: d.name, color: d.color }), fromRow: r => ({ name: r.name, color: r.color }) },
    unknown: { toRow: d => ({ name: d.name }), fromRow: r => ({ name: r.name, at: r.created_at }) },
    removed_log: { ageCol: 'removed_at',
      toRow: d => ({ name: d.name, zone: d.zone, owner: d.owner, added_by: d.addedBy, added_at: d.addedAt, removed_by: d.removedBy, removed_at: d.removedAt, reason: d.reason }),
      fromRow: r => ({ name: r.name, zone: r.zone, owner: r.owner, addedBy: r.added_by, addedAt: Number(r.added_at), removedBy: r.removed_by, removedAt: Number(r.removed_at), reason: r.reason }) }
  };
  const partial = (t, d) => { const full = MAP[t].toRow(d), o = {}; for (const k in full) if (full[k] !== undefined) o[k] = full[k]; return o; };
  const fail = e => { const err = new Error(e.message || 'db'); err.code = e.code === '42501' ? 'permission_denied' : e.code; throw err; };
  const snap = (t, rows) => ({ docs: rows.map(r => ({ id: String(r.id), data: () => MAP[t].fromRow(r) })) });
  // Ha a model oszlop még nincs meg, a mentés a modell nélkül is menjen át (így a régi adatbázis sem törik el)
  const missingModel = e => !!e && /model/i.test(e.message || '') && /column|schema cache/i.test(e.message || '');
  const withoutModel = row => { const o = { ...row }; delete o.model; return o; };
  const tryModel = async (t, row, send) => {
    if (t !== 'items' || !('model' in row)) return send(row);
    if (state.noModel) { const rest = withoutModel(row); return Object.keys(rest).length ? send(rest) : { error: null }; }
    const r = await send(row);
    if (r.error && missingModel(r.error)) {
      state.noModel = true;
      const rest = withoutModel(row);
      return Object.keys(rest).length ? send(rest) : { error: null }; // csak a modell változott: nincs mit küldeni
    }
    return r;
  };
  const clean = (t, row) => { if (t === 'items' && row.model == null) delete row.model; return row; }; // új sorhoz a null modellt nem küldjük
  const collection = t => ({
    async add(d) {
      if (t === 'unknown') { const { error } = await sb.from('unknown_foods').insert(MAP[t].toRow(d)); if (error) fail(error); return {}; }
      const row = clean(t, MAP[t].toRow(d));
      const { data, error } = await tryModel(t, row, r => sb.from(t).insert(r).select('id').single());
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
      async set(d) { const { error } = await tryModel(t, { id, ...clean(t, MAP[t].toRow(d)) }, r => sb.from(t).upsert(r)); if (error) fail(error); },
      async update(d) { const { error } = await tryModel(t, partial(t, d), r => sb.from(t).update(r).eq('id', id)); if (error) fail(error); },
      async delete() { const { error } = await sb.from(t).delete().eq('id', id); if (error) fail(error); }
    };
  };
  return { collection, doc, state };
})();
