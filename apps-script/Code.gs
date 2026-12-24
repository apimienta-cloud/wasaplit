/**
 * Wasaplit · backend en Google Sheets.
 * Cada persona, gasto y pago es una fila. Gana siempre la edición más nueva.
 * El id del grupo hace de llave: quien tiene el link, entra.
 */
var HOJA = 'Datos';
var ID = /^[a-z0-9]{4,40}$/;

function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  PropertiesService.getScriptProperties().setProperty('SHEET_ID', ss.getId());
  var h = ss.getSheetByName(HOJA) || ss.insertSheet(HOJA);
  if (!h.getLastRow()) { h.appendRow(['grupo', 'tipo', 'id', 'actualizado', 'json']); h.setFrozenRows(1); }
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    if (e.postData.contents.length > 2000000) throw new Error('Grupo demasiado grande');
    var req = JSON.parse(e.postData.contents);
    var id = req.action === 'get' ? req.id : req.group && req.group.id;
    if (!ID.test(id)) throw new Error('Grupo inválido');
    lock.waitLock(20000);
    var hoja = SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('SHEET_ID')).getSheetByName(HOJA);
    var filas = leer_(hoja, id);
    if (req.action === 'sync') guardar_(hoja, filas, req.group);
    else if (req.action !== 'get') throw new Error('Acción desconocida');
    return salida_({ ok: true, group: armar_(id, filas) });
  } catch (err) {
    return salida_({ ok: false, error: String(err.message || err) });
  } finally { lock.releaseLock(); }
}

function leer_(hoja, id) {
  var out = {}, n = hoja.getLastRow();
  if (n < 2) return out;
  hoja.getRange(2, 1, n - 1, 5).getValues().forEach(function (f, i) {
    if (String(f[0]) === id) out[f[1] + ':' + f[2]] = { fila: i + 2, t: Number(f[3]), obj: JSON.parse(f[4]) };
  });
  return out;
}

function guardar_(hoja, filas, g) {
  var nuevas = [];
  function poner(tipo, o) {
    if (!o || !ID.test(o.id)) return;
    var t = Math.min(Number(o.updatedAt) || 1, Date.now() + 86400000), k = tipo + ':' + o.id, json = JSON.stringify(o);
    if (json.length > 45000 || (filas[k] && filas[k].t >= t)) return;
    var valores = [g.id, tipo, o.id, t, json];
    if (filas[k]) hoja.getRange(filas[k].fila, 1, 1, 5).setNumberFormat('@').setValues([valores]);
    else nuevas.push(valores);
    filas[k] = { fila: filas[k] && filas[k].fila, t: t, obj: o };
  }
  poner('grupo', { id: g.id, name: g.name, cur: g.cur, simplify: g.simplify, updatedAt: g.updatedAt });
  Object.keys(g.members || {}).forEach(function (k) { poner('persona', g.members[k]); });
  Object.keys(g.entries || {}).forEach(function (k) { poner('gasto', g.entries[k]); });
  if (nuevas.length) hoja.getRange(hoja.getLastRow() + 1, 1, nuevas.length, 5).setNumberFormat('@').setValues(nuevas);
}

function armar_(id, filas) {
  var g = filas['grupo:' + id];
  if (!g) return null;
  g = g.obj; g.members = {}; g.entries = {};
  Object.keys(filas).forEach(function (k) {
    var o = filas[k].obj;
    if (k.indexOf('persona:') === 0) g.members[o.id] = o;
    if (k.indexOf('gasto:') === 0) g.entries[o.id] = o;
  });
  return g;
}

function salida_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
