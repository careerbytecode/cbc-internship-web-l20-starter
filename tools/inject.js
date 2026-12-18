// Injection check (Level 11 Guardian). Your app keeps answers in a JSON-lines file and exports them as CSV for spreadsheets.
// 1) Formula injection: a name like =HYPERLINK(...) must never reach a spreadsheet as a live formula.
// 2) The store: a new line or a quote in an input must never break the file (every line stays one answer).
// Usage: node tools/inject.js
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const ROOT = path.dirname(__dirname);
const PAYLOADS = ['=HYPERLINK("http://bad.example","click")', '+SUM(1,2)', '-2+3', '@cmd', 'line one\nline two', 'quote " and , comma'];

function check() {   // [payloads, formulas live in the CSV, broken store lines, answers kept]
  const { makeApp2 } = require(path.join(ROOT, 'app/v2.js')); const { inputs } = require(path.join(ROOT, 'tools/seed.js'));
  const { FIELDS } = require(path.join(ROOT, 'app/core.js'));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'inj-')); const db = path.join(dir, 'i.jsonl');
  try {
    const app = makeApp2({ dbPath: db, keys: ['k'], perMinute: 1e9 }); const base = inputs(1)[0];
    const strName = Object.keys(FIELDS).find((n) => FIELDS[n].type === 'str');
    let saved = 0;
    for (const p of PAYLOADS) {
      const x = Object.assign({}, base); if (strName) x[strName] = p;
      if (app.handle({ method: 'POST', path: '/api/predict', headers: { 'x-api-key': 'k' }, body: JSON.stringify(x) }).status === 200) saved++;
    }
    const csv = app.handle({ method: 'GET', path: '/api/export.csv', headers: { 'x-api-key': 'k' }, body: '' }).body;
    const cells = csv.split(/,|\n/).map((c) => c.replace(/^"/, ''));
    const live = cells.filter((c) => /^[=+\-@][A-Za-z(]/.test(c)).length;
    const lines = fs.readFileSync(db, 'utf8').split('\n').filter(Boolean);
    const broken = lines.filter((l) => { try { JSON.parse(l); return false; } catch (e) { return true; } }).length;
    return [PAYLOADS.length, live, broken, saved];
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}

module.exports = { PAYLOADS, check };
if (require.main === module) {
  const [n, live, broken, saved] = check();
  console.log(`inject: ${n} payloads, ${saved} saved, ${live} live formulas in the CSV, ${broken} broken store lines`);
  process.exit(live || broken ? 1 : 0);
}
