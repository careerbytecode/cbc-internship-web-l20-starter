// tools/build.js (Level 8 Deployer): build ONCE, deploy the same build everywhere. Copies only what the server needs into
// dist/app-v<VERSION>/ and writes MANIFEST.json with a SHA-256 for every file. No tests, no data, no .env go into a build.
// Usage: node tools/build.js
'use strict';
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const ROOT = path.dirname(__dirname);
const DIRS = ['app', 'partner'];
const EXTRA = ['Dockerfile', '.dockerignore', 'render.yaml', '.env.example', 'openapi.json', 'CHANGELOG.md', 'package.json'];

const version = (root = ROOT) => fs.readFileSync(path.join(root, 'app', 'version.js'), 'utf8').match(/VERSION: '([^']+)'/)[1];
const sha = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');

function walk(dir, root, out) {
  if (!fs.existsSync(dir)) return out;
  for (const n of fs.readdirSync(dir).sort()) {
    const p = path.join(dir, n);
    if (fs.statSync(p).isDirectory()) walk(p, root, out); else out.push(path.relative(root, p).split(path.sep).join('/'));
  }
  return out;
}

function pick(root = ROOT) {
  const out = [];
  for (const d of DIRS) walk(path.join(root, d), root, out);
  for (const n of fs.readdirSync(root)) if (n.endsWith('.js') && fs.statSync(path.join(root, n)).isFile()) out.push(n);
  for (const n of EXTRA) if (fs.existsSync(path.join(root, n))) out.push(n);
  return out.sort();
}

function build(root = ROOT, out = null) {
  const ver = version(root);
  out = out || path.join(root, 'dist', `app-v${ver}`);
  fs.rmSync(out, { recursive: true, force: true });
  const man = {};
  for (const rel of pick(root)) {
    const dst = path.join(out, rel); fs.mkdirSync(path.dirname(dst), { recursive: true });
    fs.copyFileSync(path.join(root, rel), dst); man[rel] = sha(dst);
  }
  fs.writeFileSync(path.join(out, 'MANIFEST.json'), JSON.stringify({ version: ver, files: man }, null, 1));
  return [out, ver, man];
}

function verify(out) {   // files whose SHA-256 no longer matches MANIFEST.json ([] = exactly what was built)
  const man = JSON.parse(fs.readFileSync(path.join(out, 'MANIFEST.json'), 'utf8')).files;
  return Object.keys(man).filter((rel) => !fs.existsSync(path.join(out, rel)) || sha(path.join(out, rel)) !== man[rel]);
}

if (require.main === module) {
  const [out, ver, man] = build(); const bad = verify(out);
  console.log(`build: ${path.relative(ROOT, out).split(path.sep).join('/')} (v${ver}), ${Object.keys(man).length} files, manifest ${bad.length ? 'BROKEN: ' + bad.join(', ') : 'verified'}`);
  process.exitCode = bad.length ? 1 : 0;
}

module.exports = { build, verify, pick, version };
