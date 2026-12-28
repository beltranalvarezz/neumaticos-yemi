// Abre la web en el Safari del iPhone simulado, toca y baja, y guarda lo que se ve de verdad en la pantalla
import { execFileSync } from 'node:child_process'; import { writeFileSync, mkdirSync } from 'node:fs';
const U = process.argv[2], N = process.argv[3], D = 'salida'; mkdirSync(D, { recursive: true }); const w = ms => new Promise(r => setTimeout(r, ms)), lineas = [];
const di = (...x) => { const s = x.map(y => typeof y === 'string' ? y : JSON.stringify(y)).join(' '); console.log(s); lineas.push(s); writeFileSync(`${D}/${N}.txt`, lineas.join('\n')); };
const wd = async (m, p, b) => { const r = await fetch('http://127.0.0.1:4444' + p, { method: m, headers: { 'content-type': 'application/json' }, body: b ? JSON.stringify(b) : undefined }), j = await r.json(); if (j.value && j.value.error) throw new Error(j.value.error + ': ' + j.value.message); return j.value; };
const s = await wd('POST', '/session', { capabilities: { alwaysMatch: { browserName: 'safari', platformName: 'iOS', 'safari:useSimulator': true } } }); di('sesión', s.capabilities); const P = '/session/' + s.sessionId;
const js = (t, ...a) => wd('POST', P + '/execute/sync', { script: t, args: a });
let n = 0; const foto = q => { try { execFileSync('xcrun', ['simctl', 'io', 'booted', 'screenshot', '--type=jpeg', `${D}/${N}-${n++}-${q}.jpg`], { timeout: 60000, stdio: 'ignore' }); } catch (e) { di('sin foto', e.message); } };
const estado = q => js(`const y=window.yemi||{},c=document.querySelector('#lienzo'),r=c.getBoundingClientRect(),g=y.dbg&&y.dbg.rd.getContext();return {lista:y.lista,paso:y.paso,fallo:y.fallo,coche:y.coche,color:y.color,parada:y.parada,az:y.v&&+y.v.az.toFixed(3),w:y.v&&+y.v.w.toFixed(1),saca:y.v&&+y.v.saca.toFixed(2),cuadros:y.dbg&&y.dbg.rd.info.render.frame,perdido:g&&g.isContextLost(),errGL:g&&g.getError(),nitidez:y.dbg&&y.dbg.nitidez(),pintados:y.pintados,modo:y.modo,lienzo:c.width+'x'+c.height,caja:[r.top,r.width,r.height].map(Math.round),op:getComputedStyle(c).opacity,clases:document.documentElement.className,img:document.querySelector('#escena img').src.split('/').pop(),y:Math.round(scrollY),oculta:document.hidden,errores:window.__e}`).then(x => di(q.padEnd(12), x), e => di(q, 'ERROR', e.message));
const pulsa = sel => js(`const e=document.querySelector(arguments[0]);e.scrollIntoView({block:'nearest',behavior:'instant'});e.click()`, sel);
const arrastra = async (y0, y1, x0 = 200, x1 = 200) => wd('POST', P + '/actions', { actions: [{ type: 'pointer', id: 'dedo', parameters: { pointerType: 'touch' }, actions: [{ type: 'pointerMove', duration: 0, x: x0, y: y0 }, { type: 'pointerDown', button: 0 }, { type: 'pointerMove', duration: 500, x: x1, y: y1 }, { type: 'pointerUp', button: 0 }] }] }).catch(e => di('dedo', e.message));
try {
  await wd('POST', P + '/url', { url: U }); await js(`window.__e=[];addEventListener('error',e=>__e.push(e.message+' '+e.filename+':'+e.lineno+':'+e.colno));addEventListener('unhandledrejection',e=>__e.push('promesa '+(e.reason&&e.reason.stack||e.reason)))`);
  for (let i = 0; i < 12; i++) { await w(2500); if (await js('return !!(window.yemi&&yemi.lista)')) break; } await w(1500); await estado('cargada'); foto('cargada');
  await js(`document.querySelector('#medida').scrollIntoView({behavior:'instant'})`); await w(1500);
  await pulsa('[data-coche=suv]'); await w(3000); await estado('suv'); foto('suv');
  await js(`document.querySelectorAll('[data-color]')[4].click()`); await w(2000); await estado('rojo'); foto('rojo');
  await js(`document.querySelector('.num__b').click()`); await w(1500); await estado('ancho'); foto('ancho');
  for (let i = 0; i < 5; i++) { await arrastra(640, 330); await w(1400); await estado('dedo' + i); foto('dedo' + i); }
  await js(`document.querySelector('#averias').scrollIntoView({behavior:'instant'})`); await w(1500); await js(`document.querySelector('[data-av=otra]').click()`); await w(3000); await estado('elevador'); foto('elevador');
  await js(`scrollTo({top:0,behavior:'instant'})`); await w(1800); await arrastra(300, 300, 100, 320); await w(150); await estado('girado'); foto('girado');
  di('fps', await wd('POST', P + '/execute/async', { script: `const f=arguments[0];document.documentElement.style.scrollBehavior='auto';let n=0,t0=performance.now();(function q(){n++;const p=(performance.now()-t0)/4000;scrollTo(0,p*1500);p<1?requestAnimationFrame(q):f(Math.round(n/4))})()`, args: [] })); await estado('final');
} catch (e) { di('ROTO', e.message); foto('roto'); }
await wd('DELETE', P).catch(() => { });
