// Estado: ERP, Mail, Drive, respaldos, energía y la vista de afuera, de un vistazo. Lo que está mal va primero.
// Los datos los junta el backend (GET /admin/v2/estado, guardado 60 s); acá solo se pintan y se renuevan
// cada minuto mientras la pantalla esté abierta y visible. Desde el 29-dic, además: curvas de las últimas
// horas (GET /estado/series: latencia por servicio y UPS) e incidentes con duración (GET /estado/incidentes).
import { html, raw, api, hace } from '../core.js';

export const ETIQUETA = { ok: 'En orden', aviso: 'Para mirar', falla: 'Falla', sin_dato: 'Sin dato' };
export const CHIP = { ok: 'ok', aviso: 'warn', falla: 'bad', sin_dato: 'mute' };
const PUNTO = { ok: 'ok', aviso: 'warn', falla: 'bad', sin_dato: '' };
const ORDEN = { falla: 0, aviso: 1, sin_dato: 2, ok: 3 };
const CADA_MS = 60000;
const RANGOS = [[6, '6 h'], [24, '24 h'], [168, '7 días'], [720, '30 días']];

export function resumen(d) {
  if (d.estado === 'ok') return html`<span class="chip ok">Todo en orden</span>`;
  const n = d.cuenta.falla + d.cuenta.aviso + d.cuenta.sin_dato;
  return html`<span class="chip ${CHIP[d.estado]}">${n} ${n === 1 ? 'área' : 'áreas'} para revisar</span>`;
}

// ── Curvas ───────────────────────────────────────────────────
// Mini curva (sparkline) de una serie [[t, v], …]. Sin ejes: el valor actual va al lado en texto.
export function sparkline(puntos, { ancho = 120, alto = 26, color = 'var(--azul)', titulo = '' } = {}) {
  if (!puntos || puntos.length < 2) return raw(`<span class="spk vacio-spk" title="todavía sin historia">·</span>`);
  const vs = puntos.map(p => p[1]);
  const min = Math.min(...vs), max = Math.max(...vs), rango = max - min || 1;
  const t0 = puntos[0][0], t1 = puntos[puntos.length - 1][0], dt = t1 - t0 || 1;
  const x = (t) => ((t - t0) / dt) * (ancho - 2) + 1;
  const y = (v) => alto - 2 - ((v - min) / rango) * (alto - 4);
  const d = puntos.map((p, i) => `${i ? 'L' : 'M'}${x(p[0]).toFixed(1)} ${y(p[1]).toFixed(1)}`).join(' ');
  const ult = puntos[puntos.length - 1];
  return raw(`<svg class="spk" viewBox="0 0 ${ancho} ${alto}" width="${ancho}" height="${alto}" role="img" aria-label="${titulo}"><title>${titulo} · mín ${fmt(min)} · máx ${fmt(max)}</title>
    <path d="${d}" fill="none" stroke="${color}" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"/>
    <circle cx="${x(ult[0]).toFixed(1)}" cy="${y(ult[1]).toFixed(1)}" r="2.2" fill="${color}"/></svg>`);
}

// Curva con ejes para la tarjeta de Energía (varias series, misma escala de tiempo, cada una con su escala).
export function curva(series, { ancho = 560, alto = 150 } = {}) {
  const con = series.filter(s => s.puntos && s.puntos.length > 1);
  if (!con.length) return html`<div class="muted chico" style="padding:6px 16px 12px">Las curvas aparecen cuando haya al menos dos reportes guardados (cada 5 min).</div>`;
  const M = { t: 10, r: 28, b: 22, l: 28 };
  const t0 = Math.min(...con.map(s => s.puntos[0][0])), t1 = Math.max(...con.map(s => s.puntos[s.puntos.length - 1][0])), dt = t1 - t0 || 1;
  const x = (t) => M.l + ((t - t0) / dt) * (ancho - M.l - M.r);
  const horas = dt / 3600;
  const marcasT = Array.from({ length: 5 }, (_, i) => t0 + (dt * i) / 4);
  const etq = (t) => { const d = new Date(t * 1000); return horas > 48 ? d.toLocaleDateString('es-PY', { day: 'numeric', month: 'short' }) : d.toLocaleTimeString('es-PY', { hour: '2-digit', minute: '2-digit', hour12: false }); };
  const trazos = con.map((s) => {
    const vs = s.puntos.map(p => p[1]);
    const min = Math.min(0, ...vs), max = Math.max(...vs) || 1, rango = max - min || 1;
    const y = (v) => M.t + (alto - M.t - M.b) * (1 - (v - min) / rango);
    const d = s.puntos.map((p, i) => `${i ? 'L' : 'M'}${x(p[0]).toFixed(1)} ${y(p[1]).toFixed(1)}`).join(' ');
    return `<path d="${d}" fill="none" stroke="${s.color}" stroke-width="1.8" stroke-linejoin="round"><title>${s.nombre}</title></path>`;
  }).join('');
  const leyenda = con.map(s => html`<span class="chico" style="display:inline-flex;align-items:center;gap:6px;margin-right:14px"><i style="width:14px;height:3px;border-radius:2px;background:${s.color};display:inline-block"></i>${s.nombre} <b>${fmt(s.puntos[s.puntos.length - 1][1])}</b></span>`).join('');
  return html`<div style="padding:4px 16px 12px">${raw(`<svg viewBox="0 0 ${ancho} ${alto}" width="100%" role="img" aria-label="Energía en el tiempo" style="display:block">
    ${marcasT.map(t => `<line x1="${x(t).toFixed(1)}" x2="${x(t).toFixed(1)}" y1="${M.t}" y2="${alto - M.b}" stroke="var(--linea)"/><text x="${x(t).toFixed(1)}" y="${alto - 6}" text-anchor="middle" font-size="11" fill="var(--tenue)">${etq(t)}</text>`).join('')}
    ${trazos}</svg>`)}<div style="margin-top:6px">${raw(leyenda)}</div></div>`;
}

const fmt = (v) => (Math.abs(v) >= 100 ? Math.round(v).toLocaleString('es-PY') : Number(v).toLocaleString('es-PY', { maximumFractionDigits: 1 }));
const minutos = (m) => (m < 60 ? `${m} min` : m < 1440 ? `${Math.floor(m / 60)} h ${m % 60 ? (m % 60) + ' min' : ''}`.trim() : `${Math.floor(m / 1440)} d ${Math.floor((m % 1440) / 60)} h`);

// ── Tarjetas ─────────────────────────────────────────────────
function chequeo(x) {
  const fila = html`<span class="punto ${PUNTO[x.estado]}" title="${ETIQUETA[x.estado]}"></span>
    <div class="flex"><b>${x.nombre}</b><div class="${x.estado === 'ok' ? 'muted' : ''} chico" ${raw(x.estado === 'falla' ? 'style="color:var(--bad)"' : x.estado === 'aviso' ? 'style="color:var(--warn)"' : '')}>${x.detalle}</div></div>
    ${x.serie ? html`<span class="spk-cont" data-serie="${x.serie}" data-unidad="${x.unidad || ''}" title="últimas horas"></span>` : ''}`;
  if (!x.items || !x.items.length) return html`<div class="row">${fila}</div>`;
  const items = [...x.items].sort((a, b) => ORDEN[a.estado] - ORDEN[b.estado]);
  // Si hay alguno caído, se abre solo
  return html`<details class="det" ${raw(items.some(i => i.estado !== 'ok') ? 'open' : '')}><summary class="row">${fila}<span class="muted chico">${items.length}</span></summary>
    ${items.map(i => html`<div class="row sub"><span class="punto ${PUNTO[i.estado]}"></span><div class="flex">${i.enlace ? html`<a href="${i.enlace}">${i.nombre}</a>` : i.nombre}<div class="muted chico">${i.detalle}</div></div></div>`)}</details>`;
}

function grupo(g) {
  const conCurva = g.chequeos.find(x => x.series && x.series.length);
  return html`<section class="card estado-${g.estado}" aria-labelledby="g-${g.id}" data-grupo="${g.id}">
    <div class="card-cab"><h2 id="g-${g.id}">${g.enlace ? html`<a href="${g.enlace}" class="sin-subrayado">${g.nombre}</a>` : g.nombre}</h2><span class="chip ${CHIP[g.estado]}">${ETIQUETA[g.estado]}</span></div>
    ${g.nota ? html`<div class="muted chico" style="padding:0 16px 10px">${g.nota}</div>` : ''}
    ${g.chequeos.map(chequeo)}
    ${conCurva ? html`<div class="curva-cont" data-series="${conCurva.series.map(s => s[0]).join(',')}" data-nombres="${conCurva.series.map(s => s[1]).join('|')}"><div class="esqueleto" style="height:150px;margin:6px 16px 12px"></div></div>` : ''}</section>`;
}

function tarjetaIncidentes(inc, horas) {
  if (!inc) return '';
  const abiertos = inc.lista.filter(i => !i.hasta);
  const estado = abiertos.length ? 'falla' : inc.lista.length ? 'aviso' : 'ok';
  const dias = inc.dias, sdias = dias === 1 ? '1 día' : `${dias} días`;
  const peor = inc.resumen[0];
  const resumen = inc.lista.length
    ? html`${inc.lista.length} ${inc.lista.length === 1 ? 'incidente' : 'incidentes'} en ${sdias} · el servicio más afectado: <b>${peor.nombre}</b> (${minutos(peor.minutos)} caído, disponibilidad ${peor.disponibilidad.toLocaleString('es-PY', { maximumFractionDigits: 2 })} %)`
    : html`Sin incidentes ${dias === 1 ? 'en el último día' : `en los últimos ${dias} días`}.`;
  return html`<section class="card estado-${estado}" aria-labelledby="g-incidentes">
    <div class="card-cab"><h2 id="g-incidentes">Incidentes</h2><span class="chip ${CHIP[estado]}">${abiertos.length ? `${abiertos.length} en curso` : inc.lista.length ? `${inc.lista.length} en ${sdias}` : 'Sin incidentes'}</span></div>
    <div class="muted chico" style="padding:0 16px 10px">Cada vez que un chequeo del vigía pasa de bien a mal se anota uno; al volver, se cierra. ${resumen}</div>
    ${inc.resumen.slice(0, 6).map(r => html`<div class="row"><span class="punto ${r.abierto ? 'bad' : 'warn'}"></span><div class="flex"><b>${r.nombre}</b><div class="muted chico">${r.incidentes} ${r.incidentes === 1 ? 'vez' : 'veces'} · ${minutos(r.minutos)} en total · disponibilidad ${r.disponibilidad.toLocaleString('es-PY', { maximumFractionDigits: 2 })} %</div></div></div>`)}
    ${inc.lista.length ? html`<details class="det"><summary class="row"><span class="punto"></span><div class="flex"><b>Detalle</b><div class="muted chico">los últimos ${Math.min(inc.lista.length, 40)}</div></div><span class="muted chico">${inc.lista.length}</span></summary>
      ${inc.lista.slice(0, 40).map(i => html`<div class="row sub"><span class="punto ${i.hasta ? 'warn' : 'bad'}"></span><div class="flex">${i.nombre} <span class="muted chico">· ${new Date(i.desde).toLocaleString('es-PY', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })} · ${i.hasta ? minutos(i.minutos) : 'en curso'}</span><div class="muted chico">${i.motivo}</div></div></div>`)}</details>` : ''}
  </section>`;
}

export async function render(v, rt, salio) {
  let horas = 24;
  try { horas = Number(localStorage.getItem('hc_estado_horas')) || 24; } catch (e) { /* sin almacenamiento */ }
  v.innerHTML = html`<div class="cab"><div><h1>Estado</h1><p>ERP, correo, Drive, respaldos, energía y lo que ve un cliente desde afuera. Se actualiza solo cada minuto.</p></div>
      <div class="btns"><span id="e-res"></span><span class="muted chico" id="e-hora"></span>
        <span id="e-rango" class="btns" style="margin-left:8px">${RANGOS.map(([h, t]) => html`<button class="btn sm ${h === horas ? 'pri' : ''}" type="button" data-h="${h}">${t}</button>`)}</span>
        <button class="btn sm" type="button" id="e-re">Actualizar</button></div></div>
    <div id="e-grupos" class="grid g-2">${[1, 2, 3, 4].map(() => html`<div class="card pad"><div class="esqueleto" style="height:120px"></div></div>`)}</div>`.s;
  const btn = v.querySelector('#e-re');
  let ultimo = null;

  const pintarCurvas = async () => {
    // Qué series pide la pantalla: las de cada chequeo (latencia) y las de las tarjetas con curva (UPS)
    const claves = new Set();
    v.querySelectorAll('.spk-cont').forEach(e => claves.add(e.dataset.serie));
    v.querySelectorAll('.curva-cont').forEach(e => e.dataset.series.split(',').forEach(k => claves.add(k)));
    if (!claves.size) return;
    const r = await api('GET', `/admin/v2/estado/series?claves=${encodeURIComponent([...claves].join(','))}&horas=${horas}`, undefined, { silencioso: true });
    if (salio() || !r.success) return;
    const s = r.data;
    v.querySelectorAll('.spk-cont').forEach(e => {
      const p = s[e.dataset.serie] || [];
      const ult = p.length ? p[p.length - 1][1] : null;
      e.innerHTML = html`${sparkline(p, { titulo: `latencia, últimas ${horas} h` })}${ult != null ? html`<span class="muted chico" style="min-width:52px;text-align:right">${fmt(ult)} ${e.dataset.unidad}</span>` : ''}`.s;
    });
    const colores = ['var(--azul)', '#F79009', '#12B76A', '#7F77DD'];
    v.querySelectorAll('.curva-cont').forEach(e => {
      const nombres = e.dataset.nombres.split('|');
      e.innerHTML = curva(e.dataset.series.split(',').map((k, i) => ({ nombre: nombres[i] || k, puntos: s[k] || [], color: colores[i % colores.length] }))).s;
    });
  };

  const pintarIncidentes = async () => {
    const r = await api('GET', `/admin/v2/estado/incidentes?dias=${Math.max(1, Math.ceil(horas / 24))}`, undefined, { silencioso: true });
    if (salio() || !r.success) return;
    const viejo = v.querySelector('[aria-labelledby="g-incidentes"]');
    const nuevo = document.createElement('div'); nuevo.innerHTML = tarjetaIncidentes(r.data, horas).s;
    if (viejo) viejo.replaceWith(nuevo.firstElementChild); else v.querySelector('#e-grupos').appendChild(nuevo.firstElementChild);
  };

  const pintar = (d) => {
    ultimo = d;
    v.querySelector('#e-res').innerHTML = resumen(d).s;
    v.querySelector('#e-hora').textContent = `revisado ${hace(d.revisado)}`;
    v.querySelector('#e-hora').title = new Date(d.revisado).toLocaleString('es-PY');
    const grupos = [...d.grupos].sort((a, b) => ORDEN[a.estado] - ORDEN[b.estado]);
    v.querySelector('#e-grupos').innerHTML = grupos.map(grupo).join('');
    pintarCurvas();
    pintarIncidentes();
  };

  const cargar = async (fresco) => {
    btn.disabled = true; btn.textContent = 'Revisando…';
    const r = await api('GET', `/admin/v2/estado${fresco ? '?fresco=1' : ''}`, undefined, { silencioso: true });
    if (salio()) return;
    btn.disabled = false; btn.textContent = 'Actualizar';
    if (!r.success) {
      if (!ultimo) v.querySelector('#e-grupos').innerHTML = html`<div class="aviso bad">${r.error || 'No se pudo revisar el estado'}</div>`.s;
      else v.querySelector('#e-hora').textContent = `no se pudo actualizar · ${hace(ultimo.revisado)}`;
      return;
    }
    pintar(r.data);
    window.dispatchEvent(new CustomEvent('hc:estado', { detail: r.data }));
  };

  btn.addEventListener('click', () => cargar(true));
  v.querySelector('#e-rango').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-h]'); if (!b) return;
    horas = Number(b.dataset.h);
    try { localStorage.setItem('hc_estado_horas', String(horas)); } catch (err) { /* sin almacenamiento */ }
    v.querySelectorAll('#e-rango button').forEach(x => x.classList.toggle('pri', x === b));
    if (ultimo) { pintarCurvas(); pintarIncidentes(); }
  });
  await cargar(false);
  // Renovar cada minuto mientras la pantalla siga abierta (y la pestaña a la vista)
  const t = setInterval(() => {
    if (salio()) return clearInterval(t);
    if (!document.hidden) cargar(false);
    else if (ultimo) v.querySelector('#e-hora').textContent = `revisado ${hace(ultimo.revisado)}`;
  }, CADA_MS);
}
