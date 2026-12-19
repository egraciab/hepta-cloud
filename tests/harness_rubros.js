// PÁGINAS DE RUBRO — backend/routes/rubros.routes.js + frontend/public/rubros (2026-12-04), contra un Postgres efímero.
// Prueba: /rubros y cada rubro publicado (200, canonical, OG, fuente propia, sin Google Fonts ni base64, WhatsApp con texto);
// el rubro en borrador (gastronomía por defecto) no aparece en el índice ni en el pie y su página es 404 noindex con el
// cargador; el Admin lo ve por /api/admin/rubros/borrador/<slug> (sin sesión, 401; con rol cliente, 403); publicarlo es
// cambiar site_config.rubros_borrador; slugs inventados, 404.
// Uso: NODE_PATH=backend/node_modules node tests/harness_rubros.js   (Postgres en /tmp/pgadm:5499, base y rol "hc";
//      PGHOST cambia el socket)
const path = require('path');
const fs = require('fs');
const http = require('http');
const ROOT = path.resolve(__dirname, '..');
process.env.DB_HOST = process.env.PGHOST || '/tmp/pgadm'; process.env.DB_PORT = process.env.PGPORT || '5499';
process.env.DB_NAME = 'hc'; process.env.DB_USER = 'hc'; process.env.DB_PASSWORD = '';
process.env.FRONTEND_PATH = path.join(ROOT, 'frontend');
process.env.JWT_SECRET = 'harness-rubros-secret';

let pass = 0, fail = 0;
const check = (n, c, x = '') => { (c ? pass++ : fail++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x && !c ? '  ' + x : '')); };

(async () => {
  const { Pool } = require('pg');
  const pool = new Pool({ host: process.env.DB_HOST, port: process.env.DB_PORT, database: 'hc', user: 'hc' });
  await pool.query(`DROP TABLE IF EXISTS site_config, token_blacklist CASCADE;
    CREATE TABLE site_config (key text PRIMARY KEY, value text);
    CREATE TABLE token_blacklist (jti text);`);

  const express = require('express');
  const jwt = require('jsonwebtoken');
  const rubros = require(path.join(ROOT, 'backend/routes/rubros.routes'));
  const seo = require(path.join(ROOT, 'backend/routes/seo.routes'));
  const app = express();
  app.use(rubros.router);
  app.use(seo.router);
  app.get('*', seo.noEncontrada);
  const server = await new Promise(r => { const s = app.listen(0, '127.0.0.1', () => r(s)); });
  const pedir = (p, h = {}) => new Promise((resolve, reject) => http.get({ host: '127.0.0.1', port: server.address().port, path: p, headers: h }, res => {
    let d = ''; res.on('data', c => d += c); res.on('end', () => resolve({ status: res.statusCode, h: res.headers, body: d }));
  }).on('error', reject));
  const espera = () => new Promise(r => setTimeout(r, 31 * 1000));   // caché de 30 s de rubros_borrador

  // ── Índice ──
  let r = await pedir('/rubros');
  check('/rubros: 200 con título y canonical', r.status === 200 && /<title>Hepta Cloud para tu rubro/.test(r.body) && /rel="canonical" href="https:\/\/cloud.hepta.com.py\/rubros"/.test(r.body));
  check('/rubros: tarjetas de los publicados, sin gastronomía (borrador por defecto)', /href="\/rubros\/boutiques"/.test(r.body) && /href="\/rubros\/profesionales"/.test(r.body)
    && /href="\/rubros\/peluquerias-y-spa"/.test(r.body) && !/rubros\/gastronomia/.test(r.body) && !/Mburucuy/.test(r.body));
  check('/rubros: sin marcas <!--r:--> en el HTML que sale', !/<!--\/?r:/.test(r.body));

  // ── Cada rubro publicado ──
  for (const slug of ['tiendas', 'boutiques', 'peluquerias-y-spa', 'profesionales']) {
    r = await pedir('/rubros/' + slug);
    const ok = r.status === 200 && !r.h['x-robots-tag']
      && new RegExp(`rel="canonical" href="https://cloud.hepta.com.py/rubros/${slug}"`).test(r.body)
      && new RegExp(`og:image" content="https://cloud.hepta.com.py/assets/rubros/og-${slug}.jpg"`).test(r.body)
      && /\/assets\/fonts\/exo2.css/.test(r.body) && !/googleapis|data:image/.test(r.body)
      && /https:\/\/wa.me\/595985605737\?text=Hola%2C%20quiero%20ver%20la%20demo/.test(r.body)
      && /<script src="\/m.js" defer>/.test(r.body) && !/rubros\/gastronomia/.test(r.body);
    check(`/rubros/${slug}: 200 indexable, canonical, OG, fuente propia, WhatsApp, métricas, pie sin el borrador`, ok);
  }
  // ── Demos en vivo: el sitio público de cada demo, en pestaña nueva ──
  for (const [slug, url] of [['tiendas', 'https://store.hepta.com.py/shop'], ['boutiques', 'https://boutique.erp.hepta.com.py/shop'], ['peluquerias-y-spa', 'https://spademo.erp.hepta.com.py/citas']]) {
    r = await pedir('/rubros/' + slug);
    check(`/rubros/${slug}: botón a la demo en vivo (${url})`, r.body.split(`href="${url}" target="_blank" rel="noopener"`).length >= 3);
  }
  r = await pedir('/rubros/profesionales');
  check('/rubros/profesionales: sin demo en vivo, sigue el WhatsApp', !/target="_blank"/.test(r.body) && /Agendá tu demo/.test(r.body));
  // ── Vista real del sitio alternando con la operativa, y demo dicha con todas las letras (15-dic) ──
  for (const [slug, real] of [['tiendas', true], ['boutiques', false], ['peluquerias-y-spa', false]]) {
    r = await pedir('/rubros/' + slug);
    check(`/rubros/${slug}: captura del sitio y maqueta de la operativa en pestañas`, /data-vis-t="0"[^>]*>[\s\S]*?Lo que ve tu cliente/.test(r.body) && /Lo que ves vos/.test(r.body)
      && new RegExp(`<img src="/assets/rubros/demo-${slug}\\.jpg\\?v=[a-f0-9]{8}" width="1200" height="750" alt="[^"]{20,}"`).test(r.body) && /class="mock"/.test(r.body) && /\/assets\/rubros\/rubros\.js\?v=/.test(r.body));
    check(`/rubros/${slug}: dice si es ${real ? 'la tienda real' : 'una demo'}`, real
      ? /class="nav-e real">Tienda real</.test(r.body) && /nuestra tienda real/.test(r.body) && !/de demostración/.test(r.body)
      : /class="nav-e">Demo</.test(r.body) && /de demostración/.test(r.body) && /\(demo\)|tienda demo/.test(r.body));
    const img = path.join(__dirname, '..', 'frontend', 'assets', 'rubros', `demo-${slug}.jpg`);
    check(`la captura de ${slug} está en assets y pesa menos de 200 KB`, fs.existsSync(img) && fs.statSync(img).size < 200 * 1024);
  }
  // ── Índice: cada tarjeta con su imagen ──
  r = await pedir('/rubros');
  for (const slug of ['tiendas', 'boutiques', 'peluquerias-y-spa', 'profesionales']) {
    const img = path.join(__dirname, '..', 'frontend', 'assets', 'rubros', `hub-${slug}.jpg`);
    const m = r.body.match(new RegExp(`<img src="/assets/rubros/hub-${slug}\\.jpg\\?v=[0-9a-f]{8}" alt="[^"]{10,}" width="800" height="500" loading="lazy"`));
    check(`/rubros: la tarjeta de ${slug} lleva su imagen (con alt y medidas) y el archivo pesa menos de 120 KB`, !!m && fs.existsSync(img) && fs.statSync(img).size < 120 * 1024);
  }
  check('/rubros: la imagen del borrador no sale en el índice', !/hub-gastronomia/.test(r.body));
  check('/rubros: la etiqueta dice qué es cada imagen (tienda real, demo, maqueta)', /class="hubt">Tienda real</.test(r.body) && /class="hubt">Demo en vivo</.test(r.body) && /class="hubt">Así se ve</.test(r.body));
  check('rubros.js está en assets y respeta "menos movimiento"', /prefers-reduced-motion/.test(fs.readFileSync(path.join(__dirname, '..', 'frontend', 'assets', 'rubros', 'rubros.js'), 'utf8')));
  r = await pedir('/rubros');
  check('/rubros: las demos se anuncian como demo y HEPTA Store no', /Ver la demo:<\/?[^>]*>?\s*Aurora Boutique|Ver la demo: Aurora Boutique/.test(r.body) && /Ver HEPTA Store/.test(r.body));
  r = await pedir('/rubros');
  check('/rubros: Tiendas y comercios es la primera tarjeta', r.body.indexOf('/rubros/tiendas') > 0 && r.body.indexOf('/rubros/tiendas') < r.body.indexOf('/rubros/boutiques'));
  r = await pedir('/rubros/tiendas');
  check('/rubros/tiendas: planes Tiendas Esencial 329.000 y Completo 499.000', /Tiendas Esencial[\s\S]*Gs 329\.000[\s\S]*Tiendas Completo[\s\S]*Gs 499\.000/.test(r.body));
  r = await pedir('/rubros/boutiques.html');
  check('/rubros/boutiques.html también anda', r.status === 200);

  // ── Borrador ──
  r = await pedir('/rubros/gastronomia');
  check('gastronomía en borrador: 404 noindex con el cargador, sin el contenido', r.status === 404 && /noindex/.test(r.h['x-robots-tag'] || '')
    && /hc_admin_token/.test(r.body) && !/Mburucuy/.test(r.body));
  r = await pedir('/api/admin/rubros/borrador/gastronomia');
  check('borrador sin sesión: 401', r.status === 401);
  const cliente = jwt.sign({ id: 7, role: 'client' }, process.env.JWT_SECRET);
  r = await pedir('/api/admin/rubros/borrador/gastronomia', { Authorization: 'Bearer ' + cliente });
  check('borrador con sesión de cliente: 403', r.status === 403);
  const admin = jwt.sign({ id: 1, role: 'admin' }, process.env.JWT_SECRET);
  r = await pedir('/api/admin/rubros/borrador/gastronomia', { Authorization: 'Bearer ' + admin });
  let d = {}; try { d = JSON.parse(r.body); } catch (e) {}
  check('borrador con sesión de Admin: la página completa', r.status === 200 && d.success && /Mburucuyá Bistró/.test(d.data.html) && /Pantalla de cocina/.test(d.data.html));
  r = await pedir('/api/admin/rubros/borrador/no-existe', { Authorization: 'Bearer ' + admin });
  check('borrador de un rubro inventado: 404', r.status === 404);

  // ── Inventados ──
  r = await pedir('/rubros/no-existe');
  check('/rubros/no-existe: 404 noindex', r.status === 404 && /noindex/.test(r.h['x-robots-tag'] || ''));
  r = await pedir('/rubros/..%2F..%2Fbackend%2Fserver.js');
  check('/rubros con ../: 404', r.status === 404);

  // ── Publicar gastronomía y poner boutiques en borrador (sin deploy) ──
  await pool.query(`INSERT INTO site_config VALUES ('rubros_borrador', 'boutiques') ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`);
  await espera();
  r = await pedir('/rubros/gastronomia');
  check('gastronomía publicada: 200 indexable', r.status === 200 && !r.h['x-robots-tag'] && /Mburucuy/.test(r.body));
  r = await pedir('/rubros');
  check('/rubros: ahora con gastronomía y sin boutiques', /rubros\/gastronomia/.test(r.body) && !/rubros\/boutiques/.test(r.body));
  r = await pedir('/sitemap.xml');
  check('sitemap: sigue a rubros_borrador', /rubros\/gastronomia</.test(r.body) && !/rubros\/boutiques</.test(r.body) && /<loc>https:\/\/cloud.hepta.com.py\/rubros<\/loc>/.test(r.body));
  await pool.query(`UPDATE site_config SET value = '' WHERE key = 'rubros_borrador'`);
  await espera();
  r = await pedir('/rubros');
  check('rubros_borrador vacío: los cuatro publicados', ['boutiques', 'peluquerias-y-spa', 'gastronomia', 'profesionales'].every(s => r.body.includes('/rubros/' + s)));

  server.close(); await pool.end();
  console.log(`\n${pass} PASS · ${fail} FAIL`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
