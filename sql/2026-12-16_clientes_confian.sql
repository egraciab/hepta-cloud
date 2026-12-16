-- Clientes que ya confían en nosotros: carga inicial (pedido de Steve, 16-dic-2026; los cinco dieron permiso).
-- Solo escribe si la lista está vacía o no existe: si ya se cargó algo desde el Admin, no lo pisa.
-- Después se edita en Admin v2 → Clientes en el sitio. Los logos están en frontend/assets/clientes/.
INSERT INTO site_config (key, value, updated_at)
VALUES ('clientes_json', '[{"nombre": "Estudio Elena Prono", "rubro": "Contabilidad e impuestos", "logo": "/assets/clientes/elena-prono.png", "url": "https://elenaprono.com.py", "permiso": "2026-12-16"}, {"nombre": "RYG Tech Distribution", "rubro": "Distribución de tecnología", "logo": "/assets/clientes/ryg-tech.png", "url": "https://rygtech.com.py", "permiso": "2026-12-16"}, {"nombre": "Megared", "rubro": "Electrodomésticos", "logo": "/assets/clientes/megared.png", "permiso": "2026-12-16"}, {"nombre": "Rodan Inmobiliaria", "rubro": "Inmobiliaria", "logo": "/assets/clientes/rodan-inmobiliaria.png", "permiso": "2026-12-16"}, {"nombre": "Central Comunicaciones Store", "rubro": "Tienda de comunicaciones", "logo": "/assets/clientes/central-comunicaciones.png", "permiso": "2026-12-16"}]', NOW())
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()
WHERE site_config.value IS NULL OR btrim(site_config.value) IN ('', '[]');
