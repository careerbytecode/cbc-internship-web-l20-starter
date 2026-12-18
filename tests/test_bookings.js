// The client's 6 acceptance criteria as tests (Level 18 Consultant). Run: node tests/test_bookings.js
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const assert = require('assert');
const { load, weekly, table, rupees } = require(path.join(path.dirname(__dirname), 'app/bookings.js'));
const csv = (lines) => { const p = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'bk-')), 'b.csv'); fs.writeFileSync(p, 'date,service,amount,paid\n' + lines.join('\n') + '\n'); return p; };
const T = [];
const test = (name, fn) => T.push([name, fn]);
test('AC1 one row per week', () => { const [r] = load(csv(['2025-01-06,standard,400,yes', '2025-01-08,premium,600,yes', '2025-01-14,standard,400,yes'])); assert.deepStrictEqual(weekly(r).map((w) => w.week), ['2025-01-06', '2025-01-13']); });
test('AC2 Sunday is the end of the week', () => { const [r] = load(csv(['2025-01-12,standard,400,yes'])); assert.strictEqual(weekly(r)[0].week, '2025-01-06'); });
test('AC3 unpaid is not money', () => { const [r] = load(csv(['2025-01-06,standard,400,yes', '2025-01-07,standard,900,no'])); assert.strictEqual(weekly(r)[0].money, 400); });
test('AC4 most booked, ties A to Z', () => { const [r] = load(csv(['2025-01-06,premium,400,yes', '2025-01-07,express,400,yes'])); assert.strictEqual(weekly(r)[0].top, 'express'); });
test('AC5 broken rows skipped and counted', () => {
  const [r, bad] = load(csv(['2025-01-06,standard,400,yes', ',standard,400,yes', '2025-01-07,premium,four,yes', '2025-13-01,express,1,yes', '2025-01-08,family,,no']));
  assert.deepStrictEqual([r.length, bad], [1, [3, 4, 5, 6]]); assert.ok(table(weekly(r), bad).includes('4 skipped (lines 3, 4, 5, 6)'));
});
test('AC6 whole rupees', () => { assert.strictEqual(rupees(1250), 'Rs 1,250'); });
let ok = 0;
for (const [name, fn] of T) { try { fn(); ok++; console.log('ok   ' + name); } catch (e) { console.log('FAIL ' + name + ': ' + e.message); } }
console.log(`${ok} of ${T.length} tests pass`);
process.exitCode = ok === T.length ? 0 : 1;
