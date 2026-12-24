import test from 'node:test';
import assert from 'node:assert/strict';
import '../js/core.js';
const C = globalThis.Core;
const G = (entries, simplify = true) => C.clean({ id: 'grupo1', name: 'G', cur: 'UYU', simplify, updatedAt: 5,
  members: { anaa: { id: 'anaa', name: 'Ana', pos: 0, updatedAt: 1 }, beto: { id: 'beto', name: 'Beto', pos: 1, updatedAt: 1 }, caro: { id: 'caro', name: 'Caro', pos: 2, updatedAt: 1 } },
  entries: Object.fromEntries(entries.map((e, i) => ['ent' + i + 'x', { id: 'ent' + i + 'x', kind: 'gasto', desc: 'x', cur: 'UYU', date: '2026-12-24', cat: 'otros', mode: 'igual', vals: {}, createdAt: 1, updatedAt: 1, ...e }])) });
const eq = n => C.split(n, 'igual', { anaa: 1, beto: 1, caro: 1 }).shares;

test('lee y escribe montos rioplatenses', () => {
  for (const [t, v] of [['1.234,50', 123450], ['27.000', 2700000], ['12.5', 1250], ['0,38', 38], ['$ 1.250', 125000], ['100', 10000]]) assert.equal(C.parse(t), v, t);
  assert.ok(Number.isNaN(C.parse(''))); assert.ok(Number.isNaN(C.parse('1,2,3')));
  assert.equal(C.money(123450, 'UYU'), '$ 1.234,50'); assert.equal(C.money(2700000, 'USD'), 'U$S 27.000');
});
test('repartir nunca pierde centésimos', () => {
  for (let i = 0; i < 3000; i++) {
    const t = 1 + Math.floor(Math.random() * 1e7), w = {}; for (let k = 0; k < 1 + i % 9; k++) w['p' + k] = 1 + Math.floor(Math.random() * 50);
    const s = C.distribute(t, w); assert.equal(Object.values(s).reduce((a, b) => a + b, 0), t);
  }
  assert.deepEqual(eq(10000), { anaa: 3334, beto: 3333, caro: 3333 });
});
test('montos y porcentajes tienen que cerrar', () => {
  assert.equal(C.split(1000, 'montos', { a: 400 }).falta, 600);
  assert.equal(C.split(1000, 'porcentaje', { a: 5000, b: 6000 }).falta, -1000);
  assert.deepEqual(C.split(1000, 'porcentaje', { a: 2500, b: 7500 }).shares, { a: 250, b: 750 });
  assert.deepEqual(C.split(900, 'partes', { a: 2, b: 1 }).shares, { a: 600, b: 300 });
});
test('saldos, deudas simplificadas y pagos', () => {
  const g = G([{ payer: 'anaa', amount: 30000, shares: eq(30000) }, { payer: 'beto', amount: 15000, shares: { caro: 15000 } }]);
  assert.deepEqual(C.balances(g).UYU, { anaa: 20000, beto: 5000, caro: -25000 });
  assert.deepEqual(C.debts(g, 'UYU'), [{ from: 'caro', to: 'anaa', amount: 20000 }, { from: 'caro', to: 'beto', amount: 5000 }]);
  assert.equal(C.debts({ ...g, simplify: false }, 'UYU').length, 3);
  const h = G([{ payer: 'anaa', amount: 30000, shares: eq(30000) }, { kind: 'pago', payer: 'beto', amount: 10000, shares: { anaa: 10000 } }]);
  assert.equal(C.balances(h).UYU.beto, 0);
});
test('las deudas siempre saldan todo', () => {
  const ids = ['anaa', 'beto', 'caro'];
  for (let i = 0; i < 300; i++) for (const s of [true, false]) {
    const g = G(Array.from({ length: 6 }, () => { const a = 1 + Math.floor(Math.random() * 99999); return { payer: ids[Math.floor(Math.random() * 3)], amount: a, shares: eq(a) }; }), s);
    const b = { anaa: 0, beto: 0, caro: 0, ...C.balances(g).UYU };
    for (const d of C.debts(g, 'UYU')) { b[d.from] += d.amount; b[d.to] -= d.amount; }
    assert.deepEqual(Object.values(b), [0, 0, 0]);
  }
});
test('fusiona copias y descarta datos inválidos', () => {
  const a = G([{ payer: 'anaa', amount: 300, shares: eq(300) }]), b = structuredClone(a);
  b.entries.ent0x.deleted = true; b.entries.ent0x.updatedAt = 9;
  assert.equal(C.vivos(C.merge(a, b)).length, 0); assert.equal(C.vivos(C.merge(b, a)).length, 0);
  assert.equal(C.vivos(G([{ payer: 'anaa', amount: 300, shares: { anaa: 100 } }])).length, 0);
  assert.equal(C.clean({ id: '"><img>' }), null);
});
test('sugiere categoría', () => { assert.equal(C.adivinarCat('Carne para el asado'), 'comida'); assert.equal(C.adivinarCat('Nafta ida'), 'transporte'); assert.equal(C.adivinarCat('zzz'), null); });
