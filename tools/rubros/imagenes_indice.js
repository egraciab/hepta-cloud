// Imágenes de las tarjetas de /rubros: frontend/assets/rubros/hub-<slug>.jpg (800x500).
//   · rubro con demo publicada → la captura real de su sitio (demo-<slug>.jpg), achicada;
//   · rubro sin demo           → su maqueta («lo que ves vos») sobre el fondo de la marca.
// Se corre a mano cuando cambia una captura o una maqueta, DESPUÉS de `node build.js`:
//   cd tools/rubros && node imagenes_indice.js     (necesita Playwright: NODE_PATH si no está acá)
const fs = require('fs'), path = require('path');
const RAIZ = path.join(__dirname, '..', '..'), AS = path.join(RAIZ, 'frontend', 'assets', 'rubros'), PUB = path.join(RAIZ, 'frontend', 'public', 'rubros');
(async () => {
  const { chromium } = require('playwright');
  const rubros = JSON.parse(fs.readFileSync(path.join(PUB, 'rubros.json'), 'utf8'));
  const css = fs.readFileSync(path.join(AS, 'rubros.css'), 'utf8');
  const fuente = fs.readFileSync(path.join(RAIZ, 'frontend', 'assets', 'fonts', 'exo-2-latin-wght-normal.woff2')).toString('base64');
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 800, height: 500 }, deviceScaleFactor: 1 });
  for (const r of rubros) {
    const demo = path.join(AS, `demo-${r.slug}.jpg`);
    let cuerpo;
    if (r.vivo && fs.existsSync(demo)) {
      cuerpo = `<img src="data:image/jpeg;base64,${fs.readFileSync(demo).toString('base64')}" style="width:800px;height:500px;object-fit:cover;object-position:top;display:block">`;
    } else {
      const html = fs.readFileSync(path.join(PUB, `${r.slug}.html`), 'utf8');
      const i = html.indexOf('<div class="mock"'), j = html.indexOf('</div></div>', html.indexOf('class="toast"', i));
      const mock = html.slice(i, html.indexOf('</div>', html.indexOf('class="toast"', i)) + 6) + '</div>';
      cuerpo = `<div style="width:800px;height:500px;display:flex;align-items:center;justify-content:center;background:radial-gradient(1200px 500px at 80% 0,#0a58a8,#002361 70%)"><div style="width:500px;transform:scale(1.22)">${mock}</div></div>`;
    }
    await p.setContent(`<!doctype html><html><head><style>@font-face{font-family:'Exo 2';src:url(data:font/woff2;base64,${fuente}) format('woff2');font-weight:100 900}${css}body{margin:0;background:#002361}</style></head><body>${cuerpo}</body></html>`);
    await p.waitForTimeout(300);
    await p.screenshot({ path: path.join(AS, `hub-${r.slug}.jpg`), type: 'jpeg', quality: 84, clip: { x: 0, y: 0, width: 800, height: 500 } });
    console.log('ok', `hub-${r.slug}.jpg`, r.vivo ? '(captura real)' : '(maqueta)');
  }
  await b.close();
})();
