// PORTADA Y /planes — UI (2026-12-16): problemas con "Con Hepta Cloud", soluciones en bloques con puntos clave,
// pasos con íconos, resumen de planes en la portada y la página /planes (mismo HTML, armado por seo.routes.js).
// Sirve las páginas con el router real (sin base: los datos estructurados salen sin planes) y simula la API.
// Uso: NODE_PATH=$(npm root -g):backend/node_modules node tests/harness_portada_ui.js [carpeta para capturas]
const path = require('path'), fs = require('fs');
const ROOT = path.resolve(__dirname, '..');
process.env.DB_HOST = '/tmp/no-hay-base'; process.env.DB_PORT = '1'; process.env.DB_NAME = 'x'; process.env.DB_USER = 'x';
process.env.FRONTEND_PATH = path.join(ROOT, 'frontend');
const SHOTS = process.argv[2];
let pass = 0, fail = 0;
const check = (n, c, x = '') => { (c ? pass++ : fail++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + x : '')); };

// Contenido como queda en producción después de sql/2026-12-16_problemas_y_soluciones.sql
const SERVICIOS = [
{
"type": "pain",
"title": "Clientes solo en WhatsApp",
"description": "Pedidos, cotizaciones y seguimientos mezclados entre mensajes. Sin historial real ni control de quién compró qué.",
"icon_svg": "M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z",
"is_featured": false,
"badge_text": null,
"remedy": "cada cliente con su historial, sus oportunidades y recordatorios en el CRM.",
"features": []
},
{
"type": "pain",
"title": "Ventas sin visibilidad",
"description": "No sabés exactamente cuánto vendiste, qué margen tuvo cada venta, ni qué clientes son más rentables.",
"icon_svg": "M18 20V10M12 20V4M6 20v-6M2 20h20",
"is_featured": false,
"badge_text": null,
"remedy": "ventas por período, producto y cliente en reportes siempre al día.",
"features": []
},
{
"type": "pain",
"title": "Inventario desordenado",
"description": "Productos en planillas, cuadernos o de memoria. Roturas de stock inesperadas y mermas sin detectar.",
"icon_svg": "M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z",
"is_featured": false,
"badge_text": null,
"remedy": "stock en tiempo real, conectado a ventas, caja y tienda online.",
"features": []
},
{
"type": "pain",
"title": "Facturación manual",
"description": "Facturas en Word o Excel, sin numeración automática, sin control de cobros pendientes ni integración contable.",
"icon_svg": "M2 5h20v14H2zM2 10h20",
"is_featured": false,
"badge_text": null,
"remedy": "factura electrónica SIFEN con numeración automática y los cobros pendientes a la vista.",
"features": []
},
{
"type": "pain",
"title": "Información dispersa",
"description": "Datos en distintos sistemas, en correos o en la cabeza de cada empleado. Imposible tomar decisiones con eso.",
"icon_svg": "M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10zM12 8v4M12 16h.01",
"is_featured": false,
"badge_text": null,
"remedy": "toda la empresa en un solo sistema, con usuarios y permisos para cada uno.",
"features": []
},
{
"type": "pain",
"title": "Sin presencia digital",
"description": "Tu empresa no tiene tienda online, catálogo digital ni forma de captar clientes fuera de las redes sociales.",
"icon_svg": "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z",
"is_featured": false,
"badge_text": null,
"remedy": "sitio web y tienda online conectados a tu sistema.",
"features": []
},
{
"type": "solution",
"title": "CRM de ventas",
"description": "Seguí cada oportunidad. Pipeline visual, recordatorios automáticos, historial completo de cada cliente.",
"icon_svg": "M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M9 7a4 4 0 100 8 4 4 0 000-8zM23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75",
"is_featured": false,
"badge_text": "Más solicitado",
"remedy": null,
"features": [
"Oportunidades en un tablero visual",
"Recordatorios y actividades",
"Historial completo de cada cliente",
"Presupuestos que pasan a venta con un clic"
]
},
{
"type": "solution",
"title": "Tienda online",
"description": "E-commerce integrado con tu inventario y facturación. Tus clientes compran 24/7 sin que tengas que estar.",
"icon_svg": "M9 21a1 1 0 100-2 1 1 0 000 2zM20 21a1 1 0 100-2 1 1 0 000 2zM1 1h4l2.68 13.39a2 2 0 002 1.61h9.72a2 2 0 002-1.61L23 6H6",
"is_featured": true,
"badge_text": null,
"remedy": null,
"features": [
"Catálogo conectado a tu stock",
"Cobro en línea con Bancard",
"Los pedidos entran directo a ventas",
"Abierta las 24 horas"
]
},
{
"type": "solution",
"title": "Punto de venta",
"description": "PoS para locales físicos, sincronizado en tiempo real con tu stock y caja. Funciona sin internet.",
"icon_svg": "M2 3h20v14H2zM8 21h8M12 17v4",
"is_featured": false,
"badge_text": null,
"remedy": null,
"features": [
"Caja y stock sincronizados",
"Impresión de recibos y facturas",
"Pensado para locales físicos"
]
},
{
"type": "solution",
"title": "Facturación y contabilidad",
"description": "Facturación electrónica, cuentas por cobrar/pagar, reportes listos para el contador.",
"icon_svg": "M12 1v22M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6",
"is_featured": true,
"badge_text": null,
"remedy": null,
"features": [
"Factura electrónica SIFEN",
"Cuentas por cobrar y por pagar",
"Reportes listos para tu contador",
"Numeración automática"
]
},
{
"type": "solution",
"title": "Correo empresarial y hosting web",
"description": "Dale una imagen profesional a tu negocio con correos con tu dominio y alojamiento para tu sitio web. Sumá uno o ambos servicios como adicionales a tu plan Hepta Cloud.",
"icon_svg": "M4 4h16v16H4zM22 6l-10 7L2 6",
"is_featured": false,
"badge_text": "Servicio adicional",
"remedy": null,
"features": [
"Correo con tu dominio",
"Alojamiento para tu sitio web",
"En la misma factura que tu plan"
]
}
];
const PLANES = [
  { name: 'Despegue', slug: 'starter', price: 169000, price_label: '₲ 169.000 / mes', description: 'Para ordenar tu negocio.', features: ['CRM', '2 usuarios'], is_featured: false },
  { name: 'Crecimiento', slug: 'professional', price: 329000, price_label: '₲ 329.000 / mes', description: 'Para vender más.', features: ['Todo lo de Despegue', 'Tienda online'], is_featured: true, badge_text: 'Más elegido' },
  { name: 'Empresa', slug: 'enterprise', price: 0, price_label: 'A medida', description: 'A tu medida.', features: ['Todo lo de Crecimiento'], is_featured: false },
];
let CONFIG = { meta_title: 'Título de la portada desde la base', whatsapp_number: '595985605737', logo_url: '/icon-512.png', clientes_json: '[{"nombre":"Estudio Elena Prono","rubro":"Contabilidad"}]' };

const express = require('express');
const seo = require(path.join(ROOT, 'backend/routes/seo.routes'));
const app = express();
app.get('/api/site-config', (q, r) => r.json({ success: true, data: CONFIG }));
app.get('/api/services', (q, r) => r.json({ success: true, data: SERVICIOS }));
app.get('/api/plans', (q, r) => r.json({ success: true, data: PLANES }));
app.use('/api', (q, r) => r.json({ success: true, data: [] }));
app.use(seo.router);
app.use(express.static(path.join(ROOT, 'frontend/assets')));
app.use('/assets', express.static(path.join(ROOT, 'frontend/assets')));
app.use(express.static(path.join(ROOT, 'frontend/public')));
app.get('*', seo.noEncontrada);

const server = app.listen(0, async () => {
  const base = `http://127.0.0.1:${server.address().port}`;
  const { chromium } = require('playwright');
  const browser = await chromium.launch();
  const abrir = async (ruta, ancho = 1366, alto = 900) => {
    const ctx = await browser.newContext({ viewport: { width: ancho, height: alto } });
    await ctx.route(u => !String(u).startsWith(base), r => r.abort());
    const page = await ctx.newPage();
    const errs = []; page.on('pageerror', e => errs.push(e.message));
    await page.goto(base + ruta); await page.waitForSelector('.cliente-card', { timeout: 8000 }).catch(() => {});
    await page.waitForTimeout(500);
    return { ctx, page, errs };
  };

  // ── Portada ──
  let { ctx, page, errs } = await abrir('/');
  let d = await page.evaluate(() => ({
    h1: document.querySelectorAll('h1').length,
    hero: !!document.querySelector('.hero'),
    problemas: document.querySelectorAll('.pain-card').length,
    remedios: [...document.querySelectorAll('.pain-remedio')].map(e => e.textContent.trim()),
    soluciones: [...document.querySelectorAll('.sol-card')].map(e => (e.classList.contains('featured') ? '*' : '') + e.querySelector('h3').textContent),
    puntos: document.querySelectorAll('.sol-puntos li').length,
    sellos: document.querySelectorAll('.sol-sello').length,
    teaser: [...document.querySelectorAll('.teaser-plan')].map(a => a.getAttribute('href') + ' ' + a.textContent.replace(/\s+/g, ' ').trim()),
    detalle: !!document.getElementById('plans-grid'),
    pasos: [...document.querySelectorAll('.step')].map(s => !!s.querySelector('.step-icono svg') + '/' + s.querySelector('.step-chip').textContent),
    navPlanes: document.querySelector('#nav-links a[href="/planes"]') !== null,
    retopa: !!document.getElementById('retopa-band'),
    titulo: document.title, canonical: document.querySelector('link[rel=canonical]').href,
    clase: document.body.className,
  }));
  check('portada: un solo h1 (el del inicio)', d.h1 === 1 && d.hero);
  check('portada: 6 problemas, cada uno con "Con Hepta Cloud"', d.problemas === 6 && d.remedios.length === 6 && d.remedios.every(t => t.startsWith('Con Hepta Cloud:')));
  check('portada: soluciones con las destacadas primero', d.soluciones[0].startsWith('*') && d.soluciones[1].startsWith('*') && d.soluciones.length === 5, d.soluciones.join(' | '));
  check('portada: puntos clave y sellos', d.puntos >= 15 && d.sellos === 4, `${d.puntos} puntos`);
  check('portada: resumen de planes que lleva a /planes', d.teaser.length === 3 && d.teaser.every(t => t.startsWith('/planes ')) && /Despegue ₲ 169\.000 \/ mes/.test(d.teaser[0]), d.teaser.join(' | '));
  check('portada: sin la grilla completa de planes', !d.detalle);
  check('portada: 3 pasos con ícono y etiqueta', d.pasos.length === 3 && d.pasos.every(p => p.startsWith('true/')), d.pasos.join(' | '));
  check('portada: menú "Planes" a /planes, franja de RetoPA', d.navPlanes && d.retopa);
  check('portada: el título lo pone la base, canonical a la raíz', d.titulo === 'Título de la portada desde la base' && d.canonical === 'https://cloud.hepta.com.py/' && !d.clase);
  check('portada: sin errores de JavaScript', !errs.length, errs.join(' | '));
  const anclas = await page.evaluate(() => ['soluciones', 'planes', 'proceso', 'clientes'].filter(id => !document.getElementById(id)));
  check('portada: las anclas de siempre existen', !anclas.length, anclas.join(','));
  if (SHOTS) for (const [sel, n] of [['#soluciones', 'problemas'], ['#solutions-section', 'soluciones'], ['#planes', 'resumen-planes'], ['#proceso', 'pasos']])
    await page.locator(sel).screenshot({ path: path.join(SHOTS, `portada-${n}.png`) });
  await ctx.close();

  // ── /planes ──
  ({ ctx, page, errs } = await abrir('/planes'));
  await page.waitForSelector('.plan-card:not(.skeleton)');
  d = await page.evaluate(() => ({
    h1: [...document.querySelectorAll('h1')].map(h => h.textContent),
    quitadas: ['.hero', '.pain', '.solutions', '#retopa-band', '.planes-teaser', '.logos-band'].filter(s => document.querySelector(s)),
    planes: document.querySelectorAll('#plans-grid .plan-card').length,
    adicionales: document.querySelectorAll('#addons-grid .addon-card').length,
    incluye: document.querySelectorAll('.incluye-item').length,
    pasos: document.querySelectorAll('.step').length, clientes: !document.getElementById('clientes').hidden,
    titulo: document.title, canonical: document.querySelector('link[rel=canonical]').href,
    ogurl: document.querySelector('meta[property="og:url"]').content, desc: document.querySelector('meta[name=description]').content,
    clase: document.body.className, migas: document.querySelector('.migas a').getAttribute('href'),
  }));
  check('/planes: el h1 es el de los planes', d.h1.length === 1 && /Planes/.test(d.h1[0]), d.h1.join('|'));
  check('/planes: sin lo de la portada', !d.quitadas.length, d.quitadas.join(','));
  check('/planes: planes, adicionales y qué incluye', d.planes === 3 && d.adicionales >= 1 && d.incluye === 4, `${d.planes}/${d.adicionales}/${d.incluye}`);
  check('/planes: pasos y clientes debajo', d.pasos === 3 && d.clientes);
  check('/planes: título, descripción y canonical propios (la base no los pisa)', d.titulo === 'Planes y precios — Hepta Cloud' && d.canonical === 'https://cloud.hepta.com.py/planes' && d.ogurl === 'https://cloud.hepta.com.py/planes' && /guaraníes/.test(d.desc), d.titulo);
  check('/planes: migas al inicio', d.clase === 'pagina-planes' && d.migas === '/');
  const extra = await page.evaluate(() => ({ wa: document.getElementById('whatsapp-btn-cta').getAttribute('href'), logo: !!document.querySelector('#nav-logo-icon img') }));
  check('/planes: WhatsApp y logo configurados (hallazgo de Codex en el PR #24)', /^https:\/\/wa\.me\/595985605737/.test(extra.wa) && extra.logo, JSON.stringify(extra));
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'planes.png'), fullPage: true });
  await page.click('#plans-grid .plan-card .plan-cta');
  check('/planes: "Contratar" abre el pedido', await page.evaluate(() => !!document.querySelector('.modal-overlay.open, .modal.open, [id*=modal].open')));
  check('/planes: sin errores de JavaScript', !errs.length, errs.join(' | '));
  await ctx.close();

  ({ ctx, page, errs } = await abrir('/planes/'));
  check('/planes/ (con barra) también es /planes', await page.evaluate(() => document.body.className === 'pagina-planes'));
  await ctx.close();

  // ── Celular ──
  for (const ruta of ['/', '/planes']) {
    ({ ctx, page, errs } = await abrir(ruta, 360, 780));
    check(`celular 360 ${ruta}: sin scroll horizontal ni errores`, await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth) && !errs.length, errs.join(' | '));
    if (SHOTS && ruta === '/') for (const [sel, n] of [['#soluciones', 'problemas'], ['#solutions-section', 'soluciones'], ['#planes', 'resumen-planes'], ['#proceso', 'pasos']])
      await page.locator(sel).screenshot({ path: path.join(SHOTS, `celular-${n}.png`) });
    await ctx.close();
  }

  // ── Mapa del sitio ──
  const sm = await (await fetch(base + '/sitemap.xml')).text();
  check('sitemap: incluye /planes', /<loc>https:\/\/cloud\.hepta\.com\.py\/planes<\/loc>/.test(sm));

  await browser.close(); server.close();
  console.log(`\n${pass} PASS · ${fail} FAIL`);
  process.exit(fail ? 1 : 0);
});
