/* Neumáticos Yemi: el taller en 3D. Un coche delante de la fachada, con sus ruedas de verdad.
 * El taller y las ruedas se dibujan con código; los coches son modelos libres (coche.js). Medidas en decímetros.
 * Lee el estado de window.yemi (lo cambia web.js). Tras editarlo hay que volver a generar assets/js/taller.js (README). */
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, InstancedMesh, Object3D, BufferGeometry, MeshStandardMaterial, MeshBasicMaterial, DirectionalLight, HemisphereLight,
  CanvasTexture, PMREMGenerator, Color, Vector2, Vector3, SplineCurve, CylinderGeometry, BoxGeometry, PlaneGeometry, SphereGeometry, TorusGeometry, LinearToneMapping, SRGBColorSpace,
  BackSide, DoubleSide, RepeatWrapping, PCFSoftShadowMap,
} from 'three';
import { PI, TAU, HONDO, MM, REF, mezcla, suave, anillo, banda, rotula, lienzo as tLetra, relieve as tBulto, montaLlanta, montaDisco } from './rueda.js';
import { traeCoche } from './coche.js';

const AMA = new Color('#FFB400'), AZUL = '#1B4C9C', MARINO = '#15294F';
const TEST0 = new Color('#7d5a06'), GOMA0 = new Color('#232324'), GOMA1 = new Color('#4b4b4b'), HONDO0 = new Color('#070707'), HONDO1 = new Color('#3f3f3f');
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
const V = (x, y, z) => new Vector3(x, y, z);

export async function arranca() {
  const est = window.yemi, cv = document.getElementById('lienzo');
  await Promise.race([Promise.all(['900 100px Unbounded', '500 100px Figtree', '800 100px Figtree'].map(f => document.fonts.load(f, 'YEMI205'))), new Promise(r => setTimeout(r, 2500))]);
  const movil = matchMedia('(max-width: 899px)').matches;
  const rd = new WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  rd.toneMapping = LinearToneMapping; rd.toneMappingExposure = .98; rd.outputColorSpace = SRGBColorSpace; rd.shadowMap.enabled = true; rd.shadowMap.type = PCFSoftShadowMap;
  let dpr = Math.min(devicePixelRatio || 1, movil ? 2 : 1.75);
  { const g = rd.getContext(), x = g.getExtension('WEBGL_debug_renderer_info'), n = x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : ''; if (/basic render|swiftshader|llvmpipe|software/i.test(n)) { dpr = Math.min(dpr, .8); rd.shadowMap.enabled = false; } }

  const esc = new Scene(); esc.background = new Color('#E9EDF3');
  const cam = new PerspectiveCamera(24, 1, 2, 600);
  { // luces que se reflejan en la chapa: tubos de taller y cielo claro
    const e = new Scene(); e.add(new Mesh(new BoxGeometry(40, 40, 40), new MeshBasicMaterial({ color: '#8d949e', side: BackSide })));
    const luz = (x, y, z, w, h, d, k) => { const m = new Mesh(new BoxGeometry(w, h, d), new MeshBasicMaterial({ color: new Color(k, k, k * 1.02) })); m.position.set(x, y, z); e.add(m); };
    luz(0, 19, 6, 30, .4, 5, 5); luz(0, 19, -8, 30, .4, 3, 3); luz(-19, 6, 6, .4, 10, 12, 2.2); luz(19, 5, 4, .4, 9, 8, 2.6); luz(0, 7, 19, 26, 3, .4, 1.5);
    const s = new Mesh(new BoxGeometry(40, .4, 40), new MeshBasicMaterial({ color: '#4b4f56' })); s.position.y = -14; e.add(s);
    const pm = new PMREMGenerator(rd); esc.environment = pm.fromScene(e, .015).texture; pm.dispose();
  }
  // reflejo propio de la chapa y los cristales: cielo, línea de horizonte y suelo oscuro, como en la calle
  const calle = (() => {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 512);
    for (const [k, col] of [[0, '#f4f8ff'], [.22, '#c3d2e6'], [.4, '#8fa3bd'], [.468, '#dfe7f0'], [.492, '#ffffff'], [.505, '#59616d'], [.56, '#30353d'], [1, '#4a4f57']]) g.addColorStop(k, col);
    x.fillStyle = g; x.fillRect(0, 0, 1024, 512); x.fillStyle = '#39424f'; for (const [a, w, h] of [[30, 90, 34], [140, 60, 52], [330, 120, 26], [520, 70, 46], [640, 130, 30], [860, 100, 42]]) x.fillRect(a, 254 - h, w, h);
    const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; const e = new Scene(), b = new Mesh(new SphereGeometry(50, 48, 32), new MeshBasicMaterial({ map: t, side: BackSide })); e.add(b);
    const luz = (px, py, pz, w, h, k) => { const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(k, k, k), side: DoubleSide })); m.position.set(px, py, pz); m.lookAt(0, 0, 0); e.add(m); };
    luz(0, 36, 22, 60, 5, 5); luz(0, 40, -10, 60, 6, 3); luz(34, 16, 22, 10, 14, 2.4);
    const pm = new PMREMGenerator(rd), r = pm.fromScene(e, .008).texture; pm.dispose(); return r;
  })();
  esc.add(new HemisphereLight('#ffffff', '#9aa0a8', .85));
  const sol = new DirectionalLight('#fff6e8', 2.5); sol.position.set(26, 62, 52); sol.castShadow = true; sol.shadow.mapSize.set(movil ? 1024 : 2048, movil ? 1024 : 2048); sol.shadow.bias = -.0008; sol.shadow.normalBias = .08; sol.shadow.radius = 5;
  { const c = sol.shadow.camera; c.left = -38; c.right = 38; c.top = 38; c.bottom = -30; c.near = 10; c.far = 150; } esc.add(sol, sol.target);

  /* ---------- texturas y materiales ---------- */
  const pinta = (w, h, f, an = 8) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = an; return t; };
  const mate = (color, o = {}) => new MeshStandardMaterial({ color, roughness: .85, envMapIntensity: .55, ...o });
  const mats = {
    plastico: mate('#17181b', { roughness: .55, envMapIntensity: .8 }), borde: mate('#0c0d0f', { roughness: .7 }), hueco: new MeshStandardMaterial({ color: '#0a0a0b', roughness: 1, envMapIntensity: .1, side: DoubleSide }),
    negro: mate('#101113'),
  };
  const matricula = new MeshStandardMaterial({ map: pinta(512, 116, (x, w, h) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.fillStyle = '#1d4ea3'; x.fillRect(0, 0, 50, h); x.strokeStyle = '#222'; x.lineWidth = 5; x.strokeRect(3, 3, w - 6, h - 6); x.fillStyle = '#16181c'; x.font = '800 92px Figtree'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('Y E M I', 280, 62); }), roughness: .5 });

  /* ---------- la fachada, con los colores de la de verdad ---------- */
  const fachada = new Group(); esc.add(fachada);
  const caja = (w, h, d, x, y, z, m, padre = fachada) => { const q = new Mesh(new BoxGeometry(w, h, d), m); q.position.set(x, y, z); q.castShadow = q.receiveShadow = true; padre.add(q); return q; };
  const Z = -19, mPared = mate('#F4F2EC'), mZoc = mate(MARINO), mAma = mate(AMA, { roughness: .6 }), mInt = mate('#7fa3a8'), mBlanco = mate('#fff', { roughness: .6 });
  const AN = 41, AL = 25; // hueco de la puerta
  caja(130, 90, 6, -AN / 2 - 65, 45, Z - 3, mPared); caja(130, 90, 6, AN / 2 + 65, 45, Z - 3, mPared); caja(AN, 66, 6, 0, AL + 33, Z - 3, mPared);
  caja(130, 8.5, .5, -AN / 2 - 65 - .0, 4.25, Z + .1, mZoc); caja(130, 8.5, .5, AN / 2 + 65, 4.25, Z + .1, mZoc);
  // interior
  caja(AN + 24, .4, 43, 0, -.1, Z - 23, mate('#6d7177')); caja(AN, .4, 3, 0, -.1, Z - .4, mate('#6d7177')); caja(AN + 24, 13, .6, 0, 6.5, Z - 40, mInt); caja(AN + 24, 22, .6, 0, 24, Z - 40, mate('#b9bfc6'));
  caja(.6, 34, 40, -AN / 2 - 7, 17, Z - 24, mInt); caja(.6, 34, 40, AN / 2 + 7, 17, Z - 24, mInt); caja(AN + 24, .6, 36, 0, 31, Z - 23, mate('#8b9199'));
  for (const x of [-11, 9]) { const t = new Mesh(new BoxGeometry(1, .5, 24), new MeshBasicMaterial({ color: '#ffffff' })); t.position.set(x, 28.5, Z - 24); fachada.add(t); }
  { // estanterías llenas de ruedas
    const n = 3 * 17, geo = new TorusGeometry(2.35, .92, 10, 26), m = new InstancedMesh(geo, mate('#1c1d1f', { roughness: .75, envMapIntensity: .9 }), n + 10), o = new Object3D(); let i = 0;
    for (let f = 0; f < 3; f++) for (let k = 0; k < 17; k++) { o.position.set(-25 + k * 3.1, 5.2 + f * 7.4, Z - 36.5); o.rotation.set(0, PI / 2 - .32, 0); o.updateMatrix(); m.setMatrixAt(i++, o.matrix); }
    for (let k = 0; k < 10; k++) { o.position.set(k < 5 ? 15.2 : 21, 1 + (k % 5) * 1.95, Z - 26); o.rotation.set(PI / 2, 0, k); o.updateMatrix(); m.setMatrixAt(i++, o.matrix); }
    fachada.add(m); for (let f = 0; f < 3; f++) caja(54, .35, 3, 0, 1.9 + f * 7.4, Z - 36.5, mate('#cfd4da'));
  }
  // marco y rótulo
  caja(3.4, AL, 1.2, -AN / 2 - 1.7, AL / 2, Z + .3, mAma); caja(3.4, AL, 1.2, AN / 2 + 1.7, AL / 2, Z + .3, mAma); caja(AN + 6.8, 2.4, 1.2, 0, AL + 1.2, Z + .3, mAma);
  caja(AN, 1.6, 2, 0, AL - .4, Z - 1.4, mate('#22335a')); // persiana recogida
  const RA = movil ? 47 : 56; caja(RA, 12.4, 2.4, 0, AL + 8.4, Z + 1.2, mAma);
  const rotulo = pinta(movil ? 1710 : 2048, 400, (x, w, h) => {
    x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.fillStyle = AZUL; x.textBaseline = 'alphabetic';
    const q = w / 2048; x.font = `500 ${178 * q}px Figtree`; x.fillText('Neumáticos', 96 * q, 262); x.font = '900 250px Unbounded'; const m = x.measureText('YEMI').width; x.setTransform(850 * q / m, 0, 0, 1, 1100 * q, 0); x.fillText('YEMI', 0, 290); x.setTransform(1, 0, 0, 1, 0, 0);
  });
  { const m = new Mesh(new PlaneGeometry(RA - 1.8, 10.6), new MeshStandardMaterial({ map: rotulo, emissiveMap: rotulo, emissive: '#fff', emissiveIntensity: .3, roughness: .45 })); m.position.set(0, AL + 8.4, Z + 2.45); m.receiveShadow = true; fachada.add(m); }
  // panel amarillo de servicios
  const panel = pinta(512, 760, (x, w, h) => { x.fillStyle = '#F7B500'; x.fillRect(0, 0, w, h); x.fillStyle = MARINO; x.fillRect(0, h - 74, w, 74); x.font = '800 54px Figtree'; ['NEUMÁTICOS', 'FRENOS', 'ALINEACIÓN', 'ACEITE', 'AMORTIGUADORES', 'BATERÍAS'].forEach((t, i) => { x.fillText(t, 34, 92 + i * 108, 440); x.fillRect(34, 116 + i * 108, 444, 4); }); });
  { const m = new Mesh(new PlaneGeometry(11.5, 17), new MeshStandardMaterial({ map: panel, roughness: .6, envMapIntensity: .5 })); m.position.set((movil ? -1 : 1) * (AN / 2 + 11), 18.4, Z + .5); fachada.add(m); }
  // acera y calzada con la raya amarilla del vado
  caja(300, .8, 9, 0, -.42, Z + 5, mate('#c9cdd3')); caja(300, .9, .9, 0, -.4, Z + 9.7, mate('#b3b8bf'));
  const suelo = new Mesh(new PlaneGeometry(420, 260), mate('#aeb4bd', { roughness: .95, envMapIntensity: .35 })); suelo.rotation.x = -PI / 2; suelo.position.set(0, -.8, 80); suelo.receiveShadow = true; esc.add(suelo);
  const raya = (w, d, x, z) => { const m = new Mesh(new PlaneGeometry(w, d), mate('#F7B500', { polygonOffset: true, polygonOffsetFactor: -2 })); m.rotation.x = -PI / 2; m.position.set(x, -.77, z); m.receiveShadow = true; fachada.add(m); };
  raya(60, .9, 0, 13.5); raya(.9, 24, -29.6, 2); raya(.9, 24, 29.6, 2);
  const carril = (() => { const t = pinta(256, 8, x => { x.fillStyle = '#fff'; x.fillRect(0, 0, 140, 8); }); t.wrapS = RepeatWrapping; t.repeat.x = 14; const g = new Group(); for (const z of [-16, 16]) { const m = new Mesh(new PlaneGeometry(300, .9), new MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })); m.rotation.x = -PI / 2; m.position.set(0, -.74, z); m.renderOrder = 2; g.add(m); } const as = new Mesh(new PlaneGeometry(420, 300), mate('#5b616b', { roughness: .95, transparent: true })); as.rotation.x = -PI / 2; as.position.y = -.76; as.receiveShadow = true; g.add(as); g.userData = { t, as, l: g.children.slice(0, 2) }; esc.add(g); return g; })();

  /* ---------- goma: comparte la deformación de rueda pinchada ---------- */
  const U = { uWear: { value: 0 }, uFlat: { value: 0 }, uR: { value: REF }, uH: { value: 1.1 }, uSuelo: { value: -.8 }, uAx: { value: V(0, 0, 1) }, uMw: { value: .88 }, uLin: { value: 1 } };
  const nada = { value: 0 }, hb = { value: 0 }, hl = { value: 0 };
  const goma = (op, brillo, plana, rayas) => {
    const m = new MeshStandardMaterial({ roughness: .8, metalness: 0, envMapIntensity: .8, ...op });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U, { uHi: brillo, uA: { value: AMA }, uFlat: plana ? U.uFlat : nada, uWear: plana ? U.uWear : nada });
      s.vertexShader = 'attribute float aTop; uniform float uWear,uFlat,uR,uH,uSuelo; uniform vec3 uAx; varying float vZ,vTop;\n' + s.vertexShader
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n vZ = position.z; vTop = aTop; transformed.xy -= normalize(position.xy) * step(.5, aTop) * uWear;')
        .replace('#include <project_vertex>', `vec4 wp = modelMatrix * vec4(transformed, 1.);
          if (uFlat > .001) { float cerca = 1. - smoothstep(0., uH * 1.5, wp.y - uSuelo); float r = length(position.xy); float panza = smoothstep(uR - uH * 1.05, uR - uH * .55, r) * (1. - smoothstep(uR - uH * .3, uR, r) * .55);
            wp.xyz += uAx * sign(position.z) * uFlat * .75 * cerca * panza; wp.y = max(wp.y, uSuelo); }
          vec4 mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition;`);
      s.fragmentShader = 'uniform float uHi,uMw,uLin; uniform vec3 uA; varying float vZ,vTop;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        ${rayas ? 'float z = vZ / uMw, a = uLin * step(.97, vTop); diffuseColor.rgb = mix(diffuseColor.rgb, uA, a * step(abs(z + .40), .02)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.03,.12,.5), a * step(abs(z - .33), .02));' : ''}
        diffuseColor.rgb = mix(diffuseColor.rgb, uA, uHi * (1. - smoothstep(.2, .6, diffuseColor.r)));`);
    }; m.customProgramCacheKey = () => `goma${plana}${rayas}`;
    return m;
  };
  const texto = new CanvasTexture(tLetra), bulto = new CanvasTexture(tBulto); texto.colorSpace = SRGBColorSpace; for (const t of [texto, bulto]) { t.wrapS = RepeatWrapping; t.anisotropy = 8; }
  const juego = plana => ({ taco: goma({ color: '#232324' }, hb, plana, true), fondo: goma({ color: '#0b0b0b', roughness: .95 }, nada, plana), lado: goma({ map: texto, bumpMap: bulto, bumpScale: 1.4, roughness: .7 }, hl, plana), test: goma({ color: AMA, roughness: .6 }, nada, plana) });
  const J1 = juego(true), J0 = juego(false);
  const mLlanta = new MeshStandardMaterial({ color: '#d7dade', metalness: .9, roughness: .26, envMapIntensity: 1.15 }), mFondoLl = new MeshStandardMaterial({ color: '#6d7074', metalness: .8, roughness: .5, side: DoubleSide });
  const mAcero = new MeshStandardMaterial({ color: '#8b8d90', metalness: .9, roughness: .38 }), mDisco = new MeshStandardMaterial({ color: '#5d6063', metalness: .8, roughness: .5 }), mNegro = mats.plastico;

  /* rueda: eje > (disco, quita > desvio > giro > goma y llanta) */
  const vacio = () => new BufferGeometry();
  const G = { taco: vacio(), fondo: vacio(), ladoA: vacio(), ladoB: vacio(), test: vacio() }, piezas = [];
  const llanta0 = new Group(), disco0 = new Group(); montaLlanta(llanta0, { mLlanta, mFondoLl, mNegro }); montaDisco(disco0, { mDisco, mFondoLl, mNegro, mAcero });
  const haceRueda = (J, buena) => {
    const eje = new Group(), dir = new Group(), centro = disco0.clone(), quita = new Group(), desvio = new Group(), giro = new Group(), llanta = llanta0.clone();
    eje.add(dir); dir.add(centro, quita); quita.add(desvio); desvio.add(giro); giro.add(llanta);
    for (const [n, m] of [['taco', J.taco], ['fondo', J.fondo], ['ladoA', J.lado], ['ladoB', J.lado], ['test', J.test]]) { const q = new Mesh(G[n], m); q.frustumCulled = false; q.castShadow = n === 'fondo'; q.receiveShadow = true; giro.add(q); piezas.push([q, n]); }
    return { eje, dir, centro, quita, desvio, giro, llanta, buena };
  };
  const ruedas = [haceRueda(J1, true), haceRueda(J0), haceRueda(J0), haceRueda(J0)]; // delantera derecha (la que se ve), trasera derecha, delantera izquierda, trasera izquierda
  const R1 = ruedas[0];
  const plomo = new Mesh(new BoxGeometry(.42, .15, .12), new MeshStandardMaterial({ color: AMA, roughness: .4 })); R1.llanta.add(plomo);
  const clavo = new Group(); { const v = new Mesh(new CylinderGeometry(.045, .045, .7, 12), mAcero); v.position.y = -.08; const h = new Mesh(new CylinderGeometry(.2, .2, .07, 24), new MeshStandardMaterial({ color: AMA, roughness: .35, metalness: .3 })); h.position.y = .27; clavo.add(v, h); R1.giro.add(clavo); }

  /* ---------- coche ---------- */
  const coche = new Group(), carro = new Group(); esc.add(coche); coche.add(carro); // coche: sitio y rumbo · carro: carrocería, que se balancea
  for (const r of ruedas) coche.add(r.eje);
  const hechos = {}; let actual = null, tipo = '';
  const sombra = new Mesh(new PlaneGeometry(58, 30), new MeshBasicMaterial({ map: pinta(256, 128, x => { x.filter = 'blur(11px)'; x.fillStyle = 'rgba(10,16,28,.95)'; x.beginPath(); x.roundRect(40, 32, 176, 64, 24); x.fill(); }), transparent: true, depthWrite: false, opacity: .75, polygonOffset: true, polygonOffsetFactor: -4 })); sombra.rotation.x = -PI / 2; coche.add(sombra);
  // elevador de tijera
  const lift = new Group(), tablas = new Group(), brazos = []; coche.add(lift); lift.add(tablas);
  for (const l of [-1, 1]) { const t = new Mesh(new BoxGeometry(18, .7, 4.2), mAma); t.position.set(-.4, 0, l * 4); t.castShadow = t.receiveShadow = true; tablas.add(t); for (const s of [-1, 1]) { const b = new Mesh(new BoxGeometry(1, .7, .7), mZoc); b.userData = { s, l }; b.castShadow = true; lift.add(b); brazos.push(b); } }
  const base = new Mesh(new BoxGeometry(19, .4, 13), mate('#3b414b')); base.position.y = .2; lift.add(base);

  const COLOR = new Color(); let clave = '', ancho = est.a;
  const pedidos = {};
  const pide = id => pedidos[id] ||= traeCoche(id, matricula, calle).then(c => { hechos[id] = c; c.pintura.color.set(est.color); if (rd.compile) { const g = new Group(); g.add(c.grupo); esc.add(g); g.visible = true; rd.compile(esc, cam); esc.remove(g); g.remove(c.grupo); } firma = ''; }).catch(() => { delete pedidos[id]; });
  function ponCoche(id) { if (actual) carro.remove(actual.grupo); actual = hechos[id]; carro.add(actual.grupo); tipo = id; }
  function construye(a, p, r) {
    const W = a / 100, H = W * p / 100, rr = r * .127, R = rr + H, mw = W * .43, b = banda(R, mw);
    const pon = (n, g) => { G[n].dispose(); G[n] = g; for (const [q, k] of piezas) if (k === n) q.geometry = g; };
    pon('taco', b.tacos); pon('fondo', b.fondo); pon('test', b.testigos);
    const Ro = b.corona(mw) - .035, h = Ro - rr, w = W / 2;
    const pf = new SplineCurve([[Ro, mw * .995], [Ro - .1 * h, mezcla(mw, w, .55)], [Ro - .26 * h, w * .975], [Ro - .5 * h, w], [Ro - .76 * h, w * .965], [Ro - .93 * h, w * .875], [rr, w * .8]].map(q => new Vector2(...q)));
    const pts = pf.getPoints(18).map(v => [v.x, v.y]);
    pon('ladoA', anillo(pts, 128, 1)); pon('ladoB', anillo(pts.map(([x, z]) => [x, -z]), 96, -1, true));
    rotula(`${a}/${p} R${r}`, Ro - h * .5, pf.getLength()); texto.needsUpdate = bulto.needsUpdate = true;
    const k = rr / 2.03; for (const q of ruedas) { q.llanta.scale.set(k, k, w / 1.025); q.centro.scale.set(k * .97, k * .97, 1); }
    U.uR.value = R; U.uH.value = H; U.uMw.value = mw;
    const an = 1.78; clavo.position.set((R + .02) * Math.sin(an), (R + .02) * Math.cos(an), mw * .27); clavo.rotation.z = -an; clavo.userData = { an, R };
  }

  /* ---------- cámara: una postura por parada ----------
   * t: adónde mira · az: 0 de lado, positivo hacia el morro · el: altura · w,h: decímetros que deben caber */
  const E = () => actual.C, XR = () => E().ejeD, dz = () => E().via;
  let retrato = false; // true mientras se hace la foto para el formulario
  const POSE = {
    inicio: () => ({ t: V(movil ? .5 : 0, movil ? 15.6 : 15.5, -4), az: movil ? .33 : .36, el: .085, w: movil ? 50 : 62, h: movil ? 50 : 42 }),
    coche: () => est.foco === 'ancho' ? { t: V(XR() + .5, 3.4, dz()), az: 1.02, el: .1, w: 13, h: 11 } : est.foco ? { t: V(XR(), 3.2, dz()), az: .12, el: .05, w: 12.5, h: 10.5 } : { t: V(0, retrato ? 8.6 : movil ? 13.2 : 9, 0), az: .2, el: .07, w: 49, h: 22 },
    desgaste: () => ({ t: V(XR(), 2.9, dz() + 13), az: .16, el: .2, w: 6.4, h: 5 }),
    averias: () => ({
      pinchazo: { t: V(XR() - 3, 5.2, 4), az: .62, el: .09, w: 25, h: 18 }, vibra: { t: V(XR() - 4, 7.5, 4), az: .55, el: .07, w: 30, h: 22 },
      lado: { t: V(0, 0, 0), az: 0, el: 1.2, w: 52, h: 46 }, otra: { t: V(0, 13, 0), az: .4, el: .02, w: 52, h: 33 },
    }[est.av]),
  };
  const huecos = [...document.querySelectorAll('[data-parada]')].map(el => ({ el, id: el.dataset.parada }));
  const marco = document.getElementById('escena'); let vw = 1, vh = 1, libre = { x: 0, w: 1 };
  const mide = () => {
    const r = marco.getBoundingClientRect(), tope = parseFloat(getComputedStyle(marco).top) || 0; vw = Math.round(r.width); vh = Math.round(r.height); rd.setPixelRatio(dpr); rd.setSize(vw, vh, false);
    libre = movil ? { x: 0, w: vw } : { x: vw * .4, w: vw * .6 };
    for (const h of huecos) { const s = h.el.getBoundingClientRect(); h.c = Math.max(0, s.top + scrollY - (movil ? vh + tope : tope)); } firma = '';
  };
  let firma = ''; addEventListener('resize', mide); new ResizeObserver(mide).observe(document.body);

  // arrastrar: gira alrededor del coche
  let arr = null, gira = 0, vgira = 0;
  cv.addEventListener('pointerdown', e => { arr = { x: e.clientX, t: performance.now() }; cv.setPointerCapture(e.pointerId); cv.classList.add('agarrada'); });
  cv.addEventListener('pointermove', e => { if (!arr) return; const d = -(e.clientX - arr.x) / Math.max(300, libre.w) * 3.2; gira += d; vgira = d / Math.max(8, performance.now() - arr.t) * 1000; arr = { x: e.clientX, t: performance.now() }; est.tocada = true; });
  const suelta = () => { arr = null; cv.classList.remove('agarrada'); }; cv.addEventListener('pointerup', suelta); cv.addEventListener('pointercancel', suelta);

  const v = { az: 0, el: 0, w: 60, h: 40, x: 0, y: 0, z: 0, flat: 0, clavo: 0, wob: 0, plomo: 0, desv: 0, alto: 0, saca: 0, muestra: 0, carril: 0, hb: 0, hl: 0, hr: 0, mm: est.mm, sr: 1, sw: 1, luz: 0, bota: 0, gx: 0, gy: 0, gz: 0, dir: 0 };
  let antes = performance.now(), lentos = 0, pasa = 0, primero = true, bote = 0, botev = 0, foto = null;

  function mueve(ahora, dt, y) {
    let i = 0; while (i < huecos.length - 2 && y > huecos[i + 1].c) i++;
    const A = huecos[i], B = huecos[i + 1], t = suave(((y - A.c) / Math.max(1, B.c - A.c) - .2) / .6);
    const parada = t < .5 ? A.id : B.id, cerca = Math.abs(t - .5) * 2, k = f => quieto || primero ? 1 : 1 - Math.exp(-dt * f); est.parada = parada;
    const va = (n, o, f) => { v[n] = Math.abs(o - v[n]) < .0006 ? o : mezcla(v[n], o, k(f)); };

    if (tipo !== est.coche && !hechos[est.coche]) pide(est.coche);
    if (tipo !== est.coche && hechos[est.coche]) { const otro = tipo !== ''; ponCoche(est.coche); if (otro && !quieto) { botev = -7; v.luz = 1; } firma = ''; }
    COLOR.set(est.color); if (!actual.pintura.color.equals(COLOR)) { if (primero) actual.pintura.color.copy(COLOR); else { actual.pintura.color.lerp(COLOR, k(9)); if (Math.abs(actual.pintura.color.r - COLOR.r) + Math.abs(actual.pintura.color.g - COLOR.g) + Math.abs(actual.pintura.color.b - COLOR.b) < .004) actual.pintura.color.copy(COLOR); } firma = ''; }
    const nueva = `${est.a}/${est.p}/${est.r}`;
    if (nueva !== clave) { const R0 = U.uR.value * v.sr, W0 = ancho * v.sw; construye(est.a, est.p, est.r); ancho = est.a; clave = nueva; v.sr = primero || quieto ? 1 : R0 / U.uR.value; v.sw = primero || quieto ? 1 : W0 / ancho; firma = ''; }

    const av = parada === 'averias' && cerca > .3 ? est.av : null, mal = av && !est.ok, a = POSE[A.id](), b = POSE[B.id]();
    const cambia = est.foco || av ? 5 : 7; for (const q of ['az', 'el', 'w', 'h']) va(q, mezcla(a[q], b[q], t), cambia);
    va('gx', mezcla(a.t.x, b.t.x, t), cambia); va('gy', mezcla(a.t.y, b.t.y, t), cambia); va('gz', mezcla(a.t.z, b.t.z, t), cambia);
    va('sr', 1, 10); va('sw', 1, 10);
    va('flat', av === 'pinchazo' && mal ? 1 : 0, mal ? 2.2 : 6); va('clavo', av === 'pinchazo' && mal ? 1 : 0, mal ? 14 : 4.5); va('wob', av === 'vibra' && mal ? 1 : 0, 4); va('plomo', av === 'vibra' && est.ok ? 1 : 0, 6);
    va('desv', av === 'lado' && mal ? 1 : 0, 3); va('carril', av === 'lado' ? 1 : 0, 6); va('alto', av === 'otra' ? (est.ok ? 0 : 1) : av === 'vibra' ? .34 : 0, 2.6);
    const enD = A.id === 'desgaste' ? 1 - t : B.id === 'desgaste' ? t : 0; va('saca', suave(enD * 1.25), 12); va('mm', mezcla(8, est.mm, suave(enD * 1.6)), 16);
    const f = parada === 'coche' && cerca > .3 ? est.foco : null; va('hb', f === 'ancho' ? 1 : 0, 9); va('hl', f === 'perfil' ? 1 : 0, 9); va('hr', f === 'llanta' ? 1 : 0, 9); va('dir', f === 'ancho' ? .0 : parada === 'inicio' ? .3 : 0, 6);
    if (!arr) { gira += vgira * dt; vgira *= Math.exp(-dt * 4); if (Math.abs(vgira) < .15) gira = mezcla(gira, 0, k(est.foco || parada !== 'inicio' ? 2.2 : .9)); if (Math.abs(gira) < .0005) gira = 0; }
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
    U.uSuelo.value = sueloY; U.uFlat.value = hunde; R1.desvio.updateWorldMatrix(true, false); U.uAx.value.set(0, 0, 1).transformDirection(R1.desvio.matrixWorld);
    clavo.visible = v.clavo > .02; { const { an, R: r } = clavo.userData, sal = r + (1 - v.clavo) * 3; clavo.position.x = sal * Math.sin(an); clavo.position.y = sal * Math.cos(an); }
    plomo.visible = v.plomo > .02; plomo.position.set((1.96 + (1 - v.plomo) * 2) * .78, (1.96 + (1 - v.plomo) * 2) * .62, .9 + (1 - v.plomo) * 2.5); plomo.rotation.z = -.9;
    U.uWear.value = Math.min(HONDO - .006, (8 - v.mm) * MM); U.uLin.value = 1 - suave((8 - v.mm) / 1.2);
    { const g = suave((8 - v.mm) / 6.6); J1.taco.color.copy(GOMA0).lerp(GOMA1, g); J1.fondo.color.copy(HONDO0).lerp(HONDO1, g); J1.test.color.copy(TEST0).lerp(AMA, g); }
    hb.value = v.hb; hl.value = v.hl; mLlanta.color.set('#d7dade').lerp(AMA, v.hr); mLlanta.emissive.copy(AMA).multiplyScalar(v.hr * .5);
    actual.luces(Math.round(100 * Math.max(v.luz * (Math.sin(ahora / 70) > -.2 ? 1 : .2), av === 'vibra' || av === 'lado' ? .6 : 0)) / 100);
    lift.visible = sube > .3; tablas.position.y = sube + (R - C.r0) + C.bajo - .5; { const h = tablas.position.y - .6, L = 17, an = Math.asin(Math.min(.95, h / L)); for (const b2 of brazos) { const { s, l } = b2.userData; b2.scale.x = L; b2.position.set(-.4, h / 2 + .4, l * (4 + s * .5)); b2.rotation.z = s * an; } }
    sombra.position.y = .03; sombra.renderOrder = 3; sombra.material.opacity = .78 * (1 - v.alto * .45); sombra.scale.set(C.fin / 20.3, .98, 1);
    fachada.visible = v.carril < .98; carril.visible = v.carril > .02; carril.userData.as.material.opacity = v.carril; carril.userData.l.forEach(m => m.material.opacity = v.carril); carril.userData.t.offset.x = (pasa * .06) % 1;

    /* cámara */
    const az = v.az + gira * (parada === 'desgaste' ? .15 : 1), asp = libre.w / vh, tan = Math.tan(cam.fov * PI / 360), dist = Math.max(v.h / 2 / tan, v.w / 2 / tan / asp);
    cam.position.set(v.gx + Math.sin(az) * Math.cos(v.el) * dist, v.gy + Math.sin(v.el) * dist, v.gz + Math.cos(az) * Math.cos(v.el) * dist); cam.position.y = Math.max(.6, cam.position.y); cam.lookAt(v.gx, v.gy, v.gz);
    cam.near = Math.max(1, dist * .12); cam.aspect = vw / vh; cam.setViewOffset(vw, vh, -(libre.x + libre.w / 2 - vw / 2), 0, vw, vh);
    primero = false;
    return [y < 1 ? 0 : t, i, v.az, v.el, v.w, v.gx, v.gy, v.gz, gira, v.flat, v.clavo, v.wob ? pasa : 0, v.plomo, v.desv ? ahora : 0, v.carril ? pasa : 0, av === 'vibra' ? pasa : 0, v.alto, v.saca, v.mm, v.hb, v.hl, v.hr, v.sr, v.sw, v.luz ? ahora : 0, bote, v.dir].map(n => n.toFixed(4)).join();
  }

  function cuadro(ahora) {
    requestAnimationFrame(cuadro); const real = ahora - antes, dt = Math.min(.05, real / 1000); antes = ahora; if (document.hidden) return;
    if (foto) { const f = foto; foto = null; hazFoto(f); }
    if (marco.getBoundingClientRect().bottom < 0) { firma = 'x'; return; }
    const fn = mueve(ahora, dt, scrollY); if (fn === firma) return; const seguidos = firma !== '' && firma !== 'x'; firma = fn; rd.render(esc, cam);
    // si el equipo va justo, baja la nitidez en vez de ir a tirones
    if (seguidos && real > 30 && real < 250) { if (++lentos > 24 && dpr > .6) { dpr = Math.max(.6, dpr - .35); lentos = 0; if (dpr <= 1 && rd.shadowMap.enabled) { rd.shadowMap.enabled = false; esc.traverse(o => { if (o.material) o.material.needsUpdate = true; }); } mide(); } } else if (lentos) lentos -= .5;
  }
  // foto del coche elegido para el formulario
  function hazFoto(fin) {
    if (tipo !== est.coche) return fin(null);
    const W = 900, H = 520, vis = fachada.visible, guarda = [est.foco, est.av]; retrato = true; est.foco = null; primero = true; const copia = { ...v }; const l0 = libre, w0 = vw, h0 = vh; libre = { x: 0, w: W }; vw = W; vh = H; rd.setPixelRatio(1); rd.setSize(W, H, false);
    const yc = huecos.find(h => h.id === 'coche').c; mueve(performance.now(), 0, yc); Object.assign(v, copia); fachada.visible = true; rd.render(esc, cam); cv.toBlob(b => fin(b), 'image/webp', .9);
    [est.foco, est.av] = guarda; retrato = false; libre = l0; vw = w0; vh = h0; fachada.visible = vis; primero = false; mide();
  }
  est.foto = () => new Promise(r => { foto = r; });

  await pide(est.coche); if (!hechos[est.coche]) throw new Error('sin coche');
  mide(); mueve(performance.now(), 0, scrollY); mide();
  if (rd.compileAsync) await rd.compileAsync(esc, cam).catch(() => { });
  document.documentElement.classList.add('con-3d'); est.lista = true; est.v = v; est.dbg = { cam, esc, rd };
  requestAnimationFrame(cuadro);
  setTimeout(async () => { for (const id of ['suv', 'furgoneta', 'utilitario']) await pide(id); }, 1800); // los otros dos, cuando ya se ve la página
  if (!quieto && scrollY < 80) setTimeout(() => { v.luz = 1; botev = -5; }, 450); // saluda: enciende las luces
}
