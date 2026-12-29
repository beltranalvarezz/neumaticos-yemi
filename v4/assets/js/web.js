/* Neumáticos Yemi · web.js
 * EDITAR AQUÍ los datos del taller. */
const CONFIG = {
  whatsapp: '34674605241', // TEMPORAL para la demo: número de Beltrán. Cambiar por el WhatsApp del taller (con prefijo, solo cifras)
  ga4: '',                 // Google Analytics 4 (G-XXXXXXX). Si se rellena, aparece el aviso de cookies al entrar
  telefono: '937 80 77 11',
  mapa: 'Neumáticos Yemi, Carrer de Mozart 102, Terrassa',
  // horario por día (0 = domingo), en minutos desde las 00:00 (Google Maps, dic 2026)
  horario: { 1: [[510, 780], [900, 1140]], 2: [[510, 780], [900, 1140]], 3: [[510, 780], [900, 1140]], 4: [[510, 780], [900, 1140]], 5: [[510, 810]] },
  clave: 'yemi-consent-v1',
};

(() => {
  'use strict';
  const $ = (s, c = document) => c.querySelector(s), $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // estado que comparten la página y el taller 3D (fuente/taller.js lo lee en cada fotograma)
  const R = window.yemi = { a: 205, p: 55, r: 16, foco: null, mm: 6, moneda: true, av: 'pinchazo', ok: false, coche: 'utilitario', color: '#B7BBBF' };

  /* ---------- menú ---------- */
  const abre = $('.cab__abre'), raiz = document.documentElement;
  const menu = v => { raiz.classList.toggle('menu-abierto', v); abre.setAttribute('aria-expanded', v); abre.textContent = v ? 'Cerrar' : 'Menú'; };
  if (abre) { abre.addEventListener('click', () => menu(!raiz.classList.contains('menu-abierto'))); $$('#menu a').forEach(a => a.addEventListener('click', () => menu(false))); addEventListener('keydown', e => { if (e.key === 'Escape' && raiz.classList.contains('menu-abierto')) { menu(false); abre.focus(); } }); }

  /* ---------- medida ---------- */
  const rango = (a, b, p) => Array.from({ length: (b - a) / p + 1 }, (_, i) => a + i * p);
  const PARTES = {
    ancho: { k: 'a', v: rango(135, 325, 10), t: n => `${n} es el ancho de la goma: ${n} milímetros.` },
    perfil: { k: 'p', v: rango(25, 85, 5), t: n => `${n} es lo alto de la goma: el ${n} % del ancho.` },
    llanta: { k: 'r', v: rango(13, 22, 1), t: n => `R${n} es el tamaño de la llanta: ${n} pulgadas.` },
  };
  const campoMedida = $('[name=medida]'), dice = $('#medida-dice');
  let mia = false; // true cuando la persona ya ha puesto su medida
  const medida = () => `${R.a}/${R.p} R${R.r}`;
  const pinta = parte => {
    for (const n in PARTES) { const P = PARTES[n], el = $(`[data-parte=${n}]`), v = $('.num__v', el); v.textContent = R[P.k]; v.setAttribute('aria-valuenow', R[P.k]); v.setAttribute('aria-valuemin', P.v[0]); v.setAttribute('aria-valuemax', P.v[P.v.length - 1]); el.classList.toggle('activo', R.foco === n); }
     $$('.js-medida').forEach(e => e.textContent = medida()); campoMedida.value = medida();
    $$('.medidas button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === `${R.a}/${R.p}/${R.r}`));
    const alto = Math.round((R.r * 25.4 + 2 * R.a * R.p / 100) / 10);
    if (parte) dice.textContent = PARTES[parte].t(R[PARTES[parte].k]) + (alto < 50 || alto > 80 ? ' Esta medida no es habitual: compruébela en su rueda.' : '');
  };
  let tFoco; const foco = n => { R.foco = n; clearTimeout(tFoco); tFoco = setTimeout(() => { R.foco = null; pinta(); }, 4200); };
  const mueve = (n, d) => { mia = true; const P = PARTES[n], i = P.v.indexOf(R[P.k]); R[P.k] = P.v[Math.min(P.v.length - 1, Math.max(0, i + d))]; foco(n); pinta(n); };
  $$('.num').forEach(el => {
    const n = el.dataset.parte, v = $('.num__v', el);
    $$('.num__b', el).forEach(b => b.addEventListener('click', () => mueve(n, +b.dataset.paso)));
    v.addEventListener('keydown', e => { const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 3, PageDown: -3, Home: -99, End: 99 }[e.key]; if (d) { e.preventDefault(); mueve(n, d); } });
    v.addEventListener('focus', () => { if (v.matches(':focus-visible')) { foco(n); pinta(n); } });
    v.addEventListener('click', () => { foco(n); pinta(n); });
    let y0 = null;
    // con el ratón se puede arrastrar; con el dedo no, para poder bajar por la página sin cambiar la medida
    v.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') return; y0 = e.clientY; v.setPointerCapture(e.pointerId); foco(n); pinta(n); });
    v.addEventListener('pointermove', e => { if (y0 === null) return; const d = Math.trunc((y0 - e.clientY) / 22); if (d) { y0 -= d * 22; mueve(n, d); } });
    const fin = () => { y0 = null; }; v.addEventListener('pointerup', fin); v.addEventListener('pointercancel', fin);
  });
  $$('.medidas button').forEach(b => b.addEventListener('click', () => { [R.a, R.p, R.r] = b.dataset.m.split('/').map(Number); R.foco = null; mia = true; pinta(); const alto = Math.round((R.r * 25.4 + 2 * R.a * R.p / 100) / 10); dice.textContent = `Con ${medida()}, la rueda mide unos ${alto} cm de alto.`; }));
  pinta();

  /* ---------- tipo de coche y color ---------- */
  const TIPO = { utilitario: [205, 55, 16], suv: [225, 55, 17], furgoneta: [205, 65, 15] }; // medidas de ejemplo
  $$('[data-coche]').forEach(b => b.addEventListener('click', () => { R.coche = b.dataset.coche; R.tocado = true; $$('[data-coche]').forEach(x => x.setAttribute('aria-pressed', x === b)); if (!mia) { [R.a, R.p, R.r] = TIPO[R.coche]; R.foco = null; pinta(); } }));
  $$('[data-color]').forEach(b => { b.style.setProperty('--c', b.dataset.color); b.addEventListener('click', () => { R.color = b.dataset.color; R.tocado = true; $$('[data-color]').forEach(x => x.setAttribute('aria-pressed', x === b)); }); });

  /* ===== EL COCHE: va antes que el resto (mapa, cookies, formulario) para que un fallo ahí no lo pare ===== */
  /* ---------- sin 3D (o mientras llega): fotos del mismo taller que cambian con el coche, el color, el dibujo y la avería ---------- */
  const foto = $('#escena img'), COLORES = $$('[data-color]').map(b => b.dataset.color), paradas = $$('[data-parada]'), estrecho = matchMedia('(max-width: 899px)'); let sale = '';
  setInterval(() => {
    if (R.lista || document.hidden || !(R.fallo || R.tocado || R.pintados)) return; // hasta que se sabe que el 3D no arranca (o se toca algo), queda el taller a oscuras
    if (!estrecho.matches) { if (R.fallo && sale !== 'grande') { sale = 'grande'; foto.src = 'assets/imagenes/taller.webp'; foto.previousElementSibling?.remove(); } return; }
    const corte = $('#escena').getBoundingClientRect().bottom + 150; let p = 'inicio'; paradas.forEach(e => { if (e.getBoundingClientRect().top < corte) p = e.dataset.parada; });
    const vista = p === 'desgaste' && R.moneda ? '' : p === 'desgaste' ? (R.mm <= 1.6 ? 'gastada' : R.mm < 4.2 ? 'media' : 'nueva') : p === 'averias' && !R.ok ? R.av : 'coche', n = vista ? `${R.coche}-${COLORES.indexOf(R.color)}-${vista}` : `moneda-${R.mm < 3 ? 'gastada' : 'nueva'}`;
    if (n === sale) return; sale = n; const i = new Image(); i.onload = () => { if (sale === n) { foto.previousElementSibling?.remove(); foto.src = i.src; } }; i.onerror = () => { if (sale === n) sale = ''; }; i.src = `assets/imagenes/sin3d/${n}.webp`;
  }, 160);

  /* ---------- vigilante: si se toca algo y el 3D no vuelve a dibujar, está congelado: se quita y siguen las fotos ---------- */
  // solo cuentan los cambios que obligan a dibujar: color, medida y coche (si ya se ha descargado)
  let visto = '', desde = 0, iban = 0, ultima = 0;
  setInterval(() => {
    if (!R.lista || document.hidden || $('#escena').getBoundingClientRect().bottom < 60) { visto = ''; return; }
    const c = [R.hay?.[R.coche] ? R.coche : '', R.color, R.a, R.p, R.r].join(), ya = Date.now(), previa = ultima; ultima = R.pintados;
    if (c !== visto) { desde = visto ? ya : 0; visto = c; iban = previa; return; }
    if (R.pintados !== iban) desde = 0;
    if (desde && ya - desde > 1500) { desde = 0; R.lista = false; R.turno++; raiz.classList.remove('con-3d'); R.paso = 'congelado'; falla('el 3D no se mueve'); }
  }, 200);

  /* ---------- el 3D se carga cuando la página ya se ve ---------- */
  // si falla, un segundo intento con lo mínimo; si tampoco, queda la imagen
  const falla = e => { R.fallo = (R.fallo ? R.fallo + ' | ' : '') + (e && e.message || e); if (!R.lista) $('#escena').dataset.paso = R.paso || 'sin empezar'; };
  const carga = () => import('./taller.js?v=3').then(m => Promise.race([m.arranca(), new Promise((s, n) => setTimeout(() => R.lista ? s() : n(new Error('se queda en ' + R.paso)), 14000))]).catch(e => { falla(e); const c = $('#lienzo'); c.replaceWith(c.cloneNode()); return m.arranca(true); })).catch(falla);
  // añadiendo ?movil al enlace sale en la esquina la versión y si se ve el 3D o las fotos (los clientes no lo ven)
  if (/[?&]movil/.test(location.search)) { const m = document.createElement('p'); m.className = 'marca-version'; let roto = ''; addEventListener('error', e => { roto = ' · error: ' + e.message + ' (' + e.lineno + ')'; }); $('#escena').append(m); setInterval(() => { m.textContent = `Sobria 3 · ${R.lista ? '3D · ' + (R.pintados || 0) : 'fotos · ' + (R.paso || 'cargando')}${roto}`; }, 300); }
  // añadiendo ?prueba al enlace sale un cuadro que dice qué le pasa al 3D en ese móvil
  if (/[?&]prueba/.test(location.search)) {
    const q = document.createElement('pre'); q.style.cssText = 'position:fixed;left:8px;right:8px;bottom:8px;z-index:99;margin:0;padding:10px;background:#fff;color:#000;border:3px solid #000;font:14px/1.4 monospace;white-space:pre-wrap'; document.body.append(q);
    addEventListener('error', e => falla(e.message)); addEventListener('unhandledrejection', e => falla(e.reason)); let n = 0, t = performance.now(), f = 0; (function c() { n++; const a = performance.now(); if (a - t > 1000) { f = Math.round(n * 1000 / (a - t)); n = 0; t = a; } requestAnimationFrame(c); })();
    setInterval(() => { const c = $('#lienzo'), e = $('#escena').getBoundingClientRect(); q.textContent = `3D: ${R.lista ? 'SÍ' : 'NO'} · paso: ${R.paso || 'sin empezar'} · ${f} img/s\nfallo: ${R.fallo || 'ninguno'}\nescena ${Math.round(e.width)}x${Math.round(e.height)} · lienzo ${c.width}x${c.height} · pantalla ${innerWidth}x${innerHeight}\n${navigator.userAgent}`; }, 500);
  }
  if (document.readyState === 'complete') setTimeout(carga, 30); else addEventListener('load', () => setTimeout(carga, 30));

  /* ---------- desgaste ---------- */
  const NOTA = { moneda: 'Meta una moneda de 1 euro en el surco. El borde dorado mide unos 3 mm, lo mínimo que recomienda el RACE. Es una prueba orientativa: el límite legal lo marcan los testigos.', testigos: $('#mm-n').textContent };
  let medido = false; // true cuando la persona ha movido la barra: entonces el dato va en el mensaje
  const mm = $('#mm'), es = n => n.toFixed(1).replace('.', ',').replace(',0', '');
  const gasta = () => {
    const n = R.mm = +mm.value, t = $('#mm-t'), p = $('#mm-p'); let a, b;
    if (n <= 1.6) { a = 'Hay que cambiarlas.'; b = `Con ${es(n)} mm ya no cumplen. La ley pide al menos 1,6 mm de dibujo.`; if (n > 1.5) b = 'Con 1,6 mm están en el mínimo legal. No conviene esperar.'; }
    else if (n < 3) { a = 'Conviene cambiarlas.'; b = `Con ${es(n)} mm aún son legales, pero el RACE recomienda no bajar de 3.`; }
    else if (n < 4.2) { a = 'Próximas a cambiar.'; b = `Con ${es(n)} mm les queda poco.`; }
    else if (n < 7) { a = 'En buen estado.'; b = `Con ${es(n)} mm de dibujo puede circular tranquilo.`; }
    else { a = 'Como nuevas.'; b = `Con ${es(n)} mm de dibujo no hace falta nada.`; }
    if (R.moneda) b = (n < 3 ? 'Se ve todo el borde dorado. ' : 'La goma tapa el borde dorado. ') + b;
    if (t.textContent !== a) t.textContent = a; p.textContent = b; mm.setAttribute('aria-valuetext', `${es(n)} milímetros. ${a}`);
  };
  mm.addEventListener('input', () => { medido = true; R.tocado = true; gasta(); });
  const modo = m => { R.moneda = m === 'moneda'; $('#mm-n').textContent = NOTA[m]; $$('[data-modo]').forEach(b => b.setAttribute('aria-pressed', b.dataset.modo === m)); gasta(); };
  $$('[data-modo]').forEach(b => b.addEventListener('click', () => { R.tocado = true; modo(b.dataset.modo); })); modo('moneda');

  /* ---------- averías ---------- */
  const AV = {
    pinchazo: ['Reparar el pinchazo', 'Venga al taller. Si se puede reparar, se lo arreglamos al momento.', 'Clavo retirado. La rueda recupera la presión.', 'Quitar el clavo'],
    vibra: ['Equilibrar las ruedas', 'Si el volante vibra al ganar velocidad, suele faltar peso en un lado de la rueda.', 'Un contrapeso en la llanta y desaparece la vibración.', 'Poner el contrapeso'],
    lado: ['Alinear la dirección', 'Si el coche se desvía solo, las ruedas no están bien alineadas.', 'Ruedas alineadas. El coche mantiene su carril.', 'Alinear'],
    otra: ['Revisión en el elevador', 'Frenos, aceite, amortiguadores o batería. Explíquenos qué le ocurre.', 'Coche en el suelo. Explíquenos qué nota y lo revisamos.', 'Bajar el coche'],
  };
  const avOk = $('#av-ok'), avP = $('#av-p');
  const averia = (id, ok) => { R.av = id; R.ok = ok; const a = AV[id]; $('#av-t').textContent = a[0]; avP.textContent = ok ? a[2] : a[1]; avOk.textContent = ok ? 'Verlo otra vez' : a[3]; $('#av-pedir').dataset.motivo = id; $$('[data-av]').forEach(b => b.setAttribute('aria-pressed', b.dataset.av === id)); };
  $$('[data-av]').forEach(b => b.addEventListener('click', () => averia(b.dataset.av, false)));
  avOk.addEventListener('click', () => averia(R.av, !R.ok)); averia('pinchazo', false);

  /* ---------- 239 opiniones ---------- */
  const caja = $('#ruedas'); caja.innerHTML = Array.from({ length: 239 }, (_, i) => `<i style="--i:${i % 60}"></i>`).join('');
  const puntos = [...caja.children];
  const tema = b => { const n = +b.dataset.n; puntos.forEach((p, i) => p.classList.toggle('si', i < n)); $('#op-n').textContent = n; $('#op-t').textContent = b.dataset.t; $$('.temas button').forEach(x => x.setAttribute('aria-pressed', x === b)); };
  $$('.temas button').forEach(b => b.addEventListener('click', () => tema(b)));
  if (window.IntersectionObserver) new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); tema($('.temas button')); } }, { threshold: .25 }).observe(caja);

  /* ---------- horario en hora de Madrid ---------- */
  const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'], hh = m => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
  const reloj = () => {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Madrid', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date()).map(x => [x.type, x.value]));
    const d = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday), m = (+p.hour % 24) * 60 + +p.minute, hoy = CONFIG.horario[d] || [], ya = hoy.find(([a, b]) => m >= a && m < b);
    let t;
    if (ya) t = `Abierto ahora, hasta las ${hh(ya[1])}.`;
    else { let sig = hoy.find(([a]) => a > m), cu = 'hoy'; for (let i = 1; !sig && i <= 7; i++) { const x = (d + i) % 7; if (CONFIG.horario[x]) { sig = CONFIG.horario[x][0]; cu = i === 1 ? 'mañana' : `el ${DIAS[x]}`; } } t = `Cerrado ahora. Abrimos ${cu} a las ${hh(sig[0])}.`; }
    $('#estado').textContent = t; $('#semana-t').textContent = t;
    $$('#semana li').forEach(li => { const es = +li.dataset.d === d; li.classList.toggle('hoy', es); $('u', li)?.remove(); if (es && m >= 480 && m <= 1200) { const u = document.createElement('u'); u.style.left = (m - 480) / 7.2 + '%'; $('.tramo', li).append(u); } });
  };
  reloj(); setInterval(reloj, 60000);

  /* ---------- huella de la rueda y barra del móvil ---------- */
  const huella = $('#huella'), pasos = $('#pasos'), barra = $('#barra'), ops = $('#opiniones'), pedir = $('#pedir');
  let pend = false;
  const alMover = () => { pend = false; const r = pasos.getBoundingClientRect(), v = Math.min(1, Math.max(0, (innerHeight * .92 - r.top) / (r.height * .95))); huella.style.setProperty('--v', quieto ? 1 : v); barra.classList.toggle('ya', ops.getBoundingClientRect().top < innerHeight * .5 && pedir.getBoundingClientRect().top > innerHeight * .75); $('#pista').classList.toggle('ya', !!R.tocada || (R.lista && R.parada !== 'inicio')); };
  addEventListener('scroll', () => { if (!pend) { pend = true; requestAnimationFrame(alMover); } }, { passive: true }); alMover();
  addEventListener('pointerup', () => { if (R.tocada) $('#pista').classList.add('ya'); });

  /* ---------- la foto de tu coche, junto al formulario ---------- */
  const fotoEl = $('#mi-coche'); let deFoto = '', haciendo = false;
  const retrata = async () => { const c = [R.coche, R.color, R.a, R.p, R.r].join(); if (haciendo || !R.lista || c === deFoto || pedir.getBoundingClientRect().top > innerHeight * 2.5 || $('#escena').getBoundingClientRect().bottom > 0) return; haciendo = true; const b = await R.foto(); if (b) { if (fotoEl.src) URL.revokeObjectURL(fotoEl.src); fotoEl.src = URL.createObjectURL(b); fotoEl.hidden = false; deFoto = c; } haciendo = false; };
  // solo con la página quieta: hacer la foto mientras se baja daría un tirón
  let tFoto, ultimo = 0; addEventListener('scroll', () => { ultimo = Date.now(); clearTimeout(tFoto); tFoto = setTimeout(retrata, 260); }, { passive: true }); setInterval(() => { if (Date.now() - ultimo > 400) retrata(); }, 1500);

  /* ---------- pedir ---------- */
  const f = $('#form'), msg = $('.frase__msg'), t0 = Date.now();
  const segun = () => $$('[data-si]', f).forEach(e => { e.hidden = !e.dataset.si.split(' ').includes(f.motivo.value); });
  f.motivo.addEventListener('change', segun); segun();
  $$('.js-pedir').forEach(a => a.addEventListener('click', () => { if (a.dataset.motivo) { f.motivo.value = a.dataset.motivo; segun(); } }));
  campoMedida.addEventListener('change', () => { const x = campoMedida.value.match(/(\d{3})\D+(\d{2})\D+(\d{2})/); if (!x) return; const [a, p, r] = x.slice(1).map(Number); if (PARTES.ancho.v.includes(a) && PARTES.perfil.v.includes(p) && PARTES.llanta.v.includes(r)) { R.a = a; R.p = p; R.r = r; pinta(); } });
  const FALTA = { nombre: 'Escriba su nombre.', telefono: 'Escriba un teléfono de 9 cifras.', privacidad: 'Marque la casilla de privacidad.' };
  const mira = el => { const ok = el.checkValidity(); (el.type === 'checkbox' ? el.closest('.check') : el).classList.toggle('mal', !ok); el.setAttribute('aria-invalid', !ok); return ok; };
  f.addEventListener('input', e => { if (e.target.getAttribute('aria-invalid') === 'true') mira(e.target); });
  f.addEventListener('submit', e => {
    e.preventDefault(); msg.textContent = '';
    if (f.web.value || Date.now() - t0 < 3000) { msg.textContent = 'Espere un segundo y vuelva a pulsar.'; return; }
    const mal = ['nombre', 'telefono', 'privacidad'].map(n => f[n]).filter(el => !mira(el));
    if (mal.length) { msg.textContent = mal.map(el => FALTA[el.name]).join(' '); mal[0].focus(); return; }
    const m = f.motivo, cual = m.options[m.selectedIndex].text, r = m.value === 'ruedas', n = m.value === 'nose';
    const texto = `Hola, soy ${f.nombre.value.trim()}.\nNecesito ${cual}` + (r ? `: ${f.ruedas.value} de medida ${f.medida.value.trim()}` : n ? `: ${f.ruedas.value}` : '') + '.' + (f.coche.value.trim() ? `\nTengo un ${f.coche.value.trim()}.` : '') + `\nMi teléfono es el ${f.telefono.value.trim()}.` + (medido && (r || n) ? `\nA las que llevo les quedan unos ${es(R.mm)} mm de dibujo.` : '') + (f.mensaje.value.trim() ? `\n\n${f.mensaje.value.trim()}` : '');
    if (!CONFIG.whatsapp) { msg.textContent = `Llámenos al ${CONFIG.telefono} y le atendemos.`; return; }
    window.open(`https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(texto)}`, '_blank', 'noopener');
    msg.textContent = 'Se abre WhatsApp con el mensaje escrito. Solo falta darle a enviar.';
  });

  /* ---------- cookies: nada se carga sin permiso ---------- */
  const ck = $('#cookies'), lee = () => { try { return JSON.parse(localStorage.getItem(CONFIG.clave)); } catch { return null; } };
  const mapa = () => { const b = $('#mapa'); if (!b || $('iframe', b)) return; b.classList.add('con'); b.innerHTML = `<iframe title="Mapa: ${CONFIG.mapa}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://www.google.com/maps?q=${encodeURIComponent(CONFIG.mapa)}&output=embed"></iframe>`; };
  const aplica = c => { if (c?.externos) mapa(); if (c?.analitica && CONFIG.ga4 && !window.gtag) { const s = document.createElement('script'); s.async = true; s.src = `https://www.googletagmanager.com/gtag/js?id=${CONFIG.ga4}`; document.head.append(s); window.dataLayer = []; window.gtag = function () { dataLayer.push(arguments); }; gtag('js', new Date()); gtag('config', CONFIG.ga4); } };
  const guarda = c => { try { localStorage.setItem(CONFIG.clave, JSON.stringify({ ...c, fecha: new Date().toISOString() })); } catch { } if (ck) ck.hidden = true; aplica(c); };
  // el botón se escucha ANTES de poner el mapa: al ponerlo, el botón desaparece
  $('#cargar-mapa')?.addEventListener('click', () => guarda({ ...(lee() || {}), externos: true }));
  const previo = lee(); if (previo) aplica(previo); else if (CONFIG.ga4 && ck) ck.hidden = false;
  let volver; $$('[data-cookies-open]').forEach(b => b.addEventListener('click', () => { if (!ck) return; const c = lee() || {}; $('#ck-externos').checked = !!c.externos; $('#ck-analitica').checked = !!c.analitica; ck.hidden = false; volver = b; $('button', ck).focus(); }));
  ck?.addEventListener('click', e => { const a = e.target.dataset.ck; if (!a) return; guarda(a === 'aceptar' ? { externos: true, analitica: true } : a === 'rechazar' ? { externos: false, analitica: false } : { externos: $('#ck-externos').checked, analitica: $('#ck-analitica').checked }); volver?.focus(); });
})();
