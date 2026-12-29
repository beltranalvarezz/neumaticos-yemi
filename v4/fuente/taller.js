/* Neumáticos Yemi, versión sobria: el taller al anochecer. Un coche delante de la fachada, con sus ruedas de verdad.
 * El taller y las ruedas se dibujan con código; los coches son modelos libres (coche.js). Medidas en decímetros.
 * Lee el estado de window.yemi (lo cambia web.js). Tras editarlo hay que volver a generar assets/js/taller.js (README). */
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, BufferGeometry, MeshStandardMaterial, MeshBasicMaterial, AdditiveBlending, DirectionalLight, HemisphereLight,
  CanvasTexture, PMREMGenerator, Color, Vector2, Vector3, SplineCurve, Matrix4, CylinderGeometry, BoxGeometry, PlaneGeometry, SphereGeometry, TorusGeometry, LinearToneMapping, SRGBColorSpace,
  BackSide, DoubleSide, RepeatWrapping, Euler, Quaternion,
} from 'three';
import { PI, TAU, HONDO, MM, REF, mezcla, suave, anillo, banda, rotula, lienzo as tLetra, montaLlanta, montaDisco, funde } from './rueda.js';
import { traeCoche } from './coche.js';
import { Horno, mHorno, M4, luzDe } from './horno.js';
import { Pelicula, PASOS } from './pelicula.js';

const AMA = new Color('#F0402B'), CALIDA = new Color('#FFC98A'), ACERO = '#23272C', TINTA = '#14171A'; // AMA: el único color de señal, rojo de luz de freno · CALIDA: la luz del rótulo, para señalar una parte de la rueda
const TEST0 = new Color('#7a2016'), GOMA0 = new Color('#232324'), GOMA1 = new Color('#4b4b4b'), HONDO0 = new Color('#070707'), HONDO1 = new Color('#3f3f3f');
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
const V = (x, y, z) => new Vector3(x, y, z);
const respira = () => new Promise(r => setTimeout(r)); // deja sitio a la página entre un trabajo y otro
// espera a que la gráfica termine de prepararse, pero nunca más de la cuenta: hay móviles que no avisan
const espera = (p, ms = 1500) => Promise.race([Promise.resolve(p).catch(() => { }), new Promise(r => setTimeout(r, ms))]);
let intentos = 0;
// parte del camino entre dos paradas en la que se mueve la cámara. Más MUEVE = la escena avanza más despacio al bajar
const MUEVE = .8, QUIETO = (1 - MUEVE) / 2;

// facil: segundo intento, con lo mínimo, para móviles que no pueden con el primero
export async function arranca(facil = false) {
  const est = window.yemi, cv = document.getElementById('lienzo'), turno = est.turno = (est.turno || 0) + 1; est.paso = 'letras';
  const sigue = () => { if (turno !== est.turno) throw new Error('sustituido'); }; // si ya hay otro intento en marcha, este se retira
  await Promise.race([Promise.all(['300 100px Unbounded', '400 100px Unbounded', '500 100px Unbounded', '500 100px Figtree', '800 100px Figtree'].map(f => document.fonts.load(f, 'YEMI205').catch(() => { }))), new Promise(r => setTimeout(r, 2500))]);
  const angosto = matchMedia('(max-width: 899px)'); let movil = angosto.matches;
  // sin tarjeta gráfica (o con el navegador sin usarla) dibuja el procesador: se nota en el nombre y se le pide menos
  const flojo = facil || (() => { if (matchMedia('(pointer: coarse)').matches && /iPhone|iPad|Android/i.test(navigator.userAgent)) return false; const g = document.createElement('canvas').getContext('webgl'); if (!g) throw new Error('sin 3D'); const x = g.getExtension('WEBGL_debug_renderer_info'), n = x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : ''; g.getExtension('WEBGL_lose_context')?.loseContext(); return /basic render|swiftshader|llvmpipe|software/i.test(n); })();
  sigue(); est.paso = 'gráfica'; const rd = new WebGLRenderer({ canvas: cv, antialias: !flojo, powerPreference: facil ? 'default' : 'high-performance' }); est.paso = 'luces';
  rd.toneMapping = LinearToneMapping; rd.toneMappingExposure = .98; rd.outputColorSpace = SRGBColorSpace;
  /* nitidez: siempre la misma, parado o en marcha, para que el coche y las ruedas no se emborronen al bajar.
   * Si el equipo no llega de ninguna manera, baja una vez y se queda ahí; nunca hasta verse borroso */
  let factor = 1, puesta = 0; const llena = () => flojo ? 1 : Math.min(Math.max(devicePixelRatio || 1, 1), movil ? 2 : 1.75), minima = () => Math.min(llena(), movil ? 1.6 : 1), tope = () => Math.max(minima(), llena() * factor);
  // cambia el tamaño del lienzo solo si hace falta: cambiarlo lo deja en blanco, y hay que dibujar justo después
  const ajusta = d => { const w = Math.floor(vw * d), h = Math.floor(vh * d); if (cv.width === w && cv.height === h) return; puesta = d; rd.setPixelRatio(d); rd.setSize(vw, vh, false); };
  // si el móvil corta el 3D (al cambiar de aplicación, por ejemplo), queda la imagen y se vuelve a montar
  let vivo = true;
  cv.addEventListener('webglcontextlost', () => { vivo = false; est.lista = false; document.documentElement.classList.remove('con-3d'); if (intentos++ > 2) { document.getElementById('escena').dataset.paso = 'cortado'; return; } const otra = () => { if (document.hidden) return; document.removeEventListener('visibilitychange', otra); const n = cv.cloneNode(); cv.replaceWith(n); arranca(intentos > 1).catch(() => { }); }; document.hidden ? document.addEventListener('visibilitychange', otra) : setTimeout(otra, 400); });

  const esc = new Scene(); esc.background = new Color('#1B2027');
  const cam = new PerspectiveCamera(24, 1, 2, 600);
  { // luces que se reflejan en la chapa: tubos de taller y cielo claro
    const e = new Scene(); e.add(new Mesh(new BoxGeometry(40, 40, 40), new MeshBasicMaterial({ color: '#2b3038', side: BackSide })));
    const luz = (x, y, z, w, h, d, k) => { const m = new Mesh(new BoxGeometry(w, h, d), new MeshBasicMaterial({ color: new Color(k, k, k * 1.02) })); m.position.set(x, y, z); e.add(m); };
    luz(0, 19, 6, 30, .4, 5, 5); luz(0, 19, -8, 30, .4, 3, 3); luz(-19, 6, 6, .4, 10, 12, 2.2); luz(19, 5, 4, .4, 9, 8, 2.6); luz(0, 7, 19, 26, 3, .4, 1.5);
    const s = new Mesh(new BoxGeometry(40, .4, 40), new MeshBasicMaterial({ color: '#1b1e23' })); s.position.y = -14; e.add(s);
    const pm = new PMREMGenerator(rd); esc.environment = pm.fromScene(e, .015).texture; pm.dispose();
  }
  await respira();
  // reflejo propio de la chapa y los cristales: cielo, línea de horizonte y suelo oscuro, como en la calle
  const calle = (() => {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 512);
    for (const [k, col] of [[0, '#20252d'], [.25, '#2f3742'], [.42, '#56616f'], [.475, '#aeb9c5'], [.494, '#eef2f5'], [.505, '#2b3037'], [.56, '#14171b'], [1, '#22262b']]) g.addColorStop(k, col);
    x.fillStyle = g; x.fillRect(0, 0, 1024, 512); x.fillStyle = '#1b2027'; for (const [a, w, h] of [[30, 90, 34], [140, 60, 52], [330, 120, 26], [520, 70, 46], [640, 130, 30], [860, 100, 42]]) x.fillRect(a, 254 - h, w, h);
    const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; const e = new Scene(), b = new Mesh(new SphereGeometry(50, 48, 32), new MeshBasicMaterial({ map: t, side: BackSide })); e.add(b);
    const luz = (px, py, pz, w, h, k) => { const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(k, k, k), side: DoubleSide })); m.position.set(px, py, pz); m.lookAt(0, 0, 0); e.add(m); };
    luz(0, 34, 26, 74, 4, 9); luz(0, 40, -8, 70, 7, 5); luz(38, 14, 18, 7, 16, 4); luz(-38, 12, 14, 7, 14, 3); luz(0, 9, -40, 26, 12, 2.4);
    const pm = new PMREMGenerator(rd), r = pm.fromScene(e, .008).texture; pm.dispose(); return r;
  })();
  await respira();
  esc.add(new HemisphereLight('#dfe8f5', '#4d5158', .62));
  const sol = new DirectionalLight('#fff7ee', 1.9); sol.position.set(26, 62, 52); esc.add(sol, sol.target);

  /* ---------- texturas y materiales ---------- */
  const pinta = (w, h, f, an = 8) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = an; return t; };
  const mate = (color, o = {}) => new MeshStandardMaterial({ color, roughness: .85, envMapIntensity: .55, ...o });
  const mats = {
    plastico: mate('#17181b', { roughness: .55, envMapIntensity: .8 }), borde: mate('#0c0d0f', { roughness: .7 }), hueco: new MeshStandardMaterial({ color: '#0a0a0b', roughness: 1, envMapIntensity: .1, side: DoubleSide }),
    negro: mate('#101113'),
  };
  const matricula = new MeshStandardMaterial({ map: pinta(512, 116, (x, w, h) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.fillStyle = '#1d4ea3'; x.fillRect(0, 0, 50, h); x.strokeStyle = '#222'; x.lineWidth = 5; x.strokeRect(3, 3, w - 6, h - 6); x.fillStyle = '#16181c'; x.font = '800 92px Figtree'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('Y E M I', 280, 62); }), roughness: .5 });

  /* ---------- la fachada, con los colores de la de verdad ---------- */
  // No se mueve: su luz va ya calculada en los vértices (horno.js) y se dibuja de una vez.
  const fachada = new Group(), H0 = new Horno(), HR = new Horno(), HI = new Horno(); esc.add(fachada); // HI: lo de dentro, que se enciende aparte
  const Z = -19, AN = 41, AL = 25, PARED = '#85888c', INT = '#e9e6e0'; // AN × AL: hueco de la puerta
  const caja = (w, h, d, x, y, z, color, op, H = H0) => H.mete(new BoxGeometry(w, h, d), M4(x, y, z), color, op);
  const mAma = mate('#c3c7cb', { roughness: .5, metalness: .4 }), mZoc = mate('#4a4f56'), nave = { sol: .35, nave: 1 }, fondo = { sol: .5, nave: .82 };
  // muro de placas de hormigón, con sus juntas
  caja(130, 90, 6, -AN / 2 - 65, 45, Z - 3, PARED); caja(130, 90, 6, AN / 2 + 65, 45, Z - 3, PARED); caja(AN, 66, 6, 0, AL + 33, Z - 3, PARED);
  for (const l of [-1, 1]) { for (const y of [12.6, 25.2, 41, 57]) caja(130, .14, .06, l * (AN / 2 + 65), y, Z + .03, '#3a3c3f'); for (let k = 0; k < 5; k++) caja(.14, 90, .06, l * (AN / 2 + 21 + k * 24), 45, Z + .03, '#3a3c3f'); caja(130, 1.1, .5, l * (AN / 2 + 65), .4, Z + .2, TINTA); }
  caja(AN, .14, .06, 0, 41, Z + .03, '#3a3c3f'); caja(AN, .14, .06, 0, 57, Z + .03, '#3a3c3f');
  // interior: las lámparas están encendidas
  caja(AN + 24, .4, 43, 0, -.1, Z - 23, '#8c8d8d', nave, HI); caja(AN + 24, 36, .6, 0, 18, Z - 40, INT, fondo, HI);
  caja(.6, 34, 40, -AN / 2 - 7, 17, Z - 24, INT, fondo, HI); caja(.6, 34, 40, AN / 2 + 7, 17, Z - 24, INT, fondo, HI); caja(AN + 24, .6, 36, 0, 31, Z - 23, '#c9c7c2', fondo, HI);
  for (const x of [-12, 0, 12]) caja(.9, .4, 27, x, 28.5, Z - 23, '#ffffff', { env: 3, nave: 2 }, HI);
  { // estanterías llenas de ruedas
    const geo = new TorusGeometry(2.35, .92, 7, 17), op = { sol: .7, env: .9, brillo: .06, nave: .62 }, uno = V(1, 1, 1), pon = (x, y, z, a, b, c) => HI.mete(geo, new Matrix4().compose(V(x, y, z), new Quaternion().setFromEuler(new Euler(a, b, c)), uno), '#1c1d1f', op);
    for (let f = 0; f < 3; f++) { for (let k = 0; k < 17; k++) pon(-25 + k * 3.1, 5.2 + f * 7.4, Z - 36.5, 0, PI / 2 - .32, 0); caja(54, .3, 3, 0, 1.9 + f * 7.4, Z - 36.5, '#4a4d51', fondo, HI); }
  }
  // marco de acero, persiana recogida, acera
  caja(1.3, AL + 1.3, 2, -AN / 2 - .65, (AL + 1.3) / 2, Z + .5, ACERO); caja(1.3, AL + 1.3, 2, AN / 2 + .65, (AL + 1.3) / 2, Z + .5, ACERO); caja(AN, 1.3, 2, 0, AL + .65, Z + .5, ACERO, { sol: .55 });
  caja(AN, 1.4, 2, 0, AL - .5, Z - 1.4, '#17191c', { sol: 0 });
  caja(300, .8, 9, 0, -.42, Z + 5, '#a4a7ab'); caja(300, .9, .5, 0, -.4, Z + 9.7, '#7d8085');
  // apliques: la luz que echan va en una textura, más abajo
  const LAMP = AN / 2 + 9.6; for (const l of [-1, 1]) caja(1, 3, 1.1, l * LAMP, 21, Z + .7, TINTA);
  // calzada y raya de la plaza
  const plano = (w, d, x, y, z, color, op, H) => H.mete(new PlaneGeometry(w, d), new Matrix4().makeRotationX(-PI / 2).setPosition(x, y, z), color, op);
  plano(60, .34, 0, -.77, 13.5, '#e6e8ea', {}, HR); plano(.34, 24, -29.6, -.77, 2, '#e6e8ea', {}, HR); plano(.34, 24, 29.6, -.77, 2, '#e6e8ea', {}, HR);
  const HS = new Horno(); plano(420, 260, 0, -.8, 80, '#6d7177', { env: .35 }, HS);
  const fijo = (H, orden, m = mHorno, padre = fachada) => { const q = new Mesh(H.saca(), m); q.renderOrder = orden; q.frustumCulled = false; q.matrixAutoUpdate = false; padre.add(q); return q; };
  fijo(H0, 1); const mNave = mHorno.clone(); fijo(HI, 1, mNave); fijo(HS, 1, mHorno, esc); { const m = mHorno.clone(); m.polygonOffset = true; m.polygonOffsetFactor = -2; fijo(HR, 2, m); } // se dibujan después del coche: lo que tapa ya no se pinta
  // luz que se derrama: la del taller sobre el suelo y la de los apliques por el muro. Son dos dibujos que se suman a lo de debajo
  const suma = (w, h, map, color) => { const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ map, color, transparent: true, depthWrite: false, blending: AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -3 })); m.renderOrder = 2; fachada.add(m); return m; };
  const charco = pinta(256, 256, (x, w, h) => { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.filter = 'blur(20px)'; const g = x.createLinearGradient(0, 20, 0, 240); g.addColorStop(0, '#fff'); g.addColorStop(.35, '#8a8a8a'); g.addColorStop(1, '#000'); x.fillStyle = g; x.beginPath(); x.moveTo(74, 34); x.lineTo(182, 34); x.lineTo(226, 236); x.lineTo(30, 236); x.fill(); });
  const luzSuelo = suma(98, 62, charco, new Color(.50, .43, .33)); luzSuelo.rotation.x = -PI / 2; luzSuelo.position.set(0, -.74, Z + 23);
  const haz = pinta(256, 512, (x, w, h) => { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'lighter'; for (const s of [-1, 1]) { const g = x.createRadialGradient(128, 256 + s * 14, 2, 128, 256 + s * 74, 176); g.addColorStop(0, '#ffffff'); g.addColorStop(.18, '#8d8d8d'); g.addColorStop(.5, '#2c2c2c'); g.addColorStop(1, '#000'); x.fillStyle = g; x.beginPath(); x.moveTo(120, 256 + s * 12); x.lineTo(136, 256 + s * 12); x.lineTo(250, 256 + s * 256); x.lineTo(6, 256 + s * 256); x.fill(); } const d = x.getImageData(0, 0, w, h); x.globalCompositeOperation = 'source-over'; const c2 = document.createElement('canvas'); c2.width = w; c2.height = h; c2.getContext('2d').putImageData(d, 0, 0); x.filter = 'blur(9px)'; x.drawImage(c2, 0, 0); });
  const haces = [-1, 1].map(l => { const m = suma(23, 44, haz, new Color(.62, .54, .42)); m.position.set(l * LAMP, 21, Z + .16); return m; });
  await respira();
  // rótulo y panel de servicios: cambian de sitio entre móvil y ordenador
  const cartel = (w, h, t, luz) => { const c = luzDe(new Color('#fff'), V(0, 0, 1)); const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ map: t, color: new Color(...c.map(x => x + luz)) })); m.renderOrder = 1; return m; };
  const panel = cartel(8, 11.8, pinta(512, 756, (x, w, h) => { x.fillStyle = '#1c1f23'; x.fillRect(0, 0, w, h); x.fillStyle = '#e9eaeb'; x.font = '500 47px Figtree'; ['Neumáticos', 'Frenos', 'Alineación', 'Aceite', 'Amortiguadores', 'Baterías'].forEach((t, i) => x.fillText(t, 48, 104 + i * 112, 416)); }), .1); fachada.add(panel);
  // letras sueltas sobre el muro, con la luz por detrás
  const rotulos = {}; const rotulo = () => {
    const k = movil ? 'm' : 'e', RA = movil ? 45 : 54;
    if (!rotulos[k]) {
      const m = rotulos[k] = new Mesh(new PlaneGeometry(RA, RA / 6), new MeshBasicMaterial({ map: pinta(1536, 256, (x, w) => { x.textBaseline = 'middle'; x.textAlign = 'center'; x.font = '400 100px Unbounded'; const t = 'Neumáticos Yemi', a = x.measureText(t).width, q = 1290 / a; x.translate(w / 2, 128); x.scale(q, q); x.shadowColor = 'rgba(255,214,160,.95)'; x.fillStyle = '#fff'; for (const b of [70, 34, 14]) { x.shadowBlur = b; x.fillText(t, 0, 0); } x.shadowBlur = 0; x.fillStyle = '#fffaf2'; x.fillText(t, 0, 0); }), transparent: true, depthWrite: false, toneMapped: false })); m.position.set(0, AL + 8, Z + .5); m.renderOrder = 3; fachada.add(m);
    }
    for (const n in rotulos) rotulos[n].visible = n === k; panel.position.set(-(AN / 2 + 9.6), 10.6, Z + .5);
  }; rotulo();
  /* las luces: e va de 0 (cerrado, de noche) a 1 (todo encendido). Primero la nave, luego los apliques y al final el rótulo */
  let enc = 1; const tramo = (e, a, b) => suave((e - a) / (b - a));
  const alumbra = e => {
    enc = e; const dentro = tramo(e, .22, .34) * (e > .37 && e < .42 ? .25 : 1), ap = tramo(e, .5, .68), ro = tramo(e, .66, 1), ex = mezcla(.26, .98, tramo(e, .22, .8)), k = .98 / ex; rd.toneMappingExposure = ex;
    mNave.color.setScalar(mezcla(.05, 1, dentro) * k); luzSuelo.material.color.setRGB(.50, .43, .33).multiplyScalar(dentro * k); for (const h of haces) h.material.color.setRGB(.62, .54, .42).multiplyScalar(ap * k); for (const n in rotulos) rotulos[n].material.opacity = mezcla(.06, 1, ro);
  };
  const carril = (() => { const t = pinta(256, 8, x => { x.fillStyle = '#fff'; x.fillRect(0, 0, 140, 8); }); t.wrapS = RepeatWrapping; t.repeat.x = 14; const g = new Group(); for (const z of [-16, 16]) { const m = new Mesh(new PlaneGeometry(300, .9), new MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })); m.rotation.x = -PI / 2; m.position.set(0, -.74, z); m.renderOrder = 2; g.add(m); } const as = new Mesh(new PlaneGeometry(420, 300), new MeshBasicMaterial({ color: new Color(...luzDe(new Color('#6d7177'), V(0, 1, 0), { env: .35 })), transparent: true })); as.rotation.x = -PI / 2; as.position.y = -.76; g.add(as); g.userData = { t, as, l: g.children.slice(0, 2) }; esc.add(g); return g; })();

  /* ---------- goma: comparte la deformación de rueda pinchada ---------- */
  const U = { uWear: { value: 0 }, uFlat: { value: 0 }, uR: { value: REF }, uH: { value: 1.1 }, uSuelo: { value: -.8 }, uAx: { value: V(0, 0, 1) }, uMw: { value: .88 }, uLin: { value: 1 } };
  const nada = { value: 0 }, hb = { value: 0 }, hl = { value: 0 };
  const goma = (op, brillo, plana, rayas) => {
    const m = new MeshStandardMaterial({ roughness: .8, metalness: 0, envMapIntensity: .8, ...op });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U, { uHi: brillo, uA: { value: CALIDA }, uFlat: plana ? U.uFlat : nada, uWear: plana ? U.uWear : nada });
      s.vertexShader = 'attribute float aTop; uniform float uWear,uFlat,uR,uH,uSuelo; uniform vec3 uAx; varying float vZ,vTop;\n' + s.vertexShader
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n vZ = position.z; vTop = aTop; transformed.xy -= normalize(position.xy) * step(.5, aTop) * uWear;')
        .replace('#include <project_vertex>', `vec4 wp = modelMatrix * vec4(transformed, 1.);
          if (uFlat > .001) { float cerca = 1. - smoothstep(0., uH * 1.5, wp.y - uSuelo); float r = length(position.xy); float panza = smoothstep(uR - uH * 1.05, uR - uH * .55, r) * (1. - smoothstep(uR - uH * .3, uR, r) * .55);
            wp.xyz += uAx * sign(position.z) * uFlat * .75 * cerca * panza; wp.y = max(wp.y, uSuelo); }
          vec4 mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition;`);
      s.fragmentShader = 'uniform float uHi,uMw,uLin; uniform vec3 uA; varying float vZ,vTop;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        ${rayas ? 'float z = vZ / uMw, a = uLin * step(.97, vTop); diffuseColor.rgb = mix(diffuseColor.rgb, uA, a * step(abs(z + .40), .02)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.55,.58,.62), a * step(abs(z - .33), .02));' : ''}
        diffuseColor.rgb = mix(diffuseColor.rgb, uA, uHi * (1. - smoothstep(.2, .6, diffuseColor.r)));`);
    }; m.customProgramCacheKey = () => `goma${plana}${rayas}`;
    return m;
  };
  const texto = new CanvasTexture(tLetra); texto.colorSpace = SRGBColorSpace; texto.wrapS = RepeatWrapping; texto.anisotropy = flojo ? 1 : 4;
  const juego = plana => ({ taco: goma({ color: '#232324' }, hb, plana, true), fondo: goma({ color: '#0b0b0b', roughness: .95 }, nada, plana), lado: goma({ map: texto, roughness: .7 }, hl, plana), test: goma({ color: AMA, roughness: .6 }, nada, plana) });
  const J1 = juego(true), J0 = juego(false);
  const mLlanta = new MeshStandardMaterial({ color: '#d7dade', metalness: .9, roughness: .26, envMapIntensity: 1.15 }), mFondoLl = new MeshStandardMaterial({ color: '#6d7074', metalness: .8, roughness: .5, side: DoubleSide });
  const mAcero = new MeshStandardMaterial({ color: '#8b8d90', metalness: .9, roughness: .38 }), mDisco = new MeshStandardMaterial({ color: '#5d6063', metalness: .8, roughness: .5 }), mNegro = mats.plastico;

  /* rueda: eje > (disco, quita > desvio > giro > goma y llanta) */
  const vacio = () => new BufferGeometry();
  const G = { taco: vacio(), ligera: vacio(), fondo: vacio(), ladoA: vacio(), ladoB: vacio(), test: vacio() }, piezas = [];
  let llanta0 = new Group(), disco0 = new Group(); montaLlanta(llanta0, { mLlanta, mFondoLl, mNegro }); montaDisco(disco0, { mDisco, mFondoLl, mNegro, mAcero }); llanta0 = funde(llanta0); disco0 = funde(disco0); await respira();
  let testigos; const haceRueda = (J, buena) => {
    const eje = new Group(), dir = new Group(), centro = disco0.clone(), quita = new Group(), desvio = new Group(), giro = new Group(), llanta = llanta0.clone();
    eje.add(dir); dir.add(centro, quita); quita.add(desvio); desvio.add(giro); giro.add(llanta);
    for (const [n, m] of [[buena ? 'taco' : 'ligera', J.taco], ['fondo', J.fondo], ['ladoA', J.lado], ['ladoB', J.lado], ['test', J.test]]) { if (n === 'test' && !buena) continue; const q = new Mesh(G[n], m); if (n === 'test') testigos = q; q.frustumCulled = false; giro.add(q); piezas.push([q, n]); }
    return { eje, dir, centro, quita, desvio, giro, llanta, buena };
  };
  const ruedas = [haceRueda(J1, true), haceRueda(J0), haceRueda(J0), haceRueda(J0)]; // delantera derecha (la que se ve), trasera derecha, delantera izquierda, trasera izquierda
  const R1 = ruedas[0];
  const plomo = new Mesh(new BoxGeometry(.42, .15, .12), new MeshStandardMaterial({ color: AMA, roughness: .4 })); R1.llanta.add(plomo);
  const clavo = new Group(); { const v = new Mesh(new CylinderGeometry(.045, .045, .7, 12), mAcero); v.position.y = -.08; const h = new Mesh(new CylinderGeometry(.2, .2, .07, 24), new MeshStandardMaterial({ color: AMA, roughness: .35, metalness: .3 })); h.position.y = .27; clavo.add(v, h); R1.giro.add(clavo); }

  /* moneda de 1 euro metida en un surco, a la misma escala que el dibujo de la rueda (MM). El borde dorado mide unos 3 mm */
  const RM = 11.625 * MM, moneda = (() => {
    const cara = pinta(512, 512, x => { const c = 256; x.fillStyle = '#E0B458'; x.fillRect(0, 0, 512, 512); x.lineWidth = 7; x.strokeStyle = '#F4D58E'; x.beginPath(); x.arc(c, c, 249, 0, 7); x.stroke(); const ri = 256 * (1 - 3 / 11.625); x.fillStyle = '#D9DCDF'; x.beginPath(); x.arc(c, c, ri, 0, 7); x.fill(); x.lineWidth = 5; x.strokeStyle = '#7d6126'; x.stroke(); x.fillStyle = '#6E747A'; x.font = '500 250px Figtree'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('1', c - 34, c + 12); x.font = '500 130px Figtree'; x.fillText('€', c + 70, c + 44); });
    const o = { metalness: .2, roughness: .36, envMapIntensity: 1.1 }, canto = new MeshStandardMaterial({ color: '#E0B458', ...o }), tapa = new MeshStandardMaterial({ map: cara, ...o });
    const m = new Mesh(new CylinderGeometry(RM, RM, 2.33 * MM, 72), [canto, tapa, tapa]); m.rotation.set(PI / 2, -PI / 2, 0); const g = new Group(); g.add(m); R1.desvio.add(g); return g;
  })();

  /* ---------- coche ---------- */
  const coche = new Group(), carro = new Group(); esc.add(coche); coche.add(carro); // coche: sitio y rumbo · carro: carrocería, que se balancea
  for (const r of ruedas) coche.add(r.eje);
  const hechos = est.hay = {}; let actual = null, tipo = '';
  const sombra = new Mesh(new PlaneGeometry(58, 30), new MeshBasicMaterial({ map: pinta(256, 128, x => { x.filter = 'blur(11px)'; x.fillStyle = 'rgba(4,5,7,1)'; x.beginPath(); x.roundRect(40, 32, 176, 64, 24); x.fill(); }), transparent: true, depthWrite: false, opacity: .75, polygonOffset: true, polygonOffsetFactor: -4 })); sombra.rotation.x = -PI / 2; coche.add(sombra);
  const sombraR = new Mesh(new PlaneGeometry(7, 9), new MeshBasicMaterial({ map: sombra.material.map, transparent: true, depthWrite: false, opacity: 0, polygonOffset: true, polygonOffsetFactor: -4 })); sombraR.rotation.x = -PI / 2; coche.add(sombraR); // la de la rueda, cuando sale
  // elevador de tijera
  const lift = new Group(), tablas = new Group(), brazos = []; coche.add(lift); lift.add(tablas);
  for (const l of [-1, 1]) { const t = new Mesh(new BoxGeometry(18, .7, 4.2), mAma); t.position.set(-.4, 0, l * 4); tablas.add(t); for (const s of [-1, 1]) { const b = new Mesh(new BoxGeometry(1, .7, .7), mZoc); b.userData = { s, l }; lift.add(b); brazos.push(b); } }
  const base = new Mesh(new BoxGeometry(19, .4, 13), mate('#2c3036')); base.position.y = .2; lift.add(base);

  const COLOR = new Color(); let clave = '', ancho = est.a;
  const pedidos = {};
  const pide = id => pedidos[id] ||= traeCoche(id, matricula, calle, flojo).then(async c => { c.pintura.color.set(est.color); await espera(rd.compileAsync(c.grupo, cam, esc)); hechos[id] = c; }).catch(e => { est.fallo = 'coche ' + id + ': ' + e.message; delete pedidos[id]; });
  // sube el coche a la gráfica en un punto del lienzo, para que al elegirlo salga sin parón
  function calienta(id) { const c = hechos[id]; if (!c || c === actual || c.listo) return; c.listo = true; carro.add(c.grupo); c.grupo.traverse(o => { o.frustumCulled = false; }); rd.setScissorTest(true); rd.setScissor(0, 0, 1, 1); rd.render(esc, cam); rd.setScissorTest(false); carro.remove(c.grupo); c.grupo.traverse(o => { o.frustumCulled = true; }); pinta3D(); }
  // dibuja una vez, en un punto, todo lo que saldrá más adelante (elevador, clavo, plomo, carretera…): así no hay parones la primera vez que aparece
  function calientaTodo() { const era = []; esc.traverse(o => { era.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; }); rd.setScissorTest(true); rd.setScissor(0, 0, 1, 1); rd.render(esc, cam); rd.setScissorTest(false); for (const [o, a, b] of era) { o.visible = a; o.frustumCulled = b; } }
  function ponCoche(id) { if (actual) carro.remove(actual.grupo); actual = hechos[id]; carro.add(actual.grupo); tipo = id; }
  const guardadas = new Map(); // las últimas medidas, para no repetir trabajo
  function construye(a, p, r) {
    const W = a / 100, H = W * p / 100, rr = r * .127, R = rr + H, mw = W * .43, id = `${a}/${p} R${r}`; let g = guardadas.get(id);
    if (!g) {
      const b = banda(R, mw), Ro = b.corona(mw) - .035, h = Ro - rr, w = W / 2;
      const pf = new SplineCurve([[Ro, mw * .995], [Ro - .1 * h, mezcla(mw, w, .55)], [Ro - .26 * h, w * .975], [Ro - .5 * h, w], [Ro - .76 * h, w * .965], [Ro - .93 * h, w * .875], [rr, w * .8]].map(q => new Vector2(...q)));
      const pts = pf.getPoints(12).map(v => [v.x, v.y]);
      g = { taco: b.tacos, ligera: b.ligera, fondo: b.fondo, test: b.testigos, ladoA: anillo(pts, 96, 1), ladoB: anillo(pts.map(([x, z]) => [x, -z]), 64, -1, true), rm: Ro - h * .5, largo: pf.getLength() };
      if (guardadas.size > 7) { const [k, v] = guardadas.entries().next().value; guardadas.delete(k); for (const n in G) v[n].dispose(); }
    }
    guardadas.delete(id); guardadas.set(id, g); for (const [q, k] of piezas) q.geometry = g[k];
    rotula(id, g.rm, g.largo, flojo || movil ? 2048 : 3072); if (texto.image.width !== texto.userData.w) { texto.dispose(); texto.userData.w = texto.image.width; } texto.needsUpdate = true;
    const w = W / 2, k = rr / 2.03; for (const q of ruedas) { q.llanta.scale.set(k, k, w / 1.025); q.centro.scale.set(k * .97, k * .97, 1); }
    U.uR.value = R; U.uH.value = H; U.uMw.value = mw;
    const an = 1.78; clavo.position.set((R + .02) * Math.sin(an), (R + .02) * Math.cos(an), mw * .27); clavo.rotation.z = -an; clavo.userData = { an, R };
  }

  /* ---------- cámara: una postura por parada ----------
   * t: adónde mira · az: 0 de lado, positivo hacia el morro · el: altura · w,h: decímetros que deben caber */
  const E = () => actual.C, XR = () => E().ejeD, dz = () => E().via;
  let retrato = false; // true mientras se hace la foto para el formulario
  const POSE = {
    inicio: () => ({ t: V(movil ? .5 : 0, movil ? 15.6 : 15.5, -4), az: movil ? .33 : .36, el: .085, w: movil ? 50 : 62, h: movil ? 50 : 42 }),
    coche: () => est.foco === 'ancho' ? { t: V(XR() + .5, 3.4, dz()), az: 1.02, el: .1, w: 13, h: 11 } : est.foco ? { t: V(XR(), 3.2, dz()), az: .12, el: .05, w: 12.5, h: 10.5 } : { t: V(0, retrato ? 8.6 : movil ? 13.2 : 7.4, 0), az: .2, el: .07, w: 49, h: 22 },
    desgaste: () => est.moneda ? { t: V(XR() + .3, U.uR.value * .7623 - .47, dz() + 13 + U.uR.value), az: .98, el: .1, w: 1.35, h: .95 } : { t: V(XR(), 2.9, dz() + 13), az: .16, el: .2, w: 6.4, h: 5 },
    averias: () => ({
      pinchazo: { t: V(XR() - 3, 5.2, 4), az: .62, el: .09, w: 25, h: 18 }, vibra: { t: V(XR() - 4, 7.5, 4), az: .55, el: .07, w: 30, h: 22 },
      lado: { t: V(0, 0, 0), az: 0, el: 1.2, w: 52, h: 46 }, otra: { t: V(0, 13, 0), az: .4, el: .02, w: 52, h: 33 },
    }[est.av]),
  };
  const huecos = [...document.querySelectorAll('[data-parada]')].map(el => ({ el, id: el.dataset.parada }));
  const marco = document.getElementById('escena'); let vw = 1, vh = 1, libre = { x: 0, w: 1 };
  let sucio = true; // hay que volver a dibujar
  const mide = () => {
    if (movil !== angosto.matches) { movil = angosto.matches; rotulo(); }
    const r = marco.getBoundingClientRect(), alto = parseFloat(getComputedStyle(marco).top) || 0; vw = Math.max(1, Math.round(r.width)); vh = Math.max(1, Math.round(r.height));
    libre = movil ? { x: 0, w: vw } : { x: vw * .4, w: vw * .6 };
    for (const h of huecos) { const s = h.el.getBoundingClientRect(); h.c = Math.max(0, s.top + scrollY - (movil ? vh + alto : alto)); } sucio = true;
  };
  addEventListener('resize', mide); new ResizeObserver(mide).observe(document.body);
  let aLaVista = true; new IntersectionObserver(e => { aLaVista = e[e.length - 1].isIntersecting; if (aLaVista) sucio = true; }, { rootMargin: '150px' }).observe(marco);

  // arrastrar: gira alrededor del coche, por delante de la fachada. Nunca se mete en el edificio: al llegar al tope se va frenando
  let arr = null, gira = 0, vgira = 0; const TOPE = [-1.05, 1.2], frena = d => { const az = v.az + gira, falta = d > 0 ? TOPE[1] - az : az - TOPE[0]; return falta <= 0 ? 0 : Math.sign(d) * Math.min(Math.abs(d) * Math.min(1, falta / .4), falta); };
  cv.addEventListener('pointerdown', e => { arr = { x: e.clientX, t: performance.now() }; cv.setPointerCapture(e.pointerId); cv.classList.add('agarrada'); });
  cv.addEventListener('pointermove', e => { if (!arr) return; const d = frena(-(e.clientX - arr.x) / Math.max(300, libre.w) * 3.2); gira += d; vgira = d / Math.max(8, performance.now() - arr.t) * 1000; arr = { x: e.clientX, t: performance.now() }; est.tocada = true; });
  const suelta = () => { arr = null; cv.classList.remove('agarrada'); }; cv.addEventListener('pointerup', suelta); cv.addEventListener('pointercancel', suelta);

  const v = { az: 0, el: 0, w: 60, h: 40, x: 0, y: 0, z: 0, flat: 0, clavo: 0, wob: 0, plomo: 0, desv: 0, alto: 0, saca: 0, muestra: 0, carril: 0, mon: 0, hb: 0, hl: 0, hr: 0, mm: est.mm, sr: 1, sw: 1, luz: 0, bota: 0, gx: 0, gy: 0, gz: 0, dir: 0 };
  let antes = performance.now(), pasa = 0, primero = true, bote = 0, botev = 0, foto = null, ayer = [];

  function mueve(ahora, dt, y) {
    let i = 0; while (i < huecos.length - 2 && y > huecos[i + 1].c) i++;
    const A = huecos[i], B = huecos[i + 1], t = suave(((y - A.c) / Math.max(1, B.c - A.c) - QUIETO) / MUEVE);
    const parada = t < .5 ? A.id : B.id, cerca = Math.abs(t - .5) * 2, k = f => quieto || primero ? 1 : 1 - Math.exp(-dt * f); est.parada = parada;
    const va = (n, o, f) => { v[n] = Math.abs(o - v[n]) < .0006 ? o : mezcla(v[n], o, k(f)); };

    if (tipo !== est.coche && !hechos[est.coche]) pide(est.coche);
    if (tipo !== est.coche && hechos[est.coche]) { const otro = tipo !== ''; ponCoche(est.coche); if (otro && !quieto) { botev = -7; v.luz = 1; } sucio = true; }
    COLOR.set(est.color); if (!actual.pintura.color.equals(COLOR)) { if (primero) actual.pintura.color.copy(COLOR); else { actual.pintura.color.lerp(COLOR, k(9)); if (Math.abs(actual.pintura.color.r - COLOR.r) + Math.abs(actual.pintura.color.g - COLOR.g) + Math.abs(actual.pintura.color.b - COLOR.b) < .004) actual.pintura.color.copy(COLOR); } sucio = true; }
    const nueva = `${est.a}/${est.p}/${est.r}`;
    if (nueva !== clave) { const R0 = U.uR.value * v.sr, W0 = ancho * v.sw; construye(est.a, est.p, est.r); ancho = est.a; clave = nueva; v.sr = primero || quieto ? 1 : R0 / U.uR.value; v.sw = primero || quieto ? 1 : W0 / ancho; sucio = true; }

    const av = parada === 'averias' && cerca > .3 ? est.av : null, mal = av && !est.ok, a = POSE[A.id](), b = POSE[B.id]();
    const baja = ahora - tScroll < 160, cambia = baja ? 13 : est.foco || av ? 5 : 7; for (const q of ['az', 'el', 'w', 'h']) va(q, mezcla(a[q], b[q], t), cambia);
    va('gx', mezcla(a.t.x, b.t.x, t), cambia); va('gy', mezcla(a.t.y, b.t.y, t), cambia); va('gz', mezcla(a.t.z, b.t.z, t), cambia);
    va('sr', 1, 10); va('sw', 1, 10);
    va('flat', av === 'pinchazo' && mal ? 1 : 0, mal ? 2.2 : 6); va('clavo', av === 'pinchazo' && mal ? 1 : 0, mal ? 14 : 4.5); va('wob', av === 'vibra' && mal ? 1 : 0, 4); va('plomo', av === 'vibra' && est.ok ? 1 : 0, 6);
    va('desv', av === 'lado' && mal ? 1 : 0, 3); va('carril', av === 'lado' ? 1 : 0, 6); va('alto', av === 'otra' ? (est.ok ? 0 : 1) : av === 'vibra' ? .34 : 0, 2.6);
    const enD = A.id === 'desgaste' ? 1 - t : B.id === 'desgaste' ? t : 0; va('saca', suave(enD * 1.25), baja ? 14 : 12); va('mm', mezcla(8, est.mm, suave(enD * 1.6)), baja ? 18 : 16);
    va('mon', est.moneda ? suave((enD - .55) / .4) : 0, 7);
    const f = parada === 'coche' && cerca > .3 ? est.foco : null; va('hb', f === 'ancho' ? 1 : 0, 9); va('hl', f === 'perfil' ? 1 : 0, 9); va('hr', f === 'llanta' ? 1 : 0, 9); va('dir', f === 'ancho' ? .0 : parada === 'inicio' ? .3 : 0, 6);
    if (!arr) { gira += frena(vgira * dt); vgira *= Math.exp(-dt * 4); if (Math.abs(vgira) < .15) gira = mezcla(gira, 0, k(est.foco || parada !== 'inicio' ? 2.2 : .9)); if (Math.abs(gira) < .0005) gira = 0; }
    botev += (-bote * 190 - botev * 9) * dt; bote += botev * dt; if (Math.abs(bote) + Math.abs(botev) < .002) bote = botev = 0;
    va('luz', 0, 1.5);

    /* coloca el coche */
    const R = U.uR.value * v.sr, C = E(), H = U.uH.value, sueloY = -.8, sube = v.alto * 12.5, hunde = v.flat * H * .78, anda = av === 'vibra' ? 8 : av === 'lado' ? 6 : 0; if (anda && !quieto) pasa += anda * dt;
    const temb = v.wob * Math.sin(pasa * 3.1);
    coche.position.set(0, sueloY, v.desv * Math.sin(ahora / 900) * 2.2 + v.desv * 2); coche.rotation.y = v.desv * (.075 + Math.sin(ahora / 900 + 1.4) * .03);
    carro.position.y = sube + (R - C.r0) - .12 + bote * .5 - hunde * .42 + temb * .05; carro.rotation.set(hunde * .032 + temb * .003, 0, -hunde * .02 + bote * .004 + temb * .002);
    const cuelga = Math.min(.9, sube) * .55;
    ruedas.forEach((q, n) => {
      const d = n % 2 === 0, dcha = n < 2, l = dcha ? 1 : -1, mia = n === 0; q.eje.position.set(d ? C.ejeD : C.ejeT, R + sube - cuelga + (mia ? -hunde : 0) + (mia ? temb * .04 : 0), l * (C.via - Math.max(0, est.a - 205) / 260)); q.eje.rotation.y = dcha ? 0 : PI;
      q.dir.rotation.y = d ? v.dir + (av === 'lado' ? v.desv * -.16 : 0) + (mia ? temb * .05 : 0) : 0; q.quita.scale.set(v.sr, v.sr, v.sw); q.giro.rotation.z = -pasa * l + (mia ? mezcla(0, PI * 1.669, v.saca) : 0);
    });
    { const s = v.saca; R1.quita.position.set(0, s * .2, suave(s * 1.5) * 13); R1.quita.rotation.set(s * .24, -suave((s - .3) / .7) * 1.42, 0, 'XYZ'); }
    moneda.visible = v.mon > .02; testigos.visible = v.mon < .5; moneda.position.set(R - HONDO + RM + (1 - v.mon) * 1.1, .12, U.uMw.value * .16);
    U.uSuelo.value = sueloY; U.uFlat.value = hunde; R1.desvio.updateWorldMatrix(true, false); U.uAx.value.set(0, 0, 1).transformDirection(R1.desvio.matrixWorld);
    clavo.visible = v.clavo > .02; { const { an, R: r } = clavo.userData, sal = r + (1 - v.clavo) * 3; clavo.position.x = sal * Math.sin(an); clavo.position.y = sal * Math.cos(an); }
    plomo.visible = v.plomo > .02; plomo.position.set((1.96 + (1 - v.plomo) * 2) * .78, (1.96 + (1 - v.plomo) * 2) * .62, .9 + (1 - v.plomo) * 2.5); plomo.rotation.z = -.9;
    U.uWear.value = Math.min(HONDO - .006, (8 - v.mm) * MM); U.uLin.value = 1 - suave((8 - v.mm) / 1.2);
    { const g = suave((8 - v.mm) / 6.6); J1.taco.color.copy(GOMA0).lerp(GOMA1, g); J1.fondo.color.copy(HONDO0).lerp(HONDO1, g); J1.test.color.copy(TEST0).lerp(AMA, g); }
    hb.value = v.hb; hl.value = v.hl; mLlanta.color.set('#d7dade').lerp(CALIDA, v.hr); mLlanta.emissive.copy(CALIDA).multiplyScalar(v.hr * .38);
    actual.luces(Math.round(100 * Math.max(v.luz * (Math.sin(ahora / 70) > -.2 ? 1 : .2), av === 'vibra' || av === 'lado' ? .8 : .42)) / 100);
    lift.visible = sube > .3; tablas.position.y = sube + (R - C.r0) + C.bajo - .5; { const h = tablas.position.y - .6, L = 17, an = Math.asin(Math.min(.95, h / L)); for (const b2 of brazos) { const { s, l } = b2.userData; b2.scale.x = L; b2.position.set(-.4, h / 2 + .4, l * (4 + s * .5)); b2.rotation.z = s * an; } }
    sombraR.visible = v.saca > .4; sombraR.position.set(C.ejeD, .05, C.via + suave(v.saca * 1.5) * 13); sombraR.material.opacity = .7 * suave((v.saca - .4) / .6); sombraR.renderOrder = 3; sombra.position.y = .03; sombra.renderOrder = 3; sombra.material.opacity = .85 * (1 - v.alto * .45); sombra.scale.set(C.fin / 20.3, .98, 1);
    fachada.visible = v.carril < .98; carril.visible = v.carril > .02; carril.userData.as.material.opacity = v.carril; carril.userData.l.forEach(m => m.material.opacity = v.carril); carril.userData.t.offset.x = (pasa * .06) % 1;

    /* cámara */
    const az = Math.min(TOPE[1], Math.max(TOPE[0], v.az + gira * (parada === 'desgaste' ? .15 : 1))), asp = libre.w / vh, tan = Math.tan(cam.fov * PI / 360), dist = Math.max(v.h / 2 / tan, v.w / 2 / tan / asp);
    cam.position.set(v.gx + Math.sin(az) * Math.cos(v.el) * dist, v.gy + Math.sin(v.el) * dist, v.gz + Math.cos(az) * Math.cos(v.el) * dist); cam.position.y = Math.max(.6, cam.position.y); cam.lookAt(v.gx, v.gy, v.gz);
    cam.near = Math.max(1, dist * .12); cam.aspect = vw / vh; cam.setViewOffset(vw, vh, -(libre.x + libre.w / 2 - vw / 2), 0, vw, vh);
    primero = false;
    // ¿ha cambiado algo desde el fotograma anterior?
    const hoy = [t, i, v.az, v.el, v.w, v.h, v.gx, v.gy, v.gz, gira, v.flat, v.clavo, v.wob, v.plomo, v.desv, v.carril, v.mon, v.alto, v.saca, v.mm, v.hb, v.hl, v.hr, v.sr, v.sw, bote, v.dir, (anda && !quieto) || (v.desv && !quieto) || v.wob || v.luz ? ahora : 0]; let igual = true;
    for (let n = 0; n < hoy.length; n++) if (Math.abs(hoy[n] - ayer[n]) > 2e-4 || ayer[n] === undefined) { igual = false; ayer = hoy; break; }
    return !igual;
  }

  const pinta3D = () => { rd.render(esc, cam); est.pintados = (est.pintados || 0) + 1; }; // web.js vigila esta cuenta: si no sube, el 3D se ha quedado congelado
  /* película (pelicula.js): sin tarjeta gráfica, mientras se baja se enseñan fotos ya hechas del recorrido, no el 3D */
  let peli = null, enPeli = false, tapado = false, tScroll = -1e9; const conPeli = () => { if (!peli && window.OffscreenCanvas && window.createImageBitmap && window.Worker) try { peli = Pelicula(marco); } catch { } }; if (flojo && !facil) conPeli();
  addEventListener('scroll', () => { tScroll = performance.now(); }, { passive: true });
  const TOTAL = (huecos.length - 1) * PASOS + 1, donde = y => { let i = 0; while (i < huecos.length - 2 && y > huecos[i + 1].c) i++; const A = huecos[i], B = huecos[i + 1]; return i * PASOS + Math.round(Math.min(1, Math.max(0, ((y - A.c) / Math.max(1, B.c - A.c) - QUIETO) / MUEVE)) * PASOS); };
  const alturaDe = n => { const i = Math.min(huecos.length - 2, Math.floor(n / PASOS)), A = huecos[i], B = huecos[i + 1]; return A.c + (QUIETO + MUEVE * (n - i * PASOS) / PASOS) * (B.c - A.c); };
  // cada foto depende solo de lo que se ve en ella: el desgaste a partir de su parada y la avería a partir de la suya
  const claveDe = n => [n, vw, vh, est.coche, est.color, est.a, est.p, est.r, n > 0 && n < PASOS * 2 ? est.mm + '' + est.moneda : '', n > PASOS * 2 ? est.av + est.ok : ''].join();
  // orden: primero las paradas, luego los medios, y así cada vez más fino
  const ORDEN = (() => { const o = [], ya = new Set(); for (let q = PASOS; q >= 1; q = q > 1 ? Math.floor(q / 2) : 0) for (let n = 0; n < TOTAL; n += q) if (!ya.has(n)) { ya.add(n); o.push(n); } return o; })();
  function haceFoto() { // una foto por fotograma, solo con todo quieto
    if (tipo !== est.coche || est.foco || !peli.libre()) return false; const n = ORDEN.find(q => !peli.tiene(claveDe(q))); if (n === undefined) return false;
    if (!tapado) { pinta3D(); peli.tapa(cv); tapado = true; }
    const copia = { ...v }, g = gira, a0 = ayer, p0 = est.parada; gira = 0; primero = true; mueve(performance.now(), 0, alturaDe(n)); rd.render(esc, cam); peli.mete(claveDe(n), cv); Object.assign(v, copia); gira = g; ayer = a0; est.parada = p0; primero = false; return true;
  }
  const destapa = () => { if (!tapado) return; tapado = false; mueve(performance.now(), 0, scrollY); pinta3D(); peli.quita(); };
  let saludado = false, parado = 0, tarde = [], ritmo = 16.7, reposo = [], gracia = 0, clavePeli = '';
  const mediana = l => [...l].sort((a, b) => a - b)[l.length >> 1];
  function cuadro(ahora) {
    if (!vivo || turno !== est.turno) return; requestAnimationFrame(cuadro); const real = ahora - antes, dt = Math.min(.05, Math.max(0, real / 1000)); antes = ahora; if (document.hidden) return;
    if (foto) { const f = foto; foto = null; hazFoto(f); }
    if (!aLaVista) return;
    if (enc < 1) { alumbra(Math.min(1, enc + dt / (scrollY > 60 ? .5 : 2.6))); sucio = true; if (enc > .1 && !saludado) { saludado = true; v.luz = 1; } }
    if (peli && enc === 1) {
      if (ahora - tScroll < 130 && !arr) { const n = donde(scrollY); est.parada = huecos[Math.round(n / PASOS)].id; peli.acerca(n, claveDe, TOTAL); if (peli.pon(n, claveDe, TOTAL)) tapado = false; enPeli = true; parado = 0; tarde = []; return; }
      if (enPeli) { enPeli = false; tapado = false; gira = vgira = 0; primero = true; mueve(ahora, 0, scrollY); ajusta(tope()); pinta3D(); peli.quita(); return; }
      if (tapado && (arr || sucio || est.foco || claveDe(TOTAL - 1) !== clavePeli)) destapa();
    }
    const cambia = mueve(ahora, dt, scrollY) || sucio;
    if (!cambia) { // parado: a descansar
      parado += real; if (real < 60) { reposo.push(real); if (reposo.length > 20) { ritmo = mediana(reposo); reposo = []; } } tarde = [];
      if (peli && parado > 350) { clavePeli = claveDe(TOTAL - 1); if (!haceFoto()) { destapa(); peli.acerca(donde(scrollY), claveDe, TOTAL); } } return;
    }
    const seguido = parado === 0 && !sucio; parado = 0; sucio = false; ajusta(tope()); pinta3D(); if (tapado) { tapado = false; peli.quita(); }
    if (seguido && ahora > gracia && real < 250) { tarde.push(real); if (tarde.length >= 40) { if (mediana(tarde) > Math.max(16.7, ritmo) * 1.9 ) { if (tope() > minima()) factor *= .8; else if (!movil) conPeli(); gracia = ahora + 1500; } tarde = []; } }
  }
  // foto del coche elegido para el formulario (solo con el taller fuera de la vista)
  function hazFoto(fin) {
    if (tipo !== est.coche || aLaVista) return fin(null);
    const W = 900, H = 520, vis = fachada.visible, guarda = [est.foco, est.av], copia = { ...v }, l0 = libre, w0 = vw, h0 = vh; retrato = true; est.foco = null; primero = true; libre = { x: 0, w: W }; vw = W; vh = H; ajusta(1);
    mueve(performance.now(), 0, huecos.find(h => h.id === 'coche').c); Object.assign(v, copia); fachada.visible = true; pinta3D(); cv.toBlob(b => fin(b), 'image/webp', .9);
    [est.foco, est.av] = guarda; retrato = false; libre = l0; vw = w0; vh = h0; fachada.visible = vis; primero = false; sucio = true; mueve(performance.now(), 0, scrollY); ajusta(tope()); pinta3D();
  }
  est.foto = () => new Promise(r => { foto = r; });

  est.paso = 'coche'; await pide(est.coche); sigue(); if (!hechos[est.coche]) throw new Error('sin coche');
  mide(); mueve(performance.now(), 0, scrollY); mide(); await respira();
  est.paso = 'materiales'; await espera(rd.compileAsync(esc, cam));
  await respira(); ajusta(tope()); calientaTodo(); if (!quieto && scrollY < 80) alumbra(0); await respira(); pinta3D();
  sigue(); document.documentElement.classList.add('con-3d'); est.lista = true; est.paso = 'en marcha'; est.v = v; est.dbg = { moneda, alumbra: e => { alumbra(e); sucio = true; }, cam, esc, rd, flojo, peli: () => peli && [ORDEN.filter(n => peli.tiene(claveDe(n))).length, TOTAL, enPeli, tapado], gira: () => v.az + gira, nitidez: () => [puesta, factor, ritmo] }; gracia = performance.now() + 2500;
  requestAnimationFrame(cuadro);
  // los otros dos coches, uno a uno y solo cuando no se está moviendo nada
  (async () => { const calma = async ms => { do await new Promise(r => setTimeout(r, 200)); while (vivo && turno === est.turno && (parado < ms || performance.now() - tScroll < ms || (peli && ORDEN.some(n => !peli.tiene(claveDe(n)))))); }; await new Promise(r => setTimeout(r, 1200)); for (const id of ['utilitario', 'suv', 'furgoneta']) { if (hechos[id]) continue; await calma(1500); if (!vivo || turno !== est.turno) return; await pide(id); await calma(500); if (vivo) calienta(id); } })();
}
