/* Neumáticos Yemi: «horno» de la fachada. El taller no se mueve, así que su luz se calcula una sola vez y se guarda en el color de cada vértice.
 * Así toda la fachada se dibuja de una vez y casi sin coste. Las cifras salen de medir la escena con las luces de antes. */
import { BufferGeometry, Float32BufferAttribute, Color, Matrix4, Matrix3, Vector3, MeshBasicMaterial } from 'three';

const K = { px: [.433, .45, .478], nx: [.452, .46, .488], py: [.837, .848, .873], ny: [.15, .16, .186], pz: [.4, .417, .444], nz: [.329, .345, .376] }; // luz ambiente que llega a cada cara
const B = { px: .006, nx: .006, py: .013, ny: .001, pz: .005, nz: .003 }, SOL = [.847, .776, .688], D = new Vector3(26, 62, 52).normalize(), SUELO = [.323, .352, .392], H = new Vector3(0, .5, .87).normalize();
const CALIDO = [1.5, 1.36, 1.14], FRIO = [.40, .43, .48]; // color de la luz: dentro del taller y en la calle, al anochecer

/* color que se ve en una superficie: c color, n normal, sol 0-1 (cuánta luz de la calle le da), nave 1 = dentro del taller, con las lámparas encendidas, env reflejo del entorno, brillo de la goma */
export function luzDe(c, n, { sol = 1, env = .55, brillo = 0, nave = 0 } = {}, out = [0, 0, 0]) {
  const ejes = [[n.x > 0 ? 'px' : 'nx', n.x * n.x], [n.y > 0 ? 'py' : 'ny', n.y * n.y], [n.z > 0 ? 'pz' : 'nz', n.z * n.z]], s = Math.max(0, n.dot(D)) * sol, e = Math.max(0, n.dot(H)) ** 14 * brillo, rgb = [c.r, c.g, c.b];
  for (let i = 0; i < 3; i++) {
    const cielo = .27 * (SUELO[i] + (1 - SUELO[i]) * (.5 + .5 * n.y)); let k = 0, b = 0; for (const [q, p] of ejes) { k += K[q][i] * p; b += B[q] * p; }
    out[i] = rgb[i] * (cielo + (k - cielo) * env / .55 + s * SOL[i] * (nave ? 1 : .3)) + b * env / .55 + e; out[i] *= nave ? nave * CALIDO[i] : FRIO[i];
  }
  return out;
}
export class Horno {
  constructor() { this.p = []; this.c = []; this.i = []; }
  mete(geo, m, color, op) { // añade una pieza ya colocada
    const c = new Color(color), pos = geo.attributes.position, nor = geo.attributes.normal, o = this.p.length / 3, v = new Vector3(), n = new Vector3(), n3 = new Matrix3().getNormalMatrix(m), l = [0, 0, 0];
    for (let k = 0; k < pos.count; k++) { v.fromBufferAttribute(pos, k).applyMatrix4(m); n.fromBufferAttribute(nor, k).applyMatrix3(n3).normalize(); luzDe(c, n, op, l); this.p.push(v.x, v.y, v.z); this.c.push(l[0], l[1], l[2]); }
    const ix = geo.index.array; for (let k = 0; k < ix.length; k++) this.i.push(ix[k] + o); return this;
  }
  saca() {
    const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); return g;
  }
}
export const mHorno = new MeshBasicMaterial({ vertexColors: true });
export const M4 = (x, y, z) => new Matrix4().makeTranslation(x, y, z);
