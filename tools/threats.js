// Threat model (Level 11 Guardian): lists every route of your app, who can call it, what it takes in and what could go wrong
// (STRIDE: Spoofing, Tampering, Repudiation, Information disclosure, Denial of service, Elevation of privilege).
// Usage: node tools/threats.js  (writes project/THREATS.md).
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.dirname(__dirname);

function rows() {   // [[method, path, needs key, takes input, risks]] for every route
  const { makeApp2 } = require(path.join(ROOT, 'app/v2.js')); const os = require('os');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'thr-')); const app = makeApp2({ dbPath: path.join(dir, 't.jsonl'), keys: ['k'] }); fs.rmSync(dir, { recursive: true, force: true });
  const V1 = [['GET', '/', false], ['POST', '/', false], ['GET', '/health', false], ['GET', '/metrics', false], ['GET', '/api/recent', false], ['POST', '/api/predict', true]];
  const all = V1.concat([...app.routes.values()].sort((a, b) => (a.PATH < b.PATH ? -1 : 1)).map((m) => [m.METHOD, m.PATH, !!m.NEED_KEY]));
  return all.map(([m, p, k]) => {
    const takes = m === 'POST' || ['/api/search', '/api/range', '/api/answer', '/api/export.csv'].includes(p); const risk = [];
    if (!k) risk.push('I: a stranger can read it');
    if (takes) risk.push('T: bad or hostile input');
    if (m === 'POST') risk.push('D: floods of calls');
    if (k) risk.push('S: guessed or stolen keys');
    if (p.startsWith('/hooks')) risk.push('S: fake partner events (signed with HMAC)');
    return [m, p, k, takes, risk];
  });
}

function write(file = 'project/THREATS.md') {
  const rs = rows();
  const lines = ['# Threat model (Level 11 Guardian)', '', 'Assets: the answers people saved, the API keys, the partner token and the webhook secret.', '',
    '| Route | Key | Takes input | What could go wrong |', '|---|---|---|---|']
    .concat(rs.map(([m, p, k, t, r]) => `| ${m} ${p} | ${k ? 'yes' : 'no'} | ${t ? 'yes' : 'no'} | ${r.join('; ')} |`))
    .concat(['', '## What I will check', '- Fuzz every route: bad input gets 4xx, never a crash and never accepted', '- Formula injection (CSV) and HTML injection',
      '- Security headers, wrong-key lockout, what strangers can read', '- Secrets and config, logs, a security check in CI']);
  fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true }); fs.writeFileSync(file, lines.join('\n') + '\n');
  return rs;
}

module.exports = { rows, write };
if (require.main === module) {
  const rs = write(); console.log(fs.readFileSync('project/THREATS.md', 'utf8'));
  console.log(`threats: ${rs.length} routes, ${rs.filter((r) => r[3]).length} take input, ${rs.filter((r) => r[2]).length} need a key`);
}
