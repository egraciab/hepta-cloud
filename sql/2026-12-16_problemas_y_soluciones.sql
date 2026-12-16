-- Portada más completa (pedido de Steve, 16-dic-2026): cada problema dice cómo lo resuelve Hepta Cloud (remedy) y cada
-- solución lleva sus puntos clave (features). Se editan en Admin → Contenido del sitio.
-- Idempotente: agrega las columnas si faltan y completa solo lo que está vacío (no pisa lo que se haya escrito).
-- Respaldo antes de aplicar. No lleva credenciales.
BEGIN;

ALTER TABLE services ADD COLUMN IF NOT EXISTS remedy   TEXT;
ALTER TABLE services ADD COLUMN IF NOT EXISTS features JSONB NOT NULL DEFAULT '[]'::jsonb;

-- ── Problemas: cómo lo resuelve Hepta Cloud ──
UPDATE services s SET remedy = v.remedy, updated_at = NOW()
FROM (VALUES
  ('Clientes solo en WhatsApp', 'cada cliente con su historial, sus oportunidades y recordatorios en el CRM.'),
  ('Ventas sin visibilidad',    'ventas por período, producto y cliente en reportes siempre al día.'),
  ('Inventario desordenado',    'stock en tiempo real, conectado a ventas, caja y tienda online.'),
  ('Facturación manual',        'factura electrónica SIFEN con numeración automática y los cobros pendientes a la vista.'),
  ('Información dispersa',      'toda la empresa en un solo sistema, con usuarios y permisos para cada uno.'),
  ('Sin presencia digital',     'sitio web y tienda online conectados a tu sistema.')
) AS v(title, remedy)
WHERE s.type = 'pain' AND s.title = v.title AND (s.remedy IS NULL OR btrim(s.remedy) = '');

-- ── Soluciones: puntos clave ──
UPDATE services s SET features = v.features::jsonb, updated_at = NOW()
FROM (VALUES
  ('CRM de ventas',                    '["Oportunidades en un tablero visual","Recordatorios y actividades","Historial completo de cada cliente","Presupuestos que pasan a venta con un clic"]'),
  ('Tienda online',                    '["Catálogo conectado a tu stock","Cobro en línea con Bancard","Los pedidos entran directo a ventas","Abierta las 24 horas"]'),
  ('Facturación y contabilidad',       '["Factura electrónica SIFEN","Cuentas por cobrar y por pagar","Reportes listos para tu contador","Numeración automática"]'),
  ('Punto de venta',                   '["Caja y stock sincronizados","Impresión de recibos y facturas","Pensado para locales físicos"]'),
  ('Correo empresarial y hosting web', '["Correo con tu dominio","Alojamiento para tu sitio web","En la misma factura que tu plan"]')
) AS v(title, features)
WHERE s.type = 'solution' AND s.title = v.title AND s.features = '[]'::jsonb;

COMMIT;
