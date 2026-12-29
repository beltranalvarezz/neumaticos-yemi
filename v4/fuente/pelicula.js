/* Neumáticos Yemi: «película» del recorrido, para equipos sin tarjeta gráfica (o muy justos).
 * Dibujar el 3D mientras se baja da tirones en ellos. Así que, con la página quieta, se dibujan los pasos del recorrido uno a uno y se guardan como fotos;
 * al bajar solo se cambia de foto, que casi no cuesta y se ve igual de nítido. En cuanto la página para, vuelve el 3D de verdad. */
export const PASOS = 20; // fotos entre una parada y la siguiente
export function Pelicula(marco) {
  const cv = document.createElement('canvas'), x = cv.getContext('2d', { alpha: false }); cv.id = 'pelicula'; cv.setAttribute('aria-hidden', 'true'); cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;visibility:hidden'; marco.querySelector('canvas').after(cv);
  const fotos = new Map(), VENTANA = 7; let puesta = '', haciendo = 0;
  // un trabajador aparte las comprime, para no gastar memoria ni parar la página
  const codigo = 'onmessage=async e=>{const {k,b}=e.data,c=new OffscreenCanvas(b.width,b.height);c.getContext("2d",{alpha:false}).drawImage(b,0,0);b.close();postMessage({k,f:await c.convertToBlob({type:"image/jpeg",quality:.92})})}';
  const obrero = new Worker(URL.createObjectURL(new Blob([codigo], { type: 'text/javascript' })));
  obrero.onmessage = e => { haciendo--; const f = fotos.get(e.data.k); if (f) f.blob = e.data.f; };
  const abre = f => { if (f.bmp || f.abriendo || !f.blob) return; f.abriendo = true; createImageBitmap(f.blob).then(b => { f.abriendo = false; f.bmp = b; }, () => { f.abriendo = false; }); };
  return {
    cv, tiene: k => fotos.has(k), libre: () => haciendo < 2,
    mete(k, lienzo) { const f = {}; fotos.set(k, f); haciendo++; createImageBitmap(lienzo).then(b => obrero.postMessage({ k, b }, [b]), () => { haciendo--; fotos.delete(k); }); if (fotos.size > 260) { const v = fotos.keys().next().value; fotos.get(v).bmp?.close(); fotos.delete(v); } },
    // deja abiertas las fotos de alrededor y cierra las demás
    acerca(n, clave, total) { const cerca = new Set(); for (let d = 0; d <= VENTANA; d++) for (const s of d ? [n + d, n - d] : [n]) { if (s < 0 || s >= total) continue; const f = fotos.get(clave(s)); if (f) { cerca.add(f); abre(f); } } for (const f of fotos.values()) if (f.bmp && !cerca.has(f)) { f.bmp.close(); f.bmp = null; } },
    // pone la foto n o, si aún no está, la más cercana que haya
    pon(n, clave, total) { for (let d = 0; d < total; d++) for (const s of d ? [n - d, n + d] : [n]) { if (s < 0 || s >= total) continue; const k = clave(s), f = fotos.get(k); if (!f?.bmp) continue; if (k !== puesta) { puesta = k; if (cv.width !== f.bmp.width || cv.height !== f.bmp.height) { cv.width = f.bmp.width; cv.height = f.bmp.height; } x.drawImage(f.bmp, 0, 0); } cv.style.visibility = 'visible'; return true; } return false; },
    // tapa con lo que se ve ahora mismo mientras por debajo se dibujan otras posturas
    tapa(lienzo) { if (cv.width !== lienzo.width || cv.height !== lienzo.height) { cv.width = lienzo.width; cv.height = lienzo.height; } x.drawImage(lienzo, 0, 0); puesta = ''; cv.style.visibility = 'visible'; },
    quita() { cv.style.visibility = 'hidden'; },
  };
}
