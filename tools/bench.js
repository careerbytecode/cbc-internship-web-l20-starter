// Benchmark (Level 10 Optimizer): calls every main route of your app 40 times on the practice store and compares the 95th
// percentile time (p95) with its budget. Exit code 1 = a route is over budget (CI fails). Usage: node tools/bench.js
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.dirname(__dirname);
const BUDGETS = { '/': 250, '/api/stats': 100, '/api/search?limit=100': 150, '/api/search?label={LABEL}&limit=20': 50, '/api/export.csv': 400 };   // ms, p95
const RUNS = 40;
const p95 = (xs) => { const s = [...xs].sort((a, b) => a - b); return s[Math.max(0, Math.round(0.95 * s.length) - 1)]; };

function bench(db = null, runs = RUNS) {   // {route: [p95 ms, budget ms, ok]} on the practice store (seeded first if missing)
  const { makeKey } = require(path.join(ROOT, 'app/auth.js'));
  const { call } = require(path.join(ROOT, 'app/client.js'));
  const { makeApp2 } = require(path.join(ROOT, 'app/v2.js'));
  const { DB, seed } = require(path.join(ROOT, 'tools/seed.js'));
  db = db || DB;
  if (!fs.existsSync(db)) seed(db);
  const key = makeKey(); const app = makeApp2({ dbPath: db, keys: [key], perMinute: 100000 });
  const label = app.store.rows[0].label;
  const out = {};
  for (const [route, budget] of Object.entries(BUDGETS)) {
    const p = route.replace('{LABEL}', encodeURIComponent(label)); const times = [];
    for (let i = 0; i < runs; i++) {
      const t0 = process.hrtime.bigint(); const [st] = call(app, 'GET', p, null, { 'X-API-Key': key }); times.push(Number(process.hrtime.bigint() - t0) / 1e6);
      if (st !== 200) throw new Error(`${p} gave ${st}`);
    }
    const v = p95(times); out[route] = [Math.round(v * 10) / 10, budget, v <= budget];
  }
  return out;
}

module.exports = { BUDGETS, RUNS, p95, bench };
if (require.main === module) {
  const res = bench(); let good = 0;
  for (const [r, [v, b, ok]] of Object.entries(res)) { if (ok) good += 1; console.log(`${ok ? 'OK  ' : 'SLOW'} ${r.padEnd(40)} p95 ${v.toFixed(1).padStart(7)} ms  (budget ${b} ms)`); }
  fs.mkdirSync(path.join(ROOT, 'project'), { recursive: true });
  fs.writeFileSync(path.join(ROOT, 'project', 'BENCH.json'), JSON.stringify(Object.fromEntries(Object.entries(res).map(([r, [v, b]]) => [r, { p95_ms: v, budget_ms: b }])), null, 1));
  console.log(`bench: ${good} of ${Object.keys(res).length} routes within budget`);
  process.exitCode = good === Object.keys(res).length ? 0 : 1;
}
