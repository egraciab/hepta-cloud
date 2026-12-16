// SEO DEL SITIO — backend/routes/seo.routes.js (2026-12-01), contra un Postgres efímero.
// Prueba: robots.txt y sitemap.xml de verdad, portada con datos estructurados (empresa y planes con precio, texto
// de la base escapado), 404 real con noindex, noindex en Admin/portal/pausa/API y /soporte al portal.
// Uso: NODE_PATH=backend/node_modules node tests/harness_seo.js   (Postgres en /tmp/pgadm:5499, base y rol "hc")
const path = require('path');
const http = require('http');
const ROOT = path.resolve(__dirname, '..');
process.env.DB_HOST = process.env.PGHOST || '/tmp/pgadm'; process.env.DB_PORT = process.env.PGPORT || '5499';
process.env.DB_NAME = 'hc'; process.env.DB_USER = 'hc'; process.env.DB_PASSWORD = '';
process.env.FRONTEND_PATH = path.join(ROOT, 'frontend');

let pass = 0, fail = 0;
const check = (n, c, x = '') => { (c ? pass++ : fail++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + x : '')); };

(async () => {
  const { Pool } = require('pg');
  const pool = new Pool({ host: process.env.DB_HOST, port: process.env.DB_PORT, database: 'hc', user: 'hc' });
  await pool.query(`DROP TABLE IF EXISTS plans, pages, site_config CASCADE;
    CREATE TABLE plans (id serial, name text, slug text, price numeric(12,0), description text, is_active boolean DEFAULT true, sort_order int, updated_at timestamptz);
    CREATE TABLE pages (slug text, updated_at timestamptz);
    CREATE TABLE site_config (key text, value text);
    INSERT INTO plans (name, slug, price, description, sort_order, updated_at) VALUES
      ('Despegue', 'starter', 169000, 'Para arrancar </script><b>x</b>', 1, '2026-11-14'),
      ('Crecimiento', 'professional', 329000, 'Para crecer', 2, '2026-11-20'),
      ('Empresa', 'enterprise', 0, 'A medida', 3, '2026-11-01');
    INSERT INTO pages VALUES ('terminos', '2026-11-29'), ('privacidad', '2026-11-30');
    INSERT INTO site_config VALUES ('whatsapp_number', '595 981 123456');`);

  const express = require('express');
  const seo = require(path.join(ROOT, 'backend/routes/seo.routes'));
  const app = express();
  app.use(seo.router);
  app.use('/admin', express.static(path.join(ROOT, 'frontend/public/admin')));
  app.get('/terminos', (req, res) => res.send('terminos'));
  app.get('*', seo.noEncontrada);
  const server = await new Promise(r => { const s = app.listen(0, '127.0.0.1', () => r(s)); });
  const pedir = (p) => new Promise((resolve, reject) => http.get({ host: '127.0.0.1', port: server.address().port, path: p }, res => {
    let d = ''; res.on('data', c => d += c); res.on('end', () => resolve({ status: res.statusCode, h: res.headers, body: d }));
  }).on('error', reject));

  let r = await pedir('/robots.txt');
  check('robots.txt: texto con Sitemap y sin /api', r.status === 200 && /text\/plain/.test(r.h['content-type']) && /Sitemap: https:\/\/cloud.hepta.com.py\/sitemap.xml/.test(r.body) && /Disallow: \/api\//.test(r.body));
  r = await pedir('/sitemap.xml');
  check('sitemap.xml: portada, /planes, términos, privacidad y los rubros publicados (sin el borrador)', r.status === 200 && /xml/.test(r.h['content-type']) && (r.body.match(/<url>/g) || []).length === 9 && /\/planes</.test(r.body) && /\/rubros\/boutiques</.test(r.body) && /\/rubros\/tiendas</.test(r.body) && !/gastronomia/.test(r.body));
  check('sitemap.xml: fechas de la base', /<loc>https:\/\/cloud.hepta.com.py\/<\/loc><lastmod>2026-11-20</.test(r.body) && /terminos<\/loc><lastmod>2026-11-29/.test(r.body), r.body.slice(0, 300));

  r = await pedir('/');
  const m = r.body.match(/<script type="application\/ld\+json">(.*?)<\/script>/);
  check('portada: 200 con un bloque de datos estructurados', r.status === 200 && !!m && (r.body.match(/application\/ld\+json/g) || []).length === 1);
  const ld = m ? JSON.parse(m[1]) : {};
  const emp = (ld['@graph'] || [])[0] || {};
  const ofertas = (emp.hasOfferCatalog || {}).itemListElement || [];
  check('portada: empresa con logo y WhatsApp', emp['@type'] === 'Organization' && /icon-512.png/.test(emp.logo) && emp.contactPoint.telephone === '+595981123456');
  check('portada: planes con precio en PYG (sin el de precio 0)', ofertas.length === 2 && ofertas[0].price === '169000' && ofertas[1].priceCurrency === 'PYG' && ofertas[0].priceSpecification.unitCode === 'MON');
  check('portada: texto de la base no cierra el <script>', !m[1].includes('</script') && ofertas[0].itemOffered.description.includes('</script><b>x</b>'));
  check('portada: sigue siendo la portada (título y canonical)', /<title id="meta-title">/.test(r.body) && /rel="canonical"/.test(r.body));

  r = await pedir('/no-existe');
  check('dirección inventada: 404 con noindex', r.status === 404 && /noindex/.test(r.h['x-robots-tag']) && /Esta página no existe/.test(r.body));
  r = await pedir('/legal.html');
  check('archivo viejo /legal.html: 404', r.status === 404);
  r = await pedir('/terminos');
  check('términos: sin noindex', r.status === 200 && !r.h['x-robots-tag']);
  r = await pedir('/admin/');
  check('Admin: noindex por cabecera', /noindex/.test(r.h['x-robots-tag'] || ''));
  r = await pedir('/suspendida?i=x');
  check('página de pausa: noindex por cabecera', /noindex/.test(r.h['x-robots-tag'] || ''));
  r = await pedir('/soporte');
  check('/soporte: al portal de clientes', r.status === 302 && r.h.location === '/portal/');

  server.close(); await pool.end(); await require(path.join(ROOT, 'backend/config/db')).end();
  console.log(`\n${pass} PASS · ${fail} FAIL`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
