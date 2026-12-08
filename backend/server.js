require('dotenv').config();
const express    = require('express');
const helmet     = require('helmet');
const cors       = require('cors');
const path       = require('path');
const rateLimit  = require('express-rate-limit');
const pool       = require('./config/db');

const authRoutes   = require('./routes/auth.routes');
const portalRoutes = require('./routes/portal.routes');
const leadsRoutes  = require('./routes/leads.routes');
const adminRoutes      = require('./routes/admin.routes');
const paymentsRoutes  = require('./routes/payments.routes');
const provisionRoutes  = require('./routes/provision.routes');
const publicRoutes = require('./routes/public.routes');

const app  = express();
const PORT = process.env.PORT || 3100;

app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({
  origin: process.env.NODE_ENV === 'production'
    ? ['https://cloud.hepta.com.py', 'https://cloud1.hepta.com.py', 'https://retopa.com.py']
    : '*',
  credentials: true,
}));

// ── Servicio de Correo (mailcow) ─────────────────────────────
app.use('/api/public/mail-branding', require('./routes/public_mail.routes'));  // publico: branding del webmail

app.use('/api/admin/mail',  require('./routes/admin_mail.routes'));
app.use('/api/portal/mail', require('./routes/portal_mail.routes'));

// Métricas del sitio: antes del límite general (tiene el suyo) y con su propio lector de JSON
app.use('/api/m', require('./routes/metricas.routes'));

app.use('/api/', rateLimit({
  windowMs: 15 * 60 * 1000, max: 200,
  standardHeaders: true, legacyHeaders: false,
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.set('trust proxy', 1);

// ── API ──────────────────────────────────────────────────────
// Páginas de rubro (/rubros, /rubros/<slug>) y su vista de borrador para el Admin
const rubros = require('./routes/rubros.routes');
app.use(rubros.router);
app.use('/api/auth',   authRoutes);
app.use('/api/portal', portalRoutes);
app.use('/api/leads',  leadsRoutes);
app.use('/api/admin',     adminRoutes);
app.use('/api/admin/provision', provisionRoutes);
app.use('/api/admin/drive', require('./routes/drive.routes'));   // HEPTA Drive (Nextcloud por cliente)
app.use('/api/monitor', require('./routes/monitor.routes'));      // reportes del vigía (clave propia)
app.use('/api', paymentsRoutes);
app.use('/api',        publicRoutes);

// ── Site config público ──────────────────────────────────────
// SOLO lo que el sitio necesita mostrar. site_config también guarda credenciales (SMTP, claves de
// las APIs de provisión, perimetral y RetoPA, token de Cloudflare): esas NUNCA salen por acá.
// Hasta el 2026-11-12 este endpoint devolvía la tabla entera.
const { esClaveSensible } = require('./config/site_config_publico');
app.get('/api/site-config', async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT key, value FROM site_config ORDER BY key');
    const data = Object.fromEntries(rows.filter(r => !esClaveSensible(r.key)).map(r => [r.key, r.value]));
    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Error interno' });
  }
});

// ── Health ───────────────────────────────────────────────────
app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ success: true, status: 'ok', ts: new Date().toISOString() });
  } catch {
    res.status(503).json({ success: false, status: 'db_error' });
  }
});

// ── Frontend estático ────────────────────────────────────────
const FRONTEND = process.env.FRONTEND_PATH || path.join(__dirname, '..', 'frontend');
// Buscadores: robots.txt, sitemap.xml, portada con datos estructurados y noindex en lo privado (antes de lo estático)
const seo = require('./routes/seo.routes');
app.use(seo.router);
app.use(express.static(path.join(FRONTEND, 'assets')));
app.use('/assets', express.static(path.join(FRONTEND, 'assets')));
app.use('/portal', express.static(path.join(FRONTEND, 'public', 'portal')));
// Admin nuevo: módulos ES que el navegador no tiene que guardar sin preguntar (si no, después de un despliegue sigue
// usando la versión vieja). no-cache = revalida con ETag en cada carga: si no cambió, responde 304 sin bajar nada.
app.use('/admin/v2', express.static(path.join(FRONTEND, 'public', 'admin', 'v2'), { setHeaders: (res) => res.setHeader('Cache-Control', 'no-cache') }));
app.use('/admin',  express.static(path.join(FRONTEND, 'public', 'admin')));

app.get('/terminos', (req, res) =>
  res.sendFile(path.join(FRONTEND, 'public', 'terminos', 'index.html'),
    err => { if (err) res.status(404).send('Not found'); }));
// Aviso de servicio en pausa: el NGINX perimetral manda acá las instancias suspendidas (?i=<tenant>)
app.get('/suspendida', (req, res) =>
  res.sendFile(path.join(FRONTEND, 'public', 'suspendida', 'index.html'),
    err => { if (err) res.status(404).send('Not found'); }));
app.get('/privacidad', (req, res) =>
  res.sendFile(path.join(FRONTEND, 'public', 'privacidad', 'index.html'),
    err => { if (err) res.status(404).send('Not found'); }));

app.get('/portal/*', (req, res) =>
  res.sendFile(path.join(FRONTEND, 'public', 'portal', 'index.html'),
    err => { if (err) res.status(404).send('Portal próximamente'); }));
app.get('/admin/*', (req, res) =>
  res.sendFile(path.join(FRONTEND, 'public', 'admin', 'index.html'),
    err => { if (err) res.status(404).send('Admin próximamente'); }));
// Lo que no existe: 404 de verdad (antes devolvía la portada con 200 y Google lo tomaba como duplicado)
app.get('*', seo.noEncontrada);

// Altas de HEPTA Drive que quedaron abiertas si el backend se reinició: se retoman solas
require('./services/drive').reanudar().catch(() => {});

// Avisos de vencimiento de dominios gestionados (30, 7 y 1 días, y el día): al minuto de arrancar y cada 6 h
require('./services/dominios').programarAvisos();
// Métricas del sitio: borra lo de más de 13 meses una vez por día
require('./services/metricas').programarPurga();

app.listen(PORT, () => {
  console.log(`[Hepta Cloud] Servidor corriendo en puerto ${PORT}`);
  console.log(`[Hepta Cloud] Ambiente: ${process.env.NODE_ENV}`);
});
