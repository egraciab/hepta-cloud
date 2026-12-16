// Clientes en el sitio: la sección "Clientes que ya confían en nosotros" de la portada (carrusel).
// Vive en site_config.clientes_json (lista de { nombre, rubro, logo, url, frase, autor, oculto, permiso }),
// junto con clientes_title y clientes_subtitle. Cada cambio se guarda en el momento; el sitio lo toma al recargar.
// Los logos se achican acá (máx. 480×240, PNG) y se suben con /admin/upload/asset.
import { html, raw, api, sesion, toast, modal, confirmar } from '../core.js';

// Fechas del permiso como texto AAAA-MM-DD, en la hora de acá (sin pasar por UTC, que corre un día)
const hoyLocal = () => { const d = new Date(), z = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`; };
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const fechaCorta = (t) => { const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(t || ''); return m ? `${+m[3]} ${MESES[+m[2] - 1]} ${m[1]}` : ''; };

const TITULO_DEF = 'Clientes que ya confían en nosotros';
const SUB_DEF = 'Empresas paraguayas que ya trabajan con Hepta Cloud todos los días.';

// Acepta "rygtech.com.py", "www.x.com" o "https://…". Vacío = sin enlace. null = no válido.
export function normalUrl(t) {
  let u = String(t || '').trim();
  if (!u) return '';
  if (/^http:\/\//i.test(u)) u = 'https://' + u.slice(7);
  if (!/^https:\/\//i.test(u)) u = 'https://' + u.replace(/^\/+/, '');
  try { const x = new URL(u); return x.hostname.includes('.') ? x.href.replace(/\/$/, '') : null; } catch (e) { return null; }
}

// Achica la imagen en el navegador y la devuelve como PNG (mantiene la transparencia)
function achicar(archivo, maxW = 480, maxH = 240) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, maxW / img.width, maxH / img.height);
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k));
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(img.src);
      c.toBlob(b => b ? resolve(b) : reject(new Error('no se pudo convertir')), 'image/png');
    };
    img.onerror = () => reject(new Error('el archivo no es una imagen que el navegador pueda abrir'));
    img.src = URL.createObjectURL(archivo);
  });
}
async function subirLogo(archivo) {
  const blob = await achicar(archivo);
  const res = await fetch('/api/admin/upload/asset', { method: 'POST', headers: { 'Content-Type': 'image/png', Authorization: `Bearer ${sesion.token}` }, body: blob });
  const d = await res.json().catch(() => ({}));
  if (!d.success) throw new Error(d.error || `error ${res.status}`);
  return d.data.url;
}

export async function render(v, rt, salio) {
  const r = await api('GET', '/admin/config');
  if (salio()) return;
  if (!r.success) { v.innerHTML = html`<div class="card pad"><div class="aviso bad">${r.error}</div></div>`.s; return; }
  let lista = [];
  try { const a = JSON.parse(r.data.clientes_json || '[]'); if (Array.isArray(a)) lista = a.filter(c => c && c.nombre); } catch (e) { toast('La lista guardada no se pudo leer; empieza vacía hasta que guardes', 'bad'); }

  v.innerHTML = html`<div class="cab"><div><h1>Clientes en el sitio</h1>
      <p>La sección "Clientes que ya confían en nosotros" de la portada. Va en carrusel, en este orden. <b>Solo clientes que dieron permiso.</b> Sin ninguno visible, la sección no se muestra.</p></div>
      <div class="btns"><a class="btn" href="/#clientes" target="_blank" rel="noopener">Ver en el sitio ↗</a><button class="btn pri" type="button" id="nuevo">+ Agregar cliente</button></div></div>
    <section class="card" style="margin-bottom:16px"><div class="card-cab"><h2>Clientes</h2><span class="chico muted" id="cuenta"></span></div><div id="filas"></div></section>
    <section class="card pad"><h2 style="margin-bottom:12px">Textos de la sección</h2>
      <div class="grid g-2"><label class="fld">Título<input id="tit" placeholder="${TITULO_DEF}" value="${r.data.clientes_title || ''}"></label>
      <label class="fld">Subtítulo<input id="sub" placeholder="${SUB_DEF}" value="${r.data.clientes_subtitle || ''}"></label></div>
      <div class="btns" style="margin-top:12px"><button class="btn" type="button" id="guardar-textos">Guardar textos</button><span class="chico muted">Vacíos: van los de siempre.</span></div></section>`.s;

  // De a un guardado por vez: mientras uno está en camino, la lista no acepta otro cambio (si no, un envío
  // viejo que llega tarde pisaría al nuevo).
  let ocupado = false;
  const guardar = async (msg) => {
    ocupado = true;
    v.querySelectorAll('#filas button, #nuevo').forEach(b => { b.disabled = true; });
    try {
      const g = await api('PUT', '/admin/config', { clientes_json: JSON.stringify(lista) });
      if (g.success && msg) toast(msg, 'ok', 3000);
      return g.success;
    } finally { ocupado = false; v.querySelector('#nuevo').disabled = false; }
  };

  const pintar = () => {
    const vis = lista.filter(c => !c.oculto).length;
    v.querySelector('#cuenta').textContent = lista.length ? `${vis} de ${lista.length} visibles` : '';
    v.querySelector('#filas').innerHTML = lista.length ? lista.map((c, i) => html`<div class="row">
        <div style="width:96px;height:48px;flex-shrink:0;border:1px solid var(--linea);border-radius:8px;display:flex;align-items:center;justify-content:center;background:#fff;overflow:hidden">
          ${c.logo ? html`<img src="${c.logo}" alt="" style="max-width:100%;max-height:100%;object-fit:contain">` : html`<span class="chico tenue">Sin logo</span>`}</div>
        <div class="flex"><b>${c.nombre}</b>${c.rubro ? html` <span class="muted">· ${c.rubro}</span>` : ''}
          <div class="btns" style="gap:6px;margin-top:4px">${c.oculto ? html`<span class="chip mute">Oculto</span>` : html`<span class="chip ok">En el sitio</span>`}
            ${c.url ? html`<a class="chip info" href="${c.url}" target="_blank" rel="noopener" style="text-decoration:none">${c.url.replace(/^https:\/\//, '')} ↗</a>` : html`<span class="chip mute">Sin enlace</span>`}
            ${c.frase ? html`<span class="chip info">Con frase</span>` : html`<span class="chip mute">Sin frase</span>`}
            ${c.permiso ? html`<span class="chip mute" title="Permiso registrado">Permiso ${fechaCorta(c.permiso)}</span>` : ''}</div></div>
        <div class="btns" style="flex-wrap:nowrap">
          <button class="btn sm ic" type="button" data-sube="${i}" aria-label="Subir ${c.nombre}" ${raw(i === 0 ? 'disabled' : '')}>↑</button>
          <button class="btn sm ic" type="button" data-baja="${i}" aria-label="Bajar ${c.nombre}" ${raw(i === lista.length - 1 ? 'disabled' : '')}>↓</button>
          <button class="btn sm" type="button" data-ver="${i}">${c.oculto ? 'Mostrar' : 'Ocultar'}</button>
          <button class="btn sm" type="button" data-edit="${i}">Editar</button>
          <button class="btn sm peligro" type="button" data-quita="${i}">Quitar</button></div></div>`).join('')
      : html`<div class="vacio">Todavía no hay clientes. La sección no se ve en el sitio.</div>`.s;
  };

  v.querySelector('#filas').addEventListener('click', async (e) => {
    const b = e.target.closest('button'); if (!b || ocupado) return;
    const d = b.dataset, antes = JSON.stringify(lista);
    if (d.sube) { const i = +d.sube; [lista[i - 1], lista[i]] = [lista[i], lista[i - 1]]; }
    else if (d.baja) { const i = +d.baja; [lista[i + 1], lista[i]] = [lista[i], lista[i + 1]]; }
    else if (d.ver) { const c = lista[+d.ver]; c.oculto = !c.oculto; if (!c.oculto) delete c.oculto; }
    else if (d.edit) return editar(+d.edit);
    else if (d.quita) {
      const c = lista[+d.quita];
      if (!(await confirmar({ titulo: 'Quitar cliente', texto: `${c.nombre} deja de aparecer en el sitio y se borra de esta lista. Si solo querés sacarlo un tiempo, usá Ocultar.`, boton: 'Quitar', peligro: true }))) return;
      lista.splice(+d.quita, 1);
    } else return;
    if (!(await guardar(d.quita ? 'Cliente quitado' : 'Guardado'))) lista = JSON.parse(antes);
    pintar();
  });

  const editar = (i) => {
    const nuevo = i === undefined;
    const c = nuevo ? {} : { ...lista[i] };
    let logo = c.logo || '';
    let subiendo = null;      // la subida del logo en curso: guardar la espera
    let eleccion = 0;         // cada elección de logo (imagen nueva o "Sin logo") deja sin efecto las subidas anteriores
    const { raiz } = modal({
      titulo: nuevo ? 'Agregar cliente' : `Editar ${c.nombre}`,
      contenido: html`<div class="col" style="gap:12px">
        <label class="fld">Nombre *<input id="f-nombre" value="${c.nombre || ''}" maxlength="80" placeholder="Estudio Elena Prono"></label>
        <label class="fld">Rubro <span class="ayuda">opcional</span><input id="f-rubro" value="${c.rubro || ''}" maxlength="60" placeholder="Contabilidad e impuestos"></label>
        <label class="fld">Sitio web <span class="ayuda">opcional: el nombre lleva ahí</span><input id="f-url" value="${c.url || ''}" placeholder="elenaprono.com.py"></label>
        <div class="fld">Logo <span class="ayuda">PNG, JPG o WebP. Se achica solo. Mejor con fondo transparente o blanco.</span>
          <div class="btns"><div id="f-prev" style="width:160px;height:80px;border:1px solid var(--linea);border-radius:8px;display:flex;align-items:center;justify-content:center;background:#fff;overflow:hidden"></div>
          <label class="btn sm" style="cursor:pointer">Elegir imagen<input type="file" id="f-logo" accept="image/png,image/jpeg,image/webp" style="display:none"></label>
          <button class="btn sm" type="button" id="f-sinlogo">Sin logo</button></div></div>
        <label class="fld">Frase del cliente <span class="ayuda">opcional</span><textarea id="f-frase" maxlength="280" placeholder="Lo que dijo, con sus palabras">${c.frase || ''}</textarea></label>
        <label class="fld">Quién la dice <span class="ayuda">nombre y cargo, si hay frase</span><input id="f-autor" value="${c.autor || ''}" maxlength="80" placeholder="Elena Prono, contadora"></label>
        ${nuevo ? html`<label style="display:flex;gap:8px;align-items:flex-start;font-size:13px"><input type="checkbox" id="f-permiso" style="margin-top:3px"> El cliente dio permiso para aparecer en el sitio (por escrito: WhatsApp o correo).</label>` : ''}
      </div>`,
      botones: [{ texto: 'Cancelar' }, { texto: nuevo ? 'Agregar' : 'Guardar', clase: 'pri', accion: async (cerrar, rz) => {
        if (subiendo) {
          toast('Esperando que termine de subir el logo…', '', 3000);
          await subiendo;
          if (!rz.isConnected) return false;   // cerraron la ventana mientras esperaba: no se guarda nada
        }
        if (ocupado) { toast('Esperá un segundo: se está guardando otro cambio', 'bad'); return true; }
        const val = (id) => rz.querySelector(id).value.trim();
        const nombre = val('#f-nombre');
        if (!nombre) { toast('Falta el nombre', 'bad'); return true; }
        const url = normalUrl(val('#f-url'));
        if (url === null) { toast('El sitio web no parece una dirección válida', 'bad'); return true; }
        if (nuevo && !rz.querySelector('#f-permiso').checked) { toast('Marcá que el cliente dio permiso', 'bad'); return true; }
        const item = { nombre };
        const rubro = val('#f-rubro'), frase = val('#f-frase'), autor = val('#f-autor');
        if (rubro) item.rubro = rubro;
        if (logo) item.logo = logo;
        if (url) item.url = url;
        if (frase) item.frase = frase;
        if (frase && autor) item.autor = autor;
        if (c.oculto) item.oculto = true;
        item.permiso = c.permiso || hoyLocal();
        const antes = lista.slice();
        if (nuevo) lista.push(item); else lista[i] = item;
        if (!(await guardar(nuevo ? `${nombre} agregado` : 'Guardado'))) { lista = antes; pintar(); return true; }
        pintar();
        return false;
      } }],
    });
    const prev = () => { raiz.querySelector('#f-prev').innerHTML = logo ? html`<img src="${logo}" alt="" style="max-width:100%;max-height:100%;object-fit:contain">`.s : '<span class="chico tenue">Sin logo</span>'; };
    prev();
    raiz.querySelector('#f-sinlogo').onclick = () => { eleccion++; subiendo = null; logo = ''; prev(); };
    raiz.querySelector('#f-logo').onchange = async (e) => {
      const f = e.target.files[0]; if (!f) return;
      if (f.size > 8 * 1024 * 1024) { toast('La imagen pesa más de 8 MB', 'bad'); return; }
      raiz.querySelector('#f-prev').innerHTML = '<span class="chico tenue">Subiendo…</span>';
      const mia = ++eleccion;
      const p = subirLogo(f)
        .then(url => { if (mia !== eleccion) return; logo = url; toast('Logo listo: se guarda al tocar ' + (nuevo ? 'Agregar' : 'Guardar'), 'ok', 4000); })
        .catch(err => { if (mia === eleccion) toast('No se pudo subir el logo: ' + err.message, 'bad'); })
        .finally(() => { if (mia !== eleccion) return; subiendo = null; if (raiz.isConnected) prev(); });
      subiendo = p;
      e.target.value = '';
      await p;
    };
  };

  v.querySelector('#nuevo').onclick = () => editar();
  v.querySelector('#guardar-textos').onclick = async () => {
    const g = await api('PUT', '/admin/config', { clientes_title: v.querySelector('#tit').value.trim(), clientes_subtitle: v.querySelector('#sub').value.trim() });
    if (g.success) toast('Textos guardados', 'ok', 3000);
  };
  pintar();
}
