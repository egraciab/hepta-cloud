// MÉTRICAS DEL SITIO — services/metricas.js, POST /api/m y GET /api/admin/v2/metricas (2026-11-30), contra un Postgres
// efímero. Prueba: vistas y eventos, robots y páginas del Admin descartados, eventos fuera de la lista, dominio propio
// no cuenta como fuente, camino sin parámetros, visitante sin IP guardada y estable en el día, resumen con
// comparación y serie, y que el endpoint responde 204 siempre (medir nunca rompe el sitio).
// Uso: NODE_PATH=backend/node_modules node tests/harness_metricas.js   (Postgres en /tmp/pgadm:5499, base y rol "hc")
const path = require('path');
const http = require('http');
const ROOT = path.resolve(__dirname, '..');
process.env.DB_HOST = process.env.PGHOST || '/tmp/pgadm'; process.env.DB_PORT = process.env.PGPORT || '5499';
process.env.DB_NAME = 'hc'; process.env.DB_USER = 'hc'; process.env.DB_PASSWORD = '';
process.env.JWT_SECRET = 'harness-secret-0123456789abcdef';

let pass = 0, fail = 0;
const check = (n, c, x = '') => { (c ? pass++ : fail++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + x : '')); };
const UA_CEL = 'Mozilla/5.0 (Linux; Android 14; SM-A146M) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36';
const UA_PC = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';

(async () => {
  const { Pool } = require('pg');
  const pool = new Pool({ host: process.env.DB_HOST, port: process.env.DB_PORT, database: 'hc', user: 'hc' });
  const q = (s, p) => pool.query(s, p);
  await q(`DROP TABLE IF EXISTS web_hits, leads, users, token_blacklist CASCADE;
    CREATE TABLE token_blacklist (jti text);
    CREATE TABLE users (id serial PRIMARY KEY, email text, full_name text, role text, is_active boolean DEFAULT true);
    CREATE TABLE leads (id serial PRIMARY KEY, source text, created_at timestamptz DEFAULT now());`);
  await q(require('fs').readFileSync(path.join(ROOT, 'sql/2026-11-30_metricas_sitio.sql'), 'utf8'));
  const ADM = (await q("INSERT INTO users (email, role) VALUES ('steve@hepta.com.py','godmode') RETURNING id")).rows[0].id;
  await q("INSERT INTO leads (source, created_at) VALUES ('website', now() - interval '20 days')");
  await q("INSERT INTO leads (source) VALUES ('website'), ('website'), ('whatsapp')");

  const m = require(path.join(ROOT, 'backend/services/metricas'));
  check('camino: sin parámetros ni fragmento', m._test.camino('/terminos?x=1#a') === '/terminos' && m._test.camino('javascript:alert(1)') === '/');
  check('fuente: dominio externo sí, el propio no', m._test.hostDe('https://www.instagram.com/p/1') === 'instagram.com' && m._test.hostDe('https://cloud.hepta.com.py/x') === null);
  check('dispositivo', m._test.dispositivo(UA_CEL) === 'celular' && m._test.dispositivo(UA_PC) === 'compu');

  const R = (ip, ua, body) => m.registrar({ ip, ua, body });
  check('vista del celular: se anota', await R('181.1.1.1', UA_CEL, { t: 'v', p: '/', r: 'https://l.instagram.com/?u=x', u: { s: 'instagram', c: 'lanzamiento' } }));
  check('misma persona otra página: se anota', await R('181.1.1.1', UA_CEL, { t: 'v', p: '/terminos', r: '' }));
  check('vista de la compu: se anota', await R('190.2.2.2', UA_PC, { t: 'v', p: '/', r: 'https://www.google.com/' }));
  check('robot: no se anota', !(await R('8.8.8.8', 'Googlebot/2.1 (+http://www.google.com/bot.html)', { t: 'v', p: '/' })));
  check('sin navegador: no se anota', !(await R('8.8.8.8', '', { t: 'v', p: '/' })));
  check('vista de WhatsApp (vista previa del enlace): no se anota', !(await R('8.8.8.8', 'WhatsApp/2.23.20.0 A', { t: 'v', p: '/' })));
  check('página del Admin: no se anota', !(await R('181.1.1.1', UA_CEL, { t: 'v', p: '/admin/v2/' })));
  check('evento permitido: se anota', await R('181.1.1.1', UA_CEL, { t: 'e', e: 'formulario', l: 'professional', p: '/' }));
  await R('181.1.1.1', UA_CEL, { t: 'e', e: 'pedido', l: 'contratar', p: '/' });
  await R('190.2.2.2', UA_PC, { t: 'e', e: 'whatsapp', l: 'whatsapp-btn', p: '/' });
  check('evento fuera de la lista: no se anota', !(await R('181.1.1.1', UA_CEL, { t: 'e', e: 'borrar_todo', p: '/' })));
  check('tipo desconocido: no se anota', !(await R('181.1.1.1', UA_CEL, { t: 'x', p: '/' })));

  const filas = (await q('SELECT * FROM web_hits ORDER BY id')).rows;
  check('se guardaron 6 filas', filas.length === 6, String(filas.length));
  check('no se guarda la IP (ni en claro ni en ninguna columna)', !JSON.stringify(filas).includes('181.1.1.1'));
  check('el visitante es el mismo en sus dos visitas y distinto del otro', filas[0].visitante === filas[1].visitante && filas[0].visitante !== filas[2].visitante && /^[0-9a-f]{16}$/.test(filas[0].visitante));
  check('fuente y campaña guardadas', filas[0].ref_host === 'l.instagram.com' && filas[0].utm_source === 'instagram' && filas[0].utm_campaign === 'lanzamiento');

  // Algo del período anterior para comparar
  await q("INSERT INTO web_hits (at, kind, path, device, visitante) VALUES (now() - interval '10 days', 'vista', '/', 'compu', 'aaaaaaaaaaaaaaaa')");

  // ── Endpoints ──
  const express = require('express'), jwt = require('jsonwebtoken');
  const app = express();
  app.set('trust proxy', 1);
  app.use('/api/m', require(path.join(ROOT, 'backend/routes/metricas.routes')));
  app.use(express.json());
  app.use('/api/admin', require(path.join(ROOT, 'backend/routes/admin.routes')));
  const server = await new Promise(res => { const s = app.listen(0, '127.0.0.1', () => res(s)); });
  const port = server.address().port;
  const tok = jwt.sign({ id: ADM, role: 'godmode' }, process.env.JWT_SECRET);
  const pedir = (method, p, { token, cuerpo, tipo = 'application/json', ua = UA_PC } = {}) => new Promise((resolve, reject) => {
    const datos = cuerpo === undefined ? null : (typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo));
    const req = http.request({ host: '127.0.0.1', port, path: p, method, headers: { 'User-Agent': ua, ...(token ? { Authorization: 'Bearer ' + token } : {}),
      ...(datos ? { 'Content-Type': tipo } : {}) } }, res => {
      let d = ''; res.on('data', c => d += c); res.on('end', () => { try { resolve({ status: res.statusCode, body: d ? JSON.parse(d) : null }); } catch (e) { resolve({ status: res.statusCode, body: d }); } });
    });
    req.on('error', reject); if (datos) req.write(datos); req.end();
  });
  let r = await pedir('POST', '/api/m', { cuerpo: { t: 'v', p: '/privacidad' }, tipo: 'text/plain' });
  check('POST /api/m como text/plain (sendBeacon): 204 y se anota', r.status === 204 && (await q("SELECT 1 FROM web_hits WHERE path='/privacidad'")).rowCount === 1);
  r = await pedir('POST', '/api/m', { cuerpo: '{roto', tipo: 'text/plain' });
  check('cuerpo roto: igual 204, no rompe el sitio', r.status === 204, String(r.status));
  r = await pedir('POST', '/api/m', { cuerpo: JSON.stringify({ t: 'v', p: '/' + 'x'.repeat(5000) }), tipo: 'text/plain' });
  check('cuerpo de más de 4 kB: 204 y no se anota', r.status === 204 && (await q("SELECT count(*)::int n FROM web_hits WHERE length(path) > 1000")).rows[0].n === 0, String(r.status));
  r = await pedir('POST', '/api/m', { cuerpo: { t: 'v', p: '/' }, ua: 'curl/8.0' });
  check('robot por el endpoint: 204 y no se anota', r.status === 204 && (await q("SELECT count(*)::int n FROM web_hits WHERE kind='vista'")).rows[0].n === 5);

  r = await pedir('GET', '/api/admin/v2/metricas?dias=7');
  check('resumen sin token: 401', r.status === 401);
  r = await pedir('GET', '/api/admin/v2/metricas?dias=7', { token: tok });
  const d = r.body.data;
  check('resumen 7 días: vistas y visitantes', r.status === 200 && d.total.vistas === 4 && d.total.visitantes === 3, JSON.stringify(d && d.total));
  check('resumen: eventos con personas', d.eventos.pedido.n === 1 && d.eventos.whatsapp.n === 1 && d.eventos.formulario.n === 1);
  check('resumen: leads del sitio solo desde que se mide', d.leads_web === 2 && d.desde && /^\d{4}-\d{2}-\d{2}$/.test(d.desde), String(d.leads_web) + ' ' + d.desde);
  check('resumen: serie de 7 días con hoy al final', d.serie.length === 7 && d.serie[6].vistas === 4 && d.serie[6].contactos === 2, JSON.stringify(d.serie[6]));
  check('resumen: fuentes con instagram y google; páginas con la portada primero', d.fuentes.some(f => f.fuente === 'l.instagram.com') && d.fuentes.some(f => f.fuente === 'google.com') && d.paginas[0].path === '/');
  check('resumen: campaña de instagram', d.campanas[0].fuente === 'instagram' && d.campanas[0].campana === 'lanzamiento');
  check('resumen: período anterior para comparar', d.previo.vistas === 1);
  r = await pedir('GET', '/api/admin/v2/metricas?dias=999', { token: tok });
  check('rango raro: vuelve a 30 días', r.body.data.dias === 30 && r.body.data.serie.length === 30);

  await q("INSERT INTO web_hits (at, kind, path, visitante) VALUES (now() - interval '500 days', 'vista', '/', 'bbbbbbbbbbbbbbbb')");
  check('purga: borra lo de más de 13 meses', (await m.purgar()) === 1);

  server.close(); await pool.end();
  await require(path.join(ROOT, 'backend/config/db')).end();
  console.log(`\n${pass} PASS · ${fail} FAIL`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
