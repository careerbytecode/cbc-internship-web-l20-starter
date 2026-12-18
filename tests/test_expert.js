// Level 16 Expert: 6 edge tests, one for each bug in tools/expert.js (B1 to B6). Run: node tests/test_expert.js
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const assert = require('assert');
const ROOT = path.dirname(__dirname);
const { RateLimit } = require(path.join(ROOT, 'app/auth.js'));
const { validate } = require(path.join(ROOT, 'app/check.js'));
const { FIELDS, sample } = require(path.join(ROOT, 'app/core.js'));
const { Store } = require(path.join(ROOT, 'app/store.js'));

const T = [];
const test = (name, fn) => T.push([name, fn]);
test('the smallest number is allowed', () => {   // B1
  for (const [name, f] of Object.entries(FIELDS)) if (f.type === 'int' || f.type === 'float') { const x = Object.assign({}, sample(1, 0), { [name]: f.min }); assert.deepStrictEqual(validate(x, FIELDS)[1], [], name); }
});
test('the longest text is allowed', () => {   // B2
  for (const [name, f] of Object.entries(FIELDS)) if (f.type === 'str') { const x = Object.assign({}, sample(1, 0), { [name]: 'a'.repeat(f.max_len || 200) }); assert.deepStrictEqual(validate(x, FIELDS)[1], [], name); }
});
test('the limit is exact', () => { const r = new RateLimit(3, () => 1000); assert.deepStrictEqual([1, 2, 3, 4].map(() => r.allow('k')), [true, true, true, false]); });   // B3
test('the limit window is a minute', () => {   // B4
  const c = { t: 1000 }; const r = new RateLimit(2, () => c.t); r.allow('k'); r.allow('k'); c.t += 30; assert.strictEqual(r.allow('k'), false);
});
test('recent is newest first', () => {   // B5
  const st = new Store(path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'ex-')), 't.jsonl'));
  const ids = [0, 1, 2].map((k) => st.save(sample(1, k), { label: String(k) })); assert.strictEqual(st.recent(1)[0].id, ids[2]);
});
test('empty is missing', () => {   // B6
  const name = Object.keys(FIELDS)[0]; const x = Object.assign({}, sample(1, 0), { [name]: '' }); assert.ok(validate(x, FIELDS)[1].includes(`${name}: missing`));
});

(async () => {
  let ok = 0;
  for (const [name, fn] of T) {
    try { await fn(); ok += 1; console.log(`ok   ${name}`); } catch (e) { console.log(`FAIL ${name}: ${e.message}`); }
  }
  console.log(`${ok} of ${T.length} tests pass`);
  process.exitCode = ok === T.length ? 0 : 1;
})();
