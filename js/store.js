/* Wasaplit · guardado local, links para compartir y sincronización opcional */
(function () {
  'use strict';
  const KEY = 'wasaplit.v1', API = (window.WASAPLIT && window.WASAPLIT.API) || '';
  let db = { groups: {}, me: {} }, listener = () => {}, okDisco = true;
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (raw) { for (const g of Object.values(raw.groups || {})) { const c = Core.clean(g); if (c) db.groups[c.id] = c; } db.me = raw.me || {}; }
  } catch (e) { okDisco = false; }

  function persist() { try { localStorage.setItem(KEY, JSON.stringify(db)); okDisco = true; } catch (e) { okDisco = false; } }
  function save(g) { db.groups[g.id] = g; persist(); if (API && !local(g.id)) push(g.id); }
  function remove(id) { delete db.groups[id]; delete db.me[id]; persist(); }
  function setMe(id, m) { db.me[id] = m; persist(); }

  /* --- Planilla (Apps Script) --- */
  const timers = {}; let status = API ? 'ok' : 'local';
  const setStatus = s => { if (s !== status) { status = s; listener(); } };
  async function pedir(body) {
    // text/plain evita el preflight que Apps Script no responde
    const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) });
    const j = await r.json(); if (!j.ok) throw new Error(j.error || 'Error'); return j;
  }
  async function call(body) { const j = await pedir(body); return j.group ? Core.clean(j.group) : null; }
  /* Todos los grupos de la planilla */
  async function list() {
    const s = (x, n) => String(x == null ? '' : x).slice(0, n);
    return ((await pedir({ action: 'list' })).groups || []).filter(g => g && Core.ID.test(g.id)).map(g => ({ id: g.id, name: s(g.name, 60), people: (Array.isArray(g.people) ? g.people : []).map(p => s(p, 40)) }));
  }
  const local = id => id.startsWith('ejemplo'); // el ejemplo nunca sale de este navegador
  function push(id) { clearTimeout(timers[id]); timers[id] = setTimeout(() => sync(id), 600); }
  async function sync(id) {
    if (!API || local(id) || !db.groups[id]) return;
    try {
      const remote = await call({ action: 'sync', group: db.groups[id] });
      if (remote && remote.id === id && db.groups[id]) {
        const antes = JSON.stringify(db.groups[id]), m = Core.merge(db.groups[id], remote);
        if (JSON.stringify(m) !== antes) { db.groups[id] = m; persist(); listener(); }
      }
      setStatus('ok');
    } catch (e) { setStatus('error'); }
  }
  async function join(id) {
    if (db.groups[id]) { await sync(id); return db.groups[id]; }
    if (!API || !Core.ID.test(id)) return null;
    const g = await call({ action: 'get', id });
    if (g && g.id === id) { db.groups[id] = g; persist(); return g; }
    return null;
  }

  /* --- Link con el grupo adentro (sin planilla) --- */
  const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const un64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  const pipe = async (u, t) => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(t)).arrayBuffer());
  async function link(g) {
    const base = (window.WASAPLIT && window.WASAPLIT.WEB) || location.href.split('#')[0];
    if (API) return `${base}#/unirse/${g.id}`;
    return `${base}#/importar/${b64(await pipe(new TextEncoder().encode(JSON.stringify(g)), new CompressionStream('deflate-raw')))}`;
  }
  async function fromLink(data) {
    try { return Core.clean(JSON.parse(new TextDecoder().decode(await pipe(un64(data), new DecompressionStream('deflate-raw'))))); } catch (e) { return null; }
  }
  window.Store = {
    get groups() { return db.groups; }, get status() { return okDisco ? status : 'nodisk'; }, online: !!API,
    me: id => { const g = db.groups[id], m = db.me[id]; return g && m && g.members[m] && !g.members[m].deleted ? m : null; },
    save, remove, setMe, sync, list, local, join, link, fromLink, onChange: f => { listener = f; }
  };
})();
