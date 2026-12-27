/* Neumáticos Yemi: la rueda en 3D.
 * Se dibuja entera con código (sin modelos ni fotos). Medidas en decímetros: 205 mm = 2,05.
 * Lee el estado de window.rueda (lo cambia web.js) y se coloca sobre las cajas [data-hueco] de la página.
 * Tras editarlo hay que volver a generar assets/js/rueda.js (orden en el README). */
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, BufferGeometry, Float32BufferAttribute, MeshStandardMaterial,
  MeshBasicMaterial, DirectionalLight, HemisphereLight, CanvasTexture, PMREMGenerator, Color, Vector2, Vector3, SplineCurve,
  ExtrudeGeometry, Shape, CylinderGeometry, BoxGeometry, PlaneGeometry, CircleGeometry, ACESFilmicToneMapping,
  SRGBColorSpace, BackSide, DoubleSide, RepeatWrapping, PCFSoftShadowMap,
} from 'three';

const PI = Math.PI, TAU = PI * 2;
const HONDO = 0.165;           // altura de los tacos: 8 mm reales, algo exagerados para que se vean
const MM = HONDO / 8;          // 1 mm de dibujo
const REF = 3.16;              // radio de una 205/55 R16
const ROJO = new Color('#FF430F'), AZUL = new Color('#3E8BFF'), VERDE = new Color('#19C27A'), AMAR = new Color('#FFD12E');
const TEST0 = new Color('#8f2a0c'), GOMA0 = new Color('#232322'), GOMA1 = new Color('#4b4a47'), HONDO0 = new Color('#070707'), HONDO1 = new Color('#403f3c');
const mezcla = (a, b, t) => a + (b - a) * t;
const suave = t => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- geometría ---------- */
function cierra(pos, nor, extra, idx) {
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new Float32BufferAttribute(nor, 3));
  for (const k in extra) g.setAttribute(k, new Float32BufferAttribute(extra[k].d, extra[k].n));
  // cada triángulo mira hacia donde dicen sus normales
  for (let i = 0; i < idx.length; i += 3) {
    const [a, b, c] = [idx[i] * 3, idx[i + 1] * 3, idx[i + 2] * 3];
    const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2];
    const vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
    const d = (uy * vz - uz * vy) * (nor[a] + nor[b] + nor[c]) + (uz * vx - ux * vz) * (nor[a + 1] + nor[b + 1] + nor[c + 1]) + (ux * vy - uy * vx) * (nor[a + 2] + nor[b + 2] + nor[c + 2]);
    if (d < 0) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; }
  }
  g.setIndex(idx);
  return g;
}
/* superficie de revolución: perfil [[radio, z]…]. El ángulo empieza abajo y arriba queda u = 0,5 */
function anillo(perfil, seg, lado = 1, espejo = false) {
  const pos = [], nor = [], uv = [], idx = [], n = perfil.length;
  for (let j = 0; j < n; j++) {
    const a = perfil[Math.max(0, j - 1)], b = perfil[Math.min(n - 1, j + 1)];
    let nr = (b[1] - a[1]) * lado, nz = -(b[0] - a[0]) * lado; const l = Math.hypot(nr, nz) || 1; nr /= l; nz /= l;
    for (let i = 0; i <= seg; i++) {
      const u = i / seg, t = u * TAU - PI, s = Math.sin(t), c = Math.cos(t);
      pos.push(perfil[j][0] * s, perfil[j][0] * c, perfil[j][1]); nor.push(nr * s, nr * c, nz);
      uv.push(espejo ? 1 - u : u, 1 - j / (n - 1));
    }
  }
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < seg; i++) { const a = j * (seg + 1) + i, b = a + seg + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  return cierra(pos, nor, { uv: { d: uv, n: 2 } }, idx);
}

/* banda de rodadura: tacos de verdad, para que al gastarse se vean bajar */
function banda(R, mw) {
  const pos = [], nor = [], top = [], idx = [];
  const corona = z => R - 0.07 * Math.pow(Math.abs(z) / mw, 3);
  const P = (s, z, h) => { const r = corona(z) - HONDO + h, a = s / R; return [r * Math.sin(a), r * Math.cos(a), z]; };
  const cara = (v, t) => {
    const [A, B, C] = v; const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], w = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
    let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const l = Math.hypot(...n) || 1; n = n.map(x => x / l);
    return { v, t, n };
  };
  const mete = (f, cx) => {
    const m = f.v.reduce((a, p) => [a[0] + p[0] / 4, a[1] + p[1] / 4, a[2] + p[2] / 4], [0, 0, 0]);
    const d = (m[0] - cx[0]) * f.n[0] + (m[1] - cx[1]) * f.n[1] + (m[2] - cx[2]) * f.n[2]; if (d < 0) f.n = f.n.map(x => -x);
    const o = pos.length / 3; f.v.forEach((p, i) => { pos.push(...p); nor.push(...f.n); top.push(f.t[i]); }); idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
  };
  const c = 0.014;
  const taco = q => { // q: 4 esquinas [s, z] en orden
    const ms = q.reduce((a, p) => a + p[0] / 4, 0), mz = q.reduce((a, p) => a + p[1] / 4, 0), cx = P(ms, mz, HONDO * .4);
    const dentro = q.map(([s, z]) => [s + Math.sign(ms - s) * c, z + Math.sign(mz - z) * c]);
    mete(cara(dentro.map(p => P(p[0], p[1], HONDO)), [1, 1, 1, 1]), cx);
    for (let i = 0; i < 4; i++) {
      const a = q[i], b = q[(i + 1) % 4], a2 = dentro[i], b2 = dentro[(i + 1) % 4];
      mete(cara([P(...a, 0), P(...b, 0), P(...b, HONDO - c), P(...a, HONDO - c)], [0, 0, .9, .9]), cx);
      mete(cara([P(...a, HONDO - c), P(...b, HONDO - c), P(...b2, HONDO), P(...a2, HONDO)], [.9, .9, 1, 1]), cx);
    }
  };
  const N = Math.round(TAU * R / 0.36), p = TAU * R / N, g = 0.065 * mw / .88;
  for (let k = 0; k < N; k++) {
    const s = k * p;
    // z0,z1: ancho · desfase con z · hueco entre tacos · cortes finos
    const tira = (z0, z1, sesgo, hueco, partes) => {
      const util = p - hueco, fino = 0.014, l = (util - fino * (partes - 1)) / partes;
      const inc = z => (z - z0) * sesgo;
      for (let i = 0; i < partes; i++) { const a = s + i * (l + fino), b = a + l; taco([[a + inc(z0), z0], [b + inc(z0), z0], [b + inc(z1), z1], [a + inc(z1), z1]]); }
    };
    const e = [.16, .54, 1].map(x => x * mw);
    tira(-e[0] + g / 2, e[0] - g / 2, .35, .022, 1);
    tira(e[0] + g / 2, e[1] - g / 2, .62, .06, 2); tira(-e[1] + g / 2, -e[0] - g / 2, -.62, .06, 2);
    tira(e[1] + g / 2, e[2], .16, .06, 2); tira(-e[2], -e[1] - g / 2, -.16, .06, 2);
  }
  const tacos = cierra(pos, nor, { aTop: { d: top, n: 1 } }, idx);
  const perfil = []; for (let i = 0; i <= 12; i++) { const z = mezcla(-mw, mw, i / 12); perfil.push([corona(z) - HONDO, z]); }
  perfil.unshift([corona(mw) - .03, -mw]); perfil.push([corona(mw) - .03, mw]);
  const fondo = anillo(perfil, 128);
  // testigos: las barritas del fondo de los canales, a 1,6 mm
  const tp = [], tn = [], ti = [];
  for (let k = 0; k < 8; k++) for (const z of [-.54, -.16, .16, .54]) {
    const b = new BoxGeometry(.15, 1.6 * MM + .02, g * 1.02), a = (k + .5) / 8 * TAU, o = tp.length / 3, zz = z * mw, r = corona(zz) - HONDO + 1.6 * MM / 2 - .01;
    b.rotateZ(-a); b.translate(r * Math.sin(a), r * Math.cos(a), zz);
    tp.push(...b.attributes.position.array); tn.push(...b.attributes.normal.array); ti.push(...[...b.index.array].map(i => i + o));
  }
  return { tacos, fondo, testigos: cierra(tp, tn, {}, ti), corona };
}

/* ---------- letras del lateral ---------- */
const lienzo = document.createElement('canvas'), relieve = document.createElement('canvas');
lienzo.width = relieve.width = 4096; lienzo.height = relieve.height = 256;
function rotula(txt, rm, alto) {
  const pares = [[lienzo.getContext('2d'), '#191918', '#F6F4EE', '#2b2b2a'], [relieve.getContext('2d'), '#555', '#fff', '#8a8a8a']];
  const sx = 4096 / (TAU * rm), sy = 256 / alto;
  for (const [x, fondo, letra, raya] of pares) {
    x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = fondo; x.fillRect(0, 0, 4096, 256);
    x.fillStyle = raya; for (const v of [.1, .135, .86, .9]) x.fillRect(0, v * 256, 4096, 3);
    for (let i = 0; i < 300; i++) x.fillRect(i * 4096 / 300, 12, 5, 12); // estrías del hombro
    x.textAlign = 'center'; x.textBaseline = 'middle';
    const pon = (t, u, maxAng, k, peso) => {
      let f = alto * k; x.font = `${peso} 100px Unbounded, sans-serif`;
      const w = x.measureText(t).width / 100 * f, max = maxAng / 360 * TAU * rm; if (w > max) f *= max / w;
      const du = [0]; if (u < .02) du.push(1);
      for (const d of du) { x.setTransform(sx, 0, 0, sy, (u + d) * 4096, 134); x.font = `${peso} ${f}px Unbounded, sans-serif`; x.fillStyle = letra; x.fillText(t, 0, f * .02); }
      x.setTransform(1, 0, 0, 1, 0, 0);
    };
    pon('NEUMÁTICOS YEMI', .5, 164, .6, 900);
    pon(txt, 0, 104, .6, 900);
    x.globalAlpha = .85; pon('TERRASSA', .794, 27, .2, 700); pon('TERRASSA', .206, 27, .2, 700); x.globalAlpha = 1;
  }
}

/* ---------- arranque ---------- */
export async function arranca() {
  const est = window.rueda, cv = document.getElementById('lienzo');
  await Promise.race([document.fonts.load('900 100px Unbounded', 'YEMI205'), new Promise(r => setTimeout(r, 2500))]);
  const movil = matchMedia('(max-width: 820px)').matches;
  const rd = new WebGLRenderer({ canvas: cv, alpha: true, antialias: true, powerPreference: 'high-performance' });
  rd.toneMapping = ACESFilmicToneMapping; rd.toneMappingExposure = 1.12; rd.outputColorSpace = SRGBColorSpace;
  rd.shadowMap.enabled = true; rd.shadowMap.type = PCFSoftShadowMap;
  let dpr = Math.min(devicePixelRatio || 1, movil ? 2 : 1.75);
  // equipos sin tarjeta gráfica: menos nitidez y sin sombras desde el principio
  { const g = rd.getContext(), x = g.getExtension('WEBGL_debug_renderer_info'), n = x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : ''; if (/basic render|swiftshader|llvmpipe|software/i.test(n)) { dpr = Math.min(dpr, .8); rd.shadowMap.enabled = false; } }

  const esc = new Scene(), cam = new PerspectiveCamera(18, 1, 1, 120); cam.position.z = 40;
  // luz de taller: dos tubos largos arriba, una ventana a un lado
  {
    const e = new Scene(), caja = new Mesh(new BoxGeometry(20, 20, 20), new MeshBasicMaterial({ color: '#4a4c50', side: BackSide })); e.add(caja);
    const tubo = (x, y, z, w, h, d, k) => { const m = new Mesh(new BoxGeometry(w, h, d), new MeshBasicMaterial({ color: new Color(k, k, k) })); m.position.set(x, y, z); e.add(m); };
    tubo(-3, 8, 3, 1.4, .3, 14, 14); tubo(4, 8, 2, 1.4, .3, 14, 14); tubo(-9, 1, 4, .3, 7, 6, 6); tubo(9, -2, 5, .3, 5, 3, 3); tubo(0, -1, 9.5, 6, 2, .3, 1.6);
    const pm = new PMREMGenerator(rd); esc.environment = pm.fromScene(e, .02).texture; pm.dispose();
  }
  esc.add(new HemisphereLight('#ffffff', '#77716a', .9));
  const sol = new DirectionalLight('#fff', 2.6); sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024); sol.shadow.bias = -.0012; sol.shadow.normalBias = .03; esc.add(sol, sol.target);
  const contra = new DirectionalLight('#fff', 1.6); contra.position.set(8, 3, -6); esc.add(contra);

  /* materiales: todos los de goma comparten la deformación de rueda pinchada */
  const U = { uWear: { value: 0 }, uFlat: { value: 0 }, uR: { value: REF }, uH: { value: 1.1 }, uC: { value: new Vector3() }, uAx: { value: new Vector3() }, uEsc: { value: 1 }, uLin: { value: 1 }, uMw: { value: .88 } };
  const goma = (op, brillo, rayas) => {
    const m = new MeshStandardMaterial({ roughness: .78, metalness: 0, envMapIntensity: .75, ...op });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U, { uHi: brillo, uA: { value: ROJO }, uB: { value: AMAR }, uD: { value: AZUL }, uE: { value: VERDE } });
      s.vertexShader = 'attribute float aTop; uniform float uWear,uFlat,uR,uH,uEsc; uniform vec3 uC,uAx; varying float vZ,vTop;\n' + s.vertexShader
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vZ = position.z; vTop = aTop; transformed.xy -= normalize(position.xy) * step(.5, aTop) * uWear;`)
        .replace('#include <project_vertex>', `vec4 wp = modelMatrix * vec4(transformed, 1.);
          if (uFlat > .001) { float lim = uC.y - uEsc * (uR - uFlat); float cerca = 1. - smoothstep(0., uEsc * uH * 1.5, wp.y - lim);
            float r = length(position.xy); float panza = smoothstep(uR - uH * 1.05, uR - uH * .55, r) * (1. - smoothstep(uR - uH * .3, uR, r) * .55);
            wp.xyz += uAx * sign(position.z) * uEsc * uFlat * .75 * cerca * panza; wp.y = max(wp.y, lim); }
          vec4 mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition;`);
      s.fragmentShader = 'uniform float uHi,uLin,uMw; uniform vec3 uA,uB,uD,uE; varying float vZ,vTop;\n' + s.fragmentShader
        .replace('#include <color_fragment>', `#include <color_fragment>
          ${rayas ? `float z = vZ / uMw, a = uLin * step(.97, vTop);
          diffuseColor.rgb = mix(diffuseColor.rgb, uA, a * step(abs(z + .40), .022)); diffuseColor.rgb = mix(diffuseColor.rgb, uB, a * step(abs(z + .30), .022));
          diffuseColor.rgb = mix(diffuseColor.rgb, uD, a * step(abs(z - .33), .022)); diffuseColor.rgb = mix(diffuseColor.rgb, uE, a * step(abs(z - .72), .03));` : ''}
          diffuseColor.rgb = mix(diffuseColor.rgb, uA, uHi * (1. - smoothstep(.2, .6, diffuseColor.r)));`);
    };
    return m;
  };
  const hiBanda = { value: 0 }, hiLado = { value: 0 }, nada = { value: 0 };
  const texto = new CanvasTexture(lienzo), bulto = new CanvasTexture(relieve);
  texto.colorSpace = SRGBColorSpace; for (const t of [texto, bulto]) { t.wrapS = RepeatWrapping; t.anisotropy = Math.min(8, rd.capabilities.getMaxAnisotropy()); }
  const mTaco = goma({ color: '#232322' }, hiBanda, true), mFondo = goma({ color: '#0b0b0b', roughness: .95 }, nada), mLado = goma({ map: texto, bumpMap: bulto, bumpScale: 1.6, roughness: .7 }, hiLado), mTest = goma({ color: ROJO, roughness: .6 }, nada);
  const mLlanta = new MeshStandardMaterial({ color: '#d4d7da', metalness: .92, roughness: .24, envMapIntensity: 1.25 });
  const mFondoLl = new MeshStandardMaterial({ color: '#6d7074', metalness: .85, roughness: .45, side: DoubleSide });
  const mAcero = new MeshStandardMaterial({ color: '#8b8d90', metalness: .9, roughness: .38 }), mDisco = new MeshStandardMaterial({ color: '#5d6063', metalness: .85, roughness: .5 }), mNegro = new MeshStandardMaterial({ color: '#1b1b1c', metalness: .3, roughness: .5 });

  /* piezas: raiz > pose > (suelo, centro, quita > desvio > giro) */
  const raiz = new Group(), pose = new Group(), suelo = new Group(), centro = new Group(), quita = new Group(), desvio = new Group(), giro = new Group(), llanta = new Group();
  esc.add(raiz); raiz.add(pose); pose.add(suelo, centro, quita); quita.add(desvio); desvio.add(giro);
  const vacio = () => new BufferGeometry();
  const tacos = new Mesh(vacio(), mTaco), fondo = new Mesh(vacio(), mFondo), ladoA = new Mesh(vacio(), mLado), ladoB = new Mesh(vacio(), mLado), testigos = new Mesh(vacio(), mTest);
  for (const m of [tacos, fondo, ladoA, ladoB, testigos]) { m.frustumCulled = false; giro.add(m); }
  ladoA.receiveShadow = true;
  giro.add(llanta);

  // llanta de cinco radios dobles, hecha para R16 y escalada a la medida
  {
    const rr = 2.03, z0 = .82;
    const aro = new Mesh(anillo([[rr + .02, z0 - .1], [rr + .07, z0 - .02], [rr + .075, z0 + .05], [rr + .03, z0 + .085], [rr - .04, z0 + .07], [rr - .09, z0], [rr - .13, z0 - .12]], 128, 1), mLlanta);
    const tubo = new Mesh(anillo([[rr - .13, z0 - .12], [rr - .2, z0 - .5], [rr - .24, -.2], [rr - .12, -.95]], 96, 1), mFondoLl);
    aro.castShadow = true; tubo.receiveShadow = true; llanta.add(aro, tubo);
    const zRadio = r => z0 - .16 - .42 * Math.pow(1 - Math.min(1, r / rr), 1.35);
    for (let k = 0; k < 5; k++) for (const s of [-1, 1]) {
      const sh = new Shape(), n = 12, A = r => s * mezcla(.30, .165, suave((r - .4) / (rr - .5))), W = r => mezcla(.085, .115, r / rr);
      const pt = (r, d) => { const a = A(r); return [r * Math.sin(a) + d * Math.cos(a), r * Math.cos(a) - d * Math.sin(a)]; };
      for (let i = 0; i <= n; i++) { const r = mezcla(.42, rr - .1, i / n), q = pt(r, -W(r)); i ? sh.lineTo(...q) : sh.moveTo(...q); }
      for (let i = n; i >= 0; i--) { const r = mezcla(.42, rr - .1, i / n); sh.lineTo(...pt(r, W(r))); }
      const g = new ExtrudeGeometry(sh, { depth: .2, bevelEnabled: true, bevelSize: .028, bevelThickness: .045, bevelSegments: 2, curveSegments: 1 });
      const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getX(i), p.getY(i)); p.setZ(i, p.getZ(i) - .245 + zRadio(r)); }
      g.computeVertexNormals(); const m = new Mesh(g, mLlanta); m.rotation.z = k * TAU / 5; m.castShadow = m.receiveShadow = true; llanta.add(m);
    }
    const zc = zRadio(.4);
    const plato = new Mesh(anillo([[.66, zc - .3], [.66, zc - .03], [.62, zc + .01], [.36, zc + .01], [.32, zc - .03]], 72, 1), mLlanta); plato.castShadow = plato.receiveShadow = true; llanta.add(plato);
    for (let k = 0; k < 5; k++) { const a = (k + .5) * TAU / 5, b = new Mesh(new CylinderGeometry(.062, .062, .14, 6), mNegro); b.rotation.x = PI / 2; b.position.set(.49 * Math.sin(a), .49 * Math.cos(a), zc + .03); b.castShadow = true; llanta.add(b); }
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#FF3A05'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#161514'; x.font = '900 150px Unbounded, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('Y', 128, 136);
    const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 4;
    const tapa = new Mesh(new CircleGeometry(.3, 40), new MeshStandardMaterial({ map: t, roughness: .4, metalness: .1 })); tapa.position.z = zc + .045; llanta.add(tapa);
    const canto = new Mesh(anillo([[.33, zc - .05], [.33, zc + .03], [.3, zc + .045]].reverse(), 40, -1), mNegro); llanta.add(canto);
    // plomo de equilibrar
  }
  const plomo = new Mesh(new BoxGeometry(.34, .12, .1), new MeshStandardMaterial({ color: ROJO, roughness: .4, metalness: .2 })); llanta.add(plomo);
  // disco y buje: se quedan cuando la rueda sale
  {
    const d = new Mesh(anillo([[.62, -.2], [1.5, -.2], [1.52, -.23], [1.52, -.33], [1.5, -.36]], 96, -1), mDisco); d.receiveShadow = true;
    const camp = new Mesh(anillo([[.02, .02], [.55, .02], [.6, -.03], [.62, -.2]], 64, -1), mFondoLl); const buje = new Mesh(anillo([[0, .2], [.2, .2], [.22, .17], [.22, 0]], 40, -1), mNegro); centro.add(d, camp, buje);
    for (let k = 0; k < 5; k++) { const a = (k + .5) * TAU / 5, b = new Mesh(new CylinderGeometry(.05, .05, .32, 14), mAcero); b.rotation.x = PI / 2; b.position.set(.42 * Math.sin(a), .42 * Math.cos(a), .12); centro.add(b); }
  }
  // clavo
  const clavo = new Group(); { const v = new Mesh(new CylinderGeometry(.03, .03, .55, 12), mAcero); v.position.y = -.08; const h = new Mesh(new CylinderGeometry(.13, .13, .045, 24), mLlanta); h.position.y = .2; clavo.add(v, h); giro.add(clavo); }
  // suelo: sombra y línea de carril
  const sombra = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 4, 64, 64, 64); g.addColorStop(0, 'rgba(10,20,14,.62)'); g.addColorStop(.45, 'rgba(10,20,14,.28)'); g.addColorStop(1, 'rgba(10,20,14,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); const m = new Mesh(new PlaneGeometry(5.6, 3.6), new MeshBasicMaterial({ map: new CanvasTexture(c), transparent: true, depthWrite: false, toneMapped: false })); m.rotation.x = -PI / 2; suelo.add(m); return m; })();
  const linea = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 4; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 38, 4); const t = new CanvasTexture(c); t.wrapS = RepeatWrapping; t.repeat.x = 4; const m = new Mesh(new PlaneGeometry(10.4, .3), new MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false })); m.rotation.x = -PI / 2; m.position.x = -2; suelo.add(m); return m; })();

  /* ---------- medida ---------- */
  let clave = '', ancho = est.a;
  function construye(a, p, r, rot) {
    const W = a / 100, H = W * p / 100, rr = r * .127, R = rr + H, mw = W * .43;
    const b = banda(R, mw);
    const pon = (m, g) => { m.geometry.dispose(); m.geometry = g; };
    pon(tacos, b.tacos); pon(fondo, b.fondo); pon(testigos, b.testigos);
    const Ro = b.corona(mw) - .035, h = Ro - rr, w = W / 2;
    const curva = new SplineCurve([[Ro, mw * .995], [Ro - .1 * h, mezcla(mw, w, .55)], [Ro - .26 * h, w * .975], [Ro - .5 * h, w], [Ro - .76 * h, w * .965], [Ro - .93 * h, w * .875], [rr, w * .8]].map(q => new Vector2(...q)));
    const pf = curva.getPoints(22).map(v => [v.x, v.y]);
    pon(ladoA, anillo(pf, 160, 1)); pon(ladoB, anillo(pf.map(([x, z]) => [x, -z]), 128, -1, true));
    if (rot) { rotula(`${a}/${p} R${r}`, Ro - h * .5, curva.getLength()); texto.needsUpdate = bulto.needsUpdate = true; }
    const k = rr / 2.03; llanta.scale.set(k, k, w / 1.025); centro.scale.set(k, k, 1);
    U.uR.value = R; U.uH.value = H; U.uMw.value = mw; sombra.position.y = linea.position.y = -R; linea.position.y += .01;
    const an = 1.02; clavo.position.set((R + .02) * Math.sin(an), (R + .02) * Math.cos(an), mw * .27); clavo.rotation.z = -an; clavo.userData = { an, R };
  }

  /* ---------- colocación: sigue a las cajas [data-hueco] ---------- */
  const huecos = [...document.querySelectorAll('[data-hueco]')].map(el => ({ el, sec: el.closest('section'), id: el.dataset.hueco }));
  let vw = 1, vh = 1;
  const mide = () => {
    vw = document.documentElement.clientWidth; vh = cv.clientHeight || innerHeight; rd.setPixelRatio(dpr); rd.setSize(vw, vh, false); cam.aspect = vw / vh; cam.updateProjectionMatrix();
    for (const h of huecos) { const r = h.el.getBoundingClientRect(), s = h.sec.getBoundingClientRect(); h.x = r.left + r.width / 2; h.y = r.top + scrollY + r.height / 2; h.d = r.width; h.c = s.top + scrollY + s.height / 2 - innerHeight / 2; h.c = Math.max(0, h.c); }
    firma = '';
  };
  let firma = '', pasa = 0;
  addEventListener('resize', mide); new ResizeObserver(mide).observe(document.body);

  // postura de cada parada: [giro sobre la vertical, inclinación, ángulo de la rueda]
  const POSE = {
    inicio: () => [-.3, .05, 0],
    medida: () => ({ ancho: [-1.02, .16, PI], perfil: [-.12, .04, PI], llanta: [-.3, .02, PI] }[est.foco] || [-.5, .06, PI]),
    desgaste: () => [movil ? -1.5 : -1.36, movil ? .22 : .3, PI * 1.669],
    averias: () => ({ pinchazo: [-.82, .12, TAU], vibra: [-.42, .08, TAU], lado: [-1.2, .5, TAU], otra: [-.72, .12, TAU] }[est.av] || [-.7, .12, TAU]),
    pedir: () => [-.34, .05, PI * 3],
  };
  const v = { ry: -.3, rx: .05, flat: 0, clavo: 0, wob: 0, plomo: 0, desv: 0, quita: 0, linea: 0, suelo: 0, hb: 0, hl: 0, hr: 0, mm: est.mm, test: 0, vel: 0, sr: 1, sw: 1 };
  let sobra = 0, arr = null;
  const ampli = document.getElementById('lienzo');
  ampli.addEventListener('pointerdown', e => { arr = { x: e.clientX, y: e.clientY, t: performance.now() }; ampli.setPointerCapture(e.pointerId); ampli.classList.add('agarrada'); });
  ampli.addEventListener('pointermove', e => { if (!arr) return; const cx = raiz.userData.px || vw / 2, cy = raiz.userData.py || vh / 2; const a0 = Math.atan2(arr.y - cy, arr.x - cx), a1 = Math.atan2(e.clientY - cy, e.clientX - cx); let d = a0 - a1; if (d > PI) d -= TAU; if (d < -PI) d += TAU; const dt = Math.max(8, performance.now() - arr.t); sobra += d; v.vel = mezcla(v.vel, d / dt * 1000, .5); arr = { x: e.clientX, y: e.clientY, t: performance.now() }; est.tocada = true; });
  const suelta = () => { arr = null; ampli.classList.remove('agarrada'); }; ampli.addEventListener('pointerup', suelta); ampli.addEventListener('pointercancel', suelta);

  const ax = new Vector3(); let antes = performance.now(), lentos = 0;
  function cuadro(ahora) {
    requestAnimationFrame(cuadro);
    const dt = Math.min(.05, (ahora - antes) / 1000), real = ahora - antes; antes = ahora;
    if (document.hidden) return;
    const y = scrollY;
    // entre qué dos paradas estamos
    let i = 0; while (i < huecos.length - 2 && y > huecos[i + 1].c) i++;
    const A = huecos[i], B = huecos[i + 1], t = suave(((y - A.c) / Math.max(1, B.c - A.c) - .22) / .56);
    const lejos = B.id === 'pedir' && t > 0 && t < 1; // detrás de las secciones opacas no se dibuja
    const parada = t < .5 ? A.id : B.id, cerca = Math.abs(t - .5) * 2, k = f => quieto ? 1 : 1 - Math.exp(-dt * f);
    est.parada = parada;

    // medida: se rehace una vez y el cambio de tamaño se anima estirando la rueda (barato en móviles)
    const nueva = `${est.a}/${est.p}/${est.r}`;
    if (nueva !== clave) {
      const R0 = U.uR.value * v.sr, W0 = ancho * v.sw;
      construye(est.a, est.p, est.r, true); ancho = est.a; clave = nueva; v.sr = R0 / U.uR.value; v.sw = W0 / ancho; if (quieto) v.sr = v.sw = 1; firma = '';
    }
    const a = POSE[A.id](), b = POSE[B.id](), en = id => parada === id ? cerca : 0, av = en('averias') > .3 ? est.av : null, mal = av && !est.ok;
    const ob = { ry: mezcla(a[0], b[0], t), rx: mezcla(a[1], b[1], t) };
    const va = (n, o, f) => { v[n] = Math.abs(o - v[n]) < .0004 ? o : mezcla(v[n], o, k(f)); };
    va('ry', ob.ry, 9); va('rx', ob.rx, 9); va('sr', 1, 10); va('sw', 1, 10); quita.scale.set(v.sr, v.sr, v.sw);
    va('flat', av === 'pinchazo' && mal ? 1 : 0, mal ? 2.2 : 7); va('clavo', av === 'pinchazo' ? (mal ? 1 : 0) : 0, mal ? 14 : 5);
    va('wob', av === 'vibra' && mal ? 1 : 0, 4); va('plomo', av === 'vibra' && est.ok ? 1 : 0, 7);
    va('desv', av === 'lado' && mal ? 1 : 0, 4); va('linea', av === 'lado' ? 1 : 0, 6); va('suelo', av && av !== 'otra' ? 1 : 0, 6);
    va('quita', av === 'otra' && mal ? 1 : 0, 4.5);
    const f = parada === 'medida' && cerca > .4 ? est.foco : null; va('hb', f === 'ancho' ? 1 : 0, 9); va('hl', f === 'perfil' ? 1 : 0, 9); va('hr', f === 'llanta' ? 1 : 0, 9);
    const enD = A.id === 'desgaste' || B.id === 'desgaste' ? (A.id === 'desgaste' ? 1 - t : t) : 0; va('mm', mezcla(8, est.mm, suave(enD * 1.6)), 16);

    // giro: el del recorrido, lo que empuja el dedo y lo que rueda sola
    const rueda = !quieto && (av === 'vibra' || av === 'lado') ? (av === 'vibra' ? 7.5 : 5) : 0;
    if (!arr) {
      sobra += v.vel * dt; v.vel *= Math.exp(-dt * 1.7); sobra -= rueda * dt; pasa += rueda * dt;
      if (!rueda && Math.abs(v.vel) < 1.2) { const n = Math.round(sobra / TAU) * TAU; sobra = Math.abs(n - sobra) < .0005 ? n : mezcla(sobra, n, k(parada === 'desgaste' ? .0 : 2.4)); }
    }
    const ang = mezcla(a[2], b[2], t) + sobra;

    // sitio en pantalla
    const caja = { x: mezcla(A.x, B.x, t), y: mezcla(A.y, B.y, t) - y, d: mezcla(A.d, B.d, t) }, px = 2 * 40 * Math.tan(9 * PI / 180) / vh;
    const s = caja.d * px / (2 * REF), R = U.uR.value, temb = v.wob * Math.sin(pasa * 1) * .055;
    const hunde = v.flat * U.uH.value * .42;
    raiz.scale.setScalar(s); raiz.position.set((caja.x - vw / 2) * px + (temb + v.quita * 1.15) * s, (vh / 2 - caja.y) * px - hunde * s + v.wob * Math.abs(Math.cos(pasa)) * .06 * s, 0);
    raiz.userData.px = caja.x; raiz.userData.py = caja.y;
    pose.rotation.set(v.rx, v.ry, 0, 'XYZ'); giro.rotation.z = ang;
    desvio.rotation.y = v.desv * .34 + temb * .9; desvio.position.z = v.desv * Math.sin(ahora / 520) * .16; desvio.rotation.z = 0;
    quita.position.set(v.quita * -.7, v.quita * .12, v.quita * 2.7); centro.visible = true;
    suelo.position.y = hunde; sombra.material.opacity = v.suelo; linea.material.opacity = v.linea; suelo.visible = v.suelo > .01; linea.visible = v.linea > .01; linea.material.map.offset.x = (pasa * .115) % 1;
    clavo.visible = v.clavo > .02; { const { an, R: r } = clavo.userData, sal = r + (1 - v.clavo) * 1.6; clavo.position.x = sal * Math.sin(an); clavo.position.y = sal * Math.cos(an); }
    plomo.visible = v.plomo > .02; { const pa = .9, pr = 1.98 + (1 - v.plomo) * 1.5; plomo.position.set(pr * Math.sin(pa), pr * Math.cos(pa), .86 + (1 - v.plomo) * 1.2); plomo.rotation.z = -pa; }
    U.uWear.value = Math.min(HONDO - .006, (8 - v.mm) * MM); U.uLin.value = 1 - suave((8 - v.mm) / 1.2); testigos.visible = enD > .05;
    { const g = suave((8 - v.mm) / 6.6); mTaco.color.copy(GOMA0).lerp(GOMA1, g); mFondo.color.copy(HONDO0).lerp(HONDO1, g); mTest.color.copy(TEST0).lerp(ROJO, g); } // la goma gastada se alisa y se agrisa
    U.uFlat.value = hunde; U.uEsc.value = s; hiBanda.value = v.hb; hiLado.value = v.hl; mLlanta.emissive.copy(ROJO).multiplyScalar(v.hr * .75); mLlanta.color.set('#d4d7da').lerp(ROJO, v.hr);
    raiz.updateMatrixWorld(true); U.uC.value.setFromMatrixPosition(raiz.matrixWorld); ax.set(0, 0, 1).transformDirection(desvio.matrixWorld); U.uAx.value.copy(ax);
    const L = R * s * 1.3; sol.position.copy(raiz.position).add(new Vector3(-6, 9, 13)); sol.target.position.copy(raiz.position); const sc = sol.shadow.camera; if (Math.abs(sc.right - L) > .05) { sc.left = sc.bottom = -L; sc.right = sc.top = L; sc.near = 1; sc.far = 40; sc.updateProjectionMatrix(); }

    const oculta = lejos || caja.y + caja.d * .6 < 0 || caja.y - caja.d * .6 > vh;
    if (oculta) { if (firma !== 'x') { rd.clear(); firma = 'x'; } return; }
    const fn = [caja.x, caja.y, caja.d, v.ry, v.rx, ang, v.mm, v.flat, v.clavo, v.wob ? pasa : 0, v.plomo, v.desv ? ahora : 0, v.quita, v.linea ? pasa : 0, v.suelo, v.hb, v.hl, v.hr, v.sr, v.sw].map(n => n.toFixed(4)).join();
    if (fn === firma) return; const seguidos = firma !== ''; firma = fn; rd.render(esc, cam);
    // si el equipo va justo, baja la nitidez en vez de ir a tirones
    if (seguidos && real > 30 && real < 200) { if (++lentos > 24 && dpr > .6) { dpr = Math.max(.6, dpr - .3); lentos = 0; if (dpr <= 1 && rd.shadowMap.enabled) { rd.shadowMap.enabled = false; esc.traverse(o => { if (o.material) o.material.needsUpdate = true; }); } mide(); } } else if (lentos) lentos -= .5;
  }
  construye(est.a, est.p, est.r, true); clave = `${est.a}/${est.p}/${est.r}`; mide();
  if (rd.compileAsync) await rd.compileAsync(esc, cam).catch(() => { }); // prepara la rueda sin congelar la página
  document.documentElement.classList.add('con-rueda');
  est.lista = true; est.v = v;
  requestAnimationFrame(cuadro);
  // un empujoncito al llegar: se ve que está viva y vuelve sola a su sitio
  if (!quieto && scrollY < 80) setTimeout(() => { if (!est.tocada) v.vel = 3.4; }, 500);
}
