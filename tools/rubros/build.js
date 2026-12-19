// ============================================================
//  HEPTA CLOUD — Páginas de rubro (/rubros y /rubros/<slug>)
//  Genera HTML estático en frontend/public/rubros/ (se commitea; el servidor no necesita React).
//  Íconos: react-icons renderizados a SVG en línea. Logos, fuente y estilos: archivos del sitio
//  (/assets/rubros/, /assets/fonts/exo2.css), nada de Google Fonts ni base64.
//  Rehacer:  cd tools/rubros && npm install && node build.js
//  Los rubros en borrador (gastronomía hasta probar la pantalla de cocina) los resuelve
//  backend/routes/rubros.routes.js: cada enlace a un rubro va entre <!--r:slug--> y <!--/r:slug-->.
// ============================================================
const React = require('react');
const RDS = require('react-dom/server');
const fa = require('react-icons/fa');
const fs = require('fs');
const path = require('path');

const RAIZ = path.join(__dirname, '..', '..');
const OUT = path.join(RAIZ, 'frontend', 'public', 'rubros');
fs.mkdirSync(OUT, { recursive: true });
const SITIO = 'https://cloud.hepta.com.py';
const LOGO = '/assets/rubros/logo.png';
const NUBE = '/assets/rubros/nube.png';
const esc = t => String(t).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const plano = h => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const ico = (C, size = 22, color = 'currentColor') => RDS.renderToStaticMarkup(React.createElement(C, { size, color }));
const WA = t => 'https://wa.me/595985605737?text=' + encodeURIComponent(t);
const gs = n => 'Gs ' + n.toLocaleString('es-PY').replace(/,/g, '.');

// ---------- Contenido ----------
const PLANES_RUBRO = (r) => [
  { n: `${r} Esencial`, p: 329000, a: 3290000, d: 'Todo el sistema de tu rubro, configurado y listo para usar.',
    i: ['Módulo del rubro incluido, sin costo extra', 'Factura electrónica SIFEN sin tope', '4 usuarios + tu personal con PIN, sin límite', 'Tienda o carta online y reservas', 'Soporte por correo y WhatsApp'] },
  { n: `${r} Completo`, p: 499000, a: 4990000, d: 'Esencial más tu imagen profesional en internet.', dest: true,
    i: ['Todo lo de Esencial', 'Tu dominio propio, gestionado por nosotros', '5 casillas de correo con tu dominio', '7 usuarios + tu personal con PIN', 'Soporte con prioridad'], ahorro: 'Por separado costaría Gs 542.000' },
];

const R = [
  {
    slug: 'tiendas', menu: 'Tiendas y comercios', demo: 'HEPTA Store', color: '#0E8C7A',
    vivo: { url: 'https://store.hepta.com.py/shop', txt: 'Recorré HEPTA Store', ico: fa.FaStore, real: true, dom: 'store.hepta.com.py',
            alt: 'HEPTA Store: la tienda online, con sus categorías y productos', nota: 'HEPTA Store es nuestra tienda real: vende todos los días con Hepta Cloud.' },
    tag: 'HEPTA CLOUD PARA TIENDAS Y COMERCIOS',
    h1: 'Vendé en el local y en tu web,<br><em>con factura en cada venta.</em>',
    sub: 'Tienda online, caja e inventario en un solo sistema: el stock se descuenta solo, cobrás con transferencia, QR o tarjeta, y cada venta sale con factura electrónica, también las de la web.',
    pains: [
      ['"¿Tenés en stock?" y nadie sabe', 'Stock al día en la caja y en la web: lo que se vende en un lado se descuenta en el otro.'],
      ['Facturar a mano las ventas por internet', 'El comprador pone su RUC o cédula al pagar y la factura electrónica sale sola. Sin documento, a consumidor final.'],
      ['Cobrar y confirmar pedido por pedido', 'Transferencia, QR con Bancard o tPago, o tarjeta, y la confirmación del pedido con un botón de WhatsApp.'],
    ],
    feats: [
      [fa.FaStore, 'Tienda online', 'Catálogo con categorías, filtros, fotos y etiquetas de Nuevo, Oferta o Envío gratis.'],
      [fa.FaCashRegister, 'Caja', 'Cobro rápido con lector de código de barras, varios medios de pago y cierre de caja.'],
      [fa.FaBoxes, 'Inventario', 'Stock por producto y depósito, compras a proveedores y reglas de reposición.'],
      [fa.FaFileInvoiceDollar, 'Factura electrónica en la web', 'RUC o cédula en el checkout: la factura sale aprobada por la DNIT y le llega al cliente por correo.'],
      [fa.FaCreditCard, 'Pagos de Paraguay', 'Transferencia, QR con Bancard o tPago, y tarjeta con Bancard vPOS si tu comercio está adherido.'],
      [fa.FaShieldAlt, 'Garantía y cambios', 'Términos de venta, garantía y cambios ya escritos, para que tu cliente compre tranquilo.'],
    ],
    steps: [
      'Un cliente compra online y pone su RUC al pagar.',
      'Paga con QR y le llega la confirmación, con un botón de WhatsApp.',
      'La factura electrónica sale aprobada y le llega por correo.',
      'El stock se descuenta solo: en la caja del local ya figura una unidad menos.',
      'En el local, la caja cobra con lector de código y factura en segundos.',
      'Al cerrar el día, ves las ventas del local y de la web en un mismo informe.',
    ],
    faq: [
      ['¿Sirve para cualquier tipo de tienda?', 'Sí: almacenes, ferreterías, librerías, electrónica, regalerías, despensas. Si vendés ropa por talle y color, mirá <a href="/rubros/boutiques">Boutiques</a>.'],
      ['¿Puedo cobrar con tarjeta en la web?', 'Sí, con Bancard vPOS: tu comercio tiene que estar adherido a Bancard y nosotros lo conectamos. Transferencia y QR andan desde el primer día.'],
      ['Ya tengo mis productos en Excel o en otro sistema', 'Los importamos en la puesta en marcha, con precios, códigos y stock.'],
    ],
    planes: [
      { n: 'Tiendas Esencial', p: 329000, a: 3290000, d: 'Tu tienda online, tu caja y tu stock, conectados.',
        i: ['Tienda online, caja e inventario', 'Factura electrónica SIFEN sin tope, también en la web', 'Cobros con transferencia, QR y Bancard', '4 usuarios', 'Soporte por correo y WhatsApp'] },
      { n: 'Tiendas Completo', p: 499000, a: 4990000, d: 'Esencial más tu imagen profesional en internet.', dest: true,
        i: ['Todo lo de Esencial', 'Tu dominio propio, gestionado por nosotros', '5 casillas de correo con tu dominio', '7 usuarios', 'Soporte con prioridad'], ahorro: 'Por separado costaría Gs 542.000' },
    ],
    mock: () => `
      <div class="mk-head"><span>HEPTA Store · Caja</span><b class="chip ok">En línea</b></div>
      <div class="fe">
        <div class="fe-row"><span>Venta en el local</span><b>Ticket 0451</b></div>
        <div class="fe-line"><span>Auriculares Bluetooth × 1</span><b>Gs 189.000</b></div>
        <div class="fe-line"><span>Cargador USB-C 20 W × 2</span><b>Gs 130.000</b></div>
        <div class="fe-line"><span>Funda para celular × 1</span><b>Gs 45.000</b></div>
        <div class="fe-tot"><span>Total (IVA incluido)</span><b>Gs 364.000</b></div>
        <div class="fe-qr">${ico(fa.FaBarcode, 46, '#002361')}<div><b>Stock al día</b><br><small>Cargador USB-C: quedan 14 (local y web)</small></div></div>
      </div>
      <div class="toast">${ico(fa.FaShoppingBag, 16)} Pedido web #2081 · factura electrónica aprobada</div>`,
  },
  {
    slug: 'boutiques', menu: 'Boutiques', demo: 'Aurora Boutique', color: '#C2557A',
    vivo: { url: 'https://boutique.erp.hepta.com.py/shop', txt: 'Mirá Aurora (tienda demo)', ico: fa.FaShoppingBag, dom: 'aurora-boutique (demo)',
            alt: 'Aurora Boutique, tienda de demostración: un vestido con sus talles y colores', nota: 'Aurora Boutique es una tienda de demostración: los productos, precios y teléfonos son de ejemplo.' },
    tag: 'HEPTA CLOUD PARA BOUTIQUES Y TIENDAS DE ROPA',
    h1: 'Tu tienda online y tu caja,<br><em>con el mismo stock.</em>',
    sub: 'Vendé en el local, por Instagram y en tu web sin perder la cuenta de cada talle y color. Con factura electrónica en cada venta.',
    pains: [
      ['"¿Me queda el M en negro?"', 'Stock por talle y color, al día en la caja y en la web.'],
      ['Pedidos de WhatsApp anotados en un cuaderno', 'Los pedidos online entran solos al sistema, con retiro en tienda o envío.'],
      ['Clientas que compran una vez y no vuelven', 'Puntos, cupón de cumpleaños y tarjetas de regalo que las traen de vuelta.'],
    ],
    feats: [
      [fa.FaTshirt, 'Talles y colores', 'Cada prenda con sus variantes, guía de talles y stock por variante.'],
      [fa.FaShoppingBag, 'Tienda online', 'Catálogo con filtros, lista de deseos y aviso cuando vuelve tu talle.'],
      [fa.FaCashRegister, 'Caja con vendedoras', 'Cada vendedora entra con su PIN: ventas y ranking por persona.'],
      [fa.FaExchangeAlt, 'Cambios sin vueltas', 'Cambio de talle o devolución desde la caja, con su nota de crédito.'],
      [fa.FaGift, 'Fidelidad', 'Puntos, cupones, 2×1 y cupón de cumpleaños automático.'],
      [fa.FaCalendarCheck, 'Citas', 'Reserva online de asesoría de imagen o prueba de vestidos.'],
    ],
    steps: [
      'Una clienta compra online un vestido talle M.',
      'Elige retirarlo en la tienda y le llega la confirmación.',
      'En la caja, una vendedora cobra con su PIN y sale la factura electrónica.',
      'La clienta vuelve a cambiar el talle: se resuelve en un minuto.',
      'Suma puntos y recibe su cupón de cumpleaños.',
      'Reserva una asesoría de imagen desde la web.',
    ],
    faq: [
      ['¿Sirve si hoy vendo solo por Instagram y WhatsApp?', 'Sí. Armamos tu catálogo online y los pedidos te llegan ordenados. El botón de WhatsApp sigue estando.'],
      ['¿Puedo imprimir etiquetas con código de barras?', 'Sí, con código y precio. La caja lee el código con un lector común.'],
      ['¿Mis vendedoras necesitan usuario?', 'No. Entran a la caja con un PIN y no ocupan usuarios del plan.'],
    ],
    planes: PLANES_RUBRO('Boutique'),
    mock: () => `
      <div class="mk-head"><span>Aurora Boutique · Caja</span><b class="chip ok">En línea</b></div>
      <div class="fe">
        <div class="fe-row"><span>Vendedora: Sofía</span><b>Ticket 1042</b></div>
        <div class="fe-line bqv"><span><i style="background:#d9c7a8"></i>Vestido Lino <em>M · Arena</em></span><b>Gs 289.000</b></div>
        <div class="fe-line bqv"><span><i style="background:#f3ede2"></i>Blusa Seda <em>S · Marfil</em></span><b>Gs 179.000</b></div>
        <div class="fe-line bqd"><span>${ico(fa.FaGift, 13)} Cupón de cumpleaños −10 %</span><b>−Gs 46.800</b></div>
        <div class="fe-tot"><span>Total (IVA incluido)</span><b>Gs 421.200</b></div>
        <div class="bqs"><small>Vestido Lino Arena: lo que queda por talle, en el local y en la web</small>
          <div><span>S <b>2</b></span><span class="on">M <b>2</b></span><span>L <b>1</b></span><span class="out">XL <b>0</b></span></div></div>
      </div>
      <div class="toast">${ico(fa.FaShoppingBag, 16)} Pedido web #1043 · retira en la tienda</div>`,
  },
  {
    slug: 'peluquerias-y-spa', menu: 'Peluquerías y spa', demo: 'Brisa Estética & Spa', color: '#8A5FBF',
    vivo: { url: 'https://spademo.erp.hepta.com.py/citas', txt: 'Reservá en Brisa (demo)', ico: fa.FaCalendarCheck, dom: 'brisa-estetica (demo)',
            alt: 'Brisa Estética & Spa, sitio de demostración: la página para reservar una cita', nota: 'Brisa Estética & Spa es un negocio de demostración: los servicios, precios y teléfonos son de ejemplo.' },
    tag: 'HEPTA CLOUD PARA PELUQUERÍAS, BARBERÍAS Y SPA',
    h1: 'Tu agenda llena,<br><em>y la caja sabe quién atendió.</em>',
    sub: 'Turnos online, recordatorio automático y cobro de servicios y productos en el mismo lugar. Con factura electrónica.',
    pains: [
      ['Turnos por WhatsApp a cualquier hora', 'Reserva online las 24 horas: servicio y horario libre de cada profesional.'],
      ['Clientas que se olvidan del turno', 'Recordatorio automático por correo un día antes.'],
      ['Comisiones calculadas a mano a fin de mes', 'Cada cobro queda con la profesional que atendió, listo para liquidar.'],
    ],
    feats: [
      [fa.FaCalendarAlt, 'Agenda por profesional', 'Cada estilista o masajista con su horario, y cada servicio con su duración real.'],
      [fa.FaBell, 'Recordatorios', 'Confirmación al reservar y aviso automático 24 horas antes.'],
      [fa.FaCut, 'Servicios y productos', 'El color y el shampoo en una sola venta, con propina incluida.'],
      [fa.FaTicketAlt, 'Paquetes prepagos', '"5 brushings" o "4 masajes": el saldo se descuenta en cada visita.'],
      [fa.FaGift, 'Tarjetas de regalo', 'Ideales para un spa, junto con club de puntos y cupón de cumpleaños.'],
      [fa.FaClipboardList, 'Ficha de la clienta', 'Fórmula del color, tipo de cabello y notas que la profesional ve antes de atender.'],
    ],
    steps: [
      'Una clienta reserva un color desde el celular a las 23 h.',
      'Le llega la confirmación y, un día antes, el recordatorio.',
      'La estilista ve en la ficha la fórmula de la última vez.',
      'En la caja se cobran el servicio, un tratamiento y la propina, con factura electrónica.',
      'Compra un paquete de 5 brushings y se descuenta el primero.',
      'La dueña ve cuánto facturó cada profesional en la semana.',
    ],
    faq: [
      ['¿Las profesionales necesitan usuario?', 'No. Las que solo atienden se cargan con su horario y no ocupan usuarios del plan.'],
      ['¿Sirve para barbería, uñas o estética?', 'Sí. Cargás tus propios servicios, con su duración y su precio.'],
      ['¿Puedo cobrar una seña al reservar?', 'Por ahora no en línea. La política de cancelación queda escrita en cada reserva.'],
    ],
    planes: PLANES_RUBRO('Belleza'),
    mock: () => `
      <div class="mk-head"><span>Brisa Estética & Spa · Agenda de hoy</span><b class="chip">Jue 11</b></div>
      <div class="ag">
        <div class="ag-col"><div class="ag-n">Lucía</div>
          <div class="ag-e a1" style="height:54px"><b>09:00</b> Corte + brushing<br><small>Ana R.</small></div>
          <div class="ag-e a2" style="height:96px"><b>10:30</b> Color completo<br><small>Belén G. · 2 h</small></div></div>
        <div class="ag-col"><div class="ag-n">Marta</div>
          <div class="ag-e a3" style="height:40px"><b>09:30</b> Manicura<br></div>
          <div class="ag-free">Libre 10:15 – 11:00</div>
          <div class="ag-e a1" style="height:54px"><b>11:00</b> Alisado<br><small>Paola V.</small></div></div>
        <div class="ag-col"><div class="ag-n">Sofía</div>
          <div class="ag-e a2" style="height:72px"><b>09:00</b> Masaje relajante<br><small>Carla M. · 1 h</small></div>
          <div class="ag-e a3" style="height:54px"><b>10:30</b> Limpieza facial<br><small>Rocío F.</small></div></div>
      </div>
      <div class="toast">${ico(fa.FaCalendarCheck, 16)} Reserva online nueva · Mechas, sáb 10:00</div>`,
  },
  {
    slug: 'gastronomia', menu: 'Gastronomía', demo: 'Mburucuyá Bistró', color: '#D9762B',
    tag: 'HEPTA CLOUD PARA RESTAURANTES, BARES Y CAFETERÍAS',
    h1: 'Del salón a la cocina,<br><em>en tiempo real.</em>',
    sub: 'Mesas, comandas, carta QR y pedidos online conectados a la caja y a la cocina. Cada plato con su tiempo y cada venta con su factura electrónica.',
    pains: [
      ['Comandas que se pierden o no se entienden', 'Cada pedido llega a la pantalla o la impresora de su sector: cocina o barra.'],
      ['Mesas esperando sin que nadie lo note', 'Avisos de demora que ajustás vos, plato por plato.'],
      ['Pedidos para llevar anotados a mano', 'Carta online y pedido por QR que entran directo a la caja y a la cocina.'],
    ],
    feats: [
      [fa.FaChair, 'Plano del salón', 'Tocás la mesa y abrís su cuenta. Dividir cuenta, unir mesas y propina.'],
      [fa.FaTv, 'Pantalla de cocina', 'Cocina y barra ven solo lo suyo, con el reloj de cada plato y avisos de demora que configurás vos.'],
      [fa.FaQrcode, 'Carta QR', 'Fotos y precios siempre al día. Si querés, el cliente pide desde su celular.'],
      [fa.FaMotorcycle, 'Para llevar y delivery', 'Pedido online desde tu web, con retiro en el local o envío por zona.'],
      [fa.FaCalendarCheck, 'Reservas', '"Reservá tu mesa" desde la web, con confirmación por correo.'],
      [fa.FaHamburger, 'Recetas e insumos', 'Cada plato descuenta sus insumos. Combos y modificadores: sin cebolla, extra queso.'],
    ],
    steps: [
      'El mozo abre la mesa 4 y manda entradas y principales por tiempos.',
      'Cocina y barra reciben cada una lo suyo, con el reloj corriendo.',
      'Un plato se demora y la pantalla avisa, según el tiempo que definiste para ese plato.',
      'En la mesa 9 piden desde el celular, escaneando el QR.',
      'Dividen la cuenta entre tres, cada uno con su factura electrónica.',
      'Entra un pedido para retirar desde la web y una reserva para el sábado.',
    ],
    faq: [
      ['¿Necesito pantalla de cocina o alcanza con la impresora?', 'Las dos sirven, y se combinan: pantalla (una tablet o un TV con navegador) o comanda impresa por sector.'],
      ['¿Qué impresora necesito?', 'Una térmica con conexión de red. Te recomendamos modelos según tu presupuesto.'],
      ['¿Se conecta con PedidosYa o Bolt?', 'Todavía no en forma automática. Se cargan como un medio de pago más para que la caja cuadre.'],
      ['¿Los mozos necesitan usuario?', 'No. Entran a la caja con un PIN y no ocupan usuarios del plan.'],
    ],
    planes: PLANES_RUBRO('Gastronomía'),
    mock: () => `
      <div class="mk-head"><span>Mburucuyá Bistró · Pantalla de cocina</span><b class="chip">3 en curso</b></div>
      <div class="kds">
        <div class="tk g"><div class="tk-h"><b>Mesa 4</b><span>Principal</span><em>06:12</em></div>
          <div>2 × Milanesa napolitana</div><div>1 × Ensalada César <small>sin crutones</small></div></div>
        <div class="tk y"><div class="tk-h"><b>Mesa 9 · QR</b><span>Entrada</span><em>13:40</em></div>
          <div>1 × Empanadas de carne (6)</div><div>1 × Provoleta</div></div>
        <div class="tk r"><div class="tk-h"><b>Llevar #27</b><span>Web</span><em>21:05</em></div>
          <div>2 × Pizza muzzarella</div><div>1 × Chipa guasu</div></div>
      </div>
      <div class="toast">${ico(fa.FaBell, 16)} Mesa 4 lista · avisado al mozo</div>`,
  },
  {
    slug: 'profesionales', menu: 'Profesionales y estudios', demo: 'Estudio Ruiz & Asociados', color: '#1F7EBE',
    tag: 'HEPTA CLOUD PARA PROFESIONALES Y ESTUDIOS',
    h1: 'Facturá tus honorarios<br><em>y olvidate del papeleo.</em>',
    sub: 'Factura electrónica aprobada por la DNIT, cobros al día y tu contador con acceso directo. Para estudios, consultoras, profesionales independientes y negocios de servicios.',
    pains: [
      ['"Me designaron para factura electrónica"', 'Facturás desde la computadora o el celular, con el KuDE y su QR listos para enviar.'],
      ['¿Quién me debe y desde cuándo?', 'Saldos por cliente y vencimientos a la vista.'],
      ['Pasarle todo al contador cada mes', 'Tu contador entra a tu sistema y saca lo que necesita.'],
    ],
    feats: [
      [fa.FaFileInvoiceDollar, 'Factura electrónica SIFEN', 'Hasta 100 documentos por mes, y te guiamos en la habilitación ante la DNIT.'],
      [fa.FaHandHoldingUsd, 'Cobros', 'Pagos registrados, saldos por cliente y facturas vencidas.'],
      [fa.FaUserTie, 'Tu contador adentro', 'Si tu estudio contable es aliado de Hepta Cloud, entra sin costo.'],
      [fa.FaBook, 'Contabilidad', 'Plan de cuentas paraguayo listo desde el primer día.'],
      [fa.FaEnvelopeOpenText, 'Correo con tu dominio', 'nombre@tuestudio.com.py, en Outlook y en el celular (plan Completo).'],
      [fa.FaFolderOpen, 'Drive privado', 'Expedientes y documentos en tu propia nube, con respaldo diario (adicional).'],
    ],
    steps: [
      'Cargás un cliente con su RUC.',
      'Emitís una factura de honorarios y la DNIT la aprueba.',
      'Al cliente le llega por correo, con su KuDE.',
      'Registrás el cobro y ves quién te debe.',
      'Tu contador entra con su propio usuario.',
      'Te mostramos cómo se respalda todo, todos los días.',
    ],
    faq: [
      ['¿Qué pasa si emito más de 100 documentos en un mes?', 'No se bloquea. Cada documento extra cuesta Gs 1.000, y si te conviene pasás a Crecimiento, sin tope.'],
      ['¿La habilitación ante la DNIT la hago yo?', 'El trámite (certificado y timbrado) está a tu nombre, pero te guiamos paso a paso.'],
      ['¿Y si además vendo productos?', 'Crecimiento suma caja, inventario y tienda online, con factura electrónica sin tope.'],
    ],
    planes: [
      { n: 'Despegue', p: 169000, a: 1690000, d: 'Para facturar y cobrar en orden.',
        i: ['Factura electrónica SIFEN: hasta 100 documentos por mes', '2 usuarios', 'Cobros y contabilidad', 'Acompañamiento en la habilitación ante la DNIT', 'Soporte por correo'] },
      { n: 'Estudio Completo', p: 349000, a: 3490000, d: 'Despegue más tu imagen profesional.', dest: true,
        i: ['Todo lo de Despegue', 'Tu dominio propio, gestionado por nosotros', '5 casillas de correo con tu dominio', 'Soporte por correo y WhatsApp'], ahorro: 'Por separado costaría Gs 382.000' },
    ],
    mock: () => `
      <div class="mk-head"><span>Estudio Ruiz & Asociados · Facturas</span><b class="chip ok">Aprobada DNIT</b></div>
      <div class="fe">
        <div class="fe-row"><span>Factura electrónica</span><b>001-001-0000128</b></div>
        <div class="fe-row"><span>Cliente</span><b>Comercial San Blas S.A.</b></div>
        <div class="fe-line"><span>Honorarios profesionales · noviembre</span><b>Gs 2.500.000</b></div>
        <div class="fe-line"><span>Consulta societaria</span><b>Gs 800.000</b></div>
        <div class="fe-tot"><span>Total (IVA incluido)</span><b>Gs 3.300.000</b></div>
        <div class="fe-qr">${ico(fa.FaQrcode, 46, '#002361')}<div><b>KuDE listo</b><br><small>Enviado por correo al cliente</small></div></div>
      </div>
      <div class="toast">${ico(fa.FaCheckCircle, 16)} Cobro registrado · saldo al día</div>`,
  },
];

// ---------- Bloques comunes ----------
const RESPALDO = `
<section class="resp"><div class="wrap resp-in">
  <div><div class="kick light">RESPALDO Y CONTINGENCIA</div>
  <h2>Si algo falla, <em>tu negocio sigue.</em></h2>
  <p class="resp-q">Preguntale a cualquier proveedor cada cuánto respalda, dónde guarda la copia y cuándo probó restaurarla por última vez. Nosotros te lo contestamos por escrito.</p></div>
  <ul class="resp-l">
    <li>${ico(fa.FaServer, 20)}<span><b>Tu sistema vive en Paraguay</b>, en servidores propios de HEPTA.</span></li>
    <li>${ico(fa.FaCopy, 20)}<span><b>Copias automáticas varias veces por día</b>, guardadas en un segundo equipo.</span></li>
    <li>${ico(fa.FaLock, 20)}<span><b>Una copia cifrada fuera de nuestras instalaciones</b>, que solo nosotros podemos leer.</span></li>
    <li>${ico(fa.FaRedo, 20)}<span><b>Restauración probada todos los meses.</b> Un respaldo que no se prueba no existe.</span></li>
  </ul>
</div></section>`;

const FAQ_COMUN = [
  ['¿Qué pasa con mis datos si me voy?', 'Son tuyos. Podés exportarlos cuando quieras y pedirnos una copia completa de tu base una vez por año, sin costo. Después de la baja los guardamos 30 días.'],
  ['¿Hay permanencia mínima?', 'No. El servicio es mes a mes y lo das de baja cuando quieras.'],
];

const HEADER = (r) => `
<header class="top"><div class="wrap top-in">
  <a href="/" class="brand"><img src="${LOGO}" alt="HEPTA Cloud"></a>
  <nav><a href="${r ? '#planes' : '/#planes'}">Planes</a><a href="/rubros" class="cur">Rubros</a><a href="#contacto">Contacto</a></nav>
  <a class="btn sm" href="${WA(`Hola, quiero ver la demo de Hepta Cloud${r ? ' para ' + r.menu.toLowerCase() : ''}`)}">Pedí tu demo</a>
</div></header>`;

const FOOTER = `
<footer class="foot"><div class="wrap foot-in">
  <div><img src="${LOGO}" alt="HEPTA Cloud" class="flogo"><p>Sistema de gestión en la nube, hecho en Paraguay.</p></div>
  <div><b>Rubros</b>${R.map(x => `<!--r:${x.slug}--><a href="/rubros/${x.slug}">${x.menu}</a><!--/r:${x.slug}-->`).join('')}</div>
  <div><b>Contacto</b><a href="${WA('Hola, quiero consultar por Hepta Cloud')}">WhatsApp 0985 605 737</a><a href="mailto:soporte@hepta.com.py">soporte@hepta.com.py</a><span>Balderrama 371 y Ciudad del Este, Luque</span></div>
  <div><b>Legal</b><a href="/terminos">Términos del servicio</a><a href="/privacidad">Privacidad</a></div>
</div><div class="wrap copy">© 2026 HEPTA E.A.S. · Precios en guaraníes, IVA incluido.</div></footer>`;

const IMG_V = slug => require('crypto').createHash('md5').update(fs.readFileSync(path.join(RAIZ, 'frontend', 'assets', 'rubros', `demo-${slug}.jpg`))).digest('hex').slice(0, 8);
// Imagen de cada tarjeta del índice (tools/rubros/imagenes_indice.js): la captura real de la demo o la maqueta del rubro
const HUB_V = slug => { try { return require('crypto').createHash('md5').update(fs.readFileSync(path.join(RAIZ, 'frontend', 'assets', 'rubros', `hub-${slug}.jpg`))).digest('hex').slice(0, 8); } catch (e) { return '0'; } };
const JS_V = require('crypto').createHash('md5').update(fs.readFileSync(path.join(RAIZ, 'frontend', 'assets', 'rubros', 'rubros.js'))).digest('hex').slice(0, 8);
const CSS_V = require('crypto').createHash('md5').update(fs.readFileSync(path.join(RAIZ, 'frontend', 'assets', 'rubros', 'rubros.css'))).digest('hex').slice(0, 8);
const head = (title, desc, url, og) => `<!doctype html><html lang="es-PY"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${SITIO}${url}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Hepta Cloud"><meta property="og:locale" content="es_PY">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${SITIO}${url}"><meta property="og:image" content="${SITIO}/assets/rubros/${og}">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.ico" sizes="any"><link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png"><link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preload" href="/assets/fonts/exo-2-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link href="/assets/fonts/exo2.css?v=1" rel="stylesheet"><link href="/assets/rubros/rubros.css?v=${CSS_V}" rel="stylesheet">
</head><body>`;
const PIE_JS = `<script src="/assets/rubros/rubros.js?v=${JS_V}" defer></script><script src="/m.js" defer></script>`;

const plan = (p, rubro) => `
<div class="pl${p.dest ? ' dest' : ''}">${p.dest ? '<div class="pl-badge">Recomendado</div>' : ''}
  <h3>${p.n}</h3><p class="pl-d">${p.d}</p>
  <div class="pl-p">${gs(p.p)}<span>/mes</span></div>
  <div class="pl-a">o ${gs(p.a)} por año: <b>12 meses por el precio de 10</b></div>
  <ul>${p.i.map(t => `<li>${ico(fa.FaCheck, 13)}${t}</li>`).join('')}</ul>
  ${p.ahorro ? `<div class="pl-s">${p.ahorro}</div>` : ''}
  <a class="btn ${p.dest ? '' : 'ghost'} full" href="${WA(`Hola, me interesa el plan ${p.n} de Hepta Cloud`)}">Quiero este plan</a>
</div>`;

// Lo que se ve al lado del título. Con demo publicada: la captura real del sitio (lo que ve el cliente) alternando con
// la maqueta de la operativa (lo que ve el dueño). Sin demo publicada, solo la maqueta. Las capturas se actualizan a mano:
// frontend/assets/rubros/demo-<slug>.jpg, 1200x750.
const vista = (r) => {
  const mock = `<div class="mock" style="--acc:${r.color}">${r.mock()}</div>`;
  if (!r.vivo) return mock;
  const v = r.vivo;
  return `<div class="vis" data-vis style="--acc:${r.color}">
    <div class="vis-tabs" role="tablist" aria-label="Qué se ve">
      <button type="button" role="tab" aria-selected="true" aria-controls="vis-a" id="vis-ta" data-vis-t="0">${ico(fa.FaGlobeAmericas, 14)} Lo que ve tu cliente</button>
      <button type="button" role="tab" aria-selected="false" aria-controls="vis-b" id="vis-tb" data-vis-t="1" tabindex="-1">${ico(fa.FaDesktop, 14)} Lo que ves vos</button>
    </div>
    <div class="vis-st">
      <div class="vis-p on" id="vis-a" role="tabpanel" aria-labelledby="vis-ta">
        <a class="nav" href="${v.url}" target="_blank" rel="noopener" aria-label="${esc(v.txt)} (se abre en otra pestaña)">
          <div class="nav-b"><i></i><i></i><i></i><span class="nav-u">${ico(fa.FaLock, 10)} ${esc(v.dom)}</span><span class="nav-e${v.real ? ' real' : ''}">${v.real ? 'Tienda real' : 'Demo'}</span></div>
          <img src="/assets/rubros/demo-${r.slug}.jpg?v=${IMG_V(r.slug)}" width="1200" height="750" alt="${esc(v.alt)}">
        </a>
      </div>
      <div class="vis-p" id="vis-b" role="tabpanel" aria-labelledby="vis-tb" hidden>${mock}</div>
    </div>
    <p class="vis-n">${esc(v.nota)}</p>
  </div>`;
};

const page = (r) => head(`Hepta Cloud para ${r.menu.toLowerCase()} | Sistema de gestión con factura electrónica`, r.sub, `/rubros/${r.slug}`, `og-${r.slug}.jpg`) + HEADER(r) + `
<section class="hero"><div class="dots"></div><img class="hero-n" src="${NUBE}" alt="">
<div class="wrap hero-in">
  <div class="hero-t">
    <div class="kick">${r.tag}</div>
    <h1>${r.h1}</h1>
    <p class="lead">${r.sub}</p>
    <div class="ctas">${r.vivo
      ? `<a class="btn big" href="${r.vivo.url}" target="_blank" rel="noopener">${ico(r.vivo.ico, 20)} ${r.vivo.txt}</a><a class="btn big glass" href="${WA(`Hola, quiero una demo guiada de Hepta Cloud para ${r.menu.toLowerCase()}`)}">${ico(fa.FaWhatsapp, 20)} Pedí una demo guiada</a>`
      : `<a class="btn big" href="${WA(`Hola, quiero ver la demo de Hepta Cloud para ${r.menu.toLowerCase()}`)}">${ico(fa.FaWhatsapp, 20)} Quiero ver la demo</a><a class="btn big glass" href="#planes">Ver planes</a>`}</div>
    <div class="trust"><span>${ico(fa.FaCheckCircle, 15)} Factura electrónica SIFEN</span><span>${ico(fa.FaCheckCircle, 15)} Datos en Paraguay</span><span>${ico(fa.FaCheckCircle, 15)} Soporte de personas reales</span></div>
  </div>
  ${vista(r)}
</div></section>

<section class="sec"><div class="wrap">
  <div class="kick c">LO QUE TE RESUELVE</div><h2 class="c">Lo que hoy te complica, <em>resuelto.</em></h2>
  <div class="pains">${r.pains.map(([a, b]) => `<div class="pain"><div class="pa">${a}</div><div class="pb">${ico(fa.FaArrowRight, 14)}<span>${b}</span></div></div>`).join('')}</div>
</div></section>

<section class="sec alt"><div class="wrap">
  <div class="kick c">TODO LO QUE TRAE</div><h2 class="c">Un solo sistema, <em>armado para tu rubro.</em></h2>
  <div class="feats">${r.feats.map(([I, t, d]) => `<div class="feat"><div class="fi" style="--acc:${r.color}">${ico(I, 24)}</div><h3>${t}</h3><p>${d}</p></div>`).join('')}</div>
  <p class="also">Y además, como todo Hepta Cloud: contabilidad, clientes, compras e informes, desde la computadora o el celular.</p>
</div></section>

<section class="sec"><div class="wrap demo">
  <div class="demo-t"><div class="kick">LA DEMO</div><h2>Así es <em>${r.demo}.</em></h2>
  <p>${r.vivo ? `${r.vivo.real ? 'Es nuestra tienda real y está vendiendo ahora mismo' : 'Es un negocio de demostración (los datos son de ejemplo) y está funcionando ahora mismo'}: entrá como lo haría un cliente. Y si querés ver el sistema por dentro, te lo mostramos en 15 minutos.` : `Un negocio ficticio, con datos reales de un mes de trabajo. En 15 minutos ves tu día a día funcionando, de punta a punta.`}</p>
  <div class="ctas">${r.vivo ? `<a class="btn" href="${r.vivo.url}" target="_blank" rel="noopener">${ico(r.vivo.ico, 18)} ${r.vivo.txt}</a><a class="btn ghost" href="${WA(`Hola, quiero una demo guiada de ${r.demo}`)}">${ico(fa.FaWhatsapp, 18)} Demo guiada</a>` : `<a class="btn" href="${WA(`Hola, quiero ver la demo de ${r.demo}`)}">${ico(fa.FaWhatsapp, 18)} Agendá tu demo</a>`}</div></div>
  <ol class="steps">${r.steps.map((s, i) => `<li><b>${i + 1}</b><span>${s}</span></li>`).join('')}</ol>
</div></section>

<section class="sec alt" id="planes"><div class="wrap">
  <div class="kick c">PLANES</div><h2 class="c">Elegí cómo <em>empezar.</em></h2>
  <div class="plans">${r.planes.map(p => plan(p)).join('')}</div>
  <p class="pl-note"><b>Puesta en marcha: Gs 600.000</b>, pago único: cargamos tus productos o servicios, configuramos todo y te damos 2 horas de capacitación. <b>Sin costo si pagás el año.</b><br>Precios con IVA incluido. Sin permanencia mínima.</p>
</div></section>
` + RESPALDO + `
<section class="sec"><div class="wrap faqw">
  <div><div class="kick">PREGUNTAS FRECUENTES</div><h2>Lo que <em>siempre nos preguntan.</em></h2></div>
  <div class="faq">${[...r.faq, ...FAQ_COMUN].map(([q, a], i) => `<details${i === 0 ? ' open' : ''}><summary>${q}${ico(fa.FaChevronDown, 14)}</summary><p>${a}</p></details>`).join('')}</div>
</div></section>

<section class="cta" id="contacto"><div class="wrap cta-in">
  <h2>¿Lo vemos funcionando <em>con tu negocio en mente?</em></h2>
  <p>Escribinos y coordinamos una demo de 15 minutos, en tu local o por videollamada.</p>
  <a class="btn big white" href="${WA(`Hola, quiero ver la demo de Hepta Cloud para ${r.menu.toLowerCase()}`)}">${ico(fa.FaWhatsapp, 20)} Escribinos por WhatsApp</a>
</div></section>` + FOOTER + PIE_JS + '</body></html>';

const hub = () => head('Hepta Cloud para tu rubro | Sistema de gestión con factura electrónica', 'Tiendas y comercios, boutiques, peluquerías y spa, gastronomía, profesionales y estudios: el mismo Hepta Cloud, armado para tu rubro, con factura electrónica y datos en Paraguay.', '/rubros', 'og-rubros.jpg') + HEADER(null) + `
<section class="hero hub"><div class="dots"></div><img class="hero-n" src="${NUBE}" alt="">
<div class="wrap"><div class="kick">HEPTA CLOUD PARA TU RUBRO</div>
<h1>No es un sistema genérico.<br><em>Es tu negocio, ya armado.</em></h1>
<p class="lead">El mismo Hepta Cloud, configurado para lo que tu rubro necesita, con una demo que se parece a tu local y la puesta en marcha hecha por nosotros.</p></div></section>
<section class="sec"><div class="wrap"><div class="hubg">${R.map(r => `<!--r:${r.slug}-->
  <a class="hubc" href="/rubros/${r.slug}" style="--acc:${r.color}">
  <div class="hubi"><img src="/assets/rubros/hub-${r.slug}.jpg?v=${HUB_V(r.slug)}" alt="${esc(r.vivo ? r.vivo.alt : 'Hepta Cloud para ' + r.menu.toLowerCase() + ': así se ve el sistema')}" width="800" height="500" loading="lazy" decoding="async">
    <span class="hubt">${r.vivo ? (r.vivo.real ? 'Tienda real' : 'Demo en vivo') : 'Así se ve'}</span><div class="fi">${ico(r.feats[0][0], 22)}</div></div>
  <h3>${r.menu}</h3><p>${r.sub.split('.')[0]}.</p><span class="more">${r.vivo && r.vivo.real ? 'Ver' : 'Ver la demo:'} ${r.demo} ${ico(fa.FaArrowRight, 13)}</span></a><!--/r:${r.slug}-->`).join('')}
</div><p class="also">¿Tu rubro no está? Hepta Cloud se adapta igual: <a href="${WA('Hola, quiero saber si Hepta Cloud sirve para mi rubro')}">contanos qué hacés</a>.</p></div></section>
` + RESPALDO + `
<section class="cta" id="contacto"><div class="wrap cta-in">
  <h2>¿Lo vemos funcionando <em>con tu negocio en mente?</em></h2>
  <p>Escribinos y coordinamos una demo de 15 minutos, en tu local o por videollamada.</p>
  <a class="btn big white" href="${WA('Hola, quiero ver la demo de Hepta Cloud para mi rubro')}">${ico(fa.FaWhatsapp, 20)} Escribinos por WhatsApp</a>
</div></section>` + FOOTER + PIE_JS + '</body></html>';

for (const r of R) fs.writeFileSync(path.join(OUT, `${r.slug}.html`), page(r));
fs.writeFileSync(path.join(OUT, 'index.html'), hub());
// La lista que usa el servidor (sitemap, borradores): slug, nombre y título
fs.writeFileSync(path.join(OUT, 'rubros.json'), JSON.stringify(R.map(r => ({ slug: r.slug, nombre: r.menu, demo: r.demo, vivo: r.vivo ? r.vivo.url : null })), null, 2) + '\n');
console.log('ok', fs.readdirSync(OUT));
