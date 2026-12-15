// Páginas de rubro: alterna la captura del sitio (lo que ve el cliente) con la maqueta de la operativa (lo que ve el dueño).
// Cambia sola cada 6 s; se detiene si la persona elige una pestaña, pasa el mouse o pidió menos movimiento.
(function () {
  var cajas = document.querySelectorAll('[data-vis]');
  Array.prototype.forEach.call(cajas, function (caja) {
    var tabs = caja.querySelectorAll('[data-vis-t]'), paneles = caja.querySelectorAll('.vis-p');
    if (tabs.length < 2) return;
    var actual = 0, timer = null, manual = false;
    function mostrar(i) {
      actual = i;
      Array.prototype.forEach.call(tabs, function (t, k) { t.setAttribute('aria-selected', k === i ? 'true' : 'false'); t.tabIndex = k === i ? 0 : -1; });
      Array.prototype.forEach.call(paneles, function (p, k) { p.hidden = false; p.classList.toggle('on', k === i); p.setAttribute('aria-hidden', k === i ? 'false' : 'true'); });
    }
    function parar() { if (timer) { clearInterval(timer); timer = null; } }
    function andar() {
      if (manual || timer || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
      timer = setInterval(function () { if (!document.hidden) mostrar((actual + 1) % tabs.length); }, 6000);
    }
    Array.prototype.forEach.call(tabs, function (t, k) {
      t.addEventListener('click', function () { manual = true; parar(); mostrar(k); });
      t.addEventListener('keydown', function (e) {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        var n = (k + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length;
        manual = true; parar(); mostrar(n); tabs[n].focus();
      });
    });
    caja.addEventListener('mouseenter', parar); caja.addEventListener('mouseleave', andar);
    caja.addEventListener('focusin', parar);
    mostrar(0); andar();
  });
})();
