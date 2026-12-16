// CLIENTES QUE CONFÍAN — UI (2026-12-16): la portada (carrusel) y Admin v2 → Clientes en el sitio, con los archivos
// reales y la API simulada. Toma la carga inicial de sql/2026-12-16_clientes_confian.sql.
// Uso: NODE_PATH=$(npm root -g) node tests/harness_clientes_ui.js [carpeta para capturas]
const path = require('path'), fs = require('fs'), http = require('http');
const ROOT = path.resolve(__dirname, '..');
const PUB = path.join(ROOT, 'frontend/public'), ASSETS = path.join(ROOT, 'frontend/assets');
const SHOTS = process.argv[2];
let pass = 0, fail = 0;
const check = (n, c, x = '') => { (c ? pass++ : fail++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + x : '')); };

const sql = fs.readFileSync(path.join(ROOT, 'sql/2026-12-16_clientes_confian.sql'), 'utf8');
const SEMILLA = JSON.parse(sql.match(/VALUES \('clientes_json', '(.*)', NOW\(\)\)/)[1].replace(/''/g, "'"));
let CONFIG = {};
const puts = [], subidas = [];
let demoraSubida = 0, demoraPut = 0;

function api(req, body, crudo) {
  const p = new URL(req.url, 'http://x').pathname.replace(/^\/api/, ''), m = req.method;
  const ok = (data) => ({ success: true, data });
  if (p === '/site-config') return ok({ ...CONFIG });
  if (p === '/auth/me') return ok({ id: 1, email: 'steve@hepta.com.py', full_name: 'Esteban Gracia', role: 'godmode' });
  if (p === '/admin/config' && m === 'GET') return ok({ ...CONFIG });
  if (p === '/admin/config' && m === 'PUT') { const b = JSON.parse(body); puts.push(b); Object.assign(CONFIG, b); return ok({}); }
  if (p === '/admin/upload/asset') { subidas.push({ tipo: req.headers['content-type'], bytes: crudo.length, png: crudo.slice(1, 4).toString() === 'PNG' }); return ok({ url: '/assets/uploads/asset_1.png' }); }
  if (p.startsWith('/admin/v2/')) return ok({ kpis: { leads: {} }, cuenta: { falla: 0, aviso: 0 }, grupos: [] });
  return ok([]);
}
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.mp4': 'video/mp4' };
const server = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  if (u.pathname.startsWith('/api/')) {
    const ch = []; req.on('data', c => ch.push(c)); req.on('end', () => {
      const crudo = Buffer.concat(ch);
      const espera = /upload/.test(req.url) ? demoraSubida : req.method === 'PUT' ? demoraPut : 0;
      setTimeout(() => { res.setHeader('content-type', 'application/json'); res.end(JSON.stringify(api(req, crudo.toString(), crudo))); }, espera);
    });
    return;
  }
  let f;
  if (u.pathname === '/' ) f = path.join(PUB, 'index.html');
  else if (u.pathname.startsWith('/admin/v2')) f = path.join(PUB, 'admin/v2', u.pathname.replace(/^\/admin\/v2\/?/, '') || 'index.html');
  else if (u.pathname.startsWith('/assets/')) f = path.join(ASSETS, u.pathname.slice(8));
  else f = path.join(PUB, u.pathname);
  if (!f.startsWith(path.join(ROOT, 'frontend')) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.statusCode = 404; return res.end(); }
  res.setHeader('content-type', TIPOS[path.extname(f)] || 'application/octet-stream'); res.end(fs.readFileSync(f));
}).listen(0, async () => {
  const base = `http://127.0.0.1:${server.address().port}`;
  const { chromium } = require('playwright');
  const browser = await chromium.launch();
  const nuevo = async (ancho, alto = 900, extra = {}) => {
    const ctx = await browser.newContext({ viewport: { width: ancho, height: alto }, ...extra });
    await ctx.route(u => !String(u).startsWith(base), r => r.abort());
    await ctx.addInitScript(() => { localStorage.setItem('hc_admin_token', 'tok'); });
    const page = await ctx.newPage();
    const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('dialog', d => { errs.push('dialog'); d.dismiss(); });
    return { ctx, page, errs };
  };

  // ── Portada sin clientes: sección oculta ──
  CONFIG = {};
  let { ctx, page, errs } = await nuevo(1280);
  await page.goto(base + '/'); await page.waitForTimeout(800);
  check('portada sin clientes: sección oculta', await page.$eval('#clientes', e => e.hidden));
  await ctx.close();

  // ── Portada con la carga inicial + uno oculto + uno con frase y datos peligrosos ──
  CONFIG = { clientes_json: JSON.stringify([...SEMILLA,
    { nombre: 'Oculto S.A.', oculto: true },
    { nombre: 'Con <b>frase</b>', url: 'javascript:alert(1)', logo: '//malo.com/x.png', frase: 'Ahora todo está <i>ordenado</i>.', autor: 'Fulana, gerente' }]) };
  ({ ctx, page, errs } = await nuevo(1280));
  await page.goto(base + '/'); await page.waitForSelector('.cliente-card');
  await page.evaluate(() => document.getElementById('clientes').scrollIntoView());   // los logos cargan al verse
  await page.waitForFunction(() => [...document.querySelectorAll('.cliente-logo img')].every(i => i.complete));
  let d = await page.evaluate(() => ({
    visible: !document.getElementById('clientes').hidden,
    tarjetas: [...document.querySelectorAll('.cliente-card')].map(c => c.querySelector('.cliente-nombre').textContent),
    logos: [...document.querySelectorAll('.cliente-logo img')].map(i => i.naturalWidth),
    enlaces: [...document.querySelectorAll('a.cliente-nombre')].map(a => a.getAttribute('href')),
    marcado: document.querySelectorAll('.cliente-card b, .cliente-card i').length,
    flechas: !document.getElementById('clientes-flechas').hidden,
    orden: [...document.querySelectorAll('section, .retopa-band')].map(s => s.id || s.className).join(','),
  }));
  check('portada: 6 tarjetas, sin la oculta', d.visible && d.tarjetas.length === 6 && !d.tarjetas.includes('Oculto S.A.'), d.tarjetas.join(' | '));
  check('portada: los 5 logos cargan', d.logos.length === 5 && d.logos.every(w => w > 0), d.logos.join(','));
  check('portada: enlaces solo https (Elena y RYG)', JSON.stringify(d.enlaces) === JSON.stringify(['https://elenaprono.com.py', 'https://rygtech.com.py']), JSON.stringify(d.enlaces));
  check('portada: datos escapados, logo de otro sitio descartado', d.marcado === 0 && /Con <b>frase<\/b>/.test(d.tarjetas[6 - 1]));
  check('portada: entre Proceso y RetoPA', /proceso,clientes,retopa-band/.test(d.orden), d.orden);
  check('portada: flechas a la vista (no entra todo)', d.flechas);
  await page.evaluate(() => document.getElementById('clientes').scrollIntoView());
  const x0 = await page.$eval('#clientes-grid', e => e.scrollLeft);
  await page.click('#clientes-sig'); await page.waitForTimeout(700);
  const x1 = await page.$eval('#clientes-grid', e => e.scrollLeft);
  check('carrusel: la flecha avanza', x1 > x0, `${x0} → ${x1}`);
  await page.mouse.move(10, 10);
  await page.$eval('#clientes-grid', e => { e.style.scrollBehavior = 'auto'; e.scrollLeft = 0; e.style.scrollBehavior = ''; });
  await page.waitForTimeout(4600);
  check('carrusel: avanza solo', await page.$eval('#clientes-grid', e => e.scrollLeft) > 50);
  await page.hover('.cliente-card');
  const xa = await page.$eval('#clientes-grid', e => e.scrollLeft); await page.waitForTimeout(4600);
  check('carrusel: con el mouse encima se queda quieto', await page.$eval('#clientes-grid', e => e.scrollLeft) === xa);
  if (SHOTS) await page.locator('#clientes').screenshot({ path: path.join(SHOTS, 'sitio-escritorio.png') });
  check('portada: sin errores de JavaScript', !errs.length, errs.join(' | '));
  await ctx.close();

  ({ ctx, page, errs } = await nuevo(360, 800));
  await page.goto(base + '/'); await page.waitForSelector('.cliente-card'); await page.waitForTimeout(400);
  check('celular 360: sin scroll horizontal', await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  if (SHOTS) { await page.evaluate(() => document.getElementById('clientes').scrollIntoView()); await page.locator('#clientes').screenshot({ path: path.join(SHOTS, 'sitio-celular.png') }); }
  await ctx.close();

  ({ ctx, page, errs } = await nuevo(1280, 900, { reducedMotion: 'reduce' }));
  await page.goto(base + '/'); await page.waitForSelector('.cliente-card');
  await page.evaluate(() => document.getElementById('clientes').scrollIntoView()); await page.waitForTimeout(4600);
  check('menos movimiento: no avanza solo', await page.$eval('#clientes-grid', e => e.scrollLeft) < 10);
  await ctx.close();

  // ── Admin v2 → Clientes en el sitio ──
  CONFIG = { clientes_json: JSON.stringify(SEMILLA) };
  ({ ctx, page, errs } = await nuevo(1440, 1000));
  await page.goto(base + '/admin/v2/#/vitrina'); await page.waitForSelector('#filas .row');
  check('admin: el menú lleva a la pantalla', !!(await page.$('#nav a[href="#/vitrina"].on')));
  check('admin: 5 clientes', (await page.$$('#filas .row')).length === 5);
  let t = await page.textContent('#filas');
  check('admin: chips de enlace, frase y permiso', /elenaprono\.com\.py/.test(t) && /Sin enlace/.test(t) && /Sin frase/.test(t) && /Permiso/.test(t));
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'admin-lista.png'), fullPage: true });
  const ultimo = () => JSON.parse(puts[puts.length - 1].clientes_json);

  await page.click('[data-baja="0"]'); await page.waitForFunction(n => document.querySelector('#filas .row b').textContent !== n, 'Estudio Elena Prono');
  check('admin: bajar cambia el orden y guarda', ultimo()[1].nombre === 'Estudio Elena Prono' && ultimo()[0].nombre === 'RYG Tech Distribution');
  await page.click('[data-sube="1"]'); await page.waitForTimeout(200);
  check('admin: subir lo devuelve', ultimo()[0].nombre === 'Estudio Elena Prono');
  await page.click('[data-ver="2"]'); await page.waitForTimeout(200);
  check('admin: ocultar guarda oculto', ultimo()[2].oculto === true && /4 de 5 visibles/.test(await page.textContent('#cuenta')));
  await page.click('[data-ver="2"]'); await page.waitForTimeout(200);
  check('admin: mostrar lo saca', !('oculto' in ultimo()[2]));

  // Agregar: sin permiso no guarda; con permiso, URL sin https y logo subido
  const nPuts = puts.length;
  await page.click('#nuevo'); await page.fill('#f-nombre', 'Ferretería Ñandutí'); await page.fill('#f-url', 'nanduti.com.py');
  await page.click('.modal-pie .btn.pri'); await page.waitForTimeout(300);
  check('admin: sin marcar el permiso no se agrega', puts.length === nPuts && !!(await page.$('.modal')));
  await page.setInputFiles('#f-logo', path.join(ASSETS, 'clientes/megared.png'));
  await page.waitForSelector('#f-prev img', { state: 'attached' });
  check('admin: el logo se sube como PNG achicado', subidas.length === 1 && subidas[0].tipo === 'image/png' && subidas[0].png, JSON.stringify(subidas[0]));
  await page.check('#f-permiso'); await page.click('.modal-pie .btn.pri'); await page.waitForSelector('.modal', { state: 'detached' });
  let n = ultimo()[5];
  check('admin: agregado con https, logo y fecha de permiso, sin frase', n.nombre === 'Ferretería Ñandutí' && n.url === 'https://nanduti.com.py' && n.logo === '/assets/uploads/asset_1.png' && /^\d{4}-\d\d-\d\d$/.test(n.permiso) && !('frase' in n), JSON.stringify(n));

  // Editar: URL inválida no guarda; quitar URL y logo, sumar frase
  await page.click('[data-edit="5"]'); await page.fill('#f-url', 'no es una web');
  const nP2 = puts.length; await page.click('.modal-pie .btn.pri'); await page.waitForTimeout(300);
  check('admin: sitio web inválido no se guarda', puts.length === nP2);
  await page.fill('#f-url', ''); await page.click('#f-sinlogo'); await page.fill('#f-frase', 'Nos ordenó la caja.'); await page.fill('#f-autor', 'Don Ñandutí');
  await page.click('.modal-pie .btn.pri'); await page.waitForSelector('.modal', { state: 'detached' });
  n = ultimo()[5];
  check('admin: editar sin URL ni logo, con frase', !('url' in n) && !('logo' in n) && n.frase === 'Nos ordenó la caja.' && n.autor === 'Don Ñandutí' && n.permiso, JSON.stringify(n));

  await page.click('[data-quita="5"]'); await page.click('.modal-pie .btn.peligro'); await page.waitForTimeout(300);
  check('admin: quitar con confirmación', ultimo().length === 5 && (await page.$$('#filas .row')).length === 5);

  // Logo lento: guardar enseguida espera la subida (hallazgo de Codex en el PR #23)
  demoraSubida = 1500;
  await page.click('[data-edit="4"]'); await page.setInputFiles('#f-logo', path.join(ASSETS, 'clientes/rodan-inmobiliaria.png'));
  await page.click('.modal-pie .btn.pri'); await page.waitForSelector('.modal', { state: 'detached', timeout: 8000 });
  check('admin: guardar con el logo subiendo lo espera', ultimo()[4].logo === '/assets/uploads/asset_1.png', ultimo()[4].logo);
  // Guardar con la subida en curso y cerrar la ventana: no se guarda nada
  const nP3 = puts.length;
  await page.click('[data-edit="4"]'); await page.fill('#f-rubro', 'NO DEBE GUARDARSE'); await page.setInputFiles('#f-logo', path.join(ASSETS, 'clientes/rodan-inmobiliaria.png'));
  await page.click('.modal-pie .btn.pri'); await page.keyboard.press('Escape'); await page.waitForTimeout(2000);
  check('admin: cerrar mientras espera el logo no guarda', puts.length === nP3 && ultimo()[4].rubro !== 'NO DEBE GUARDARSE');

  // "Sin logo" con una subida en curso: la subida ya no cuenta
  await page.click('[data-edit="4"]'); await page.setInputFiles('#f-logo', path.join(ASSETS, 'clientes/rodan-inmobiliaria.png'));
  await page.click('#f-sinlogo'); await page.click('.modal-pie .btn.pri'); await page.waitForSelector('.modal', { state: 'detached', timeout: 8000 });
  await page.waitForTimeout(1800);
  check('admin: "Sin logo" durante la subida gana', !('logo' in ultimo()[4]), JSON.stringify(ultimo()[4]));
  demoraSubida = 0;

  // Dos cambios seguidos con el guardado lento: el segundo no sale hasta que termina el primero
  demoraPut = 800;
  const antesPuts = puts.length;
  await page.click('[data-ver="0"]');
  const bloqueado = await page.$eval('[data-ver="1"]', b => b.disabled);
  await page.waitForFunction(() => !document.querySelector('[data-ver="1"]').disabled);
  await page.click('[data-ver="1"]'); await page.waitForFunction(() => !document.querySelector('[data-ver="1"]').disabled);
  check('admin: un guardado por vez, el último queda con los dos ocultos', bloqueado && puts.length === antesPuts + 2 && ultimo()[0].oculto && ultimo()[1].oculto);
  demoraPut = 0;

  await page.fill('#tit', 'Ya trabajan con nosotros'); await page.click('#guardar-textos'); await page.waitForTimeout(200);
  check('admin: textos de la sección', puts[puts.length - 1].clientes_title === 'Ya trabajan con nosotros');
  check('admin: sin errores de JavaScript', !errs.length, errs.join(' | '));
  await ctx.close();

  ({ ctx, page, errs } = await nuevo(390, 844));
  await page.goto(base + '/admin/v2/#/vitrina'); await page.waitForSelector('#filas .row');
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'admin-celular.png'), fullPage: true });
  check('admin celular: sin errores', !errs.length, errs.join(' | '));
  await ctx.close();

  await browser.close(); server.close();
  console.log(`\n${pass} PASS · ${fail} FAIL`);
  process.exit(fail ? 1 : 0);
});
