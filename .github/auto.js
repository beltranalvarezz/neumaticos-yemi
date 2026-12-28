(() => { if (/aceptado/.test(location.search)) localStorage.setItem('yemi-consent-v1', JSON.stringify({ externos: true, analitica: true }));
  const E = [], w = ms => new Promise(r => setTimeout(r, ms)), T = (p, f, ms) => Promise.race([p, w(ms)]);
  const apunta = s => T(fetch('/apunta', { method: 'POST', body: s }).catch(() => { }), 0, 3000), foto = n => T(fetch('/foto?n=' + n).catch(() => { }), 0, 12000);
  addEventListener('error', e => { const s = 'ERROR ' + e.message + ' ' + e.filename + ':' + e.lineno + ':' + e.colno; E.push(s); apunta(s); }); addEventListener('unhandledrejection', e => { const s = 'PROMESA ' + (e.reason && e.reason.stack || e.reason); E.push(s); apunta(s); });
  for (const k of ['error', 'warn']) { const o = console[k]; console[k] = (...a) => { apunta(k + ' ' + a.join(' ').slice(0, 600)); o.apply(console, a); }; }
  const $ = s => document.querySelector(s), t0 = performance.now(); let cuadros = 0; (function q() { cuadros++; requestAnimationFrame(q); })();
  const estado = async q => { const y = window.yemi || {}, c = $('#lienzo'), r = c.getBoundingClientRect(), g = y.dbg && y.dbg.rd.getContext(), v = y.v || {}, f = x => x === undefined ? x : +x.toFixed(2); await apunta(q.padEnd(10) + JSON.stringify({ t: Math.round(performance.now() - t0), raf: cuadros, lista: y.lista, paso: y.paso, fallo: y.fallo, coche: y.coche, color: y.color, parada: y.parada, az: f(v.az), w: f(v.w), saca: f(v.saca), alto: f(v.alto), pintados: y.pintados, dibujos: y.dbg && y.dbg.rd.info.render.frame, perdido: g && g.isContextLost(), gl: g && g.getError(), nitidez: y.dbg && y.dbg.nitidez(), lienzo: c.width + 'x' + c.height, caja: [r.top, r.width, r.height].map(Math.round), clases: document.documentElement.className, img: $('#escena img').src.split('/').pop(), y: Math.round(scrollY), oculta: document.hidden })); await foto(q); };
  addEventListener('load', async () => {
    await apunta(navigator.userAgent + ' ' + innerWidth + 'x' + innerHeight + ' dpr ' + devicePixelRatio);
    for (let i = 0; i < 30 && !(window.yemi && yemi.lista); i++) await w(1000); await w(2500); await estado('cargada');
    const ir = s => $(s).scrollIntoView({ behavior: 'instant' });
    ir('#medida'); await w(1500); $('[data-coche=suv]').click(); await w(3500); await estado('suv'); document.querySelectorAll('[data-color]')[4].click(); await w(1800); await estado('rojo'); $('.num__b').click(); await w(1500); await estado('ancho');
    document.documentElement.style.scrollBehavior = 'auto'; const fin = $('#servicios').offsetTop - 100; let a = cuadros, t = performance.now(); await new Promise(s => (function q() { const p = (performance.now() - t) / 5000; scrollTo(0, p * fin); p < 1 ? requestAnimationFrame(q) : s(); })()); await apunta('bajando: ' + Math.round((cuadros - a) / 5) + ' img/s');
    ir('#desgaste'); await w(2200); await estado('desgaste'); ir('#averias'); await w(1500); $('[data-av=otra]').click(); await w(3000); await estado('elevador'); scrollTo(0, 0); await w(2200); await estado('arriba'); await apunta('FIN');
  });
})();
