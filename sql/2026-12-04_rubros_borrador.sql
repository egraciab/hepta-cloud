-- HEPTA Cloud — páginas de rubro (/rubros): qué rubros quedan en borrador (lista separada por comas).
-- Un rubro en borrador no aparece en /rubros, el pie ni el sitemap, y su página solo la ve el Admin.
-- Gastronomía espera la pantalla de cocina. Para publicarlo: UPDATE site_config SET value = '' WHERE key = 'rubros_borrador';
-- (el cambio se ve en 30 s, sin deploy). Si la clave no existe, el código usa 'gastronomia' igual.
INSERT INTO site_config (key, value) VALUES ('rubros_borrador', 'gastronomia') ON CONFLICT (key) DO NOTHING;
SELECT key, value FROM site_config WHERE key = 'rubros_borrador';
