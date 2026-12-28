// Sirve la web, le mete un guion que toca y baja solo, apunta lo que cuenta la página y fotografía la pantalla del iPhone simulado
import http from 'node:http'; import { readFileSync, appendFileSync, mkdirSync, existsSync, statSync } from 'node:fs'; import { execFile } from 'node:child_process'; import { extname, join } from 'node:path';
mkdirSync('salida', { recursive: true }); const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm' };
let n = 0, cola = Promise.resolve();
http.createServer((q, r) => {
  const u = new URL(q.url, 'http://x'); r.setHeader('cache-control', 'no-store');
  if (u.pathname === '/apunta') { let b = ''; q.on('data', d => b += d).on('end', () => { console.log(b); appendFileSync('salida/pagina.txt', b + '\n'); r.end('ok'); }); return; }
  if (u.pathname === '/foto') { const f = `salida/${String(n++).padStart(2, '0')}-${u.searchParams.get('n')}.jpg`; cola = cola.then(() => new Promise(s => execFile('xcrun', ['simctl', 'io', 'booted', 'screenshot', '--type=jpeg', f], { timeout: 30000 }, () => { r.end('ok'); s(); }))); return; }
  let p = join('.', decodeURIComponent(u.pathname)); if (existsSync(p) && statSync(p).isDirectory()) p = join(p, 'index.html'); if (!existsSync(p)) { r.statusCode = 404; return r.end(); }
  r.setHeader('content-type', T[extname(p)] || 'application/octet-stream'); let c = readFileSync(p); if (p.endsWith('v3/index.html')) c = c.toString().replace('<head>', '<head><script src="/.github/auto.js"></script>'); r.end(c);
}).listen(8000);
