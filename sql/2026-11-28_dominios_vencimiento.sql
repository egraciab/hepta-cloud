-- Vencimiento de los dominios que renueva HEPTA ante NIC.PY (n97, después del incidente de rygtech.com.py).
-- Un renglón por dominio registrable (ej.: elenaprono.com.py, no drive.elenaprono.com.py). La fecha se carga a mano
-- desde el Admin nuevo (Servicios → Dominios) con lo que dice NIC.PY, y se actualiza al renovar.
CREATE TABLE IF NOT EXISTS managed_domains (
  domain               VARCHAR(253) PRIMARY KEY CHECK (domain = lower(domain)),
  managed              BOOLEAN      NOT NULL DEFAULT true,     -- false: lo renueva el cliente o un tercero
  expires_on           DATE,
  registrar            VARCHAR(40)  NOT NULL DEFAULT 'NIC.PY',
  notes                TEXT,
  alert_sent_days      INTEGER,                                -- último umbral avisado (30, 7, 1, 0) para esta fecha
  updated_by           INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at           TIMESTAMPTZ  NOT NULL DEFAULT now(),
  updated_at           TIMESTAMPTZ  NOT NULL DEFAULT now()
);
