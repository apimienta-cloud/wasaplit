/* Wasaplit · interfaz */
(function () {
  'use strict';
  const { CURS, CATS, hoy, uid, parse, num, money, split, vivos, miembros, balances, debts, clean, merge } = Core;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const app = $('#app'), dlg = $('#dlg');
  const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'setiembre', 'octubre', 'noviembre', 'diciembre'];
  const D = {
    comida: 'M7 3v7a2.5 2.5 0 0 0 5 0V3M9.5 3v18M18 21V3c-2.5 1.5-3.5 5-3.5 9H18', super: 'M3 4h2.5l2.200 11h10.300l2-8H6.400M9 20h.01M17 20h.01',
    salidas: 'M5 4h14l-7 8zM12 12v8M8 20h8', transporte: 'M4 16v-4l2-6h12l2 6v4zM4 12h16M7 16v3M17 16v3', alojamiento: 'M3 19V6M3 15h18v4M21 15v-2a3 3 0 0 0-3-3H9v5',
    casa: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z', servicios: 'M13 3L5 14h6l-1 7 8-11h-6z', regalos: 'M4 9h16v4H4zM6 13v7h12v-7M12 9v11M12 9C7 9 7 4 9.5 4S12 9 12 9s0-5 2.5-5S17 9 12 9',
    trabajo: 'M4 8h16v11H4zM9 8V5h6v3M4 13h16', otros: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6', pago: 'M4 8h14M14 4l4 4-4 4M20 16H6M10 12l-4 4 4 4'
  };
  const ico = c => `<span class="ico ${c === 'pago' ? 'pago' : ''}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${D[c]}"/></svg></span>`;
  const st = { gid: null, tab: 'gastos', q: '' };
  const G = () => Store.groups[st.gid];
  const nom = (g, id) => (Store.me(g.id) === id ? 'Vos' : g.members[id].name);

  /* ---------- Pantallas ---------- */
  const marca = `<button class="marca" data-act="home" aria-label="Wasaplit, ir al inicio"><img src="assets/wasabi-logo-lima.png" alt="Wasabi" width="77" height="38"><span>Wasaplit</span></button>`;
  const aviso = () => ({ error: '<div class="aviso"><div class="wrap">No se pudo sincronizar. Tus cambios están guardados acá y se reintenta solo.</div></div>', nodisk: '<div class="aviso"><div class="wrap">Este navegador no deja guardar datos: si cerrás la página se pierden.</div></div>' }[Store.status] || '');
  function saldoHtml(porCur) {
    const cs = Object.keys(porCur).filter(c => porCur[c]);
    if (!cs.length) return '<div class="saldo"><p class="n">A mano</p></div>';
    return `<div class="saldo">${cs.map(c => `<p class="q">${porCur[c] > 0 ? 'Te deben' : 'Debés'}</p><p class="n ${porCur[c] < 0 ? 'neg' : ''}">${money(Math.abs(porCur[c]), c)}</p>`).join('')}</div>`;
  }
  function mio(g) { const me = Store.me(g.id), b = balances(g), o = {}; if (me) for (const c in b) if (b[c][me]) o[c] = b[c][me]; return o; }

  let todos = null, falloLista = false; // grupos de la planilla
  async function traerTodos() {
    if (!Store.online) return;
    const antes = JSON.stringify([todos, falloLista]);
    try { todos = await Store.list(); falloLista = false; } catch (e) { falloLista = true; }
    if (!st.gid && JSON.stringify([todos, falloLista]) !== antes) home();
  }
  function home() {
    const gs = Object.values(Store.groups).sort((a, b) => act(b) - act(a)), tot = {}, otros = (todos || []).filter(g => !Store.groups[g.id]);
    for (const g of gs) { const m = mio(g); for (const c in m) tot[c] = (tot[c] || 0) + m[c]; }
    const fila = (accion, id, name, gente, d) => `<button class="grupo" data-act="${accion}" data-id="${id}"><span><b>${esc(name)}</b><small>${esc(gente.join(', '))}</small></span><span class="der">${d}</span></button>`;
    const mios = gs.map(g => {
      const m = mio(g), cs = Object.keys(m);
      const d = !Store.me(g.id) ? '<small>elegí quién sos</small>' : cs.length ? cs.map(c => `<small class="${m[c] > 0 ? 'cobra' : 'debe'}">${m[c] > 0 ? 'te deben' : 'debés'}</small><b class="${m[c] > 0 ? 'cobra' : 'debe'}">${money(Math.abs(m[c]), c)}</b>`).join('') : '<small>a mano</small>';
      return fila('abrir', g.id, g.name, miembros(g).map(p => nom(g, p.id)), d);
    }).join('');
    const resto = otros.map(g => fila('entrar', g.id, g.name, g.people, '<span class="entrar">Entrar</span>')).join('');
    const nota = !Store.online ? '' : falloLista && !todos ? '<p class="nota debe">No se pudo cargar la lista de grupos. <button class="txt" data-act="reintentar">Reintentar</button></p>' : !todos ? '<p class="nota mudo" role="status">Buscando los grupos…</p>' : '';
    const vacio = !gs.length && !otros.length && !nota;
    app.innerHTML = `<header class="top"><div class="wrap"><div class="barra">${marca}</div>
      <div class="hero"><div>${gs.length ? '<h1>Entre todos tus grupos</h1>' + saldoHtml(tot) : '<h1>Gastos compartidos, cuentas claras</h1><p class="gente">Entrá a tu grupo o armá uno nuevo.</p>'}</div></div></div></header>${aviso()}
      <main class="wrap">${vacio ? `<div class="vacio"><h2>Armá el primer grupo</h2><p>Sumá a la gente, cargá lo que pagó cada uno y Wasaplit te dice quién le debe a quién, con la menor cantidad de transferencias.</p><div class="acc"><button class="btn" data-act="nuevo">Crear grupo</button><button class="btn linea" data-act="ejemplo">Ver un ejemplo</button></div></div>`
        : `<div class="seccion"><h2>${gs.length ? 'Tus grupos' : 'Todos los grupos'}</h2><button class="btn" data-act="nuevo">Crear grupo</button></div>${gs.length ? `<div class="grupos">${mios}</div>` : ''}${gs.length && resto ? '<div class="seccion otros"><h2>Otros grupos</h2></div>' : ''}${resto ? `<div class="grupos">${resto}</div>` : ''}${nota}`}</main>`;
    document.title = 'Wasaplit · Gastos compartidos';
  }
  const act = g => Math.max(g.updatedAt, ...Object.values(g.entries).map(e => e.updatedAt));

  function listaHtml(g) {
    const me = Store.me(g.id), q = st.q.trim().toLowerCase();
    const es = vivos(g).filter(e => !q || (e.desc + ' ' + CATS[e.cat] + ' ' + g.members[e.payer].name).toLowerCase().includes(q)).sort((a, b) => (a.date !== b.date ? (a.date < b.date ? 1 : -1) : b.createdAt - a.createdAt));
    if (!es.length) return q ? '<p class="vacio mudo">Ningún gasto coincide con la búsqueda.</p>' : '<div class="vacio"><h2>Todavía no hay gastos</h2><p>Cargá el primero y las cuentas se arman solas.</p></div>';
    let mes = '', h = '';
    for (const e of es) {
      const [y, m, d] = e.date.split('-'), k = `${MES[m - 1]} ${y}`;
      if (k !== mes) { mes = k; h += `<h3 class="mes">${k[0].toUpperCase() + k.slice(1)}</h3>`; }
      const pago = e.kind === 'pago', to = pago && Object.keys(e.shares)[0], net = me ? (e.payer === me ? e.amount : 0) - (e.shares[me] || 0) : 0;
      const der = pago || !me ? `<b>${money(e.amount, e.cur)}</b>` : net > 0 ? `<small class="cobra">prestaste</small><b class="cobra">${money(net, e.cur)}</b>` : net < 0 ? `<small class="debe">te toca</small><b class="debe">${money(-net, e.cur)}</b>` : `<small class="mudo">${e.shares[me] ? 'solo tuyo' : 'no participás'}</small>`;
      const quien = nom(g, e.payer);
      h += `<button class="gasto" data-act="${pago ? 'ed-pago' : 'ed-gasto'}" data-id="${e.id}"><span class="dia">${+d}<small>${MES[m - 1].slice(0, 3)}</small></span>${ico(pago ? 'pago' : e.cat)}
        <span class="que"><b>${pago ? `${esc(quien)} → ${esc(nom(g, to))}` : esc(e.desc)}</b><small>${pago ? 'Pago' + (e.desc ? ' · ' + esc(e.desc) : '') : `${quien === 'Vos' ? 'Pagaste' : 'Pagó ' + esc(quien)} ${money(e.amount, e.cur)}`}</small></span><span class="der">${der}</span></button>`;
    }
    return h;
  }
  function saldosHtml(g) {
    const b = balances(g), ms = miembros(g), cs = Object.keys(b), me = Store.me(g.id), varias = cs.length > 1;
    if (!cs.length) return '<section class="panel"><h2>Saldos</h2><p class="mudo">Van a aparecer cuando haya gastos cargados.</p></section>';
    const bal = cs.map(c => {
      const max = Math.max(1, ...ms.map(m => Math.abs(b[c][m.id] || 0)));
      return (varias ? `<h3>${CURS[c]} (${c})</h3>` : '') + ms.map(m => {
        const v = b[c][m.id] || 0;
        return `<div class="bal"><span>${esc(nom(g, m.id))}</span><b class="${v > 0 ? 'cobra' : v < 0 ? 'debe' : 'mudo'}">${v ? (v > 0 ? '+' : '') + money(v, c) : 'a mano'}</b><div class="eje">${v ? `<i class="${v > 0 ? 'm' : 'd'}" style="width:${Math.abs(v) / max * 50}%"></i>` : ''}</div></div>`;
      }).join('');
    }).join('');
    const ds = cs.flatMap(c => debts(g, c).map(d => ({ ...d, c })));
    const deu = ds.map(d => `<div class="deuda"><p><b>${esc(nom(g, d.from))}</b> ${d.from === me ? 'le debés' : 'le debe'} <b>${money(d.amount, d.c)}</b> a <b>${d.to === me ? 'vos' : esc(nom(g, d.to))}</b></p><button class="btn linea chico" data-act="saldar" data-from="${d.from}" data-to="${d.to}" data-amount="${d.amount}" data-cur="${d.c}">Saldar</button></div>`).join('');
    const nums = cs.map(c => {
      const es = vivos(g).filter(e => e.kind === 'gasto' && e.cur === c); if (!es.length) return '';
      const t = {}; let tot = 0, yo = 0; for (const e of es) { t[e.cat] = (t[e.cat] || 0) + e.amount; tot += e.amount; yo += e.shares[me] || 0; }
      const o = Object.keys(t).sort((x, y) => t[y] - t[x]);
      return `<h3>Total ${money(tot, c)}${me ? ` · tu parte ${money(yo, c)}` : ''}</h3>` + o.map(k => `<div class="cat"><span>${CATS[k]}</span><i style="width:${t[k] / t[o[0]] * 100}%"></i><b>${money(t[k], c)}</b></div>`).join('');
    }).join('');
    return `<section class="panel"><h2>Quién le paga a quién</h2>${deu || '<p>Están todos a mano.</p>'}<div class="fila-acc">${deu ? '<button class="txt" data-act="copiar">Copiar resumen</button>' : ''}<button class="txt" data-act="pagar">Registrar otro pago</button></div></section>
      <section class="panel"><h2>Saldos</h2>${bal}</section>${nums ? `<section class="panel"><h2>En qué se fue</h2>${nums}<div class="fila-acc"><button class="txt" data-act="csv">Descargar planilla (CSV)</button></div></section>` : ''}`;
  }
  function grupo(g) {
    const me = Store.me(g.id), foco = document.activeElement && document.activeElement.id === 'q' ? document.activeElement.selectionStart : null;
    app.innerHTML = `<header class="top"><div class="wrap"><div class="barra">${marca}</div><div class="hero"><div><button class="volver" data-act="home">← Grupos</button><h1>${esc(g.name)}</h1><p class="gente">${miembros(g).map(m => esc(nom(g, m.id))).join(', ')}</p>${me ? saldoHtml(mio(g)) : '<div class="saldo"><button class="btn lima" data-act="quien">Elegí quién sos</button></div>'}</div>
      <div class="acc"><button class="btn lima cargar" data-act="gasto">Cargar gasto</button><button class="btn oscuro" data-act="compartir">Compartir</button><button class="btn oscuro" data-act="ajustes">Ajustes</button></div></div></div></header>${aviso()}
      <div class="tabs" role="tablist"><button role="tab" aria-selected="${st.tab === 'gastos'}" data-act="tab" data-t="gastos">Gastos</button><button role="tab" aria-selected="${st.tab === 'saldos'}" data-act="tab" data-t="saldos">Saldos</button></div>
      <main class="wrap cols"><section class="${st.tab === 'gastos' ? '' : 'off'} panel"><div class="lista-top"><h2>Gastos</h2>${vivos(g).length > 3 ? `<input id="q" class="buscar" type="search" placeholder="Buscar" aria-label="Buscar gastos" value="${esc(st.q)}">` : ''}</div><div id="lista">${listaHtml(g)}</div></section><aside class="${st.tab === 'saldos' ? '' : 'off'}">${saldosHtml(g)}</aside></main>
      <button class="btn lima fab" data-act="gasto">Cargar gasto</button>`;
    document.title = g.name + ' · Wasaplit';
    if (foco !== null && $('#q')) { $('#q').focus(); $('#q').setSelectionRange(foco, foco); }
  }
  const pintar = () => { const g = G(); if (g) grupo(g); else home(); };

  /* ---------- Rutas ---------- */
  async function ruta() {
    const [, a, b] = (location.hash.match(/^#\/(\w+)\/([\w-]+)$/) || []);
    delete dlg.dataset.fija; if (dlg.open) dlg.close();
    st.q = '';
    if (a === 'g' && Store.groups[b]) { if (st.gid !== b) st.tab = 'gastos'; st.gid = b; pintar(); scrollTo(0, 0); Store.sync(b); if (!Store.me(b)) quien(true); return; }
    st.gid = null; pintar();
    if (!a) { traerTodos(); Object.keys(Store.groups).forEach(Store.sync); }
    if (a === 'unirse' || (a === 'g' && Store.online)) {
      toast('Abriendo el grupo…');
      let g = null; try { g = await Store.join(b); } catch (e) { return toast('No se pudo abrir el grupo. Revisá tu conexión y probá de nuevo.'); }
      if (!g) return toast('Ese link no corresponde a ningún grupo.');
      $('#toast').innerHTML = ''; entrar(g.id);
    } else if (a === 'importar') {
      const nuevo = await Store.fromLink(b); if (!nuevo) { history.replaceState(null, '', '#/'); return toast('El link está incompleto. Pedí que te lo manden de nuevo.'); }
      const ya = Store.groups[nuevo.id]; Store.save(ya ? merge(ya, nuevo) : nuevo);
      entrar(nuevo.id); if (ya) toast('Grupo actualizado con lo que venía en el link.');
    }
  }
  function entrar(id) { history.replaceState(null, '', '#/g/' + id); st.gid = id; st.tab = 'gastos'; pintar(); quien(true); }
  const ir = h => { if (location.hash === h) ruta(); else location.hash = h; };

  /* ---------- Piezas ---------- */
  let tt; function toast(msg, lab, fn) { const t = $('#toast'); t.innerHTML = `<div><span>${esc(msg)}</span>${lab ? `<button>${lab}</button>` : ''}</div>`; if (lab) $('button', t).onclick = () => { t.innerHTML = ''; fn(); }; clearTimeout(tt); tt = setTimeout(() => { t.innerHTML = ''; }, lab ? 7000 : 4500); }
  function abrir(titulo, cuerpo, pie, onSubmit) {
    dlg.innerHTML = `<form novalidate><div class="d-top"><h2 id="dlg-t">${titulo}</h2><button type="button" class="x" data-act="cerrar" aria-label="Cerrar">×</button></div><div class="d-cuerpo">${cuerpo}</div>${pie ? `<div class="d-pie">${pie}</div>` : ''}</form>`;
    $('form', dlg).onsubmit = e => { e.preventDefault(); if (onSubmit) onSubmit(e.target); };
    if (!dlg.open) dlg.showModal();
    const f = $('[autofocus]', dlg); if (f) f.focus();
  }
  const err = (m, el) => { $('.err', dlg).textContent = m; if (el) el.focus(); };
  const pieOk = (t, extra = '') => `${extra}<span class="err" role="alert"></span><button class="btn">${t}</button>`;
  const ops = (o, sel) => Object.entries(o).map(([k, v]) => `<option value="${k}" ${k === sel ? 'selected' : ''}>${esc(v)}</option>`).join('');
  const curSel = sel => `<div class="curs" role="radiogroup" aria-label="Moneda">${Object.keys(CURS).map(k => `<label><input type="radio" name="cur" value="${k}" ${k === sel ? 'checked' : ''}><span>${CURS[k]} ${k}</span></label>`).join('')}</div>`;
  const gente = g => Object.fromEntries(miembros(g).map(m => [m.id, nom(g, m.id)]));
  const cambiar = (g, f) => { const c = structuredClone(g); f(c); Store.save(c); pintar(); };
  const nuevoTs = viejo => Math.max(Date.now(), (viejo || 0) + 1);

  /* Con fija=true no se puede cerrar sin elegir: así nadie carga gastos a nombre de otro. */
  function quien(fija) {
    const g = G(), me = Store.me(g.id);
    abrir('¿Quién sos?', `<p>${fija ? `Entraste a <b>${esc(g.name)}</b>. Elegí tu nombre para ver tus cuentas y cargar tus gastos.` : `Así Wasaplit te muestra tus propias cuentas en ${esc(g.name)}.`}</p>
      <div class="elige">${miembros(g).map(m => `<button type="button" data-act="soy" data-id="${m.id}">${esc(m.name)}${m.id === me ? ' <small>(elegido en este dispositivo)</small>' : ''}</button>`).join('')}</div>
      <label class="c">¿No estás en la lista?<input name="nuevo" maxlength="40" autocomplete="off" placeholder="Tu nombre"></label>`, pieOk('Sumarme'), f => {
      const el = f.elements.nuevo, name = el.value.trim(), c = structuredClone(G()), ms = miembros(c);
      if (!name) return err('Elegí tu nombre o escribilo.', el);
      if (ms.some(m => m.name.toLowerCase() === name.toLowerCase())) return err('Ese nombre ya está: elegilo en la lista.', el);
      const id = uid(); c.members[id] = { id, name, pos: Math.max(...ms.map(m => m.pos)) + 1, updatedAt: nuevoTs(), deleted: false };
      Store.save(c); elegir(id);
    });
    if (fija) { $('.x', dlg).remove(); dlg.dataset.fija = '1'; }
  }
  function elegir(id) { delete dlg.dataset.fija; Store.setMe(st.gid, id); dlg.close(); pintar(); toast(`Listo, sos ${G().members[id].name}.`); }

  const filaPer = (m, i) => `<div class="per"><input name="p" data-id="${m ? m.id : ''}" maxlength="40" autocomplete="off" aria-label="Nombre de la persona ${i + 1}" placeholder="Nombre" value="${m ? esc(m.name) : ''}"><button type="button" class="x" data-act="quitar" aria-label="Quitar persona">×</button></div>`;
  function formGrupo(g) {
    const ms = g ? miembros(g) : [], ed = !!g;
    abrir(ed ? 'Ajustes del grupo' : 'Crear grupo', `<label class="c">Nombre del grupo<input name="name" maxlength="60" autocomplete="off" placeholder="Asado del viernes" value="${ed ? esc(g.name) : ''}" ${ed ? '' : 'autofocus'}></label>
      <div class="c">Moneda habitual${curSel(ed ? g.cur : 'UYU')}</div>
      ${ed ? '' : '<label class="c">Tu nombre<input name="yo" maxlength="40" autocomplete="off"></label>'}
      <div><div class="c" style="margin-bottom:6px">${ed ? 'Personas' : 'El resto del grupo'}</div><div id="pers">${ed ? ms.map(filaPer).join('') : filaPer(null, 0) + filaPer(null, 1)}</div><button type="button" class="txt" data-act="mas">Agregar persona</button></div>
      <label class="check"><input type="checkbox" name="simplify" ${!ed || g.simplify ? 'checked' : ''}><span>Simplificar deudas<small>Junta las deudas cruzadas para que haya menos transferencias.</small></span></label>
      ${ed ? '<div class="fila-acc"><button type="button" class="txt" data-act="quien">Cambiar quién soy</button><button type="button" class="btn rojo" data-act="salir">Quitar de este dispositivo</button></div>' : ''}`,
    pieOk(ed ? 'Guardar' : 'Crear grupo'), f => {
      const name = f.elements.name.value.trim(); if (!name) return err('Ponele un nombre al grupo.', f.elements.name);
      const yo = f.elements.yo, filas = $$('[name=p]', f).map(i => ({ id: i.dataset.id, name: i.value.trim(), el: i }));
      if (yo && !yo.value.trim()) return err('Falta tu nombre.', yo);
      const vacia = filas.find(x => x.id && !x.name); if (vacia) return err('Hay una persona sin nombre.', vacia.el);
      const lista = (yo ? [{ id: '', name: yo.value.trim() }] : []).concat(filas.filter(x => x.name));
      if (lista.length < 2) return err('Agregá al menos a otra persona.', filas[0] && filas[0].el);
      const rep = lista.find((x, i) => lista.findIndex(y => y.name.toLowerCase() === x.name.toLowerCase()) !== i); if (rep) return err(`"${rep.name}" está repetido.`, rep.el);
      const c = ed ? structuredClone(G()) : { id: uid(20), members: {}, entries: {} }, now = nuevoTs(ed && c.updatedAt);
      Object.assign(c, { name, cur: f.elements.cur.value, simplify: f.elements.simplify.checked, updatedAt: now });
      const quedan = new Set(filas.map(x => x.id));
      // Solo se borra a quien se quitó en este formulario; alguien que llegó por sincronización queda.
      for (const m of ms) if (!quedan.has(m.id)) c.members[m.id] = { ...m, deleted: true, updatedAt: now };
      lista.forEach((x, i) => { const v = c.members[x.id], id = v ? x.id : uid(); if (!v || v.name !== x.name || v.pos !== i) c.members[id] = { id, name: x.name, pos: i, updatedAt: now, deleted: false }; if (yo && !i) c._me = id; });
      const me = c._me; delete c._me; Store.save(c); if (me) Store.setMe(c.id, me);
      dlg.close(); if (ed) pintar(); else ir('#/g/' + c.id);
    });
  }

  /* Gasto */
  const UNI = { montos: '0', porcentaje: '%', partes: '1' };
  function formGasto(id) {
    const g = G(), e = id && g.entries[id], ms = miembros(g), me = Store.me(g.id);
    const d = { mode: e ? e.mode : 'igual', vals: {} }; let catTocada = !!e;
    if (e && Object.keys(e.vals).length) for (const k in e.vals) d.vals[k] = e.vals[k]; else if (e) { d.mode = 'montos'; d.vals = { ...e.shares }; } else ms.forEach(m => { d.vals[m.id] = 1; });
    abrir(e ? 'Editar gasto' : 'Cargar gasto', `<label class="c">¿En qué se gastó?<input name="desc" maxlength="80" autocomplete="off" placeholder="Carne, nafta, súper…" value="${e ? esc(e.desc) : ''}" ${e ? '' : 'autofocus'}></label>
      <div class="c">Monto<div class="monto">${curSel(e ? e.cur : g.cur)}<input name="amount" aria-label="Monto" inputmode="decimal" autocomplete="off" placeholder="0" value="${e ? num(e.amount) : ''}"></div></div>
      <label class="c">Pagó<select name="payer">${ops(gente(g), e ? e.payer : me || ms[0].id)}</select></label>
      <div class="dos"><label class="c">Fecha<input type="date" name="date" value="${e ? e.date : hoy()}"></label><label class="c">Categoría<select name="cat">${ops(CATS, e ? e.cat : 'otros')}</select></label></div>
      <div><div class="c" style="margin-bottom:6px">¿Cómo se divide?</div><div class="modos">${[['igual', 'Igual'], ['montos', 'Montos'], ['porcentaje', '%'], ['partes', 'Partes']].map(([k, v]) => `<button type="button" data-m="${k}">${v}</button>`).join('')}</div><div id="partes"></div><p class="cierra" aria-live="polite"></p></div>`,
    pieOk('Guardar', e ? `<button type="button" class="btn rojo" data-act="borrar" data-id="${id}">Borrar</button>` : ''), f => {
      const desc = f.elements.desc.value.trim(), amount = parse(f.elements.amount.value);
      if (!desc) return err('Falta en qué se gastó.', f.elements.desc);
      if (!(amount > 0)) return err('Falta un monto válido.', f.elements.amount);
      const s = split(amount, d.mode, d.vals); if (s.error) return err(s.falta === undefined ? s.error : $('.cierra', dlg).textContent);
      const now = nuevoTs(e && e.updatedAt), nid = e ? id : uid(14);
      cambiar(G(), c => { c.entries[nid] = { id: nid, kind: 'gasto', desc, amount, cur: f.elements.cur.value, date: f.elements.date.value || hoy(), cat: f.elements.cat.value, payer: f.elements.payer.value, mode: d.mode, vals: { ...d.vals }, shares: s.shares, createdAt: e ? e.createdAt : now, updatedAt: now, deleted: false }; });
      dlg.close(); toast(e ? 'Gasto guardado.' : 'Gasto cargado.');
    });
    const f = $('form', dlg);
    const calc = () => {
      const a = parse(f.elements.amount.value) || 0, cur = f.elements.cur.value, s = a > 0 ? split(a, d.mode, d.vals) : {}, p = $('.cierra', dlg);
      $$('output', dlg).forEach(o => { const v = d.mode === 'porcentaje' ? Math.round(a * (d.vals[o.dataset.id] || 0) / 10000) : s.shares && s.shares[o.dataset.id]; o.textContent = v ? money(v, cur) : ''; });
      const fmt = x => (d.mode === 'montos' ? money(x, cur) : num(x) + '%');
      p.className = 'cierra ' + (s.falta ? 'debe' : 'mudo');
      p.textContent = s.falta ? (s.falta > 0 ? `Faltan ${fmt(s.falta)} por asignar.` : `Te pasaste por ${fmt(-s.falta)}.`) : s.error && s.falta === undefined ? s.error : s.shares && d.mode !== 'igual' ? 'La división cierra.' : '';
    };
    const partes = () => {
      $$('.modos button', dlg).forEach(b => b.setAttribute('aria-pressed', b.dataset.m === d.mode));
      $('#partes', dlg).innerHTML = ms.map(m => { const v = d.vals[m.id] || 0;
        return d.mode === 'igual' ? `<label class="parte simple"><span><input type="checkbox" data-v="${m.id}" ${v ? 'checked' : ''}>${esc(nom(g, m.id))}</span><output data-id="${m.id}"></output></label>`
          : `<label class="parte ${d.mode === 'montos' ? 'fija' : ''}"><span>${esc(nom(g, m.id))}</span><input data-v="${m.id}" inputmode="decimal" autocomplete="off" placeholder="${UNI[d.mode]}" value="${v ? (d.mode === 'partes' ? v : num(v)) : ''}"><output data-id="${m.id}"></output></label>`; }).join('');
      calc();
    };
    f.addEventListener('click', ev => { const b = ev.target.closest('[data-m]'); if (!b || b.dataset.m === d.mode) return;
      const a = parse(f.elements.amount.value) || 0, ids = Object.keys(d.vals).filter(k => d.vals[k] > 0), en = Object.fromEntries((ids.length ? ids : ms.map(m => m.id)).map(k => [k, 1]));
      d.mode = b.dataset.m; d.vals = d.mode === 'montos' ? (a > 0 ? Core.distribute(a, en) : {}) : d.mode === 'porcentaje' ? Core.distribute(10000, en) : en; partes(); });
    f.addEventListener('input', ev => {
      const t = ev.target; err('');
      if (t.dataset.v) d.vals[t.dataset.v] = d.mode === 'igual' ? +t.checked : d.mode === 'partes' ? Math.min(999, Math.max(0, parseInt(t.value, 10) || 0)) : Math.max(0, parse(t.value) || 0);
      if (t.name === 'cat') catTocada = true;
      if (t.name === 'desc' && !catTocada) f.elements.cat.value = Core.adivinarCat(t.value) || 'otros';
      calc();
    });
    partes();
  }
  function formPago(id, pre = {}) {
    const g = G(), e = id && g.entries[id], ms = miembros(g), me = Store.me(g.id), from = e ? e.payer : pre.from || me || ms[0].id;
    const to = e ? Object.keys(e.shares)[0] : pre.to || ms.find(m => m.id !== from).id, amt = e ? e.amount : +pre.amount || 0;
    abrir(e ? 'Editar pago' : 'Registrar pago', `<p class="mudo">Anotá plata que ya se pasó. Wasaplit no mueve dinero.</p><div class="dos"><label class="c">Pagó<select name="from">${ops(gente(g), from)}</select></label><label class="c">Recibió<select name="to">${ops(gente(g), to)}</select></label></div>
      <div class="c">Monto<div class="monto">${curSel(e ? e.cur : pre.cur || g.cur)}<input name="amount" aria-label="Monto" inputmode="decimal" autocomplete="off" placeholder="0" value="${amt ? num(amt) : ''}"></div></div>
      <div class="dos"><label class="c">Fecha<input type="date" name="date" value="${e ? e.date : hoy()}"></label><label class="c">Nota (opcional)<input name="desc" maxlength="80" autocomplete="off" placeholder="Transferencia" value="${e ? esc(e.desc) : ''}"></label></div>`,
    pieOk('Guardar pago', e ? `<button type="button" class="btn rojo" data-act="borrar" data-id="${id}">Borrar</button>` : ''), f => {
      const x = f.elements, amount = parse(x.amount.value); if (x.from.value === x.to.value) return err('Quien paga y quien recibe no pueden ser la misma persona.', x.to);
      if (!(amount > 0)) return err('Falta un monto válido.', x.amount);
      const now = nuevoTs(e && e.updatedAt), nid = e ? id : uid(14);
      cambiar(G(), c => { c.entries[nid] = { id: nid, kind: 'pago', desc: x.desc.value.trim(), amount, cur: x.cur.value, date: x.date.value || hoy(), cat: 'otros', payer: x.from.value, mode: 'montos', vals: {}, shares: { [x.to.value]: amount }, createdAt: e ? e.createdAt : now, updatedAt: now, deleted: false }; });
      dlg.close(); toast('Pago guardado.');
    });
  }
  async function copiar(txt, ok) { try { await navigator.clipboard.writeText(txt); toast(ok); return true; } catch (e) { return false; } }
  async function compartir() {
    const g = G(); if (Store.local(g.id)) return toast('Este grupo es un ejemplo y queda solo en tu navegador. Creá uno para compartirlo.');
    if (Store.online) { toast('Preparando el link…'); await Store.sync(g.id); if (Store.status === 'error') return toast('No se pudo guardar el grupo en la planilla. Revisá tu conexión y probá de nuevo.'); $('#toast').innerHTML = ''; }
    const url = await Store.link(G()), wa = 'https://wa.me/?text=' + encodeURIComponent(`Sumate a "${g.name}" en Wasaplit: ${url}`);
    abrir('Compartir grupo', `<p>${Store.online ? 'Quien abra este link entra al grupo, ve los gastos y puede cargar los suyos.' : 'El link lleva una copia del grupo como está ahora. Si después cargás más gastos, volvé a mandarlo: los cambios de los dos se unen sin pisarse.'}</p><label class="c">Link<input readonly id="url" value="${esc(url)}"></label>`, `<span class="err" role="alert"></span>${Store.online ? `<a class="btn linea" href="${esc(wa)}" target="_blank" rel="noopener">WhatsApp</a>` : ''}<button class="btn">Copiar link</button>`, async () => { if (await copiar(url, 'Link copiado.')) dlg.close(); else { err('Copialo a mano desde el campo.'); $('#url').select(); } });
  }
  function resumen(g) { const p = (id) => g.members[id].name; return `*${g.name}*: así quedan las cuentas\n` + Object.keys(balances(g)).flatMap(c => debts(g, c).map(d => `• ${p(d.from)} le pasa ${money(d.amount, c)} a ${p(d.to)}`)).join('\n'); }

  function ejemplo() {
    const ids = { a: uid(), b: uid(), c: uid(), d: uid() }, now = Date.now(), g = { id: 'ejemplo' + uid(12), name: 'Ejemplo: finde en La Paloma', cur: 'UYU', simplify: true, updatedAt: now, members: {}, entries: {} };
    [['a', 'Martín'], ['b', 'Lucía'], ['c', 'Mateo'], ['d', 'Sofía']].forEach(([k, name], pos) => { g.members[ids[k]] = { id: ids[k], name, pos, updatedAt: now, deleted: false }; });
    const add = (i, desc, monto, cat, p, quienes, dias, cur = 'UYU') => { const vals = Object.fromEntries([...quienes].map(k => [ids[k], 1])), f = new Date(now - dias * 864e5), id = uid(14); g.entries[id] = { id, kind: 'gasto', desc, amount: monto * 100, cur, date: f.toISOString().slice(0, 10), cat, payer: ids[p], mode: 'igual', vals, shares: split(monto * 100, 'igual', vals).shares, createdAt: now + i, updatedAt: now, deleted: false }; };
    add(1, 'Cabaña, dos noches', 9600, 'alojamiento', 'a', 'abcd', 6); add(2, 'Nafta ida y vuelta', 3450, 'transporte', 'c', 'abcd', 6); add(3, 'Súper', 4280, 'super', 'b', 'abcd', 5); add(4, 'Carne y carbón', 2790, 'comida', 'd', 'abcd', 5); add(5, 'Birras en el puerto', 1560, 'salidas', 'b', 'abc', 4); add(6, 'Peajes', 680, 'transporte', 'c', 'abcd', 4);
    const c = clean(g); Store.save(c); Store.setMe(c.id, ids.a); ir('#/g/' + c.id);
  }

  /* ---------- Acciones ---------- */
  const A = {
    home: () => ir('#/'), abrir: d => ir('#/g/' + d.id), entrar: d => ir('#/unirse/' + d.id), reintentar: () => { falloLista = false; home(); traerTodos(); }, nuevo: () => formGrupo(), ejemplo, ajustes: () => formGrupo(G()), gasto: () => formGasto(), 'ed-gasto': d => formGasto(d.id), 'ed-pago': d => formPago(d.id),
    saldar: d => formPago(null, d), pagar: () => formPago(), compartir, quien: () => quien(), cerrar: () => dlg.close(),
    tab: d => { st.tab = d.t; pintar(); }, soy: d => elegir(d.id),
    mas: () => { const p = $('#pers'); p.insertAdjacentHTML('beforeend', filaPer(null, p.children.length)); $('input', p.lastElementChild).focus(); },
    quitar: (d, el) => { const fila = el.closest('.per'), id = $('input', fila).dataset.id; if (id && vivos(G()).some(e => e.payer === id || id in e.shares)) return err('Esa persona tiene gastos cargados: no se puede quitar.'); fila.remove(); },
    borrar: d => { const g = G(), e = g.entries[d.id]; const marcar = del => cambiar(G(), c => { const x = c.entries[d.id]; x.deleted = del; x.updatedAt = nuevoTs(x.updatedAt); }); marcar(true); dlg.close(); toast(e.kind === 'pago' ? 'Pago borrado.' : 'Gasto borrado.', 'Deshacer', () => marcar(false)); },
    salir: () => { const g = G(); abrir('¿Quitar el grupo?', `<p>"${esc(g.name)}" se borra de este dispositivo. ${Store.online && !Store.local(g.id) ? 'El resto lo sigue viendo, y podés volver a entrar desde la lista de grupos.' : 'Si no tenés un link guardado, no se puede recuperar.'}</p>`, '<button type="button" class="btn linea" data-act="cerrar">Cancelar</button><span class="err"></span><button class="btn">Quitar grupo</button>', () => { Store.remove(g.id); dlg.close(); ir('#/'); }); },
    copiar: () => copiar(resumen(G()), 'Resumen copiado, listo para pegar en WhatsApp.').then(ok => { if (!ok) toast('El navegador no dejó copiar.'); }),
    csv: () => { const g = G(), a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([Core.csv(g)], { type: 'text/csv' })); a.download = g.name.replace(/[^\p{L}\p{N} _-]/gu, '').trim() + '.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); }
  };
  document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b) A[b.dataset.act](b.dataset, b); else if (e.target === dlg && !dlg.dataset.fija) { const r = dlg.getBoundingClientRect(); if (e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right) dlg.close(); } });
  app.addEventListener('input', e => { if (e.target.id === 'q') { st.q = e.target.value; $('#lista').innerHTML = listaHtml(G()); } });
  dlg.addEventListener('cancel', e => { if (dlg.dataset.fija) e.preventDefault(); });
  dlg.addEventListener('close', () => { if (dlg.dataset.fija && G()) quien(true); }); // algunos navegadores cierran igual con doble Esc
  addEventListener('hashchange', ruta);
  Store.onChange(pintar);
  if (Store.online) { setInterval(() => { if (document.hidden) return; if (st.gid) Store.sync(st.gid); else traerTodos(); }, 20000); document.addEventListener('visibilitychange', () => { if (!document.hidden && st.gid) Store.sync(st.gid); }); }
  ruta();
})();
