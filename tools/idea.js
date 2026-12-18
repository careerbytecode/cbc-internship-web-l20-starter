// Level 15 Innovator: your own idea, built into your app. People get an answer from your app but cannot see what would
// change it. The idea: "Try other values" (what-if): keep the input, change ONE field to values real people used, and show
// which answers change; explain() ranks the fields by how often they change the answer. Plain Node.js. CareerByteCode Team.
'use strict';
const path = require('path');
const ROOT = path.dirname(__dirname);
const core = () => require(path.join(ROOT, 'app/core.js'));
const NAMES = ['Asha', 'Ravi', 'Meena', 'Arjun', 'Divya', 'Karthik', 'Priya', 'Sanjay', 'Lakshmi', 'Vikram'];
const PAINS = [['what', 'I got an answer, but I do not know what to change to get a better one'], ['why', 'I want to know which part of my input matters most'],
  ['compare', 'I want to compare two inputs side by side'], ['save', 'I want to save answers I like'], ['share', 'I want to send my answer to a friend']];
// [idea, pain it solves, reach = people a month out of 1000, impact 1-3, confidence 0.5-1, effort in days]
const IDEAS = [['Try other values (what-if)', 'what', 600, 3, 0.8, 3], ['Which field matters most (explain)', 'why', 500, 2, 0.8, 2],
  ['Compare two inputs', 'compare', 300, 2, 0.7, 3], ['Saved answers', 'save', 250, 1, 0.9, 2],
  ['Share link', 'share', 200, 1, 0.9, 1], ['Answer in Tamil and Hindi', 'lang', 400, 2, 0.5, 8]];

function personas(set) {   // 5 people who use your app (the 'what' pain shows up 4 or 5 times)
  const out = [];
  for (let k = 0; k < 5; k++) {
    const pains = (k + set) % 5 !== 0 || k === 0 ? ['what'] : [];
    pains.push(PAINS[1 + ((set + k) % 4)][0]);
    out.push([NAMES[(set + k * 3) % NAMES.length], pains]);
  }
  return out;
}
const rice = (r, i, c, e) => Math.round(r * i * c / e);
const scored = () => IDEAS.map(([n, p, r, i, c, e]) => [rice(r, i, c, e), n, p]).sort((a, b) => b[0] - a[0] || (a[1] < b[1] ? 1 : -1));

function valuesFor(field, set, n = 5, base) {   // n values of one field that real people used (your own set's samples), spread out
  const seen = [];
  for (let k = 0; k < 60; k++) {
    const v = core().sample(set, k)[field];
    if (v !== undefined && v !== null && JSON.stringify(v) !== JSON.stringify(base) && !seen.some((s) => JSON.stringify(s) === JSON.stringify(v))) seen.push(v);
  }
  if (seen.length && seen.every((v) => typeof v === 'number')) {
    seen.sort((a, b) => a - b);
    if (seen.length > n) return Array.from({ length: n }, (_, i) => seen[Math.round(i * (seen.length - 1) / (n - 1))]);
  }
  return seen.slice(0, n);
}

const same = (a, b) => JSON.stringify(a && a.label !== undefined ? a.label : a) === JSON.stringify(b && b.label !== undefined ? b.label : b);

function whatif(x, field, set, n = 5) {   // [base answer, [[value, answer, changed]]]
  const { predict } = core(); const base = predict(x);
  return [base, valuesFor(field, set, n, x[field]).map((v) => { const o = predict(Object.assign({}, x, { [field]: v })); return [v, o, !same(o, base)]; })];
}

function explain(x, set, n = 5) {   // [[field, changes, tries]], the field that changes the answer most first
  const fs = Object.keys(core().FIELDS);
  return fs.map((f) => { const t = whatif(x, f, set, n)[1]; return [f, t.filter((r) => r[2]).length, t.length]; })
    .sort((a, b) => b[1] - a[1] || fs.indexOf(a[0]) - fs.indexOf(b[0]));
}

function pickField(set) { const fs = Object.keys(core().FIELDS); return fs[set % fs.length]; }

function badBodies(x, f) {   // 50 bad requests for POST /api/whatif
  const J = JSON.stringify;
  const BAD = ['', 'null', '[]', '{', '1', '"x"', J({ field: f }), J({ input: {}, field: f }), J({ input: x, field: 5 }), J({ input: x, field: f, limit: 0 }),
    J({ input: x, field: f, limit: 11 }), J({ input: x, field: f, limit: '5' }), J({ input: x, field: f, limit: true }), J({ input: [x], field: f }), J({ input: x, field: [f] })];
  return Array.from({ length: 50 }, (_, k) => (k < BAD.length * 2 ? BAD[k % BAD.length] : J({ input: Object.fromEntries(Object.entries(x).map(([kk, v]) => [kk, [v]])), field: f })));
}

function badRun(set) {   // [4xx answers, server errors] for the 50 bad bodies
  const { call } = require(path.join(ROOT, 'app/client.js')); const { makeApp2 } = require(path.join(ROOT, 'app/v2.js'));
  const os = require('os'); const fs = require('fs');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bad-'));
  const app = makeApp2({ dbPath: path.join(dir, 'b.jsonl'), keys: ['k1'], perMinute: 10000 });
  const codes = badBodies(core().sample(set, 0), pickField(set)).map((b) => call(app, 'POST', '/api/whatif', b, { 'X-API-Key': 'k1' })[0]);
  fs.rmSync(dir, { recursive: true, force: true });
  return [codes.filter((c) => c >= 400 && c < 500).length, codes.filter((c) => c >= 500).length];
}

module.exports = { NAMES, PAINS, IDEAS, personas, rice, scored, valuesFor, whatif, explain, pickField, badBodies, badRun };
