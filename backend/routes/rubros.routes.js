// ============================================================
//  HEPTA CLOUD — Páginas de rubro: /rubros y /rubros/<slug>
//  El HTML lo genera tools/rubros/build.js en frontend/public/rubros/ (estático, se commitea).
//
//  Borradores: los rubros de site_config.rubros_borrador (lista separada por comas; si la clave no existe,
//  'gastronomia', que espera la pantalla de cocina) no aparecen en el índice, el pie ni el sitemap, y su página
//  solo se ve con sesión de Admin: para el resto es una 404 con noindex. La 404 trae un cargador chico que, si
//  en ese navegador hay sesión de Admin (hc_admin_token), pide la página a /api/admin/rubros/borrador/<slug> y la
//  muestra. Para publicar un rubro: sacarlo de rubros_borrador (Admin → Configuración, o SQL) — sin deploy.
// ============================================================
const express = require('express');
const fs = require('fs');
const path = require('path');
const pool = require('../config/db');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const FRONTEND = process.env.FRONTEND_PATH || path.join(__dirname, '..', '..', 'frontend');
const DIR = path.join(FRONTEND, 'public', 'rubros');
const NO_ENCONTRADA = path.join(FRONTEND, 'public', '404.html');
const BORRADOR_POR_DEFECTO = 'gastronomia';

const router = express.Router();

// ── Archivos (se vuelven a leer si cambian: frontend va montado como volumen) ──
const cache = new Map();
function leer(nombre) {
  const f = path.join(DIR, nombre);
  const st = fs.statSync(f);
  const c = cache.get(f);
  if (c && c.mtime === st.mtimeMs) return c.txt;
  const txt = fs.readFileSync(f, 'utf8');
  cache.set(f, { mtime: st.mtimeMs, txt });
  return txt;
}
function rubros() {
  try { return JSON.parse(leer('rubros.json')); } catch (e) { return []; }
}

// ── Borradores (site_config.rubros_borrador), con 30 s de caché ──
let _bor = { at: 0, set: null };
async function borradores() {
  if (_bor.set && Date.now() - _bor.at < 30 * 1000) return _bor.set;
  let v = BORRADOR_POR_DEFECTO;
  try {
    const r = await pool.query("SELECT value FROM site_config WHERE key = 'rubros_borrador'");
    if (r.rows.length) v = String(r.rows[0].value || '');
  } catch (e) { /* sin base: los de por defecto */ }
  const set = new Set(v.split(',').map(x => x.trim().toLowerCase()).filter(Boolean));
  _bor = { at: Date.now(), set };
  return set;
}
// Saca del HTML los enlaces a rubros en borrador (van entre <!--r:slug--> y <!--/r:slug-->)
function sinBorradores(html, bor) {
  return html.replace(/<!--r:([a-z0-9-]+)-->([\s\S]*?)<!--\/r:\1-->/g, (m, slug, dentro) => (bor.has(slug) ? '' : dentro));
}
async function publicados() {
  const bor = await borradores();
  return rubros().filter(r => !bor.has(r.slug));
}

const CARGADOR = `<!doctype html><html lang="es-PY"><head><meta charset="utf-8"><meta name="robots" content="noindex">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Página no encontrada · Hepta Cloud</title></head>
<body style="font-family:system-ui,sans-serif;padding:40px;color:#0F1E3A"><p id="m">Página no encontrada. <a href="/rubros">Ver rubros</a></p>
<script>(function(){var t;try{t=localStorage.getItem('hc_admin_token')}catch(e){}if(!t)return;
document.getElementById('m').textContent='Cargando borrador…';
fetch('/api/admin/rubros/borrador/'+encodeURIComponent(location.pathname.split('/').pop()),{headers:{Authorization:'Bearer '+t}})
.then(function(r){return r.json()}).then(function(d){if(!d.success)throw 0;
var h=d.data.html.replace('<body>','<body><div style="position:sticky;top:0;z-index:99;background:#B45309;color:#fff;font:600 14px system-ui;padding:8px 16px;text-align:center">BORRADOR: solo lo ve el Admin. Para publicarlo, sacalo de rubros_borrador.</div>');
document.open();document.write(h);document.close();})
.catch(function(){document.getElementById('m').textContent='Página no encontrada.'});})();</script></body></html>`;

function noEncontrada(res) {
  res.status(404).set('X-Robots-Tag', 'noindex');
  res.sendFile(NO_ENCONTRADA, err => { if (err && !res.headersSent) res.type('text/plain').send('No encontrada'); });
}

// ── /rubros ──
router.get(['/rubros', '/rubros/'], async (req, res, next) => {
  try {
    const html = sinBorradores(leer('index.html'), await borradores());
    res.type('html').set('Cache-Control', 'no-cache').send(html);
  } catch (e) { next(); }
});

// ── /rubros/<slug> ──
router.get('/rubros/:slug', async (req, res, next) => {
  const slug = String(req.params.slug || '').toLowerCase().replace(/\.html$/, '');
  if (!/^[a-z0-9-]+$/.test(slug) || !rubros().some(r => r.slug === slug)) return noEncontrada(res);
  try {
    const bor = await borradores();
    if (bor.has(slug)) {
      return res.status(404).set({ 'X-Robots-Tag': 'noindex, nofollow', 'Cache-Control': 'no-store' }).type('html').send(CARGADOR);
    }
    res.type('html').set('Cache-Control', 'no-cache').send(sinBorradores(leer(`${slug}.html`), bor));
  } catch (e) { next(); }
});

// ── Borrador para el Admin ──
router.get('/api/admin/rubros/borrador/:slug', requireAuth, requireAdmin, async (req, res) => {
  const slug = String(req.params.slug || '').toLowerCase();
  if (!/^[a-z0-9-]+$/.test(slug) || !rubros().some(r => r.slug === slug))
    return res.status(404).json({ success: false, error: 'No existe ese rubro' });
  try {
    res.set('Cache-Control', 'no-store').json({ success: true, data: { html: sinBorradores(leer(`${slug}.html`), new Set()) } });
  } catch (e) { res.status(500).json({ success: false, error: 'No se pudo leer la página' }); }
});

module.exports = { router, publicados };
