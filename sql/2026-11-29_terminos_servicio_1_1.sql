-- Términos del servicio de Hepta Cloud, versión 1.1 (tarea n93): suma el Anexo A (correo, nube de archivos y
-- dominio) y los retoques de los puntos 2, 5 (frase de la cotización, OK de Steve 29-nov), 7 y 11.
-- Texto fuente y decisiones: doc del Project "terminos-adicionales-borrador.md". La revisión del abogado queda para
-- después del lanzamiento (decisión de Steve). Respaldo antes de aplicar. No lleva credenciales.
-- ANTES de aplicar: probar en mailcow "recibe pero no permite ingresar" (A.2, falta de pago).
-- Control: solo reemplaza si el texto vigente es exactamente la versión 1.0 de sql/2026-11-16_terminos_servicio.sql
-- (md5 6ad868c8fcf84845946de766bdccec86). Si alguien lo cambió desde el Admin, aborta sin tocar nada.
BEGIN;
DO $$
BEGIN
  IF (SELECT md5(content) FROM pages WHERE slug = 'terminos') IS DISTINCT FROM '6ad868c8fcf84845946de766bdccec86' THEN
    RAISE EXCEPTION 'El texto vigente de /terminos no es la versión 1.0 del repo: no se aplica. Revisalo antes.';
  END IF;
END $$;
UPDATE pages SET title = 'Términos del Servicio', updated_at = NOW(), content = $terminos$
<h1>Términos del Servicio — Hepta Cloud</h1>
<p><em>Versión 1.1 — vigente desde el 30 de noviembre de 2026. Agrega el Anexo A (servicios adicionales: correo, nube de archivos y dominio). Para quienes ya eran clientes antes de esa fecha, el Anexo A rige desde el 15 de diciembre de 2026 (punto 14).</em></p>
<h2>1. Quiénes somos y qué es este documento</h2>
<p>Hepta Cloud es un servicio de <strong>HEPTA E.A.S.</strong> (RUC 80117760-0), con domicilio en Balderrama 371 y calle Ciudad del Este, Luque, Paraguay. Estos términos regulan el uso de Hepta Cloud por parte de quien lo contrata ("el cliente", "vos").</p>
<p>Al contratar un plan, pagar una factura o usar el sistema, aceptás estos términos. Si contratás en nombre de una empresa, declarás que podés obligarla.</p>
<h2>2. Qué incluye el servicio</h2>
<p>Hepta Cloud te da un sistema de gestión en línea (basado en Odoo 19 Community), configurado para Paraguay, alojado y mantenido por nosotros, al que entrás desde el navegador con tu propia dirección.</p>
<p>Los planes, lo que incluye cada uno y sus precios vigentes son los publicados en <strong><a href="https://cloud.hepta.com.py">cloud.hepta.com.py</a></strong> al momento de contratar. Esa publicación forma parte de estos términos. El precio que te corresponde es el del plan que contrataste y figura en tu factura; solo cambia como indica el punto 5.</p>
<div data-planes></div>
<p>Además de los planes, podés sumar los servicios adicionales del <strong>Anexo A</strong> (correo, nube de archivos y dominio).</p>
<p>El plan Empresa se rige además por lo que se acuerde por escrito en una propuesta aparte, que complementa estos términos.</p>
<p>Todos los planes incluyen la puesta en marcha inicial, una capacitación de arranque, el alojamiento, las actualizaciones de seguridad y los respaldos.</p>
<p><strong>Lo que no incluye</strong>, salvo que se acuerde y se cotice aparte: migración de datos desde otro sistema, desarrollos o módulos a medida, diseño del sitio o de la tienda más allá de la plantilla, carga de productos o de clientes, y asesoramiento contable o impositivo.</p>
<p>El cobro en línea con Bancard en la tienda necesita que tengas tu propia cuenta de comercio en Bancard. Esa relación es entre vos y Bancard.</p>
<h2>3. Alta y acceso</h2>
<ul>
<li>Damos de alta tu sistema después de recibir el primer pago, que es el precio de un mes completo de tu plan.</li>
<li>Te llega un correo de bienvenida con tu usuario y una contraseña inicial. Cambiala en el primer ingreso. No guardamos esa contraseña.</li>
<li>Sos responsable de tus usuarios y contraseñas y de lo que se haga con ellos. Si creés que alguien entró sin permiso, avisanos enseguida.</li>
<li>HEPTA conserva un usuario administrador técnico en tu sistema. Lo usamos solo para configurarlo, mantenerlo y darte soporte.</li>
<li>Los usuarios incluidos son los que indica tu plan. Podés pasar a un plan superior cuando quieras.</li>
</ul>
<h2>4. Facturación electrónica (plan Crecimiento)</h2>
<ul>
<li><strong>El contribuyente sos vos.</strong> La habilitación como facturador electrónico ante la DNIT (SET), el timbrado, el certificado digital (.p12) y el código de seguridad (CSC) son tuyos y los gestionás vos. Te damos una guía paso a paso.</li>
<li><strong>Nosotros configuramos el sistema</strong> con esos datos y verificamos que emita correctamente.</li>
<li>Tu certificado y tu código de seguridad quedan guardados en nuestros servidores únicamente para firmar tus documentos. No los usamos para otra cosa ni los entregamos a terceros.</li>
<li>Sos responsable de los datos que cargás en cada documento (cliente, importes, impuestos) y de tus obligaciones impositivas. Hepta Cloud es la herramienta; no reemplaza a tu contador.</li>
<li>La aprobación de cada documento depende de los sistemas de la DNIT. Si esos sistemas no responden, no depende de nosotros.</li>
</ul>
<h2>5. Precio, facturación y pago</h2>
<ul>
<li>Los precios son mensuales, en guaraníes y con IVA incluido. Los vigentes son los publicados en <a href="https://cloud.hepta.com.py">cloud.hepta.com.py</a>.</li>
<li>Facturamos por mes adelantado, por mes calendario. La factura electrónica te llega por correo.</li>
<li><strong>Primer mes y prorrateo.</strong> Tu primer pago cubre un mes corrido desde el día en que te entregamos el sistema. Para ordenar la facturación al mes calendario, la factura siguiente se prorratea: cobra solo los días que faltan hasta fin de ese mes. Desde ahí, cada factura es por un mes completo.</li>
<li class="ejemplo" style="list-style:none">Ejemplo: si te entregamos el sistema el 20 de noviembre, ese pago cubre hasta el 19 de diciembre; la factura de diciembre cobra del 20 al 31 de diciembre, y la de enero ya es por el mes entero. Nunca pagás dos veces el mismo día.</li>
<li>Si contrataste por cotización, la facturación del primer período es la que indica tu cotización.</li>
<li>Medios de pago: transferencia bancaria, tPago y pago con QR. Los datos para pagar van en cada factura.</li>
<li>La factura vence a los <strong>5 días</strong> de emitida.</li>
<li>Un cambio en los precios publicados rige de inmediato para las contrataciones nuevas. A quien ya es cliente se lo avisamos por correo con al menos <strong>30 días</strong> de anticipación. Si no estás de acuerdo, podés dar de baja el servicio antes de que rija el precio nuevo.</li>
<li>No hay permanencia mínima: el servicio es mes a mes.</li>
</ul>
<h2>6. Falta de pago y suspensión</h2>
<ul>
<li>Si una factura no se paga a su vencimiento, te avisamos por correo.</li>
<li>A los <strong>10 días</strong> de vencida podemos <strong>suspender</strong> el acceso. Tus datos no se tocan.</li>
<li>Al regularizar el pago, reactivamos el servicio dentro del día hábil siguiente.</li>
<li>A los <strong>60 días</strong> de suspensión sin regularizar, podemos dar de baja el servicio como indica el punto 11.</li>
</ul>
<h2>7. Tus datos</h2>
<ul>
<li><strong>Los datos son tuyos.</strong> Todo lo que cargás (clientes, ventas, facturas, productos, archivos) te pertenece. Nosotros lo alojamos y lo procesamos solo para prestarte el servicio.</li>
<li><strong>Dónde están.</strong> Tu sistema y tus datos se alojan en servidores propios de HEPTA en Paraguay.</li>
<li><strong>Respaldos.</strong> Hacemos copias automáticas varias veces por día y las conservamos en un segundo equipo. Además guardamos una copia cifrada fuera de nuestras instalaciones, que solo HEPTA puede leer, para poder recuperar el servicio ante un siniestro.</li>
<li><strong>Para qué sirven los respaldos.</strong> Son para recuperar el servicio si algo falla de nuestro lado. Si borrás algo por error, hacemos lo posible por recuperarlo, pero no lo garantizamos.</li>
<li><strong>Confidencialidad.</strong> No vendemos ni cedemos tus datos. Solo los entregamos si una autoridad competente lo exige por escrito, y te avisamos salvo que la ley lo impida.</li>
<li><strong>Datos personales.</strong> Respecto de los datos personales de tus clientes y empleados que cargás en el sistema, el responsable sos vos y HEPTA actúa como encargado, siguiendo tus instrucciones y la Ley N.º 7593/2025 de Protección de Datos Personales.</li>
<li><strong>Llevarte tus datos.</strong> Mientras el servicio esté activo podés exportar tu información desde el sistema. También podés pedirnos una copia completa de tu base de datos: una vez por año sin costo; las siguientes se cotizan. Lo mismo vale para tus casillas de correo y tus archivos de HEPTA Drive, que también podés descargar vos mismo mientras el servicio esté activo.</li>
</ul>
<h2>8. Disponibilidad y mantenimiento</h2>
<ul>
<li>Trabajamos para que el servicio esté disponible todo el tiempo, con equipos redundantes y monitoreo permanente. <strong>No garantizamos un porcentaje de disponibilidad</strong> en los planes Despegue y Crecimiento; en el plan Empresa se puede acordar.</li>
<li>Los mantenimientos programados los hacemos, en lo posible, fuera del horario comercial y con aviso previo.</li>
<li>No respondemos por cortes causados por terceros o por fuerza mayor: tu conexión a internet, proveedores de internet o de energía, los sistemas de la DNIT, Bancard u otros servicios externos.</li>
</ul>
<h2>9. Soporte</h2>
<ul>
<li><strong>Despegue:</strong> por correo, a <a href="mailto:soporte@hepta.com.py">soporte@hepta.com.py</a>.</li>
<li><strong>Crecimiento:</strong> por correo (<a href="mailto:soporte@hepta.com.py">soporte@hepta.com.py</a>) y por WhatsApp al +595 985 605737, con prioridad.</li>
<li>Horario: lunes a viernes de 8 a 17, hora de Paraguay.</li>
<li>El soporte cubre el funcionamiento del sistema y dudas de uso. No cubre asesoramiento contable, carga de datos ni desarrollos, que se cotizan aparte.</li>
</ul>
<h2>10. Uso aceptable</h2>
<p>No podés usar Hepta Cloud para actividades ilegales, para enviar correo masivo no solicitado, para alojar contenido que infrinja derechos de terceros, ni para intentar acceder a sistemas o datos de otros clientes. Tampoco podés revender el servicio sin un acuerdo escrito. Si detectamos un uso así, podemos suspender el servicio; cuando sea posible, te avisamos antes.</p>
<h2>11. Baja del servicio</h2>
<ul>
<li><strong>Podés dar de baja cuando quieras</strong>, avisando por correo. La baja rige al final del mes ya facturado. No devolvemos meses ya pagados. Podés dar de baja un servicio adicional sin dar de baja el plan.</li>
<li>Después de la baja conservamos tus datos <strong>30 días</strong>, durante los cuales podés pedir una copia o reactivar. Pasado ese plazo los eliminamos, también de los respaldos a medida que estos vencen.</li>
<li><strong>Importante:</strong> tus obligaciones de conservar documentos tributarios siguen siendo tuyas. Antes de dar de baja, descargá tus facturas y libros.</li>
<li>Podemos dar de baja el servicio por falta de pago (punto 6), por uso indebido (punto 10) o, con 60 días de aviso, si dejamos de ofrecerlo. En ese último caso te ayudamos a llevarte tus datos.</li>
</ul>
<h2>12. Responsabilidad</h2>
<ul>
<li>Prestamos el servicio con la diligencia de un proveedor profesional, pero ningún sistema está libre de fallas.</li>
<li>En la medida que la ley lo permita, nuestra responsabilidad total frente a vos se limita a lo que pagaste por el servicio en los últimos <strong>3 meses</strong>, y no respondemos por lucro cesante ni por daños indirectos.</li>
<li>Esto no limita los derechos que te da la Ley N.º 1334/98 de Defensa del Consumidor y del Usuario cuando corresponda.</li>
</ul>
<h2>13. Propiedad del software</h2>
<p>El sistema se basa en Odoo Community, software libre con licencia LGPL-3. Los módulos, la configuración y la marca de Hepta Cloud son de HEPTA. Contratar el servicio te da derecho a usarlos mientras esté activo; no te transfiere su propiedad.</p>
<h2>14. Cambios en estos términos</h2>
<p>Podemos actualizar estos términos. Si el cambio te afecta, te avisamos por correo con al menos 15 días de anticipación. Si seguís usando el servicio después de esa fecha, se entiende que los aceptás. La versión vigente y su fecha están siempre en <a href="https://cloud.hepta.com.py">cloud.hepta.com.py</a>.</p>
<h2>15. Ley aplicable y contacto</h2>
<p>Estos términos se rigen por las leyes de la República del Paraguay. Cualquier diferencia que no podamos resolver conversando se somete a los tribunales de la ciudad de Asunción.</p>
<p>Contacto: <a href="mailto:soporte@hepta.com.py">soporte@hepta.com.py</a> · WhatsApp +595 985 605737.</p>
<h2>Anexo A — Servicios adicionales</h2>
<h3>A.1 Reglas comunes</h3>
<ul>
<li>Los servicios adicionales son <strong>HEPTA Mail</strong> (correo con tu dominio), <strong>HEPTA Drive</strong> (nube privada de archivos) y <strong>Dominio gestionado</strong>. Se pueden contratar sumados a un plan de Hepta Cloud o <strong>solos</strong>, sin plan.</li>
<li>Si los contratás solos, valen igual estos términos en lo que corresponda (alta, pago, datos, soporte, baja). El soporte es el del plan Despegue (punto 9), salvo que se acuerde otro por escrito.</li>
<li>Lo que incluye cada uno, su precio mensual y el costo de su puesta en marcha son los publicados en <a href="https://cloud.hepta.com.py">cloud.hepta.com.py</a> al contratar. Esa publicación forma parte de estos términos, igual que la de los planes (punto 2).</li>
<li><strong>Puesta en marcha.</strong> Se paga una sola vez, en la primera factura que incluye el adicional. Los clientes fundadores (los primeros 10 de Hepta Cloud) no la pagan mientras haya lugares.</li>
<li><strong>Facturación, pago, suspensión y baja.</strong> Siguen las mismas reglas que el plan (puntos 5, 6 y 11): se facturan por mes adelantado en la misma factura, con el mismo vencimiento. Si el plan se suspende por falta de pago, también se suspenden los adicionales (en el correo, solo el ingreso: ver A.2).</li>
<li><strong>Alta.</strong> Un adicional se activa después de coordinar con vos lo que necesita (direcciones, usuarios, datos del dominio). Si lo sumás al contratar un plan, el primer pago del plan no lo incluye: se suma a la factura siguiente. Si lo contratás solo, el alta es después del primer pago, como en el punto 3.</li>
<li>Podés <strong>dar de baja un adicional sin dar de baja el plan</strong>, con las mismas reglas del punto 11.</li>
</ul>
<h3>A.2 HEPTA Mail — correo con tu dominio</h3>
<ul>
<li><strong>Qué incluye.</strong> Casillas de correo con tu dominio (por ejemplo, vos@tuempresa.com.py), de <strong>5 GB cada una</strong> (10 GB por casilla a pedido, por ejemplo para un estudio), con webmail, uso en Outlook, Thunderbird y el celular, filtro de spam y antivirus. El precio mensual cubre la cantidad de casillas publicada. Las casillas que sumes se cobran según lo publicado; desde la décima se cotizan aparte. Los alias (contacto@, ventas@) no ocupan casilla y no tienen costo.</li>
<li><strong>Requisito.</strong> Necesitás un dominio propio. Si el DNS lo manejamos nosotros (Dominio gestionado), publicamos los registros del correo. Si lo maneja otra persona, te pasamos la lista exacta y la carga queda a cargo de quien administre ese DNS.</li>
<li><strong>Espacio.</strong> Cuando una casilla llega a su tope, el correo nuevo que le escriben se rechaza hasta liberar espacio o ampliarla. Lo ya guardado no se pierde.</li>
<li><strong>Uso aceptable.</strong> Vale el punto 10. En particular, el correo no sirve para envíos masivos ni campañas: podemos limitar la cantidad de envíos por hora para proteger la reputación del servidor, que comparten todos los clientes.</li>
<li><strong>Respaldos.</strong> Los buzones se copian varias veces por día junto con el resto de la plataforma (punto 7). Sirven para recuperar el servicio si algo falla de nuestro lado. Un mensaje borrado por error se recupera si todavía está en una copia, sin garantía.</li>
<li><strong>Migración.</strong> Traer los correos de otro proveedor no está incluido, salvo que se acuerde y se cotice aparte.</li>
<li><strong>Falta de pago.</strong> Igual que el plan: a los 10 días de vencida la factura podemos suspender el <strong>ingreso</strong> a las casillas. Mientras esté suspendido, <strong>el correo que te escriben se sigue recibiendo y guardando</strong>: no se devuelve a nadie y no se pierde. Al regularizar, recuperás el acceso con todo lo que llegó. A los 60 días de suspensión sin regularizar, se aplica la baja.</li>
<li><strong>Baja.</strong> Después de la baja conservamos las casillas <strong>30 días</strong>, sin acceso, para que puedas pedir una copia o reactivar. Pasado ese plazo se eliminan. Antes de dar de baja, descargá lo que quieras conservar. Si el dominio sigue activo, cambiar los registros del correo hacia otro proveedor queda a tu cargo (o del nuestro, si el dominio lo gestionamos nosotros, a tu pedido).</li>
</ul>
<h3>A.3 HEPTA Drive — nube privada de archivos</h3>
<ul>
<li><strong>Qué incluye.</strong> Una nube privada para tu equipo, con su propia dirección (tuempresa.drive.hepta.com.py, o tu dominio si lo pedís), con la cantidad de usuarios y el espacio publicados, uso desde el navegador, la computadora y el celular, carpetas compartidas, papelera e historial de versiones. Los usuarios y el espacio que sumes se cobran según lo publicado, y para equipos más grandes hay paquetes.</li>
<li><strong>Ingreso con doble factor.</strong> Por seguridad, el ingreso pide un segundo factor (una app en el celular) para cada usuario.</li>
<li><strong>Lo que compartís.</strong> Sos responsable de lo que suben tus usuarios y de los enlaces que comparten con terceros. Te recomendamos usar enlaces con contraseña y vencimiento.</li>
<li><strong>Espacio.</strong> Al llegar al tope no se pueden subir archivos nuevos hasta liberar espacio o ampliar. Lo guardado no se pierde.</li>
<li><strong>Papelera y versiones.</strong> Lo borrado queda en la papelera y las versiones anteriores se guardan <strong>30 días</strong>. Si lo necesitás (por ejemplo, un estudio contable o jurídico), lo extendemos a <strong>90 días</strong> a tu pedido; se conversa antes de la puesta en marcha. Pasado el plazo se eliminan.</li>
<li><strong>Respaldos.</strong> Los archivos se copian todos los días a un segundo equipo y fuera de nuestras instalaciones, cifrados (punto 7). Sirven para recuperar el servicio ante una falla de nuestro lado.</li>
<li><strong>Clave de las copias.</strong> Cada nube tiene su propia clave de cifrado de copias. HEPTA la guarda bajo custodia y no la usa salvo para restaurar tu servicio.</li>
<li><strong>Baja.</strong> Al dar de baja hacemos una última copia y la nube se apaga. Conservamos tus archivos <strong>30 días</strong>, sin acceso, para que pidas una copia o reactives. Pasado ese plazo se eliminan, también de las copias a medida que vencen.</li>
</ul>
<h3>A.4 Dominio gestionado</h3>
<ul>
<li><strong>Qué incluye.</strong> Registramos o recibimos tu dominio .py ante el NIC (NIC.PY), lo <strong>renovamos a tiempo</strong> mientras el servicio esté al día, y administramos su DNS y los certificados de seguridad (https) de los servicios que te prestamos con él.</li>
<li><strong>El dominio es tuyo.</strong> Se registra <strong>a tu nombre</strong>, como titular. HEPTA figura solo como contacto para gestionarlo.</li>
<li><strong>Renovación.</strong> El precio mensual incluye la renovación anual ante el NIC. Te avisamos antes de cada vencimiento.</li>
<li><strong>Cambios en el DNS.</strong> Los hacemos nosotros, a pedido tuyo o cuando lo necesita un servicio que contrataste (sitio, correo, nube). No pisamos un registro que no hayamos visto y confirmado con vos.</li>
<li><strong>Si no se paga.</strong> Si al momento de renovar el servicio está suspendido por falta de pago, te avisamos con <strong>30 días</strong> de anticipación al vencimiento y, si no se regulariza, <strong>no lo renovamos</strong>: el dominio vence ante el NIC y queda a tu cargo recuperarlo.</li>
<li><strong>Baja.</strong> Al dar de baja, te pasamos la gestión del dominio y del DNS a quien nos indiques, dentro de los <strong>10 días hábiles</strong>. Lo ya pagado al NIC por el año en curso no se devuelve.</li>
<li><strong>Lo que no depende de nosotros.</strong> Las demoras o fallas del NIC y de los servidores de nombres de terceros.</li>
</ul>
$terminos$ WHERE slug = 'terminos';
COMMIT;
