/* Neumáticos Yemi: los tres coches. Son modelos libres (CC BY 4.0), limpios de logotipos y aligerados con fuente/coches/prepara.py (Blender) y comprime.mjs. El aviso legal cita a los autores:
 *   turismo   · «OPEL Astra GTC 2012», de Comrade1280 (sketchfab.com/comrade1280)
 *   SUV       · «Generic SUV», de 1d_inc (sketchfab.com/1d_inc)
 *   furgoneta · «FedEx van», de memoov (sketchfab.com/movartD)
 * Cada archivo trae una pieza por material, con el nombre del material; aquí se les da el acabado. Medidas en decímetros. */
import { Group, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, BoxGeometry, Color, DoubleSide } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

/* eje: centro de las ruedas · r0: radio de la rueda original (centro de la aleta) · via: centro de la goma · bajo: altura de los bajos · mat: matrículas [x, y, giro] */
export const COCHES = {
  utilitario: { url: 'turismo', ini: -20.9, fin: 20.9, ejeD: 11.83, ejeT: -13.36, r0: 3.3, via: 7.62, bajo: 1.9, techo: 14.1, luna: .8, mat: [[20.75, 4.7, .06], [-20.62, 5.2, 0]] },
  suv: { url: 'suv', ini: -21.5, fin: 21.5, ejeD: 13.13, ejeT: -11.9, r0: 3.6, via: 7.6, bajo: 2.4, techo: 17.7, luna: .6, mat: [[21.4, 5.1, 0], [-21.35, 8.8, 0]] },
  furgoneta: { url: 'furgoneta', ini: -20.7, fin: 20.7, ejeD: 12.77, ejeT: -13.17, r0: 3.31, via: 6.95, bajo: 2.5, techo: 17.6, luna: .955, mat: [[20.72, 5.55, 0], [-20.6, 7.15, 0]] },
};

const S = (color, o) => new MeshStandardMaterial({ color, ...o });
const comunes = {
  faro: S('#fff', { color: '#f4f8fc', transparent: true, opacity: .2, roughness: .03, envMapIntensity: 1.5, depthWrite: false }),
  ambar: S('#ff8a12', { roughness: .2, emissive: '#ff7a00', emissiveIntensity: .12 }),
  cromo: S('#d6dade', { metalness: 1, roughness: .16, envMapIntensity: 1.25 }), gris: S('#a4a9af', { metalness: .55, roughness: .42 }),
  negro: S('#121315', { roughness: .52, envMapIntensity: .75, side: DoubleSide }), goma: S('#0b0b0c', { roughness: .85, envMapIntensity: .5 }),
  interior: S('#3b3e43', { roughness: .8, envMapIntensity: .6 }), cuero: S('#232529', { roughness: .6, envMapIntensity: .7 }),
};

const carga = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), base = new URL('../coches/', import.meta.url).href;
/* Devuelve { grupo, C, pintura, luces } del coche pedido */
export async function traeCoche(id, matricula, calle, flojo) {
  const C = COCHES[id], g = new Group(), luz = { value: 0 };
  // sin tarjeta gráfica, la laca va en la misma capa: brilla parecido y cuesta la mitad
  const pintura = flojo ? new MeshStandardMaterial({ color: '#fff', metalness: .5, roughness: .24, envMap: calle, envMapIntensity: 1 }) : new MeshPhysicalMaterial({ color: '#fff', metalness: .5, roughness: .42, clearcoat: 1, clearcoatRoughness: .02, envMap: calle, envMapIntensity: .8 });
  pintura.onBeforeRender = () => { pintura.metalness = Math.min(pintura.color.r, pintura.color.g, pintura.color.b) > .5 ? .06 : .5; }; // el blanco, sin metalizar
  const m = {
    ...comunes, pintura,
    cristal: S('#fff', { color: '#0a0f12', transparent: C.luna < 1, opacity: C.luna, roughness: .03, metalness: 0, envMapIntensity: 1.7, depthWrite: C.luna > .9 }),
    rojo: S('#b3070f', { roughness: .12, envMapIntensity: 1.3, emissive: '#ff1208', transparent: true, opacity: .9 }), rojofondo: S('#8d040b', { roughness: .22, metalness: .2, emissive: '#ff1208' }),
    luz: S('#ffffff', { roughness: .2, emissive: '#fff6e0' }),
  };
  m.cristal.envMap = calle; for (const n of ['faro', 'cromo']) comunes[n].envMap = calle;
  const { scene } = await carga.loadAsync(base + C.url + '.glb');
  scene.traverse(o => { if (!o.isMesh) return; o.material = m[o.material.name.replace(/^m_/, '').replace(/\.\d+$/, '')] || m.negro; const t = o.material.transparent; if (t) o.renderOrder = o.material === m.faro ? 6 : 5; });
  g.add(scene);
  for (const [x, y, z] of C.mat) { const p = new Mesh(new BoxGeometry(.07, 1.1, 5), [matricula, matricula, comunes.negro, comunes.negro, comunes.negro, comunes.negro]); p.position.set(x + Math.sign(x) * .04, y, 0); p.rotation.z = z; g.add(p); }
  // enciende faros y pilotos: 0 apagado, 1 encendido
  const luces = v => { if (v === luz.value) return; luz.value = v; m.luz.emissiveIntensity = .25 + v * 2.2; m.rojo.emissiveIntensity = m.rojofondo.emissiveIntensity = .05 + v * .75; comunes.faro.emissive = comunes.faro.emissive || new Color(); comunes.faro.emissive.set('#fff3d6').multiplyScalar(v); comunes.faro.opacity = .2 + v * .45; };
  luz.value = -1; luces(0);
  return { grupo: g, C, pintura, luces };
}
