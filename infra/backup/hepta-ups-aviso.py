#!/usr/bin/env python3
"""
hepta-ups-aviso — avisos de ENERGÍA, aparte de los del vigía.

Lo llama upsmon (NOTIFYCMD) en cada evento de la UPS, y cron para el resumen semanal.
Manda un correo propio, corto y con lo que importa: qué pasó, cuánta batería queda y qué va a hacer la granja.
Usa los mismos datos de correo que el vigía y los informes (/etc/hepta-backup-correo.conf).

  hepta-ups-aviso                 # desde upsmon: lee $NOTIFYTYPE (ONBATT, ONLINE, LOWBATT, COMMBAD, COMMOK, SHUTDOWN, REPLBATT)
  hepta-ups-aviso evento ONBATT   # a mano, para probar
  hepta-ups-aviso semanal         # resumen de la semana (cron, lunes 08:00)
  hepta-ups-aviso estado          # imprime lo que ve, sin mandar nada

Deja cada evento en /var/lib/hepta-ups/eventos.log (una línea por evento) para el resumen y para el panel.
Umbrales del apagado (los aplica hepta-ups-vigilar): 15 min en batería o menos de 25 min de autonomía.
"""
import html, os, re, smtplib, socket, ssl, subprocess, sys
from datetime import datetime, timedelta, timezone
from email.message import EmailMessage
from email.utils import formatdate, make_msgid

UPS = os.environ.get('HEPTA_UPS', 'srv6ki')
CONF_CORREO = os.environ.get('HEPTA_CORREO_CONF', '/etc/hepta-backup-correo.conf')
LOG = os.environ.get('HEPTA_UPS_LOG', '/var/lib/hepta-ups/eventos.log')
MIN_EN_BATERIA, MIN_AUTONOMIA = 15, 25
PY = timezone(timedelta(hours=-3))


def leer_conf(ruta):
    c = {}
    try:
        with open(ruta, encoding='utf-8') as f:
            for linea in f:
                m = re.match(r'\s*([A-Z_]+)=(.*)$', linea.rstrip('\n'))
                if not m:
                    continue
                v = m.group(2).strip()
                if len(v) >= 2 and v[0] == v[-1] and v[0] in '\'"':
                    v = v[1:-1].replace("'\\''", "'")
                c[m.group(1)] = v
    except OSError:
        pass
    return c


def leer_ups():
    try:
        s = subprocess.run(['upsc', UPS], capture_output=True, text=True, timeout=10)
        if s.returncode != 0:
            return {}
        return dict(l.split(': ', 1) for l in s.stdout.splitlines() if ': ' in l)
    except (OSError, subprocess.TimeoutExpired):
        return {}


def numero(d, k, defecto=None):
    try:
        return float(d.get(k))
    except (TypeError, ValueError):
        return defecto


def anotar(tipo, d):
    """Deja el evento en el log. Si no puede (permisos: upsmon corre como `nut`), lo dice en syslog y sigue:
    anotar nunca puede impedir el aviso."""
    try:
        os.makedirs(os.path.dirname(LOG), exist_ok=True)
        with open(LOG, 'a', encoding='utf-8') as f:
            f.write(_linea(tipo, d))
    except OSError as ex:
        print(f"aviso: no se pudo anotar {tipo} en {LOG}: {ex}", file=sys.stderr)


def _linea(tipo, d):
    return (f"{datetime.now(PY).isoformat(timespec='seconds')}\t{tipo}\t{d.get('ups.status', '?')}\t{d.get('battery.charge', '?')}\t{d.get('battery.runtime', '?')}\t{d.get('ups.load', '?')}\t{d.get('ups.temperature', '?')}\n")


def eventos_desde(dias):
    desde = datetime.now(PY) - timedelta(days=dias)
    out = []
    try:
        with open(LOG, encoding='utf-8') as f:
            for l in f:
                p = l.rstrip('\n').split('\t')
                if len(p) < 6:
                    continue
                t = datetime.fromisoformat(p[0])
                if t >= desde:
                    out.append((t, p[1], p[2], p[3], p[4], p[5]))
    except OSError:
        pass
    return out


def ultimo_corte_inicio():
    """Cuándo empezó el corte en curso (último ONBATT sin ONLINE después)."""
    ini = None
    for t, tipo, *_ in eventos_desde(3):
        if tipo == 'ONBATT':
            ini = t
        elif tipo == 'ONLINE':
            ini = None
    return ini


def enviar(asunto, titulo, color, filas, nota=''):
    c = leer_conf(CONF_CORREO)
    if not c.get('SMTP_SERVIDOR'):
        print('sin configuración de correo', file=sys.stderr)
        return False
    ahora = datetime.now(PY)
    filas_html = ''.join(
        f'<tr><td style="padding:8px 12px;color:#5F6368;font-size:13px;white-space:nowrap;vertical-align:top">{html.escape(k)}</td>'
        f'<td style="padding:8px 12px;font-size:14px">{html.escape(str(v))}</td></tr>' for k, v in filas)
    cuerpo = f'''<!DOCTYPE html><html><body style="margin:0;background:#F6F7FB;font-family:Segoe UI,Roboto,Arial,sans-serif;color:#202124">
<table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
<table width="560" cellpadding="0" cellspacing="0" style="max-width:560px;background:#fff;border-radius:12px;overflow:hidden;border:1px solid #E5E7EB">
<tr><td style="background:{color};color:#fff;padding:18px 22px;font-size:19px;font-weight:600">{html.escape(titulo)}</td></tr>
<tr><td style="padding:6px 10px 14px"><table width="100%" cellpadding="0" cellspacing="0">{filas_html}</table></td></tr>
{('<tr><td style="padding:0 22px 16px;font-size:13px;color:#5F6368">' + html.escape(nota) + '</td></tr>') if nota else ''}
<tr><td style="padding:12px 22px;font-size:11px;color:#80868B;border-top:1px solid #E5E7EB">Energía de la granja HEPTA · UPS {html.escape(UPS)} leída por NUT en {html.escape(socket.gethostname())} · {ahora:%d/%m/%Y %H:%M}</td></tr>
</table></td></tr></table></body></html>'''
    texto = titulo + '\n' + '\n'.join(f"{k}: {v}" for k, v in filas) + ('\n' + nota if nota else '')
    m = EmailMessage()
    m['Subject'] = asunto
    m['From'] = f"Energía HEPTA <{c['SMTP_REMITENTE']}>"
    m['To'] = c['SMTP_DESTINATARIOS']
    m['Date'] = formatdate(localtime=True)
    m['Message-ID'] = make_msgid(domain=c['SMTP_REMITENTE'].split('@')[-1])
    m.set_content(texto)
    m.add_alternative(cuerpo, subtype='html')
    puerto = int(c.get('SMTP_PUERTO', '465'))
    ctx = ssl.create_default_context()
    seguridad = c.get('SMTP_SEGURIDAD', 'ssl' if puerto == 465 else 'starttls')
    if seguridad == 'ssl':
        s = smtplib.SMTP_SSL(c['SMTP_SERVIDOR'], puerto, timeout=30, context=ctx)
    else:
        s = smtplib.SMTP(c['SMTP_SERVIDOR'], puerto, timeout=30)
        if seguridad != 'ninguna':
            s.starttls(context=ctx)
    with s:
        if c.get('SMTP_USUARIO'):
            s.login(c['SMTP_USUARIO'], c.get('SMTP_CLAVE', ''))
        s.send_message(m, to_addrs=[d.strip() for d in c['SMTP_DESTINATARIOS'].split(',') if d.strip()])
    return True


def datos_basicos(d):
    carga, bat = numero(d, 'ups.load'), numero(d, 'battery.charge')
    aut = numero(d, 'battery.runtime')
    filas = []
    if bat is not None:
        filas.append(('Batería', f"{bat:.0f} %"))
    if aut is not None:
        filas.append(('Autonomía estimada', f"{int(aut // 60)} min"))
    if carga is not None:
        filas.append(('Carga de la UPS', f"{carga:.0f} % (~{carga * 60:.0f} W)"))
    if d.get('input.voltage'):
        filas.append(('Entrada', f"{d['input.voltage']} V"))
    if d.get('ups.temperature'):
        filas.append(('Temperatura', f"{d['ups.temperature']} °C"))
    return filas, aut


def evento(tipo):
    d = leer_ups()
    ini_corte = ultimo_corte_inicio()          # antes de anotar este evento
    anotar(tipo, d)
    filas, aut = datos_basicos(d)
    ahora = datetime.now(PY)
    if tipo == 'ONBATT':
        apagado = ahora + timedelta(minutes=MIN_EN_BATERIA)
        if aut is not None:
            apagado = min(apagado, ahora + timedelta(seconds=max(0, aut - MIN_AUTONOMIA * 60)))
        filas.append(('Qué va a pasar', f"si la luz no vuelve, hcsvrnd01 apaga la granja en orden a las {apagado:%H:%M} (15 min en batería o menos de 25 min de autonomía). El apagado tarda ~7 min."))
        return enviar(f"⚡ Corte de luz: UPS en batería ({int(aut // 60) if aut else '?'} min de autonomía)", 'Corte de luz: la granja está en batería', '#B45309', filas,
                      'Si volvés a enchufar o la luz vuelve antes, no pasa nada. Si querés frenar el apagado automático: en hcsvrnd01, `touch /run/hepta-ups/apagando` (lo marca como ya hecho) y después borralo.')
    if tipo == 'ONLINE':
        ini = ini_corte
        dur = f"estuvo {int((ahora - ini).total_seconds() // 60)} min en batería" if ini else 'volvió la alimentación'
        return enviar(f"✅ Volvió la luz ({dur})", 'Volvió la luz: la UPS está en red', '#1E8E3E', [('Corte', dur)] + filas,
                      'La batería se recarga sola. Si la granja llegó a apagarse, hay que encenderla a mano: MON primero (nd01, nd04), luego el resto, y correr hepta-encender.sh.')
    if tipo == 'LOWBATT':
        return enviar('🔴 Batería baja: la granja se está apagando', 'Batería baja: apagado ordenado en curso', '#D93025', filas,
                      'NUT disparó hepta-apagar.sh --si. En unos minutos todos los servicios van a estar fuera hasta que vuelva la luz y alguien encienda los nodos.')
    if tipo == 'SHUTDOWN':
        return enviar('🔴 Apagado de la granja por la UPS', 'La granja se está apagando por falta de energía', '#D93025', filas,
                      'Cuando vuelva la luz: encender nd01 y nd04 primero, esperar 3 min, luego nd02 y nd05, y correr hepta-encender.sh en nd01.')
    if tipo == 'COMMBAD':
        return enviar('⚠️ Sin comunicación con la UPS', 'NUT perdió la comunicación con la UPS', '#B45309', filas or [('Estado', 'sin datos')],
                      'Sin comunicación no hay apagado automático. Revisar la tarjeta de red (10.10.10.7), el switch y `upsc srv6ki` en hcsvrnd01. El correo propio de la NMC sigue funcionando aparte.')
    if tipo == 'COMMOK':
        return enviar('✅ Comunicación con la UPS restablecida', 'NUT volvió a ver la UPS', '#1E8E3E', filas)
    if tipo == 'REPLBATT':
        return enviar('⚠️ La UPS pide cambio de batería', 'La UPS pide cambio de batería', '#B45309', filas,
                      'La autonomía ya no es confiable: hacer un Runtime Calibration y presupuestar el banco de baterías.')
    return False


def semanal():
    d = leer_ups()
    ev = eventos_desde(7)
    cortes, ini = [], None
    for t, tipo, est, bat, aut, carga in ev:
        if tipo == 'ONBATT' and ini is None:
            ini = t
        elif tipo == 'ONLINE' and ini is not None:
            cortes.append((ini, int((t - ini).total_seconds() // 60)))
            ini = None
    if ini is not None:
        cortes.append((ini, None))
    filas, _ = datos_basicos(d)
    if cortes:
        DIAS = ['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom']
        filas.insert(0, ('Cortes de la semana', '; '.join(f"{DIAS[i.weekday()]} {i:%d %H:%M}" + (f" ({m} min)" if m is not None else ' (en curso)') for i, m in cortes)))
    else:
        filas.insert(0, ('Cortes de la semana', 'ninguno'))
    auts = [float(a) for _, tipo, _, _, a, _ in ev if tipo in ('ONBATT', 'LOWBATT') and a not in ('?', '')]
    if auts:
        filas.append(('Autonomía mínima vista', f"{int(min(auts) // 60)} min"))
    otros = [tipo for _, tipo, *_ in ev if tipo in ('COMMBAD', 'REPLBATT', 'LOWBATT', 'SHUTDOWN')]
    if otros:
        filas.append(('Otros avisos', ', '.join(sorted(set(otros)))))
    color = '#D93025' if any(t in ('LOWBATT', 'SHUTDOWN', 'REPLBATT') for t in otros) else ('#B45309' if cortes else '#1E8E3E')
    return enviar(f"🔋 UPS: resumen semanal ({len(cortes)} corte{'s' if len(cortes) != 1 else ''})", 'Energía: resumen de la semana', color, filas,
                  'Pendiente permanente: Runtime Calibration cada 6 meses y revisar la fecha de la batería en la tarjeta de red.')


def main():
    args = sys.argv[1:]
    if args and args[0] == 'estado':
        d = leer_ups()
        print(d.get('ups.status', 'sin datos'), datos_basicos(d)[0])
        for e in eventos_desde(7):
            print(*e)
        return 0
    if args and args[0] == 'semanal':
        return 0 if semanal() else 1
    tipo = args[1] if len(args) >= 2 and args[0] == 'evento' else os.environ.get('NOTIFYTYPE', '')
    if not tipo:
        print(__doc__)
        return 2
    try:
        ok = evento(tipo)
    except Exception as ex:
        print(f"ERROR al avisar {tipo}: {type(ex).__name__}: {ex}", file=sys.stderr)
        return 1
    return 0 if ok else 1


if __name__ == '__main__':
    sys.exit(main())
