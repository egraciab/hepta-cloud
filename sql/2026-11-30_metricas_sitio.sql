-- Métricas del sitio (visitas y conversiones), propias y sin cookies. Las anota el sitio con /api/m.
-- Sin IP ni identificadores persistentes: `visitante` es un hash de IP + navegador con una sal que cambia cada día
-- (sirve para contar visitantes únicos de un día, no para seguir a nadie). Se borra lo de más de 13 meses.
CREATE TABLE IF NOT EXISTS web_hits (
  id            BIGSERIAL PRIMARY KEY,
  at            TIMESTAMPTZ NOT NULL DEFAULT now(),
  kind          VARCHAR(6)  NOT NULL CHECK (kind IN ('vista', 'evento')),
  evento        VARCHAR(40),                 -- solo eventos: whatsapp, formulario, pedido, pago…
  etiqueta      VARCHAR(60),                 -- detalle del evento (plan, consulta/contratar)
  path          VARCHAR(200) NOT NULL,
  ref_host      VARCHAR(120),                -- de dónde llegó (dominio), sin la dirección completa
  utm_source    VARCHAR(60),
  utm_medium    VARCHAR(60),
  utm_campaign  VARCHAR(80),
  device        VARCHAR(8),                  -- celular | tableta | compu
  visitante     CHAR(16)
);
CREATE INDEX IF NOT EXISTS idx_web_hits_at ON web_hits (at);
CREATE INDEX IF NOT EXISTS idx_web_hits_kind_at ON web_hits (kind, at);
