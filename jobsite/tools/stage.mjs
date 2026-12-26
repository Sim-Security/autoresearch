// Copies exactly what gets published into a clean folder: node tools/stage.mjs /tmp/stage
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { ROOT } from './serve.mjs';
const out = path.resolve(process.argv[2] || '/tmp/stage'); fs.rmSync(out, { recursive: true, force: true }); const { files, bytes } = JSON.parse(execFileSync('node', [path.join(ROOT, 'tools/publish_list.mjs')], { maxBuffer: 1e8 }));
for (const f of files) { const d = path.join(out, f.as); fs.mkdirSync(path.dirname(d), { recursive: true }); fs.copyFileSync(f.path, d); } console.log(out, files.length, 'files', (bytes / 1e6).toFixed(1) + ' MB');
