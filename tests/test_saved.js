// Tests for app/saved.js. Run: node tests/test_saved.js   (ONLY=name1,name2 runs only those)
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const assert = require('assert');
const saved = require(path.join(path.dirname(__dirname), 'app/saved.js'));
const T = [];
const test = (name, fn) => T.push([name, fn]);
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'saved-'));

test('save_one', () => { assert.strictEqual(saved.save(tmp(), 'asha', 'price of rice', 1), true); });
test('save_counts', () => { const d = tmp(); saved.save(d, 'asha', 'a', 1); saved.save(d, 'asha', 'b', 2); assert.strictEqual(fs.readdirSync(d).length, 1); });
test('save_twice_people', () => { const d = tmp(); saved.save(d, 'asha', 'a', 1); saved.save(d, 'ravi', 'b', 2); assert.strictEqual(fs.readdirSync(d).length, 2); });

test('latest_newest_first', () => { const d = tmp(); saved.save(d, 'asha', 'old', 1); saved.save(d, 'asha', 'new', 2); assert.strictEqual(saved.latest(d, 'asha')[0], 'new'); });
test('page_lists', () => { assert.ok(saved.page(['tea']).includes('<li>tea</li>')); });

test('clear', () => { const d = tmp(); saved.save(d, 'asha', 'a', 1); assert.strictEqual(saved.clear(d, 'asha'), 1); });

test('limit', () => {
  const d = tmp();
  for (let k = 0; k < saved.LIMIT; k++) assert.strictEqual(saved.save(d, 'ravi', 'q' + k, k), true);
  assert.strictEqual(saved.save(d, 'ravi', 'one too many', 99), false);
});
test('name_with_dots', () => {
  const root = tmp(); const d = path.join(root, 'data');
  saved.save(d, '../outside', 'tea', 1);
  assert.deepStrictEqual(fs.readdirSync(root), ['data']);   // nothing written next to the data folder
});
test('people_apart', () => { const d = tmp(); saved.save(d, 'asha', 'mine', 1); saved.save(d, 'ravi', 'his', 2); assert.deepStrictEqual(saved.latest(d, 'asha'), ['mine']); });
test('escape', () => { assert.ok(!saved.page(['<script>alert(1)</script>']).includes('<script>')); });
test('clear_only_mine', () => { const d = tmp(); saved.save(d, 'asha', 'a', 1); saved.save(d, 'ravi', 'b', 2); saved.clear(d, 'asha'); assert.deepStrictEqual(saved.latest(d, 'ravi'), ['b']); });

test('limit_rule', () => {   // added after the mutation test: a changed limit rule must fail a test, for every set
  const sets = Array.from({ length: 20 }, (_, i) => i + 1);
  assert.deepStrictEqual(sets.map((s) => saved._limitFor(s)), sets.map((s) => 3 + (s % 5)));
});

(async () => {
  const only = process.env.ONLY ? process.env.ONLY.split(',') : null;
  let ok = 0; let ran = 0;
  for (const [name, fn] of T) {
    if (only && !only.includes(name)) continue;
    ran += 1;
    try { await fn(); ok += 1; console.log(`ok   ${name}`); } catch (e) { console.log(`FAIL ${name}: ${e.message}`); }
  }
  console.log(`${ok} of ${ran} tests pass`);
  process.exitCode = ok === ran ? 0 : 1;
})();
