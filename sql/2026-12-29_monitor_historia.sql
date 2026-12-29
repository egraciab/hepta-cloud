-- Historia del panel "Estado": lo que el vigía reporta cada 5 min deja de perderse.
--  - monitor_metricas: series numéricas (latencia por servicio, UPS: batería, autonomía, carga). 90 días a 5 min.
--  - monitor_incidentes: cada vez que un chequeo pasa de bien a mal se abre uno; al volver, se cierra. Con eso salen
--    "cuánto estuvo caído el correo este mes" y la disponibilidad.
CREATE TABLE IF NOT EXISTS monitor_metricas (
  t     timestamptz NOT NULL,
  clave text        NOT NULL,
  valor double precision NOT NULL,
  PRIMARY KEY (clave, t)
);
CREATE TABLE IF NOT EXISTS monitor_incidentes (
  id      serial PRIMARY KEY,
  origen  text NOT NULL,
  chequeo text NOT NULL,
  nombre  text NOT NULL,
  desde   timestamptz NOT NULL,
  hasta   timestamptz,
  motivo  text NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS monitor_incidentes_desde ON monitor_incidentes (desde DESC);
CREATE INDEX IF NOT EXISTS monitor_incidentes_abiertos ON monitor_incidentes (origen, chequeo) WHERE hasta IS NULL;
