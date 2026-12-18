// tools/deploy.js (Level 8 Deployer): copy a build into deploy_area/releases/NNN-v<VERSION>/, start it, and switch CURRENT to it
// ONLY if the health gate passes (health 200, ready 200, the right version). A bad release never goes live.
// deploy_area/ plays the server here; on a real host the same steps run in your deploy job. Usage: node tools/deploy.js
'use strict';
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const ROOT = path.dirname(__dirname);
const AREA = path.join(ROOT, 'deploy_area');
const KEEP = 3;   // good releases kept for rollback
const CHILD = "const fs = require('fs'); const { server } = require('./app/serve2.js'); const { makeKey } = require('./app/auth.js');\n"
  + "fs.mkdirSync('data', { recursive: true }); const s = server({ dbPath: 'data/app.jsonl', keys: [makeKey()] });\n"
  + "s.listen(0, '127.0.0.1', () => console.log(s.address().port));\n";

const current = (area = AREA) => (fs.existsSync(path.join(area, 'CURRENT')) ? fs.readFileSync(path.join(area, 'CURRENT'), 'utf8').trim() : '');
const good = (area = AREA) => (fs.existsSync(path.join(area, 'GOOD')) ? fs.readFileSync(path.join(area, 'GOOD'), 'utf8').split(/\s+/).filter(Boolean) : []);

function start(folder) {   // starts the release in its own process (as a host would): { p, base } or null
  const env = Object.assign({}, process.env);
  for (const n of ['PARTNER_URL', 'PARTNER_TOKEN', 'WEBHOOK_SECRET']) if (!env[n]) env[n] = n === 'PARTNER_URL' ? 'http://127.0.0.1:9' : 'practice-' + n.toLowerCase();
  const p = spawn(process.execPath, ['-e', CHILD], { cwd: folder, env, stdio: ['ignore', 'pipe', 'ignore'] });
  return new Promise((ok) => {
    let buf = ''; const t = setTimeout(() => { p.kill(); ok(null); }, 15000);
    p.stdout.on('data', (c) => { buf += c; const m = buf.match(/^(\d+)\n/); if (m) { clearTimeout(t); ok({ p, base: `http://127.0.0.1:${m[1]}` }); } });
    p.on('exit', () => { clearTimeout(t); ok(null); });
  });
}

async function get(url) {
  try { const r = await fetch(url); return [r.status, await r.text()]; } catch (e) { return [0, '']; }
}

async function gate(folder, version) {   // the health gate: [[check, ok]] for health, ready and version
  const s = await start(folder);
  if (!s) return [['the server starts', false]];
  try {
    const v = await get(s.base + '/api/version'); let got = '';
    try { got = v[0] === 200 ? JSON.parse(v[1]).version : ''; } catch (e) { got = ''; }
    return [['health is 200', (await get(s.base + '/health'))[0] === 200], ['ready is 200', (await get(s.base + '/ready'))[0] === 200], [`version is ${version}`, got === version]];
  } finally {
    await new Promise((ok) => { s.p.once('exit', ok); s.p.kill(); });
  }
}

async function deploy(buildDir, area = AREA) {   // returns [live, release name, gate rows]
  const man = JSON.parse(fs.readFileSync(path.join(buildDir, 'MANIFEST.json'), 'utf8'));
  const rel = path.join(area, 'releases'); fs.mkdirSync(rel, { recursive: true });
  const n = Math.max(0, ...fs.readdirSync(rel).filter((x) => /^\d{3}/.test(x)).map((x) => Number(x.slice(0, 3)))) + 1;
  const name = `${String(n).padStart(3, '0')}-v${man.version}`;
  const dst = path.join(rel, name);
  fs.cpSync(buildDir, dst, { recursive: true });
  const rows = await gate(dst, man.version);
  const live = rows.every(([, ok]) => ok);
  if (live) {
    fs.writeFileSync(path.join(area, 'CURRENT'), name + '\n');
    const g = good(area).concat([name]);
    for (const old of g.slice(0, -KEEP)) fs.rmSync(path.join(rel, old), { recursive: true, force: true });
    fs.writeFileSync(path.join(area, 'GOOD'), g.slice(-KEEP).join('\n') + '\n');
  }
  fs.appendFileSync(path.join(area, 'deploy_log.jsonl'), JSON.stringify({ release: name, live, gate: rows, at: new Date().toISOString() }) + '\n');
  return [live, name, rows];
}

if (require.main === module) {
  (async () => {
    const { build } = require('./build.js');
    const [out] = build(); const [live, name, rows] = await deploy(out);
    for (const [c, ok] of rows) console.log((ok ? 'OK   ' : 'FAIL ') + c);
    console.log(`deploy: ${name} ${live ? 'is LIVE' : 'stopped by the health gate'}; CURRENT = ${current() || 'none'}`);
    process.exitCode = live ? 0 : 1;
  })();
}

module.exports = { AREA, current, good, start, gate, deploy };
