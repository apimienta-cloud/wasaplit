/* Wasaplit · lógica pura (sin DOM). Todos los montos son enteros en centésimos. */
(function (root) {
  'use strict';
  const CURS = { UYU: '$', USD: 'U$S', ARS: 'AR$', BRL: 'R$', EUR: '€' };
  const CATS = { comida: 'Comida', super: 'Súper', salidas: 'Salidas', transporte: 'Transporte', alojamiento: 'Alojamiento', casa: 'Casa', servicios: 'Servicios', regalos: 'Regalos', trabajo: 'Trabajo', otros: 'Otros' };
  const MODES = ['igual', 'montos', 'porcentaje', 'partes'];
  const PALABRAS = {
    comida: 'asado carne chivito pizza almuerzo cena comida delivery pedidosya rappi restaurante empanada hamburguesa sushi helado parrilla desayuno merienda cafe',
    super: 'super supermercado disco tata devoto feria almacen hielo carbon verduras',
    salidas: 'birra birras cerveza cervezas bar boliche entrada entradas cine teatro toque vino trago tragos previa fernet',
    transporte: 'nafta uber cabify taxi peaje peajes omnibus bondi estacionamiento vuelo vuelos pasaje pasajes barco buquebus',
    alojamiento: 'hotel airbnb hostel cabaña cabana alojamiento camping',
    casa: 'alquiler muebles limpieza ferreteria expensas gastos comunes',
    servicios: 'ute ose antel internet luz agua gas netflix spotify wifi',
    regalos: 'regalo regalos cumple cumpleaños flores amigo',
    trabajo: 'oficina imprenta agencia'
  };

  const hoy = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const uid = (n = 10) => { const a = new Uint8Array(n); root.crypto.getRandomValues(a); return Array.from(a, b => (b % 36).toString(36)).join(''); };
  const sinTildes = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

  /* "1.234,50" → 123450. Un solo punto seguido de 1 o 2 cifras se toma como decimal ("12.5"). */
  function parse(txt) {
    let s = String(txt).replace(/[^\d.,-]/g, '');
    if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
    else if (!/^-?\d+\.\d{1,2}$/.test(s)) s = s.replace(/\./g, '');
    if (!/^-?(\d+\.?\d*|\.\d+)$/.test(s)) return NaN;
    const n = Math.round(parseFloat(s) * 100);
    return Math.abs(n) <= 1e12 ? n : NaN;
  }
  function num(c, fijo) {
    const a = Math.abs(c), dec = a % 100;
    return String(Math.floor(a / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (dec || fijo ? ',' + String(dec).padStart(2, '0') : '');
  }
  const money = (c, cur) => `${c < 0 ? '−' : ''}${CURS[cur] || cur} ${num(c)}`;

  /* Reparte sin perder centésimos: lo que sobra va a quien tenga el resto más grande. */
  function distribute(total, weights) {
    const ids = Object.keys(weights).filter(k => weights[k] > 0);
    const sum = ids.reduce((s, k) => s + weights[k], 0);
    const out = {}; if (!sum) return out;
    const S = BigInt(sum), rest = ids.map((k, i) => {
      const p = BigInt(total) * BigInt(weights[k]);
      out[k] = Number(p / S); return { k, i, r: Number(p % S) };
    });
    let left = total - ids.reduce((s, k) => s + out[k], 0);
    rest.sort((a, b) => b.r - a.r || a.i - b.i);
    for (let i = 0; left > 0; i++, left--) out[rest[i].k]++;
    return out;
  }
  /* → { shares } o { error, falta } */
  function split(amount, mode, vals) {
    const v = {}; for (const k in vals) if (vals[k] > 0) v[k] = Math.round(vals[k]);
    const sum = Object.values(v).reduce((a, b) => a + b, 0);
    if (!sum) return { error: 'Elegí al menos una persona.' };
    if (mode === 'montos' && sum !== amount) return { error: 'monto', falta: amount - sum };
    if (mode === 'porcentaje' && sum !== 10000) return { error: 'porcentaje', falta: 10000 - sum };
    if (mode === 'montos') return { shares: v };
    if (mode === 'igual') for (const k in v) v[k] = 1;
    return { shares: distribute(amount, v) };
  }

  const vivos = g => Object.values(g.entries).filter(e => !e.deleted);
  const miembros = g => Object.values(g.members).filter(m => !m.deleted).sort((a, b) => a.pos - b.pos || (a.id < b.id ? -1 : 1));

  /* { UYU: { idPersona: saldo } } · positivo = le deben */
  function balances(g) {
    const b = {};
    for (const e of vivos(g)) {
      const c = b[e.cur] || (b[e.cur] = {});
      c[e.payer] = (c[e.payer] || 0) + e.amount;
      for (const m in e.shares) c[m] = (c[m] || 0) - e.shares[m];
    }
    return b;
  }
  function debts(g, cur) {
    const out = [];
    if (g.simplify) {
      const b = balances(g)[cur] || {};
      const pos = [], neg = [];
      for (const m in b) if (b[m] > 0) pos.push({ m, v: b[m] }); else if (b[m] < 0) neg.push({ m, v: -b[m] });
      const ord = (x, y) => y.v - x.v || (x.m < y.m ? -1 : 1);
      while (pos.length && neg.length) {
        pos.sort(ord); neg.sort(ord);
        const v = Math.min(pos[0].v, neg[0].v);
        out.push({ from: neg[0].m, to: pos[0].m, amount: v });
        pos[0].v -= v; neg[0].v -= v;
        if (!pos[0].v) pos.shift(); if (!neg[0].v) neg.shift();
      }
      return out;
    }
    const net = {};
    for (const e of vivos(g)) if (e.cur === cur) for (const m in e.shares) {
      if (m === e.payer) continue;
      const [a, z, s] = m < e.payer ? [m, e.payer, 1] : [e.payer, m, -1];
      net[a + '|' + z] = (net[a + '|' + z] || 0) + s * e.shares[m];
    }
    for (const k in net) if (net[k]) { const [a, z] = k.split('|'); out.push(net[k] > 0 ? { from: a, to: z, amount: net[k] } : { from: z, to: a, amount: -net[k] }); }
    return out.sort((x, y) => y.amount - x.amount);
  }

  function adivinarCat(desc) {
    const ws = sinTildes(desc).split(/[^a-z0-9ñ]+/);
    for (const c in PALABRAS) { const set = sinTildes(PALABRAS[c]).split(' '); if (ws.some(w => w && set.includes(w))) return c; }
    return null;
  }

  /* Valida un grupo que llega de afuera (link, planilla o disco). Devuelve null si no sirve. */
  const ID = /^[a-z0-9]{4,40}$/;
  const str = (s, n) => String(s == null ? '' : s).trim().slice(0, n);
  const ts = n => (Number.isFinite(n) && n > 0 ? Math.min(Math.floor(n), Date.now() + 864e5) : 1);
  function clean(raw) {
    if (!raw || !ID.test(raw.id)) return null;
    const g = { id: raw.id, name: str(raw.name, 60) || 'Grupo', cur: CURS[raw.cur] ? raw.cur : 'UYU', simplify: raw.simplify !== false, updatedAt: ts(raw.updatedAt), members: {}, entries: {} };
    for (const m of Object.values(raw.members || {})) if (m && ID.test(m.id))
      g.members[m.id] = { id: m.id, name: str(m.name, 40) || '¿?', pos: Number.isFinite(m.pos) ? m.pos : 0, updatedAt: ts(m.updatedAt), deleted: !!m.deleted };
    for (const e of Object.values(raw.entries || {})) {
      if (!e || !ID.test(e.id) || !g.members[e.payer] || !CURS[e.cur] || !Number.isSafeInteger(e.amount) || e.amount <= 0) continue;
      const shares = {}, vals = {}; let sum = 0, ok = true;
      for (const k in e.shares || {}) { const v = e.shares[k]; if (!g.members[k] || !Number.isSafeInteger(v) || v < 0) ok = false; else { shares[k] = v; sum += v; } }
      for (const k in e.vals || {}) if (g.members[k] && Number.isSafeInteger(e.vals[k]) && e.vals[k] > 0) vals[k] = e.vals[k];
      if (!ok || sum !== e.amount) continue;
      g.entries[e.id] = {
        id: e.id, kind: e.kind === 'pago' ? 'pago' : 'gasto', desc: str(e.desc, 80), amount: e.amount, cur: e.cur,
        date: /^\d{4}-\d{2}-\d{2}$/.test(e.date) ? e.date : hoy(), cat: Object.hasOwn(CATS, e.cat) ? e.cat : 'otros', payer: e.payer,
        mode: MODES.includes(e.mode) ? e.mode : 'montos', vals, shares, createdAt: ts(e.createdAt), updatedAt: ts(e.updatedAt), deleted: !!e.deleted
      };
    }
    return Object.keys(g.members).length ? g : null;
  }
  /* Une dos copias del mismo grupo: por cada elemento gana la edición más nueva. */
  function merge(a, b) {
    const top = b.updatedAt > a.updatedAt ? b : a, out = { ...top, members: { ...a.members }, entries: { ...a.entries } };
    for (const t of ['members', 'entries']) for (const k in b[t]) if (!out[t][k] || b[t][k].updatedAt > out[t][k].updatedAt) out[t][k] = b[t][k];
    // Nadie que figure en un gasto vivo puede quedar borrado.
    for (const e of vivos(out)) for (const k of [e.payer, ...Object.keys(e.shares)]) if (out.members[k] && out.members[k].deleted) out.members[k] = { ...out.members[k], deleted: false };
    return out;
  }
  function csv(g) {
    const ms = miembros(g), q = s => { s = String(s); if (/^[=+\-@\t]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
    const n = c => (c < 0 ? '-' : '') + num(c, true).replace(/\./g, '');
    const rows = [['Fecha', 'Tipo', 'Descripción', 'Categoría', 'Moneda', 'Monto', 'Pagó', ...ms.map(m => 'Parte de ' + m.name)].map(q).join(';')];
    for (const e of vivos(g).sort((x, y) => (x.date < y.date ? -1 : x.date > y.date ? 1 : x.createdAt - y.createdAt)))
      rows.push([q(e.date), q(e.kind === 'pago' ? 'Pago' : 'Gasto'), q(e.desc), q(e.kind === 'pago' ? '' : CATS[e.cat]), q(e.cur), n(e.amount), q(g.members[e.payer].name), ...ms.map(m => n(e.shares[m.id] || 0))].join(';'));
    return '\ufeff' + rows.join('\r\n');
  }
  root.Core = { CURS, CATS, hoy, uid, parse, num, money, distribute, split, vivos, miembros, balances, debts, adivinarCat, clean, merge, csv, ID };
})(globalThis);
