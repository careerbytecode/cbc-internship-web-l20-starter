// Team tests for v2.1 (Ravi's PR 2, fixed after review): /api/range and /api/version. Run: node tests/test_team.js
'use strict';
const path = require('path');
const assert = require('assert');
const ROOT = path.dirname(__dirname);
process.chdir(ROOT);
const { call } = require(path.join(ROOT, 'app/client.js'));
const { appWith } = require(path.join(ROOT, 'requests_v2.js'));

const T = [];
const test = (name, fn) => T.push([name, fn]);
const fresh = () => appWith(5)[0];   // a fresh app for every test: no test depends on another
const get = (app, p) => { const [st, , t] = call(app, 'GET', p); return [st, st === 200 ? JSON.parse(t) : {}]; };

test('range gives ids in order', () => {
  const [st, r] = get(fresh(), '/api/range?from=2&to=4');
  assert.strictEqual(st, 200); assert.deepStrictEqual(r.results.map((x) => x.id), [2, 3, 4]);
});
test('range caps rows', () => {
  assert.strictEqual(get(fresh(), '/api/range?from=1&to=51')[0], 400);
});
test('range bad numbers', () => {
  const a = fresh(); assert.strictEqual(get(a, '/api/range?from=x&to=3')[0], 400); assert.strictEqual(get(a, '/api/range?from=4&to=2')[0], 400);
});
test('version route', () => {
  const { VERSION } = require(path.join(ROOT, 'app/version.js'));
  const [st, r] = get(fresh(), '/api/version');
  assert.strictEqual(st, 200); assert.strictEqual(r.version, VERSION); assert.ok(r.features >= 8);
});

let ok = 0;
for (const [name, fn] of T) {
  try { fn(); ok += 1; console.log(`ok   ${name}`); } catch (e) { console.log(`FAIL ${name}: ${e.message}`); }
}
console.log(`${ok} of ${T.length} tests pass`);
process.exitCode = ok === T.length ? 0 : 1;
