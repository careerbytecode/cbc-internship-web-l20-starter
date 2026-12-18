// Level 13 Architect: the API contract. openapi.json must list every route your app really has, with the app's version.
// check() lists the drift; update() fixes it (new routes get a summary to edit). Usage: node tools/contract.js. CareerByteCode Team.
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.dirname(__dirname);
const SPEC = path.join(ROOT, 'openapi.json');

function real() {
  const rs = require(path.join(ROOT, 'tools/threats.js')).rows();
  return [...new Set(rs.map(([m, p]) => m + ' ' + p))].sort();
}

const spec = () => (fs.existsSync(SPEC) ? JSON.parse(fs.readFileSync(SPEC, 'utf8')) : { openapi: '3.0.3', info: { title: 'my app', version: '0' }, paths: {} });

function version() {
  const f = path.join(ROOT, 'app/version.js'); delete require.cache[require.resolve(f)];
  return require(f).VERSION;
}

function check() {
  const s = spec(); const listed = [];
  for (const [p, ops] of Object.entries(s.paths)) for (const m of Object.keys(ops)) listed.push(m.toUpperCase() + ' ' + p);
  const r = real();
  return { missing: r.filter((x) => !listed.includes(x)), extra: listed.filter((x) => !r.includes(x)).sort(), version: [s.info.version, version()], routes: r.length };
}

function sortKeys(o) {
  if (Array.isArray(o)) return o.map(sortKeys);
  if (o && typeof o === 'object') return Object.keys(o).sort().reduce((a, k) => { a[k] = sortKeys(o[k]); return a; }, {});
  return o;
}

function update() {
  const s = spec(); const c = check();
  for (const x of c.missing) { const [m, p] = x.split(' '); (s.paths[p] = s.paths[p] || {})[m.toLowerCase()] = { summary: 'TODO: say what this route does', security: [] }; }
  for (const x of c.extra) { const [m, p] = x.split(' '); delete s.paths[p][m.toLowerCase()]; if (!Object.keys(s.paths[p]).length) delete s.paths[p]; }
  s.info.version = version();
  fs.writeFileSync(SPEC, JSON.stringify(sortKeys(s), null, 1) + '\n');
  return check();
}

module.exports = { real, spec, check, update, SPEC };
if (require.main === module) console.log(check());
