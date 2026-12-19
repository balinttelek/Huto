// Supabase réteg, ugyanazzal a kis felülettel, amit az app használ:
// collection(name).add / onSnapshot, doc("tabla/id").set / update / delete
window.hutoDB = (async () => {
  const c = window.HUTO_CONFIG || {};
  if (!c.SUPABASE_URL || !c.SUPABASE_ANON_KEY || !window.supabase) return null;
  const sb = window.supabase.createClient(c.SUPABASE_URL, c.SUPABASE_ANON_KEY);
  const MAP = {
    items: { toRow: d => ({ name: d.name, zone: d.zone, owner: d.owner, added_by: d.addedBy, added_at: d.addedAt, exp: d.exp }),
             fromRow: r => ({ name: r.name, zone: r.zone, owner: r.owner, addedBy: r.added_by, addedAt: Number(r.added_at), exp: r.exp }) },
    members: { toRow: d => ({ name: d.name, color: d.color }), fromRow: r => ({ name: r.name, color: r.color }) },
    unknown: { toRow: d => ({ name: d.name }), fromRow: r => ({ name: r.name, at: r.created_at }) }
  };
  const partial = (t, d) => { const full = MAP[t].toRow(d), o = {}; for (const k in full) if (full[k] !== undefined) o[k] = full[k]; return o; };
  const fail = e => { const err = new Error(e.message || 'db'); err.code = e.code === '42501' ? 'permission_denied' : e.code; throw err; };
  const snap = (t, rows) => ({ docs: rows.map(r => ({ id: String(r.id), data: () => MAP[t].fromRow(r) })) });
  const collection = t => ({
    async add(d) { if (t === 'unknown') { const { error } = await sb.from('unknown_foods').insert(MAP[t].toRow(d)); if (error) fail(error); return {}; }
      const { data, error } = await sb.from(t).insert(MAP[t].toRow(d)).select('id').single(); if (error) fail(error); return { id: data.id }; },
    onSnapshot(next, onErr) {
      let alive = true, timer;
      const load = async () => {
        const { data, error } = await sb.from(t).select('*');
        if (!alive) return;
        if (error) { onErr && onErr({ code: error.code === '42501' ? 'permission_denied' : 'unavailable', message: error.message }); return; }
        next(snap(t, data));
      };
      const soon = () => { clearTimeout(timer); timer = setTimeout(load, 120); };
      const ch = sb.channel('huto-' + t).on('postgres_changes', { event: '*', schema: 'public', table: t }, soon).subscribe();
      const vis = () => { if (document.visibilityState === 'visible') load(); };
      document.addEventListener('visibilitychange', vis);
      addEventListener('online', load);
      load();
      return () => { alive = false; sb.removeChannel(ch); document.removeEventListener('visibilitychange', vis); removeEventListener('online', load); };
    }
  });
  const doc = path => {
    const [t, id] = path.split('/');
    return {
      async set(d) { const { error } = await sb.from(t).upsert({ id, ...MAP[t].toRow(d) }); if (error) fail(error); },
      async update(d) { const { error } = await sb.from(t).update(partial(t, d)).eq('id', id); if (error) fail(error); },
      async delete() { const { error } = await sb.from(t).delete().eq('id', id); if (error) fail(error); }
    };
  };
  return { collection, doc };
})();
