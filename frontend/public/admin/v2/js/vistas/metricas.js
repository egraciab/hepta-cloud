// Métricas del sitio: visitas, de dónde llegan y cuántos terminan en un pedido o en WhatsApp.
// Propias y sin cookies (services/metricas.js): visitantes únicos se cuentan por día.
import { html, raw, api } from '../core.js';

const RANGOS = [[1, 'Hoy'], [7, '7 días'], [30, '30 días'], [90, '90 días']];
const n = (x) => (x == null ? '—' : Number(x).toLocaleString('es-PY'));
const pct = (a, b) => (b ? `${(a * 100 / b).toLocaleString('es-PY', { maximumFractionDigits: 1 })} %` : '—');
const NOMBRE_DISP = { celular: 'Celular', compu: 'Computadora', tableta: 'Tableta' };

function delta(act, ant) {
  if (!ant) return '';
  const d = Math.round((act - ant) * 100 / ant);
  return html` · <span style="color:${d >= 0 ? 'var(--ok)' : 'var(--bad)'}">${d >= 0 ? '+' : ''}${d} %</span> vs. el período anterior`;
}

// Barras de visitas por día y, encima, los contactos (pedido o WhatsApp) como puntos
// Escala "redonda" para el eje: 1, 2 o 5 por potencia de diez
function pasoEje(max) {
  const bruto = max / 4, p = 10 ** Math.floor(Math.log10(bruto));
  return [1, 2, 5, 10].map(k => k * p).find(k => k >= bruto);
}

// El ancho es el real del contenedor: así las etiquetas se leen igual en el celular que en la compu
function grafico(serie, W = 720) {
  if (!serie.length) return '';
  W = Math.max(300, Math.round(W));
  const H = W < 500 ? 160 : 190, M = { t: 14, r: 8, b: 22, l: 34 };
  const paso1 = pasoEje(Math.max(4, ...serie.map(d => d.vistas)));
  const max = Math.ceil(Math.max(4, ...serie.map(d => d.vistas)) / paso1) * paso1;
  const paso = (W - M.l - M.r) / serie.length, ancho = Math.max(2, Math.min(28, paso * 0.7));
  const y = (v) => M.t + (H - M.t - M.b) * (1 - v / max);
  const marcas = Array.from({ length: Math.round(max / paso1) + 1 }, (_, i) => i * paso1);
  const cada = Math.ceil(serie.length / Math.max(3, Math.floor((W - M.l) / 60)));
  const etiqueta = (d) => { const [, m, dd] = d.dia.split('-'); return `${Number(dd)}/${Number(m)}`; };
  return raw(`<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Visitas por día" style="display:block">
    ${marcas.map(v => `<line x1="${M.l}" x2="${W - M.r}" y1="${y(v)}" y2="${y(v)}" stroke="var(--linea)"/><text x="${M.l - 6}" y="${y(v) + 4}" text-anchor="end" font-size="11" fill="var(--tenue)">${v}</text>`).join('')}
    ${serie.map((d, i) => {
      const x = M.l + paso * i + (paso - ancho) / 2;
      return `<rect x="${x}" y="${y(d.vistas)}" width="${ancho}" height="${Math.max(0, H - M.b - y(d.vistas))}" rx="2" fill="var(--azul)" opacity=".85"><title>${etiqueta(d)}: ${d.vistas} visitas, ${d.visitantes} visitantes, ${d.contactos} contactos</title></rect>`
        + (d.contactos ? `<circle cx="${x + ancho / 2}" cy="${y(d.vistas) - 7}" r="4" fill="#E8B84B" stroke="#fff"><title>${d.contactos} contactos</title></circle>` : '')
        + (i % cada === 0 ? `<text x="${x + ancho / 2}" y="${H - 6}" text-anchor="middle" font-size="11" fill="var(--tenue)">${etiqueta(d)}</text>` : '');
    }).join('')}
  </svg>`);
}

function lista(titulo, filas, vacio) {
  const max = Math.max(1, ...filas.map(f => f.n));
  return html`<section class="card"><div class="card-cab"><h2>${titulo}</h2></div>
    ${filas.length ? filas.map(f => html`<div class="row"><div class="flex"><div>${f.nombre}</div>
      <div class="barra" style="margin-top:4px"><i style="width:${Math.round(f.n * 100 / max)}%"></i></div></div><b>${n(f.n)}</b></div>`)
      : html`<div class="vacio">${vacio}</div>`}</section>`;
}

export async function render(v, rt, salio) {
  let dias = 30;
  try { dias = Number(localStorage.getItem('hc_metricas_dias')) || 30; } catch (e) { /* sin almacenamiento */ }
  v.innerHTML = html`<div class="cab"><div><h1>Métricas del sitio</h1><p>Visitas a cloud.hepta.com.py y cuántas terminan en un pedido o en WhatsApp. Propias y sin cookies; no cuentan los navegadores donde se entró al Admin.<span id="m-desde"></span></p></div>
    <div class="btns" id="m-rango">${RANGOS.map(([d, t]) => html`<button class="btn sm" type="button" data-d="${d}">${t}</button>`)}</div></div>
    <div id="m-cont"><div class="cargando">Cargando…</div></div>`.s;

  const cargar = async () => {
    v.querySelectorAll('#m-rango [data-d]').forEach(b => b.classList.toggle('sel', Number(b.dataset.d) === dias));
    const cont = v.querySelector('#m-cont');
    const r = await api('GET', `/admin/v2/metricas?dias=${dias}`, undefined, { silencioso: true });
    if (salio()) return;
    if (!r.success) { cont.innerHTML = html`<div class="aviso bad">${r.error || 'No se pudieron leer las métricas'}</div>`.s; return; }
    const d = r.data, e = d.eventos || {};
    const desde = v.querySelector('#m-desde');
    if (desde) desde.textContent = d.desde ? ` Se mide desde el ${d.desde.split('-').reverse().join('/')}.` : '';
    const pedidos = e.pedido ? e.pedido.n : 0, wapp = e.whatsapp ? e.whatsapp.n : 0, forms = e.formulario ? e.formulario.n : 0;
    const contactan = (e.pedido ? e.pedido.personas : 0) + (e.whatsapp ? e.whatsapp.personas : 0);
    cont.innerHTML = html`
      <section class="grid g-kpi" aria-label="Resumen">
        <div class="card kpi"><div class="l">Visitas</div><div class="v">${n(d.total.vistas)}</div><div class="s">páginas vistas${delta(d.total.vistas, d.previo.vistas)}</div></div>
        <div class="card kpi"><div class="l">Visitantes</div><div class="v">${n(d.total.visitantes)}</div><div class="s">únicos por día${delta(d.total.visitantes, d.previo.visitantes)}</div></div>
        <div class="card kpi"><div class="l">Abrieron el formulario</div><div class="v">${n(forms)}</div><div class="s">demo, consulta o contratar</div></div>
        <div class="card kpi"><div class="l">Pedidos enviados</div><div class="v">${n(pedidos)}</div><div class="s">${d.leads_web != null ? `${n(d.leads_web)} ${d.leads_web === 1 ? 'llegó' : 'llegaron'} a Leads` : 'del formulario'}</div></div>
        <div class="card kpi"><div class="l">Tocaron WhatsApp</div><div class="v">${n(wapp)}</div><div class="s">${e.pago ? `${n(e.pago.n)} ${e.pago.n === 1 ? 'fue' : 'fueron'} al pago` : 'botones del sitio'}</div></div>
        <div class="card kpi"><div class="l">Conversión</div><div class="v">${pct(contactan, d.total.visitantes)}</div><div class="s">visitantes que pidieron o escribieron</div></div>
      </section>
      <section class="card pad" style="margin-top:16px"><div style="display:flex;justify-content:space-between;align-items:baseline;gap:12px;flex-wrap:wrap;margin-bottom:6px">
        <h2 style="margin:0">Visitas por día</h2><span class="muted chico"><span style="display:inline-block;width:10px;height:10px;background:var(--azul);border-radius:2px"></span> visitas · <span style="display:inline-block;width:10px;height:10px;background:#E8B84B;border-radius:50%"></span> días con contactos</span></div>
        <div id="m-graf"></div></section>
      <div class="grid g-2" style="margin-top:16px">
        ${lista('Páginas más vistas', d.paginas.map(p => ({ nombre: p.path === '/' ? 'Portada (/)' : p.path, n: p.n })), 'Todavía sin visitas.')}
        ${lista('De dónde llegan', d.fuentes.map(f => ({ nombre: f.fuente === 'directo' ? 'Directo o sin dato' : f.fuente, n: f.n })), 'Todavía sin visitas.')}
        ${lista('Campañas (enlaces con utm)', d.campanas.map(c => ({ nombre: c.campana ? `${c.fuente} · ${c.campana}` : c.fuente, n: c.n })), 'Sin campañas: agregá ?utm_source=instagram&utm_campaign=lanzamiento a los enlaces que publiques.')}
        ${lista('Dispositivos', d.dispositivos.map(x => ({ nombre: NOMBRE_DISP[x.device] || x.device, n: x.n })), 'Todavía sin visitas.')}
      </div>`.s;
    dibujar(d);
  };

  // El gráfico se dibuja con el ancho que quedó y se rehace si cambia (girar el celular, abrir el menú)
  let ultimo = null;
  const dibujar = (d) => {
    ultimo = d || ultimo;
    const caja = v.querySelector('#m-graf'); if (!caja || !ultimo) return;
    caja.innerHTML = ultimo.dias === 1 ? html`<p class="muted">Elegí 7, 30 o 90 días para ver la evolución.</p>`.s : html`${grafico(ultimo.serie, caja.clientWidth || 720)}`.s;
  };
  let espera = null;
  const alCambiar = () => { if (salio()) { window.removeEventListener('resize', alCambiar); return; } clearTimeout(espera); espera = setTimeout(() => dibujar(), 150); };
  window.addEventListener('resize', alCambiar);

  v.querySelector('#m-rango').addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-d]'); if (!b) return;
    dias = Number(b.dataset.d);
    try { localStorage.setItem('hc_metricas_dias', String(dias)); } catch (e) { /* sin almacenamiento */ }
    cargar();
  });
  cargar();
}
