// ============================================================
//  HEPTA CLOUD — POST /api/m: el sitio anota una visita o un evento (público, sin cookies)
//  Va montado antes del límite general de /api/ para que las visitas no le resten a los pedidos del formulario:
//  tiene su propio límite y, si se pasa, descarta en silencio.
// ============================================================
const express = require('express');
const rateLimit = require('express-rate-limit');
const metricas = require('../services/metricas');

const router = express.Router();
router.use(rateLimit({ windowMs: 15 * 60 * 1000, max: 150, standardHeaders: false, legacyHeaders: false,
  handler: (req, res) => res.status(204).end() }));
router.use(express.json({ limit: '4kb', type: ['application/json', 'text/plain'] }));

router.post('/', async (req, res) => {
  try {
    const ip = req.get('cf-connecting-ip') || req.ip;
    await metricas.registrar({ ip, ua: req.get('user-agent'), body: req.body });
  } catch (err) {
    if (!/web_hits/.test(err.message)) console.error('[metricas]', err.message);
  }
  res.status(204).end();      // nunca le da error al sitio: medir no puede romper la página
});

// Cuerpo roto o demasiado grande: se descarta sin ensuciar el log
// eslint-disable-next-line no-unused-vars
router.use((err, req, res, next) => res.status(204).end());

module.exports = router;
