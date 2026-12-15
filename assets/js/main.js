/* Neumáticos Yemi — main.js
 * ------------------------------------------------------------------
 * EDITAR AQUÍ los datos del taller. Si whatsapp y email están vacíos,
 * la web funciona igual y el formulario pide al visitante que llame.
 */
const CONFIG = Object.assign({
  whatsapp: '34674605241', // TEMPORAL para la demo: número de Beltrán. Cambiar por el WhatsApp del taller (con prefijo, solo cifras)
  email: '',           // correo donde llegan las peticiones (si no hay WhatsApp)
  bookingUrl: '',      // enlace de una herramienta de reservas, si la contratan (abre en vez del formulario)
  ga4: '',             // ID de Google Analytics 4 (G-XXXXXXX). Solo se carga si el visitante acepta
  telefono: '937 80 77 11',
  nombre: 'Neumáticos Yemi',
  mapa: 'Neumáticos Yemi, Carrer de Mozart 102, Terrassa',
  // horario por día (0 = domingo): tramos en minutos desde las 00:00 (Google Maps, dic 2026)
  horario: { 1: [[510, 780], [900, 1140]], 2: [[510, 780], [900, 1140]], 3: [[510, 780], [900, 1140]], 4: [[510, 780], [900, 1140]], 5: [[510, 810]] },
  clave: 'yemi-consent-v1',
}, window.TALLER || {});

(() => {
  'use strict';
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  /* ---------- año ---------- */
  const anio = $('#anio'); if (anio) anio.textContent = new Date().getFullYear();

  /* ---------- cabecera y menú ---------- */
  const header = $('#header');
  const onScroll = () => header && header.classList.toggle('is-scrolled', scrollY > 10);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  const menuBtn = $('.menu-btn'), nav = $('#nav');
  if (menuBtn && nav) {
    const setMenu = open => { nav.classList.toggle('is-open', open); menuBtn.setAttribute('aria-expanded', open); menuBtn.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú'); };
    menuBtn.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));
    $$('a', nav).forEach(a => a.addEventListener('click', () => setMenu(false)));
    addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
  }

  /* ---------- abierto / cerrado ahora (hora de Madrid) ---------- */
  const HORARIO = CONFIG.horario;
  const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  const hhmm = m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  const ahoraMadrid = () => {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Madrid', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false })
      .formatToParts(new Date()).map(x => [x.type, x.value]));
    const d = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday);
    return { d, m: (+p.hour % 24) * 60 + +p.minute };
  };
  const pintarEstado = () => {
    const el = $('#estado'); if (!el) return;
    const { d, m } = ahoraMadrid();
    const hoy = HORARIO[d] || [];
    const tramo = hoy.find(([a, b]) => m >= a && m < b);
    let txt;
    if (tramo) {
      txt = `Abierto ahora · hasta las ${hhmm(tramo[1])}`;
      el.className = 'estado is-open';
    } else {
      let next = hoy.find(([a]) => a > m), cuando = 'hoy';
      if (!next) {
        for (let i = 1; i <= 7; i++) {
          const dd = (d + i) % 7;
          if (HORARIO[dd]) { next = HORARIO[dd][0]; cuando = i === 1 ? 'mañana' : `el ${DIAS[dd]}`; break; }
        }
      }
      txt = `Cerrado ahora · abrimos ${cuando} a las ${hhmm(next[0])}. Pide presupuesto online`;
      el.className = 'estado is-closed';
    }
    $('.estado__txt', el).textContent = txt;
    $$('#horario tr').forEach(tr => tr.classList.toggle('hoy', +tr.dataset.d === d));
  };
  pintarEstado(); setInterval(pintarEstado, 60000);

  /* ---------- aparición al hacer scroll ---------- */
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    $$('.reveal').forEach(el => io.observe(el));
  } else $$('.reveal').forEach(el => el.classList.add('is-in'));

  /* ---------- la nota de Google sube de 0 a 4,9 al verla ---------- */
  const notaEl = $('.js-nota');
  if (notaEl && 'IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const fin = parseFloat(notaEl.dataset.nota), estrellas = $('.nota__estrellas-on'), ancho = estrellas ? estrellas.style.width : '';
    const pinta = v => { notaEl.textContent = v.toFixed(1).replace('.', ','); if (estrellas) estrellas.style.width = (v / 5 * 100) + '%'; };
    pinta(0);
    const ioNota = new IntersectionObserver(es => {
      if (!es[0].isIntersecting) return;
      ioNota.disconnect();
      const t0 = performance.now(), dur = 1400;
      const paso = t => { const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3); pinta(fin * e); if (p < 1) requestAnimationFrame(paso); else if (estrellas) estrellas.style.width = ancho; };
      requestAnimationFrame(paso);
    }, { threshold: .5 });
    ioNota.observe(notaEl);
  }

  /* ---------- pestañas (servicios): [data-tabs] con botones [role=tab] ---------- */
  $$('[data-tabs]').forEach(box => {
    const tabs = $$('[role="tab"]', box);
    const activar = (t, foco) => {
      tabs.forEach(x => { const on = x === t; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; const p = document.getElementById(x.getAttribute('aria-controls')); if (p) p.hidden = !on; });
      if (foco) t.focus();
      const l = t.parentElement; // en móvil la lista se desliza: deja visible la pestaña activa
      if (l.scrollWidth > l.clientWidth) l.scrollTo({ left: l.scrollLeft + t.getBoundingClientRect().left - l.getBoundingClientRect().left - 20, behavior: 'smooth' });
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => activar(t));
      t.addEventListener('keydown', e => {
        const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
        if (d) { e.preventDefault(); activar(tabs[(i + d + tabs.length) % tabs.length], true); }
      });
    });
    if (tabs[0]) activar(tabs.find(t => t.getAttribute('aria-selected') === 'true') || tabs[0]);
  });

  /* ---------- fotos: si una no carga, queda un fondo de color en vez del icono roto ---------- */
  $$('.foto img').forEach(img => {
    const quitar = () => { img.closest('.foto').classList.add('foto--vacia'); img.remove(); };
    if (img.complete && img.naturalWidth === 0 && img.currentSrc) quitar();
    else img.addEventListener('error', quitar, { once: true });
  });

  /* ---------- botones "Pide presupuesto" ---------- */
  $$('.js-cita').forEach(a => a.addEventListener('click', e => {
    if (CONFIG.bookingUrl) { e.preventDefault(); window.open(CONFIG.bookingUrl, '_blank', 'noopener'); return; }
    const motivo = a.dataset.motivo;
    if (motivo) { const sel = $('#f-motivo'); if (sel) sel.value = motivo; }
    setTimeout(() => { const f = $('#f-nombre'); if (f) f.focus({ preventScroll: true }); }, 600);
  }));

  /* ---------- formulario: validación + antispam ---------- */
  const form = $('#form-cita');
  if (form) {
    const t0 = Date.now();
    const msg = $('.form__msg', form);
    const mensajes = {
      nombre: 'Escribe tu nombre.',
      telefono: 'Escribe un teléfono español válido (9 cifras).',
      motivo: 'Elige qué necesitas.',
      privacidad: 'Necesitamos que aceptes la política de privacidad.',
    };
    const validar = el => {
      const campo = el.closest('.campo'); if (!campo) return true;
      const ok = el.checkValidity();
      campo.classList.toggle('is-invalid', !ok);
      el.setAttribute('aria-invalid', !ok);
      const err = $('.error', campo); if (err) err.textContent = ok ? '' : (mensajes[el.name] || 'Revisa este campo.');
      return ok;
    };
    $$('input,select,textarea', form).forEach(el => {
      el.addEventListener('blur', () => { if (el.name !== 'web') validar(el); });
      el.addEventListener('input', () => { if (el.closest('.campo')?.classList.contains('is-invalid')) validar(el); });
    });

    form.addEventListener('submit', e => {
      e.preventDefault();
      msg.className = 'form__msg'; msg.textContent = '';
      // antispam: campo trampa relleno o envío en menos de 3 s => bot
      if (form.web.value || Date.now() - t0 < 3000) { msg.textContent = 'Gracias. Hemos recibido tu petición.'; return; }
      const campos = $$('input,select,textarea', form).filter(el => el.name !== 'web');
      const invalidos = campos.filter(el => !validar(el));
      if (invalidos.length) { invalidos[0].focus(); msg.classList.add('ko'); msg.textContent = 'Revisa los campos marcados.'; return; }

      const d = Object.fromEntries(new FormData(form));
      const texto = `Hola, quiero pedir presupuesto en ${CONFIG.nombre}.\n\n` +
        `Nombre: ${d.nombre}\nTeléfono: ${d.telefono}\nNecesito: ${d.motivo}\n` +
        `Ruedas: ${d.ruedas}` + (d.medida ? ` · Medida: ${d.medida}` : '') + `\nBusco: ${d.gama}` +
        (d.coche ? `\nCoche: ${d.coche}` : '') + `\nPreferencia: ${d.franja}` + (d.mensaje ? `\n\n${d.mensaje}` : '');

      if (CONFIG.whatsapp) {
        window.open(`https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(texto)}`, '_blank', 'noopener');
        msg.classList.add('ok'); msg.textContent = 'Abriendo WhatsApp con tu petición. Solo tienes que darle a enviar.';
      } else if (CONFIG.email) {
        location.href = `mailto:${CONFIG.email}?subject=${encodeURIComponent('Presupuesto: ' + d.motivo)}&body=${encodeURIComponent(texto)}`;
        msg.classList.add('ok'); msg.textContent = 'Abriendo tu correo con la petición preparada.';
      } else {
        msg.classList.add('ko');
        msg.innerHTML = `El presupuesto online se activará muy pronto. Mientras tanto, llámanos al <a href="tel:+34${CONFIG.telefono.replace(/\D/g, '')}">${CONFIG.telefono}</a> y te atendemos.`;
      }
    });
  }

  /* ---------- cookies (consentimiento) ---------- */
  const KEY = CONFIG.clave;
  const banner = $('#cookies'), prefs = $('#cookies-prefs');
  const leer = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };
  const guardar = c => { try { localStorage.setItem(KEY, JSON.stringify({ ...c, fecha: new Date().toISOString() })); } catch {} aplicar(c); if (banner) banner.hidden = true; };

  const cargarMapa = () => {
    const box = $('#mapa'); if (!box || $('iframe', box)) return;
    box.innerHTML = `<iframe title="Mapa: ${CONFIG.mapa}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://www.google.com/maps?q=${encodeURIComponent(CONFIG.mapa)}&output=embed"></iframe>`;
  };
  const cargarAnalitica = () => {
    if (!CONFIG.ga4 || window.gtag) return;
    const s = document.createElement('script'); s.async = true; s.src = `https://www.googletagmanager.com/gtag/js?id=${CONFIG.ga4}`; document.head.appendChild(s);
    window.dataLayer = window.dataLayer || []; window.gtag = function () { dataLayer.push(arguments); };
    gtag('js', new Date()); gtag('config', CONFIG.ga4, { anonymize_ip: true });
  };
  function aplicar(c) { if (c?.externos) cargarMapa(); if (c?.analitica) cargarAnalitica(); }

  const actual = leer();
  if (actual) aplicar(actual); else if (banner) banner.hidden = false;

  if (banner) banner.addEventListener('click', e => {
    const b = e.target.closest('[data-ck]'); if (!b) return;
    const acc = b.dataset.ck;
    if (acc === 'aceptar') guardar({ analitica: true, externos: true });
    else if (acc === 'rechazar') guardar({ analitica: false, externos: false });
    else if (acc === 'configurar') { prefs.hidden = false; b.textContent = 'Guardar selección'; b.dataset.ck = 'guardar'; }
    else if (acc === 'guardar') guardar({ analitica: $('#ck-analitica').checked, externos: $('#ck-externos').checked });
  });
  $$('[data-cookies-open]').forEach(b => b.addEventListener('click', () => {
    const c = leer() || {}; $('#ck-analitica').checked = !!c.analitica; $('#ck-externos').checked = !!c.externos;
    prefs.hidden = false; banner.hidden = false; banner.querySelector('button').focus();
  }));

  const btnMapa = $('#cargar-mapa');
  if (btnMapa) btnMapa.addEventListener('click', () => { guardar({ ...(leer() || {}), externos: true }); cargarMapa(); });
})();
