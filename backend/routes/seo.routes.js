// ============================================================
//  HEPTA CLOUD — Lo que leen los buscadores
//  · /robots.txt y /sitemap.xml (antes caían en la portada).
//  · La portada con datos estructurados (empresa y planes con precio, leídos de la base): así Google ve los
//    precios aunque los planes se dibujen con JavaScript.
//  · Una dirección que no existe responde 404 (antes devolvía la portada con 200: contenido duplicado).
//  · El Admin, el portal, la página de pausa y la API llevan X-Robots-Tag: noindex.
// ============================================================
const express = require('express');
const fs = require('fs');
const path = require('path');
const pool = require('../config/db');

const SITIO = 'https://cloud.hepta.com.py';
const FRONTEND = process.env.FRONTEND_PATH || path.join(__dirname, '..', '..', 'frontend');
const PORTADA = path.join(FRONTEND, 'public', 'index.html');
const NO_ENCONTRADA = path.join(FRONTEND, 'public', '404.html');

const router = express.Router();

// ── Sin índice: lo privado y lo de servicio ──
const PRIVADO = /^\/(admin|portal|suspendida|api)(\/|$)/;
router.use((req, res, next) => {
  if (PRIVADO.test(req.path)) res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  next();
});

// ── robots.txt ──
router.get('/robots.txt', (req, res) => {
  res.type('text/plain').set('Cache-Control', 'public, max-age=3600').send(
    'User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ' + SITIO + '/sitemap.xml\n');
});

// ── sitemap.xml ──
// El índice de rubros (null) y cada rubro publicado; la fecha es la del último build de las páginas
async function rubrosPublicados() {
  try { return [null, ...(await require('./rubros.routes').publicados())]; } catch (e) { return []; }
}
function rubrosFecha() {
  try { return fs.statSync(path.join(FRONTEND, 'public', 'rubros', 'rubros.json')).mtime; } catch (e) { return null; }
}
const dia = (d) => (d ? new Date(d) : new Date()).toISOString().slice(0, 10);
router.get('/sitemap.xml', async (req, res) => {
  let legales = {}, planes = null;
  try {
    const r = await pool.query("SELECT slug, updated_at FROM pages WHERE slug IN ('terminos', 'privacidad')");
    legales = Object.fromEntries(r.rows.map(x => [x.slug, x.updated_at]));
    planes = (await pool.query('SELECT max(updated_at) AS u FROM plans WHERE is_active = true')).rows[0].u;
  } catch (e) { /* sin base: igual sale el mapa, con la fecha de hoy */ }
  const urls = [
    { loc: SITIO + '/', lastmod: dia(planes), prioridad: '1.0' },
    { loc: SITIO + '/planes', lastmod: dia(planes), prioridad: '0.9' },
    // Páginas de rubro publicadas (las de borrador no; ver rubros.routes.js)
    ...(await rubrosPublicados()).map((r, i) => ({ loc: SITIO + '/rubros' + (r ? '/' + r.slug : ''), lastmod: dia(rubrosFecha()), prioridad: r ? '0.8' : '0.9' })),
    { loc: SITIO + '/terminos', lastmod: dia(legales.terminos), prioridad: '0.3' },
    { loc: SITIO + '/privacidad', lastmod: dia(legales.privacidad), prioridad: '0.3' },
  ];
  res.type('application/xml').set('Cache-Control', 'public, max-age=3600').send(
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    + urls.map(u => `  <url><loc>${u.loc}</loc><lastmod>${u.lastmod}</lastmod><priority>${u.prioridad}</priority></url>`).join('\n')
    + '\n</urlset>\n');
});

// ── Portada con datos estructurados ──
// El HTML va montado como volumen y se puede editar sin rebuild: se vuelve a leer si cambió.
let cache = { mtime: 0, html: '' };
function portadaHtml() {
  const st = fs.statSync(PORTADA);
  if (st.mtimeMs !== cache.mtime) cache = { mtime: st.mtimeMs, html: fs.readFileSync(PORTADA, 'utf8') };
  return cache.html;
}

async function datosEstructurados() {
  let planes = [], wa = null;
  try {
    planes = (await pool.query('SELECT name, slug, price, description FROM plans WHERE is_active = true AND price > 0 ORDER BY sort_order')).rows;
    const r = await pool.query("SELECT value FROM site_config WHERE key = 'whatsapp_number'");
    wa = r.rows[0] && String(r.rows[0].value || '').replace(/\D/g, '') || null;
  } catch (e) { /* sin base: va solo la empresa */ }
  const empresa = {
    '@type': 'Organization', '@id': SITIO + '/#empresa', name: 'Hepta Cloud', legalName: 'HEPTA E.A.S.',
    url: SITIO + '/', logo: SITIO + '/icon-512.png', areaServed: { '@type': 'Country', name: 'Paraguay' },
    ...(wa ? { contactPoint: { '@type': 'ContactPoint', contactType: 'sales', telephone: '+' + wa, availableLanguage: 'es' } } : {}),
  };
  if (planes.length) {
    empresa.hasOfferCatalog = {
      '@type': 'OfferCatalog', name: 'Planes de Hepta Cloud',
      itemListElement: planes.map(p => ({
        '@type': 'Offer',
        itemOffered: { '@type': 'Service', name: 'Hepta Cloud · ' + p.name, ...(p.description ? { description: String(p.description).slice(0, 300) } : {}) },
        price: String(Number(p.price)), priceCurrency: 'PYG', url: SITIO + '/planes',
        priceSpecification: { '@type': 'UnitPriceSpecification', price: String(Number(p.price)), priceCurrency: 'PYG', unitCode: 'MON', valueAddedTaxIncluded: true },
      })),
    };
  }
  const grafo = { '@context': 'https://schema.org', '@graph': [empresa,
    { '@type': 'WebSite', '@id': SITIO + '/#sitio', url: SITIO + '/', name: 'Hepta Cloud', inLanguage: 'es-PY', publisher: { '@id': SITIO + '/#empresa' } }] };
  // "<" escapado: un texto de la base nunca puede cerrar el <script>
  return '<script type="application/ld+json">' + JSON.stringify(grafo).replace(/</g, '\\u003c') + '</script>\n';
}

// ── La portada y /planes salen del mismo HTML ──
// Lo marcado <!--@portada-->…<!--/@portada--> va solo en la portada y <!--@planes-->…<!--/@planes--> solo en /planes.
// /planes lleva su propio título, descripción y canonical (el JS del sitio no los pisa ahí).
const PLANES_META = {
  titulo: 'Planes y precios — Hepta Cloud',
  descripcion: 'Planes de Hepta Cloud en guaraníes, con IVA incluido: Despegue, Crecimiento y Empresa, más correo, nube y dominio con tu marca. Implementación, capacitación y soporte local.',
};
const escAttr = (t) => String(t).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
function armarPagina(html, pagina) {
  const otra = pagina === 'planes' ? 'portada' : 'planes';
  let h = html.replace(new RegExp(`<!--@${otra}-->[\\s\\S]*?<!--\\/@${otra}-->`, 'g'), '');
  if (pagina === 'planes') {
    const t = escAttr(PLANES_META.titulo), d = escAttr(PLANES_META.descripcion);
    h = h.replace(/<title id="meta-title">[^<]*<\/title>/, `<title id="meta-title">${t}</title>`)
      .replace(/(<meta name="description" id="meta-desc" content=")[^"]*"/, `$1${d}"`)
      .replace(/(<meta property="og:title" id="og-title" content=")[^"]*"/, `$1${t}"`)
      .replace(/(<meta property="og:description" id="og-desc" content=")[^"]*"/, `$1${d}"`)
      .replace('<link rel="canonical" href="https://cloud.hepta.com.py/"/>', `<link rel="canonical" href="${SITIO}/planes"/>`)
      .replace('<meta property="og:url" content="https://cloud.hepta.com.py/"/>', `<meta property="og:url" content="${SITIO}/planes"/>`)
      .replace('<body>', '<body class="pagina-planes">');
  }
  return h;
}

router.get(['/', '/index.html', '/planes'], async (req, res, next) => {
  try {
    const pagina = req.path.startsWith('/planes') ? 'planes' : 'portada';
    const html = armarPagina(portadaHtml(), pagina);
    const ld = await datosEstructurados();
    res.type('html').set('Cache-Control', 'no-cache').send(html.replace('</head>', ld + '</head>'));
  } catch (e) { next(); }
});

// El enlace "Soporte" del pie: el formulario de soporte está en el portal de clientes
router.get('/soporte', (req, res) => res.redirect(302, '/portal/'));

// ── Lo que no existe: 404 de verdad ──
function noEncontrada(req, res) {
  res.status(404).set('X-Robots-Tag', 'noindex');
  res.sendFile(NO_ENCONTRADA, err => { if (err && !res.headersSent) res.type('text/plain').send('No encontrada'); });
}

module.exports = { router, noEncontrada, armarPagina };
