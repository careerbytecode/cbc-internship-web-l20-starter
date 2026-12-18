// Level 13 Architect: facts about your own app for the design note, read from the code (routes, budgets, modules, requires,
// stored data). Usage: const { routes, section } = need('tools/arch.js') (the day scripts call it). CareerByteCode Team.
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const ROOT = path.dirname(__dirname);
const CALLS_PER_USER = 20;   // calls a person makes on a busy day (your guess: write why in DESIGN.md)
const PEAK = 3;              // the busiest hour is 3 times the average hour
const UPTIME = 99.5;         // percent of the month the app must answer

const routes = () => require(path.join(ROOT, 'tools/threats.js')).rows();
const budgets = () => Object.assign({}, require(path.join(ROOT, 'tools/bench.js')).BUDGETS);

function modules() {
  return fs.readdirSync(path.join(ROOT, 'app')).filter((f) => f.endsWith('.js') && f !== 'my_set.js').map((f) => f.slice(0, -3)).sort();
}

function imports() {   // [[from module, to module]] for every require('./x.js') between app modules
  const mods = new Set(modules()); const out = new Set();
  for (const m of mods) {
    const src = fs.readFileSync(path.join(ROOT, 'app', m + '.js'), 'utf8');
    for (const g of src.matchAll(/require\((?:'\.\/([a-z0-9_]+)\.js'|path\.join\(__dirname, '([a-z0-9_]+)\.js'\))/g)) {
      const to = g[1] || g[2];
      if (mods.has(to) && to !== m) out.add(m + '>' + to);
    }
  }
  return [...out].sort().map((x) => x.split('>'));
}

function schema() {   // [[file, [fields], [indexes]]] of what your app stores
  const { makeApp2 } = require(path.join(ROOT, 'app/v2.js'));
  const jobsFile = path.join(ROOT, 'app/jobs.js');
  const Queue = fs.existsSync(jobsFile) ? require(jobsFile).Queue : null;   // app/jobs.js comes on day 6
  const { sample, predict } = require(path.join(ROOT, 'app/core.js'));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sch-'));
  try {
    const app = makeApp2({ dbPath: path.join(dir, 'answers.jsonl'), keys: ['k'] }); const x = sample(1, 0); app.store.save(x, predict(x));
    const out = [['answers.jsonl (one JSON line per answer)', Object.keys(app.store.rows[0]), ['byLabel (rows per label)', 'totals (running counts)']]];
    if (Queue) { const q = new Queue(path.join(dir, 'jobs.json')); q.add('export', {}, 'k1'); out.push(['jobs.json (the job queue)', Object.keys(q.jobs[0]), ['ikey (one job per key)']]); }
    return out;
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}

function rowBytes(n = 200) {   // average size of one saved answer (one JSON line), from n answers of your own set
  const { predict, sample } = require(path.join(ROOT, 'app/core.js'));
  const { SET } = require(path.join(ROOT, 'app/my_set.js'));
  let sum = 0;
  for (let k = 0; k < n; k++) { const x = sample(SET, k); const o = predict(x); sum += Buffer.byteLength(JSON.stringify({ id: k + 1, at: Date.now(), input: x, output: o, label: String(o.label || '') })) + 1; }
  return Math.round(sum / n);
}

function capacity(users) {
  const b = Object.values(budgets()); const avgMs = b.reduce((a, c) => a + c, 0) / b.length;
  const perDay = users * CALLS_PER_USER;
  const peakPerS = perDay / 86400 * PEAK;
  const oneServer = 1000 / avgMs * 2;   // Node answers one call at a time; 2 processes within the average budget
  const maxUsers = Math.floor(oneServer / PEAK * 86400 / CALLS_PER_USER);
  const mbYear = perDay * 365 * rowBytes() / 1e6;
  return { perDay, peakPerS, oneServerPerS: oneServer, maxUsers, mbYear };
}

const ORDER = ['Requirements', 'Capacity', 'Architecture', 'Data model', 'Decisions', 'Slow work: the job queue', 'Failure modes', 'SLO and error budget', 'API contract', 'Review'];

function section(file, title, body) {   // write (or replace) one '## title' section of a markdown file; sections stay in ORDER
  fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true });
  const old = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
  const secs = {};
  for (const part of old.split('\n## ').slice(1)) { const i = part.indexOf('\n'); secs[part.slice(0, i)] = part.slice(i + 1).trim(); }
  secs[title] = body.trim();
  const rank = (t) => (ORDER.includes(t) ? ORDER.indexOf(t) : 99);
  const keys = Object.keys(secs).sort((a, b) => rank(a) - rank(b));
  fs.writeFileSync(file, '# Design note (Level 13 Architect)\n\n' + keys.map((t) => `## ${t}\n${secs[t]}\n\n`).join(''));
}

module.exports = { CALLS_PER_USER, PEAK, UPTIME, routes, budgets, modules, imports, schema, rowBytes, capacity, ORDER, section };
