/* Corre apps-script/Code.gs contra una planilla simulada. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
test('la planilla guarda, une y devuelve el grupo', () => {
  const rows = [], props = {};
  const hoja = { getLastRow: () => rows.length, appendRow: r => rows.push(r), setFrozenRows() {},
    getRange: (f, c, n) => ({ getValues: () => rows.slice(f - 1, f - 1 + n), setNumberFormat() { return this; }, setValues(v) { v.forEach((r, i) => { rows[f - 1 + i] = r.map(String); }); } }) };
  const ss = { getId: () => 'x', getSheetByName: () => hoja };
  const ctx = vm.createContext({ SpreadsheetApp: { getActiveSpreadsheet: () => ss, openById: () => ss },
    PropertiesService: { getScriptProperties: () => ({ setProperty: (k, v) => { props[k] = v; }, getProperty: k => props[k] }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    ContentService: { MimeType: { JSON: 1 }, createTextOutput: t => ({ setMimeType: () => t }) } });
  vm.runInContext(fs.readFileSync(new URL('../apps-script/Code.gs', import.meta.url), 'utf8'), ctx);
  ctx.setup();
  const post = b => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(b) } }));
  const g = (t, name) => ({ id: 'grupo1', name, cur: 'UYU', simplify: true, updatedAt: t, members: { anaa: { id: 'anaa', name: 'Ana', updatedAt: 1 } }, entries: {} });
  assert.equal(post({ action: 'sync', group: g(5, 'Nuevo') }).group.name, 'Nuevo');
  assert.equal(post({ action: 'sync', group: g(3, 'Viejo') }).group.name, 'Nuevo');
  assert.equal(post({ action: 'sync', group: g(9, 'Último') }).group.name, 'Último');
  assert.equal(rows.length, 3);
  assert.equal(post({ action: 'get', id: 'grupo1' }).group.members.anaa.name, 'Ana');
  assert.equal(post({ action: 'get', id: 'otro9' }).group, null);
  assert.equal(post({ action: 'borrar', id: 'x' }).ok, false);
});
