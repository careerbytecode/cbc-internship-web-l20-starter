// The 6 feature requests for v2.0, each with its acceptance check (true = the feature works as the customer asked).
// Run all: node requests_v2.js   One: node requests_v2.js F3   (exit code 0 = accepted).
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = __dirname;
process.chdir(ROOT);
const { makeKey } = require('./app/auth.js');
const { call } = require('./app/client.js');
const { validate } = require('./app/check.js');
const { FIELDS, sample } = require('./app/core.js');
const { SET } = require('./app/my_set.js');

function good(n, start = 0) {   // the first n inputs of your set that pass the input check (some practice inputs are wrong on purpose)
  const out = [];
  for (let k = start; out.length < n && k < start + 300; k++) { const x = sample(SET, k); if (!validate(x, FIELDS)[1].length) out.push(x); }
  return out;
}

function appWith(n) {   // a fresh v2 app with n answers saved through the real API: [app, key]
  const { makeApp2 } = require('./app/v2.js');
  fs.mkdirSync('data', { recursive: true });
  if (fs.existsSync('data/req.jsonl')) fs.unlinkSync('data/req.jsonl');
  const key = makeKey(); const app = makeApp2({ dbPath: 'data/req.jsonl', keys: [key] });
  for (const x of good(n)) call(app, 'POST', '/api/predict', x, { 'X-API-Key': key });
  return [app, key];
}

const has = (name) => fs.existsSync(path.join(ROOT, 'app', `f_${name}.js`));
const J = (t) => JSON.parse(t);

function rExport() {         // F1: every answer as CSV, only with the key
  const [app, key] = appWith(3);
  const [st, , text] = call(app, 'GET', '/api/export.csv', null, { 'X-API-Key': key });
  const rows = text.trim().split('\n');
  return st === 200 && rows.length === 4 && rows[0].startsWith('id,') && call(app, 'GET', '/api/export.csv')[0] === 401;
}

function rSearch() {         // F2: newest first, a label filter, a safe limit
  const [app] = appWith(5);
  const [st, , text] = call(app, 'GET', '/api/search?limit=2');
  const res = st === 200 ? J(text).results : [];
  const lab = res.length ? res[0].output.label : '';
  const same = J(call(app, 'GET', '/api/search?limit=100&label=' + encodeURIComponent(lab))[2]).results;
  return st === 200 && res.length === 2 && res[0].id > res[1].id && same.every((r) => r.output.label === lab) && same.length >= 1
    && call(app, 'GET', '/api/search?limit=0')[0] === 400 && call(app, 'GET', '/api/search?limit=abc')[0] === 400;
}

function rStats() {          // F3: totals that add up
  const [app] = appWith(4);
  const [st, , text] = call(app, 'GET', '/api/stats');
  const s = st === 200 ? J(text) : {};
  return st === 200 && s.total === 4 && Object.values(s.labels).reduce((a, b) => a + b, 0) === 4;
}

function rBatch() {          // F4: up to 20 at once, each with its own answer or errors
  const [app, key] = appWith(0);
  const [st, , text] = call(app, 'POST', '/api/batch', [good(1)[0], {}], { 'X-API-Key': key });
  const r = st === 200 ? J(text) : { results: [{}, {}] };
  return st === 200 && r.results[0].ok && !r.results[1].ok && r.done === 1
    && call(app, 'POST', '/api/batch', Array(21).fill(good(1)[0]), { 'X-API-Key': key })[0] === 400
    && call(app, 'POST', '/api/batch', good(1))[0] === 401;
}

function rAnswer() {         // F5: one answer by id, clear errors
  const [app] = appWith(2);
  const [st, , text] = call(app, 'GET', '/api/answer?id=1');
  return st === 200 && J(text).id === 1 && call(app, 'GET', '/api/answer?id=999')[0] === 404 && call(app, 'GET', '/api/answer?id=x')[0] === 400;
}

function rDocs() {           // F6: every route is listed
  const [app] = appWith(0);
  const [st, , text] = call(app, 'GET', '/api/docs');
  const paths = new Set(st === 200 ? J(text).routes.map((r) => r.path) : []);
  return st === 200 && ['/api/predict', '/api/export.csv', '/api/search', '/api/stats', '/api/batch', '/api/answer', '/api/docs'].every((p) => paths.has(p));
}

const REQUESTS = [   // [id, what the customer asked, feature file, check]
  ['F1', 'Can I download all answers for a spreadsheet?', 'export', rExport],
  ['F2', 'Can I search the answers by label, newest first?', 'search', rSearch],
  ['F3', 'How many answers of each kind do we have?', 'stats', rStats],
  ['F4', 'Can I send 20 inputs in one call?', 'batch', rBatch],
  ['F5', 'Can I open one answer by its number?', 'answer', rAnswer],
  ['F6', 'Which routes does the API have?', 'docs', rDocs],
];

function run(id) {
  const r = REQUESTS.find((x) => x[0] === id);
  if (!r) throw new Error(`no request ${id}`);
  if (!has(r[2])) return false;
  try { return !!r[3](); } catch (e) { return false; }
}

if (require.main === module) {
  const ids = process.argv.slice(2).length ? process.argv.slice(2) : REQUESTS.map((r) => r[0]);
  const res = ids.map((i) => [i, run(i)]);
  for (const [i, ok] of res) console.log((ok ? 'DONE ' : 'TODO ') + i);
  process.exit(res.every(([, ok]) => ok) ? 0 : 1);
}

module.exports = { REQUESTS, run, appWith, good };
