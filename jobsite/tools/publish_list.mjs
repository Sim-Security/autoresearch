// Lists the files a published build needs (page, styles, modules, vendor), as JSON for the publisher.
//   node tools/publish_list.mjs            -> {files:[{as,path}], count, bytes}
//   node tools/publish_list.mjs --preload  -> refreshes the modulepreload block in index.html from the static import graph of src/main.js
import fs from 'node:fs'; import path from 'node:path'; import { ROOT } from './serve.mjs';
const walk = (d) => fs.readdirSync(path.join(ROOT, d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
if (process.argv.includes('--preload')) {
  const seen = new Set(); const visit = (f) => { if (seen.has(f) || !fs.existsSync(path.join(ROOT, f))) return; seen.add(f); if (f.startsWith('vendor/')) return; const s = fs.readFileSync(path.join(ROOT, f), 'utf8'); for (const m of s.matchAll(/^\s*(?:import|export)\s[^'"]*?from\s*['"](\.[^'"]+)['"]|^\s*import\s*['"](\.[^'"]+)['"]/gm)) visit(path.normalize(path.join(path.dirname(f), m[1] || m[2]))); };
  visit('src/main.js'); const tags = [...seen].map((f) => `<link rel="modulepreload" href="./${f}">`).join('\n'); const p = path.join(ROOT, 'index.html'); let h = fs.readFileSync(p, 'utf8'); const block = `<!-- preload -->\n${tags}\n<!-- /preload -->`;
  h = /<!-- preload -->[\s\S]*?<!-- \/preload -->/.test(h) ? h.replace(/<!-- preload -->[\s\S]*?<!-- \/preload -->/, block) : h.replace('</head>', block + '\n</head>'); fs.writeFileSync(p, h); console.log('preloading', seen.size, 'modules');
} else { const files = ['index.html', ...walk('src'), ...walk('vendor')].filter((f) => /\.(html|js|css|json|LICENSE)$/.test(f) && !/LICENSE$/.test(f)); console.log(JSON.stringify({ count: files.length, bytes: files.reduce((n, f) => n + fs.statSync(path.join(ROOT, f)).size, 0), files: files.map((f) => ({ as: f, path: path.join(ROOT, f) })) })); }
