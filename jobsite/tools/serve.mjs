// Static dev server. node tools/serve.mjs [port]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.wasm': 'application/wasm' };
const SITE = process.env.SERVE_ROOT ? path.resolve(process.env.SERVE_ROOT) : ROOT; // SERVE_ROOT=dist tests a staged copy
export function serve(port = 0) { return new Promise((res) => { const s = http.createServer((q, r) => { const p = path.join(SITE, decodeURIComponent(q.url.split('?')[0])); const f = p.endsWith('/') ? p + 'index.html' : p; if (!f.startsWith(SITE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(f).pipe(r); }); s.listen(port, '127.0.0.1', () => res({ url: `http://127.0.0.1:${s.address().port}/`, close: () => s.close() })); }); }
if (process.argv[1] === fileURLToPath(import.meta.url)) serve(Number(process.argv[2]) || 8080).then((s) => console.log(s.url));
