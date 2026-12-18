// Level 11 Guardian: 6 tests for the security work (own field names, injection, escaping, headers, lockout, privacy). Run: node tests/test_security.js
'use strict';
const path = require('path');
const assert = require('assert');
const ROOT = path.dirname(__dirname);
const S = require(path.join(ROOT, 'tools/sec_check.js'));
const { check } = require(path.join(ROOT, 'tools/inject.js'));
const { validate } = require(path.join(ROOT, 'app/check.js'));
const { FIELDS } = require(path.join(ROOT, 'app/core.js'));
const { inputs } = require(path.join(ROOT, 'tools/seed.js'));

const T = [];
const test = (name, fn) => T.push([name, fn]);
test('a field named constructor or __proto__ is refused', () => {
  for (const k of ['constructor', 'toString', '__proto__']) {
    const x = JSON.parse(JSON.stringify(inputs(1)[0]).slice(0, -1) + `,"${k}":1}`);
    assert.ok(validate(x, FIELDS)[1].some((e) => e.startsWith('unknown field')), k);
  }
});
test('no live formulas, store intact', () => { const [, live, broken, saved] = check(); assert.strictEqual(live, 0); assert.strictEqual(broken, 0); assert.ok(saved > 0); });
test('page escapes every payload', () => { const [, live, esc] = S.xss(); assert.strictEqual(live, 0); assert.ok(esc > 0); });
test('security headers', () => { const [hd, nostore] = S.headers(); assert.ok(Object.values(hd).every(Boolean), JSON.stringify(hd)); assert.ok(nostore); });
test('wrong-key lockout', () => { const [locked, later, other] = S.lockout(); assert.strictEqual(locked, 429); assert.notStrictEqual(later, 429); assert.notStrictEqual(other, 429); });
test('strangers see no inputs', () => {
  const pv = S.privacy(); assert.ok(Object.keys(pv).length > 0);
  for (const [r, [stranger, owner]] of Object.entries(pv)) { assert.ok(!stranger, r); assert.ok(owner, r); }
});

(async () => {
  let ok = 0;
  for (const [name, fn] of T) {
    try { await fn(); ok += 1; console.log(`ok   ${name}`); } catch (e) { console.log(`FAIL ${name}: ${e.message}`); }
  }
  console.log(`${ok} of ${T.length} tests pass`);
  process.exitCode = ok === T.length ? 0 : 1;
})();
