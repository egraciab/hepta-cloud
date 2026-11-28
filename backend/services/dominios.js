// ============================================================
//  HEPTA CLOUD — Dominios gestionados: vencimiento ante NIC.PY y avisos (n97)
//
//  La lista sale de dos lados: los dominios cargados en managed_domains (con su vencimiento) y los que se usan en
//  algún servicio (dominio propio de un tenant, dominio de correo) aunque todavía no estén cargados: esos aparecen
//  como "sin vencimiento cargado", para que no quede ninguno afuera.
//
//  Avisos por correo a los 30, 7 y 1 días, y el día que vence. Se revisa al arrancar y cada 6 horas; cada umbral
//  se avisa una sola vez por fecha (alert_sent_days), y al cargar una fecha nueva (renovación) vuelve a empezar.
// ============================================================
const pool = require('../config/db');
const { enviarCorreo, marco, escapeHtml } = require('./correo');

const UMBRALES = [30, 7, 1, 0];
const AVISO_DIAS = 30, FALLA_DIAS = 7;
const DOMINIO = /^(?=.{4,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;
// Segundos niveles de .py (com.py, org.py…): el registrable es el de tres partes
const SEGUNDO_NIVEL_PY = new Set(['com', 'org', 'net', 'edu', 'gov', 'mil', 'coop', 'una', 'abo', 'nom']);

function registrable(host) {
  const p = String(host || '').toLowerCase().replace(/\.$/, '').split('.').filter(Boolean);
  if (p.length < 2) return null;
  const n = p[p.length - 1] === 'py' && SEGUNDO_NIVEL_PY.has(p[p.length - 2]) ? 3 : 2;
  return p.length >= n ? p.slice(-n).join('.') : null;
}

// Días que faltan (en la zona de Paraguay): 0 = vence hoy, negativo = vencido
function diasHasta(fecha, hoy = new Date()) {
  if (!fecha) return null;
  const f = typeof fecha === 'string' ? fecha.slice(0, 10) : fecha.toISOString().slice(0, 10);
  const h = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Asuncion' }).format(hoy);
  return Math.round((Date.parse(f + 'T00:00:00Z') - Date.parse(h + 'T00:00:00Z')) / 86400000);
}

function estadoDe(d) {
  if (!d.managed) return 'ok';
  if (d.dias === null) return 'aviso';
  if (d.dias <= FALLA_DIAS) return 'falla';
  if (d.dias <= AVISO_DIAS) return 'aviso';
  return 'ok';
}

async function detectados() {
  const usos = new Map();
  const sumar = (host, uso) => {
    const d = registrable(host);
    if (!d) return;
    if (!usos.has(d)) usos.set(d, []);
    usos.get(d).push(uso);
  };
  const { rows: ten } = await pool.query(
    "SELECT custom_domain, COALESCE(label, db_name) AS nombre FROM instances WHERE custom_domain IS NOT NULL AND custom_domain <> '' AND status <> 'cancelled'");
  ten.forEach(t => sumar(t.custom_domain, `HEPTA ERP · ${t.nombre}`));
  const { rows: mail } = await pool.query('SELECT domain FROM mail_domains');
  mail.forEach(m => sumar(m.domain, `HEPTA Mail · ${m.domain}`));
  return usos;
}

async function listar() {
  const [{ rows }, usos] = await Promise.all([pool.query('SELECT * FROM managed_domains ORDER BY domain'), detectados()]);
  const lista = rows.map(r => ({ ...r, expires_on: r.expires_on ? r.expires_on.toISOString().slice(0, 10) : null, usos: usos.get(r.domain) || [], cargado: true }));
  for (const [dom, u] of usos) if (!rows.some(r => r.domain === dom)) lista.push({ domain: dom, managed: true, expires_on: null, registrar: 'NIC.PY', notes: null, usos: u, cargado: false });
  for (const d of lista) { d.dias = diasHasta(d.expires_on); d.estado = estadoDe(d); }
  const ORD = { falla: 0, aviso: 1, ok: 2 };
  return lista.sort((a, b) => ORD[a.estado] - ORD[b.estado] || (a.dias ?? -1e9) - (b.dias ?? -1e9) || a.domain.localeCompare(b.domain));
}

async function guardar(domain, { managed = true, expires_on = null, notes = null, registrar = 'NIC.PY' }, userId) {
  const r = await pool.query(
    `INSERT INTO managed_domains (domain, managed, expires_on, notes, registrar, updated_by)
     VALUES ($1, $2, $3, $4, $5, $6)
     ON CONFLICT (domain) DO UPDATE SET managed = EXCLUDED.managed, notes = EXCLUDED.notes, registrar = EXCLUDED.registrar,
       updated_by = EXCLUDED.updated_by, updated_at = now(),
       -- fecha nueva (renovación): los avisos vuelven a empezar
       alert_sent_days = CASE WHEN managed_domains.expires_on IS DISTINCT FROM EXCLUDED.expires_on THEN NULL ELSE managed_domains.alert_sent_days END,
       expires_on = EXCLUDED.expires_on
     RETURNING *`, [domain, managed, expires_on, notes, registrar, userId]);
  return r.rows[0];
}

// ── Para el panel Estado ──
async function grupoEstado() {
  const lista = (await listar()).filter(d => d.managed);
  const item = (d) => ({ estado: d.estado, nombre: d.domain, enlace: '#/servicios/dominios',
    detalle: d.dias === null ? 'sin vencimiento cargado' : d.dias < 0 ? `venció hace ${-d.dias} días (${d.expires_on})`
      : d.dias === 0 ? `vence hoy (${d.expires_on})` : `vence en ${d.dias} días (${d.expires_on})` });
  const proximos = lista.filter(d => d.dias !== null && d.dias <= AVISO_DIAS);
  const sinFecha = lista.filter(d => d.dias === null);
  const chequeos = [];
  const peor = proximos.some(d => d.estado === 'falla') ? 'falla' : proximos.length ? 'aviso' : 'ok';
  chequeos.push({ estado: lista.length ? peor : 'ok', nombre: 'Vencimientos en NIC.PY',
    detalle: !lista.length ? 'no hay dominios gestionados cargados'
      : proximos.length ? `${proximos.length} ${proximos.length === 1 ? 'vence' : 'vencen'} en 30 días o menos`
      : `ninguno vence en los próximos 30 días${lista.some(d => d.dias !== null) ? ` · el próximo: ${lista.filter(d => d.dias !== null).sort((a, b) => a.dias - b.dias)[0].domain}, en ${lista.filter(d => d.dias !== null).sort((a, b) => a.dias - b.dias)[0].dias} días` : ''}`,
    items: lista.filter(d => d.dias !== null).map(item) });
  if (sinFecha.length) chequeos.push({ estado: 'aviso', nombre: 'Dominios en uso sin vencimiento cargado',
    detalle: `${sinFecha.length}: ${sinFecha.map(d => d.domain).join(', ')}`, items: sinFecha.map(item) });
  return { id: 'dominios', nombre: 'Dominios', enlace: '#/servicios/dominios', chequeos };
}

// ── Avisos por correo ──
async function destinatario() {
  const { rows } = await pool.query("SELECT key, value FROM site_config WHERE key IN ('notify_dominios_email','notify_leads_email','contact_email')");
  const c = Object.fromEntries(rows.map(r => [r.key, r.value]));
  return c.notify_dominios_email || c.notify_leads_email || c.contact_email || null;
}

async function revisarAvisos({ enviar = enviarCorreo, hoy = new Date() } = {}) {
  const { rows } = await pool.query('SELECT * FROM managed_domains WHERE managed AND expires_on IS NOT NULL');
  const enviados = [];
  for (const r of rows) {
    const dias = diasHasta(r.expires_on, hoy);
    const umbral = UMBRALES.filter(u => dias <= u).pop();       // el más chico que ya se alcanzó
    if (umbral === undefined || (r.alert_sent_days !== null && r.alert_sent_days <= umbral)) continue;
    const para = await destinatario();
    if (!para) { console.error('[dominios] sin destinatario para el aviso (notify_dominios_email)'); return enviados; }
    const fecha = r.expires_on.toISOString().slice(0, 10);
    const cuando = dias < 0 ? `venció hace ${-dias} días` : dias === 0 ? 'vence hoy' : `vence en ${dias} ${dias === 1 ? 'día' : 'días'}`;
    const ok = await enviar({ to: para, subject: `${dias <= FALLA_DIAS ? '⚠ ' : ''}${r.domain} ${cuando} (NIC.PY)`,
      html: marco(`${r.domain} ${cuando}`, `<p>El dominio <b>${escapeHtml(r.domain)}</b> vence ante ${escapeHtml(r.registrar)} el <b>${fecha}</b>.</p>
        <p>Renovalo en NIC.PY y, cuando se acredite, cargá la fecha nueva en el Admin (Servicios → Dominios). Hasta entonces este aviso se repite a los 7 días, a 1 día y el día del vencimiento.</p>
        <p style="color:#6B7280;font-size:13px">Con el dominio vencido dejan de andar el sitio, el ERP y el correo del cliente.</p>`) });
    if (ok) {
      await pool.query('UPDATE managed_domains SET alert_sent_days = $2 WHERE domain = $1', [r.domain, umbral]);
      enviados.push({ domain: r.domain, umbral });
    }
  }
  return enviados;
}

function programarAvisos() {
  const correr = () => revisarAvisos().then(e => e.length && console.log('[dominios] avisos:', e.map(x => `${x.domain}@${x.umbral}`).join(', ')))
    .catch(err => console.error('[dominios] revisión de avisos:', err.message));
  setTimeout(correr, 60 * 1000).unref();
  setInterval(correr, 6 * 3600 * 1000).unref();
}

module.exports = { DOMINIO, registrable, diasHasta, listar, guardar, grupoEstado, revisarAvisos, programarAvisos };
