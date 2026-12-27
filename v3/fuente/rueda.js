/* Neumáticos Yemi: piezas de la rueda en 3D (goma, llanta y disco). Medidas en decímetros: 205 mm = 2,05. */
import { BufferGeometry, Float32BufferAttribute, BoxGeometry, ExtrudeGeometry, Shape, CylinderGeometry, CircleGeometry, Mesh, MeshStandardMaterial, CanvasTexture, SRGBColorSpace, Color } from 'three';
export const PI = Math.PI, TAU = PI * 2;
export const HONDO = 0.165, MM = HONDO / 8, REF = 3.16; // tacos de 8 mm algo exagerados; radio de una 205/55 R16
export const mezcla = (a, b, t) => a + (b - a) * t;
export const suave = t => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };

/* ---------- geometría ---------- */
export function cierra(pos, nor, extra, idx) {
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
export function anillo(perfil, seg, lado = 1, espejo = false) {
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
export function banda(R, mw) {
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
export const lienzo = document.createElement('canvas'), relieve = document.createElement('canvas');
lienzo.width = relieve.width = 4096; lienzo.height = relieve.height = 256;
export function rotula(txt, rm, alto) {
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


/* ---------- llanta y disco ---------- */
export function montaLlanta(llanta, { mLlanta, mFondoLl, mNegro }) {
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
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#F5B81C'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#17438F'; x.font = '900 150px Unbounded, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('Y', 128, 136);
    const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 4;
    const tapa = new Mesh(new CircleGeometry(.3, 40), new MeshStandardMaterial({ map: t, roughness: .4, metalness: .1 })); tapa.position.z = zc + .045; llanta.add(tapa);
    const canto = new Mesh(anillo([[.33, zc - .05], [.33, zc + .03], [.3, zc + .045]].reverse(), 40, -1), mNegro); llanta.add(canto);
  }
}
export function montaDisco(centro, { mDisco, mFondoLl, mNegro, mAcero }) {
  // disco y buje: se quedan cuando la rueda sale
  {
    const d = new Mesh(anillo([[.62, -.2], [1.5, -.2], [1.52, -.23], [1.52, -.33], [1.5, -.36]], 96, -1), mDisco); d.receiveShadow = true;
    const camp = new Mesh(anillo([[.02, .02], [.55, .02], [.6, -.03], [.62, -.2]], 64, -1), mFondoLl); const buje = new Mesh(anillo([[0, .2], [.2, .2], [.22, .17], [.22, 0]], 40, -1), mNegro); centro.add(d, camp, buje);
    for (let k = 0; k < 5; k++) { const a = (k + .5) * TAU / 5, b = new Mesh(new CylinderGeometry(.05, .05, .32, 14), mAcero); b.rotation.x = PI / 2; b.position.set(.42 * Math.sin(a), .42 * Math.cos(a), .12); centro.add(b); }
  }
}
