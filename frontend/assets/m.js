/* Métricas del sitio de Hepta Cloud: propias, sin cookies y sin terceros (ver /privacidad).
   Anota la página vista y algunos pasos (abrir el formulario, mandar el pedido, tocar WhatsApp o el pago).
   No anota nada si el navegador pide no ser seguido (Do Not Track o Global Privacy Control). */
(function () {
  'use strict';
  var n = navigator;
  if (n.doNotTrack === '1' || window.doNotTrack === '1' || n.globalPrivacyControl === true) return;

  // Los navegadores del equipo no se cuentan: una vez que alguien entró al Admin en este navegador, queda marcado
  // (la marca sigue aunque cierre la sesión). Para volver a contarlo: localStorage.removeItem('hc_no_medir').
  try {
    if (localStorage.getItem('hc_admin_token')) localStorage.setItem('hc_no_medir', '1');
    if (localStorage.getItem('hc_no_medir') === '1') { window.hcEvento = function () {}; return; }
  } catch (e) { /* sin almacenamiento: se mide normal */ }

  function enviar(datos) {
    var cuerpo = JSON.stringify(datos);
    try {
      if (n.sendBeacon && n.sendBeacon('/api/m', new Blob([cuerpo], { type: 'text/plain' }))) return;
    } catch (e) { /* sigue con fetch */ }
    try { fetch('/api/m', { method: 'POST', body: cuerpo, keepalive: true, headers: { 'Content-Type': 'text/plain' } }); } catch (e) { /* medir nunca rompe la página */ }
  }

  var q = new URLSearchParams(location.search);
  var utm = { s: q.get('utm_source'), m: q.get('utm_medium'), c: q.get('utm_campaign') };
  if (utm.s) { try { sessionStorage.setItem('hc_utm', JSON.stringify(utm)); } catch (e) {} }
  else { try { utm = JSON.parse(sessionStorage.getItem('hc_utm') || 'null') || utm; } catch (e) {} }

  var ref = document.referrer && document.referrer.indexOf(location.origin) !== 0 ? document.referrer : '';
  enviar({ t: 'v', p: location.pathname, r: ref, u: utm });

  // Eventos: window.hcEvento('pedido', 'contratar') desde el sitio, y los enlaces de WhatsApp solos
  window.hcEvento = function (evento, etiqueta) { enviar({ t: 'e', e: evento, l: etiqueta || '', p: location.pathname, u: utm }); };
  document.addEventListener('click', function (ev) {
    var a = ev.target && ev.target.closest ? ev.target.closest('a[href]') : null;
    if (!a) return;
    if (/^https:\/\/(wa\.me|api\.whatsapp\.com)\//.test(a.href)) window.hcEvento('whatsapp', a.id || '');
    else if (/\/api\/leads\/\d+\/pagar/.test(a.getAttribute('href') || '')) window.hcEvento('pago', '');
  }, true);
})();
