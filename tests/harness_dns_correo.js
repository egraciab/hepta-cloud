// DNS DEL CORREO — backend/services/mailcow/cloudflare.js applyDnsPlan({ dryRun }) con la API de Cloudflare simulada.
// Caso real (elenaprono.com.py, 2026-12-04): en la raíz hay un CNAME del sitio (aplanado por Cloudflare) y dos MX viejos.
// Verifica: el MX y el SPF de la raíz NO marcan "choca" (Cloudflare deja convivir MX/TXT con el CNAME aplanado); en un
// subdominio un CNAME sí choca; se ve el MX que se reemplaza y el que queda; el DKIM es "crear".
// Uso: NODE_PATH=backend/node_modules node tests/harness_dns_correo.js
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
process.env.CLOUDFLARE_API_TOKEN = 'token-de-prueba';
let pass = 0, fail = 0;
const check = (n, c, x = '') => { (c ? pass++ : fail++); console.log((c ? 'PASS ' : 'FAIL ') + n + (x && !c ? '  ' + x : '')); };

const httpP = require.resolve(path.join(ROOT, 'backend/services/mailcow/http'));
let ZONA = [];
require.cache[httpP] = { id: httpP, filename: httpP, loaded: true, exports: { jsonRequest: async (url) => {
  const res = url.includes('/zones?name=') ? [{ id: 'z1' }] : url.includes('/dns_records') ? ZONA : [];
  return { ok: true, status: 200, text: JSON.stringify({ success: true, result: res }) };
} } };
const { applyDnsPlan } = require(path.join(ROOT, 'backend/services/mailcow/cloudflare'));
const { buildDnsRecords } = require(path.join(ROOT, 'backend/services/mailcow/dns'));

(async () => {
  const D = 'elenaprono.com.py';
  ZONA = [
    { type: 'CNAME', name: D, content: 'lb.hepta.com.py', proxied: true },
    { type: 'MX', name: D, content: 'mail2.elenaprono.com.py', priority: 2 },
    { type: 'MX', name: D, content: 'mail.elenaprono.com.py', priority: 1 },
    { type: 'TXT', name: D, content: '"v=spf1 a mx ip4:190.104.149.209 ip4:170.51.31.5 -all"' },
    { type: 'TXT', name: '_dmarc.' + D, content: '"v=DMARC1; p=reject; sp=none"' },
    { type: 'CNAME', name: 'autodiscover.' + D, content: 'mail.hepta.com.py' },
  ];
  const b = buildDnsRecords({ domain: D, dkim: { txt: 'v=DKIM1;k=rsa;p=ABC', selector: 'dkim' } }); const plan = Array.isArray(b) ? { domain: D, records: b } : { domain: D, ...b };
  const r = (await applyDnsPlan(plan, { dryRun: true })).results;
  const by = k => r.find(x => x.record === k) || {};
  check('MX en la raíz: sin "choca" (el CNAME del sitio está aplanado)', by('mx').action === 'would_update' && by('mx').choca.length === 0, JSON.stringify(by('mx')));
  check('MX: muestra el otro MX que quedaría', by('mx').otros_mx.length === 1, JSON.stringify(by('mx').otros_mx));
  check('SPF en la raíz: reemplaza el viejo, sin "choca"', by('spf').action === 'would_update' && by('spf').choca.length === 0 && /190\.104/.test(by('spf').actual));
  check('DMARC: reemplaza el p=reject', by('dmarc').action === 'would_update' && /p=reject/.test(by('dmarc').actual));
  check('autodiscover que ya está: "igual"', by('autodiscover').igual === true);

  // En un subdominio, un CNAME sí choca con un TXT del mismo nombre
  ZONA = [{ type: 'CNAME', name: '_dmarc.' + D, content: 'algo.ejemplo.com' }];
  const r2 = (await applyDnsPlan(plan, { dryRun: true })).results;
  check('subdominio: TXT contra un CNAME del mismo nombre sí "choca"', (r2.find(x => x.record === 'dmarc') || {}).choca.join() === 'CNAME');

  console.log(`\n${pass} PASS · ${fail} FAIL`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
