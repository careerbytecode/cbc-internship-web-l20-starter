// Seed a practice store (Level 10 Optimizer): fills data/perf.jsonl with N answers made by your own app from valid inputs of
// your set, so speed is measured on a realistic amount of data, never on your real one. Usage: node tools/seed.js [N]
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.dirname(__dirname);
const DB = path.join(ROOT, 'data', 'perf.jsonl');

function inputs(n = 50) {   // the first n inputs of your set that pass the input check
  const { FIELDS, SET, sample } = require(path.join(ROOT, 'app/core.js'));
  const { validate } = require(path.join(ROOT, 'app/check.js'));
  const out = [];
  for (let k = 0; out.length < n && k < 600; k++) { const x = sample(SET, k); if (!validate(x, FIELDS)[1].length) out.push(x); }
  return out;
}

function seed(file = DB, n = 3000) {   // a fresh store with n answers (the same 50 inputs, round and round): [n, labels]
  const { predict } = require(path.join(ROOT, 'app/core.js'));
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const xs = inputs(); const ys = xs.map((x) => predict(x));
  const lines = []; const labels = new Set();
  for (let i = 0; i < n; i++) {
    const y = ys[i % xs.length]; labels.add(String(y.label || ''));
    lines.push(JSON.stringify({ id: i + 1, at: Date.now(), input: xs[i % xs.length], output: y, label: String(y.label || '') }));
  }
  fs.writeFileSync(file, lines.join('\n') + '\n');
  return [n, [...labels].sort()];
}

module.exports = { DB, inputs, seed };
if (require.main === module) {
  const [n, labels] = seed(DB, Number(process.argv[2] || 3000));
  console.log(`seeded ${n} answers in data/perf.jsonl, labels: ${labels.join(', ')}`);
}
