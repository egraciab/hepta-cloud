// ============================================================
//  HEPTA CLOUD — Métricas del sitio (visitas y conversiones), propias y sin cookies
//
//  El sitio avisa cada página vista y algunos eventos (abrir el formulario, mandar un pedido, tocar WhatsApp o
//  el pago) con POST /api/m. No se guarda la IP ni nada que siga a una persona: `visitante` es un hash de
//  IP + navegador con una sal que cambia cada día, que solo sirve para contar visitantes únicos de ese día.
//  Los robots (por su navegador) no cuentan. Lo de más de 13 meses se borra solo.
// ============================================================
const crypto = require('crypto');
const pool = require('../config/db');

const ROBOT = /bot|crawl|spider|slurp|headless|phantom|puppeteer|playwright|selenium|webdriver|python|curl|wget|httpclient|okhttp|axios|node-fetch|undici|go-http|java\/|libwww|scrapy|facebookexternalhit|whatsapp|telegrambot|lighthouse|pingdom|uptime|monitor|preview/i;
const EVENTOS = new Set(['formulario', 'pedido', 'whatsapp', 'pago', 'plan', 'adicional']);
const PROPIOS = /(^|\.)hepta\.com\.py$/i;
const RETENCION_DIAS = 400;

// Sal del día: deriva del secreto del servidor y de la fecha (en Paraguay). No se guarda en ningún lado.
function sal(hoy = new Date()) {
  const dia = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Asuncion' }).format(hoy);
  return crypto.createHmac('sha256', String(process.env.JWT_SECRET || 'hc')).update('metricas:' + dia).digest();
}
const txt = (v, n) => (v == null ? null : String(v).replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, n) || null);

function dispositivo(ua) {
  if (/ipad|tablet|kindle|silk/i.test(ua) || (/android/i.test(ua) && !/mobile/i.test(ua))) return 'tableta';
  if (/mobi|iphone|android/i.test(ua)) return 'celular';
  return 'compu';
}

// Solo el camino de la página: sin parámetros (salvo los utm, que vienen aparte) ni fragmento
function camino(p) {
  const s = String(p || '/').split(/[?#]/)[0].replace(/\/{2,}/g, '/');
  return /^\/[\w\-./]*$/.test(s) ? s.slice(0, 200) : '/';
}

function hostDe(ref) {
  try {
    const h = new URL(ref).hostname.toLowerCase().replace(/^www\./, '');
    return PROPIOS.test(h) ? null : h.slice(0, 120);      // navegación interna no es "de dónde llegó"
  } catch (e) { return null; }
}

// Límite por visitante (en memoria): un navegador que manda cientos por hora es un robot o un error
const cuenta = new Map();
function demasiado(clave) {
  const ahora = Date.now(), v = cuenta.get(clave);
  if (!v || ahora - v.desde > 3600000) { cuenta.set(clave, { desde: ahora, n: 1 }); return false; }
  v.n++;
  if (cuenta.size > 20000) for (const [k, x] of cuenta) if (ahora - x.desde > 3600000) cuenta.delete(k);
  return v.n > 300;
}

// Devuelve true si se anotó, false si se descartó (robot, admin/portal, datos raros o exceso)
async function registrar({ ip, ua, body }) {
  ua = String(ua || '');
  if (!ua || ROBOT.test(ua)) return false;
  const b = body && typeof body === 'object' ? body : {};
  const kind = b.t === 'e' ? 'evento' : b.t === 'v' ? 'vista' : null;
  if (!kind) return false;
  const path = camino(b.p);
  if (/^\/(admin|portal|api)(\/|$)/.test(path)) return false;
  const evento = kind === 'evento' ? txt(b.e, 40) : null;
  if (kind === 'evento' && !EVENTOS.has(evento)) return false;
  const visitante = crypto.createHash('sha256').update(sal()).update(String(ip || '')).update(ua).digest('hex').slice(0, 16);
  if (demasiado(visitante)) return false;
  const u = b.u && typeof b.u === 'object' ? b.u : {};
  await pool.query(
    `INSERT INTO web_hits (kind, evento, etiqueta, path, ref_host, utm_source, utm_medium, utm_campaign, device, visitante)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
    [kind, evento, kind === 'evento' ? txt(b.l, 60) : null, path, kind === 'vista' ? hostDe(b.r) : null,
      txt(u.s, 60), txt(u.m, 60), txt(u.c, 80), dispositivo(ua), visitante]);
  return true;
}

// ── Resumen para el Admin ──
async function resumen(dias = 30) {
  dias = [1, 7, 30, 90].includes(Number(dias)) ? Number(dias) : 30;
  const TZ = "'America/Asuncion'";
  // Rango: hoy y los (dias-1) anteriores, en hora de Paraguay; y el mismo largo justo antes, para comparar
  const rango = `(date_trunc('day', now() AT TIME ZONE ${TZ}) - make_interval(days => $1::int - 1)) AT TIME ZONE ${TZ}`;
  const previo = `(date_trunc('day', now() AT TIME ZONE ${TZ}) - make_interval(days => 2 * $1::int - 1)) AT TIME ZONE ${TZ}`;
  const q = (sql) => pool.query(sql, [dias]).then(r => r.rows);
  const [tot, prev, serie, paginas, fuentes, campanas, disp, eventos, leads, inicio] = await Promise.all([
    q(`SELECT count(*) FILTER (WHERE kind='vista')::int AS vistas,
              (SELECT count(*)::int FROM (SELECT DISTINCT visitante, (at AT TIME ZONE ${TZ})::date FROM web_hits WHERE kind='vista' AND at >= ${rango}) x) AS visitantes
         FROM web_hits WHERE at >= ${rango}`),
    q(`SELECT count(*) FILTER (WHERE kind='vista')::int AS vistas,
              (SELECT count(*)::int FROM (SELECT DISTINCT visitante, (at AT TIME ZONE ${TZ})::date FROM web_hits WHERE kind='vista' AND at >= ${previo} AND at < ${rango}) x) AS visitantes
         FROM web_hits WHERE at >= ${previo} AND at < ${rango}`),
    q(`SELECT to_char(d, 'YYYY-MM-DD') AS dia,
              (SELECT count(*)::int FROM web_hits WHERE kind='vista' AND (at AT TIME ZONE ${TZ})::date = d) AS vistas,
              (SELECT count(DISTINCT visitante)::int FROM web_hits WHERE kind='vista' AND (at AT TIME ZONE ${TZ})::date = d) AS visitantes,
              (SELECT count(*)::int FROM web_hits WHERE kind='evento' AND evento IN ('pedido','whatsapp') AND (at AT TIME ZONE ${TZ})::date = d) AS contactos
         FROM generate_series((now() AT TIME ZONE ${TZ})::date - ($1::int - 1), (now() AT TIME ZONE ${TZ})::date, interval '1 day') d`),
    q(`SELECT path, count(*)::int AS n FROM web_hits WHERE kind='vista' AND at >= ${rango} GROUP BY path ORDER BY n DESC LIMIT 8`),
    q(`SELECT COALESCE(ref_host, 'directo') AS fuente, count(*)::int AS n FROM web_hits WHERE kind='vista' AND at >= ${rango} GROUP BY 1 ORDER BY n DESC LIMIT 8`),
    q(`SELECT utm_source AS fuente, COALESCE(utm_campaign, '') AS campana, count(*)::int AS n FROM web_hits
        WHERE kind='vista' AND utm_source IS NOT NULL AND at >= ${rango} GROUP BY 1, 2 ORDER BY n DESC LIMIT 8`),
    q(`SELECT device, count(*)::int AS n FROM web_hits WHERE kind='vista' AND at >= ${rango} GROUP BY device ORDER BY n DESC`),
    q(`SELECT evento, count(*)::int AS n, count(DISTINCT visitante)::int AS personas FROM web_hits WHERE kind='evento' AND at >= ${rango} GROUP BY evento`),
    // Leads del sitio solo desde que se mide: si no, el número no se puede comparar con los pedidos contados
    q(`SELECT count(*)::int AS n FROM leads WHERE source = 'website'
        AND created_at >= GREATEST(${rango}, (SELECT COALESCE(min(at), now()) FROM web_hits))`).catch(() => [{ n: null }]),
    q(`SELECT to_char(min(at) AT TIME ZONE ${TZ}, 'YYYY-MM-DD') AS desde FROM web_hits WHERE $1::int > 0`),
  ]);
  const ev = Object.fromEntries(eventos.map(e => [e.evento, e]));
  return { dias, total: tot[0], previo: prev[0], serie, paginas, fuentes, campanas, dispositivos: disp, eventos: ev, leads_web: leads[0].n, desde: inicio[0].desde };
}

async function purgar() {
  const r = await pool.query(`DELETE FROM web_hits WHERE at < now() - make_interval(days => $1)`, [RETENCION_DIAS]);
  return r.rowCount;
}
function programarPurga() {
  const correr = () => purgar().then(n => n && console.log(`[metricas] borradas ${n} visitas de más de ${RETENCION_DIAS} días`))
    .catch(err => { if (!/web_hits/.test(err.message)) console.error('[metricas] purga:', err.message); });
  setTimeout(correr, 90 * 1000).unref();
  setInterval(correr, 24 * 3600 * 1000).unref();
}

module.exports = { registrar, resumen, purgar, programarPurga, _test: { camino, hostDe, dispositivo } };
