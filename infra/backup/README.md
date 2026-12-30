# Respaldos por VM (`hepta-backup.sh`)

Un mismo script para todas las VM; lo que cambia es `/etc/hepta-backup.conf`.

- **Qué guarda:** un dump por base de Postgres (`pg_dump -Fc`) más roles globales, un espejo de las carpetas de
  datos (filestore, uploads) y un `.tar.gz` con la configuración de la VM.
- **Dónde:** `/var/backups/hepta/` dentro de la VM (solo root). El histórico largo y la copia fuera de la VM los
  hace el servidor de respaldos, que retira los archivos; la VM nunca escribe en el NAS.
- **Regla:** un dump vacío o ilegible es un respaldo fallido. El script sale con error, renombra la corrida a
  `*.FALLIDA` y no toca `ultimo-ok`. El control de vida mira `ultimo-ok` y `estado.json`.

## Instalar en una VM

Antes que nada, confirmar que la VM (o el nodo) tiene cron: `systemctl is-active cron` tiene que decir `active`.
Si no, `apt-get install -y cron && systemctl enable --now cron`. El 16-nov se encontró que `hcsvrnd01` y la VM
`hepta-cloud` no lo tenían: los archivos de `/etc/cron.d/` estaban, pero nadie los leía.

```bash
apt-get install -y rsync cron
install -m 755 infra/backup/hepta-backup.sh /usr/local/sbin/hepta-backup.sh
install -m 600 infra/backup/conf/<VM>.conf /etc/hepta-backup.conf   # una configuración por VM en conf/
hepta-backup.sh --solo-ver     # muestra qué respaldaría, sin escribir
hepta-backup.sh; echo "salida=$?"; cat /var/backups/hepta/estado.json
```

Cada 6 horas, una vez probado a mano:

```bash
echo '17 */6 * * * root /usr/local/sbin/hepta-backup.sh >> /var/log/hepta-backup.log 2>&1' > /etc/cron.d/hepta-backup
```

## Restaurar una base

```bash
pg_restore -l /var/backups/hepta/dumps/<corrida>/<base>.dump | head      # ver que se lee
createdb <base>_restaurada && pg_restore -d <base>_restaurada --no-owner /var/backups/hepta/dumps/<corrida>/<base>.dump
```

Después de restaurar, correr `pg_dump` sobre la base restaurada: si falla, el respaldo no sirve (caso pgvector del ERP).

## Copia al NAS (`hepta-backup-retirar.sh`, en `hcsvrnd01`)

Las VM no escriben en el NAS: el nodo que lo tiene montado entra a cada VM con `lxc exec`, retira las corridas
nuevas, verifica cada archivo con sha256 y arma el histórico (todo lo de 2 días, uno por día hasta 14 días, uno por
semana hasta 8 semanas; carpetas de datos: un paquete por día, 7 días). Si una VM no tiene un respaldo bueno en las
últimas 7 horas, no responde, o una copia no coincide, termina con error y deja el motivo en
`/mnt/nas/hepta-backups/ALERTA.txt`. Si todo está bien actualiza `ultimo-retiro-ok`. Sin el NAS montado no escribe nada.

```bash
install -m 755 hepta-backup-retirar.sh /usr/local/sbin/hepta-backup-retirar.sh
hepta-backup-retirar.sh                      # primera pasada a mano
echo '47 */3 * * * root /usr/local/sbin/hepta-backup-retirar.sh >> /var/log/hepta-backup-retirar.log 2>&1' > /etc/cron.d/hepta-backup-retirar
```

En el NAS los archivos quedan sin cifrar, igual que los exports de VM que ya están ahí. La copia fuera de sitio
(Drive) va cifrada con rclone crypt.

## Export semanal de las VM completas (`export-vms.sh`, en `hcsvrnd01`)

Recupera lo que no es dato: sistema, imágenes de Docker, módulos Enterprise. Con `--semanal` marca el lote como
completo, deja los últimos 4 lotes completos (los hechos a mano no se borran solos) y anota el resultado en
`/mnt/nas/lxd-exports/ultimo-lote-ok` o `ultimo-lote-fallo`; `hepta-backup-retirar.sh` avisa si el último lote falló o
tiene más de 8 días. Un lote semanal que falla queda en el NAS sin la marca: hay que borrarlo a mano.

```bash
install -m 755 export-vms.sh /root/bin/export-vms.sh
echo '0 5 * * 0 root /root/bin/export-vms.sh --semanal >> /var/log/export-vms.log 2>&1' > /etc/cron.d/export-vms   # domingo 02:00 de Paraguay (el nodo está en UTC)
```

## Informes por correo (`hepta-backup-informe.py`, en `hcsvrnd01`)

Un informe diario (22:00 de Paraguay, últimas 24 horas) y uno semanal (domingo 08:00, últimos 7 días más el detalle
del export de VMs). Verde = todo bien; naranja = hay respaldo pero algo para mirar (una corrida falló y la siguiente
salió bien, menos corridas de las esperadas, un volcado que se achicó más de 30 %, poco espacio en el NAS); rojo =
falta un respaldo vigente (más de 7 horas sin uno bueno, la última corrida falló, alerta abierta, export semanal
fallido o con más de 8 días). Lee solo el NAS: `historial.jsonl` de cada VM e `historial-retiro.jsonl`, que escribe
`hepta-backup-retirar.sh`.

```bash
./hepta-backup-correo-configurar.sh        # pregunta servidor, buzón y contraseña (no se muestra), prueba y programa
hepta-backup-informe diario --ver /tmp/informe.html    # ver el informe sin enviarlo
hepta-backup-informe semanal --prueba                  # enviarlo ahora con [PRUEBA] en el asunto
```

Los datos del correo quedan en `/etc/hepta-backup-correo.conf` (600, root). Si un envío falla, el motivo queda en
`/var/log/hepta-backup-informe.log`.

## Copia fuera de sitio, cifrada (`hepta-backup-drive.sh`, en `hcsvrnd01`)

Sube a Google Drive por el remote de rclone `gdrive-crypt` (tipo crypt sobre `gdrive:hepta-respaldos`): contenido y
nombres se cifran antes de salir del nodo. **Las dos contraseñas del crypt se generan en KeePass y se guardan en el
vault antes de configurarlo; sin ellas la copia no se puede leer.**

- `datos`: de `/mnt/nas/hepta-backups` sube una corrida por día y por VM (la última de cada día que el NAS conserva)
  y los paquetes diarios de carpetas. Todas las noches.
- `exports`: de `/mnt/nas/lxd-exports` sube los lotes semanales completos. Los domingos, después del export.
- Drive queda igual a esa selección (lo que el NAS depura se borra de Drive y pasa 30 días por su papelera) y cada
  subida se verifica contra la copia cifrada (`rclone cryptcheck`). Resultado en el NAS:
  `ultimo-drive-<modo>-ok` / `-fallo`, que el informe por correo muestra en la sección "Copia fuera de sitio".

```bash
install -m 755 hepta-backup-drive.sh /usr/local/sbin/hepta-backup-drive.sh
hepta-backup-drive.sh datos --solo-ver       # qué subiría, sin tocar Drive
cat > /etc/cron.d/hepta-backup-drive <<'CRON'
# El nodo está en UTC: 07:30 UTC = 04:30 de Paraguay; domingo 06:00 UTC = 03:00
30 7 * * * root /usr/local/sbin/hepta-backup-drive.sh datos   >> /var/log/hepta-backup-drive.log 2>&1
0 6 * * 0  root /usr/local/sbin/hepta-backup-drive.sh exports >> /var/log/hepta-backup-drive.log 2>&1
CRON
```

Recuperar desde Drive (en cualquier máquina con rclone y las dos contraseñas):
`rclone copy gdrive-crypt:hepta-backups/<VM>/dumps/<corrida> ./recuperado`.

## Restauración de prueba del ERP (`hepta-prueba-restauracion-erp.sh`, en `hcsvrnd01`)

Baja de Drive el volcado de `heptagroup` y el paquete de adjuntos, restaura en un Postgres temporal sin red dentro de
la VM del ERP, compara contra producción, revisa los adjuntos y vuelve a volcar la copia. No toca producción. Deja el
informe en `/mnt/nas/hepta-backups/pruebas-restauracion/` y el correo muestra la última (rojo si falló o pasaron más
de 40 días).

```bash
install -m 755 hepta-prueba-restauracion-erp.sh /usr/local/sbin/hepta-prueba-restauracion-erp
echo '0 8 1 * * root /usr/local/sbin/hepta-prueba-restauracion-erp >> /var/log/hepta-prueba-restauracion.log 2>&1' > /etc/cron.d/hepta-prueba-restauracion   # día 1 de cada mes, 05:00 de Paraguay
```

## Vigía de servicios (`hepta-vigia.py`, en `hcsvrnd01`)

Cada 5 minutos revisa que respondan Hepta Cloud, RetoPA, los tenants, el ERP, el Centro de Mando y el correo
(webmail y puertos 465, 587 y 993), y que los respaldos no tengan alertas (`ALERTA.txt`, NAS montado, copia al NAS
de menos de 4 horas). Avisa por correo cuando algo lleva dos revisiones seguidas caído, recuerda cada 6 horas y
avisa cuando vuelve. El correo sale con los datos de `/etc/hepta-backup-correo.conf`.

En cada pasada manda una señal a healthchecks.io. Si la señal deja de llegar (el nodo apagado, sin luz o sin
internet) o llega como falla, healthchecks.io avisa desde afuera: cubre el caso en que el correo propio también
está caído. En healthchecks.io: un chequeo con período 5 minutos y gracia 10 minutos, con aviso a un correo que
**no** sea de `hepta.com.py` (Gmail) y, si se quiere, a Telegram o WhatsApp.

```bash
install -m 755 hepta-vigia.py /usr/local/sbin/hepta-vigia
hepta-vigia --estado        # cómo está cada cosa ahora, sin avisar a nadie
hepta-vigia --configurar    # pide la dirección de la señal y la guarda en /etc/hepta-vigia.conf (600)
hepta-vigia --probar        # manda un correo y una señal de prueba
echo '*/5 * * * * root /usr/local/sbin/hepta-vigia >> /var/log/hepta-vigia.log 2>&1' > /etc/cron.d/hepta-vigia
```

La dirección de la señal es una credencial (quien la tiene puede hacer que el aviso externo no salte): no va al
repo ni al chat. Para cambiar qué se revisa sin tocar el programa, agregar en `/etc/hepta-vigia.conf` líneas
`CHEQUEO=http|Nombre|https://...` o `CHEQUEO=tcp|Nombre|host:puerto` (si hay alguna, reemplazan a la lista de fábrica).
Estado entre pasadas: `/var/lib/hepta-vigia/estado.json`.

**Panel "Estado" del Admin nuevo.** En cada pasada el vigía también manda lo revisado a HEPTA Cloud
(`POST /api/monitor/vigia`, cabecera `X-Monitor-Key`), que lo muestra junto con ERP, Mail y Drive, y los respaldos
como un grupo propio. Si el reporte no llega por más de 15 minutos, el panel lo marca. La clave nace en KeePass
(40 caracteres o más, letras y números): en `hcsvrnd01` va a `/etc/hepta-vigia.conf` con `hepta-vigia --configurar-panel`
(no se muestra), y en HEPTA Cloud se guarda solo su SHA-256 en `site_config.monitor_api_key`. El detalle de los respaldos (cada VM, retiro al
NAS, copia a Google Drive, export semanal y prueba de restauración) lo arma `hepta-backup-informe panel`, que el
vigía llama en cada pasada: lee el NAS igual que el informe diario y no envía nada.

## Energía: avisos propios de la UPS (`hepta-ups-aviso.py`, desde 2026-12-28)
La UPS (APC Easy UPS SRV6KI con tarjeta de red AP9544) la lee NUT en `hcsvrnd01` (`upsc srv6ki`). Los avisos de energía van
**aparte** de los del vigía: un correo corto por evento, con batería, autonomía y qué va a pasar, y un resumen semanal.
- Lo llama `upsmon` como `NOTIFYCMD` en ONBATT, ONLINE, LOWBATT, COMMBAD, COMMOK, SHUTDOWN y REPLBATT; cron los lunes 08:00 con `semanal`.
- Usa los mismos datos de correo que los informes (`/etc/hepta-backup-correo.conf`). Deja cada evento en `/var/lib/hepta-ups/eventos.log`.
- El apagado ordenado lo decide `hepta-ups-vigilar` (cron cada minuto): 15 min en batería o menos de 25 min de autonomía → `hepta-apagar.sh --si`.
- Probar sin corte: `sudo -u nut hepta-ups-aviso evento ONBATT` (como lo corre upsmon; manda el correo real con los datos actuales) · `hepta-ups-aviso estado`.
- Lección del 29-dic: probado a mano como root, el log quedó de root y `nut` no pudo escribirlo; el aviso del corte real no salió. Desde entonces anotar nunca bloquea el correo, y la prueba se hace como `nut`.
- `override.battery.runtime.low` en `ups.conf` funciona pero el driver `snmp-ups` 2.8.1 registra "is immutable" en cada lectura; se quitó. La decisión de apagar la toma `hepta-ups-vigilar` (< 25 min / 15 min en batería).

Instalación en `hcsvrnd01`:
```bash
cp infra/backup/hepta-ups-aviso.py /usr/local/sbin/hepta-ups-aviso && chmod 755 /usr/local/sbin/hepta-ups-aviso
install -d -o nut -g nut -m 755 /var/lib/hepta-ups    # upsmon corre NOTIFYCMD como `nut`: el log tiene que ser suyo
chgrp nut /etc/hepta-backup-correo.conf && chmod 640 /etc/hepta-backup-correo.conf   # y tiene que poder leer los datos del correo
sed -i 's#^NOTIFYCMD .*#NOTIFYCMD /usr/local/sbin/hepta-ups-aviso#' /etc/nut/upsmon.conf
grep -q "NOTIFYFLAG SHUTDOWN" /etc/nut/upsmon.conf || printf 'NOTIFYFLAG SHUTDOWN SYSLOG+EXEC\nNOTIFYFLAG REPLBATT SYSLOG+EXEC\n' >> /etc/nut/upsmon.conf
systemctl restart nut-monitor
echo '0 8 * * 1 root /usr/local/sbin/hepta-ups-aviso semanal >> /var/log/hepta-ups.log 2>&1' > /etc/cron.d/hepta-ups-semanal
```
