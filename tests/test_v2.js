// Unit tests for v2.0: 6 new features + 6 v1 rules that must never break. Run: node tests/test_v2.js
'use strict';
const path = require('path');
const assert = require('assert');
const ROOT = path.dirname(__dirname);
process.chdir(ROOT);
const { call } = require(path.join(ROOT, 'app/client.js'));
const { sample } = require(path.join(ROOT, 'app/core.js'));
const { SET } = require(path.join(ROOT, 'app/my_set.js'));
const { appWith, good } = require(path.join(ROOT, 'requests_v2.js'));

const T = [];
const test = (name, fn) => T.push([name, fn]);
const setUp = () => { const [app, key] = appWith(3); return { app, K: { 'X-API-Key': key }, get: (p, h) => call(app, 'GET', p, null, h) }; };

test('export csv', () => { const c = setUp(); const [st, , t] = c.get('/api/export.csv', c.K); assert.strictEqual(st, 200); assert.strictEqual(t.trim().split('\n').length, 4); });
test('export needs key', () => assert.strictEqual(setUp().get('/api/export.csv')[0], 401));
test('search limit', () => { const c = setUp(); assert.strictEqual(JSON.parse(c.get('/api/search?limit=2')[2]).count, 2); assert.strictEqual(c.get('/api/search?limit=101')[0], 400); });
test('stats add up', () => { const s = JSON.parse(setUp().get('/api/stats')[2]); assert.strictEqual(Object.values(s.labels).reduce((a, b) => a + b, 0), s.total); });
test('batch mixed', () => { const c = setUp(); const [st, , t] = call(c.app, 'POST', '/api/batch', [good(1)[0], { nope: 1 }], c.K); const r = JSON.parse(t); assert.deepStrictEqual([st, r.done, r.failed], [200, 1, 1]); });
test('answer codes', () => { const c = setUp(); assert.deepStrictEqual(['1', '999', 'x'].map((x) => c.get('/api/answer?id=' + x)[0]), [200, 404, 400]); });
test('v1 health', () => assert.strictEqual(setUp().get('/health')[0], 200));
test('v1 predict needs key', () => assert.strictEqual(call(setUp().app, 'POST', '/api/predict', sample(SET, 2))[0], 401));
test('v1 bad input', () => { const c = setUp(); assert.strictEqual(call(c.app, 'POST', '/api/predict', {}, c.K)[0], 400); });
test('v1 body limit', () => { const c = setUp(); assert.strictEqual(call(c.app, 'POST', '/api/batch', 'x'.repeat(20000), c.K)[0], 413); });
test('v1 page escapes', () => { const c = setUp(); const form = Object.assign(sample(SET, 3), { '<b>x</b>': '1' }); assert.ok(!call(c.app, 'POST', '/', form, {}, true)[2].includes('<b>x</b>')); });
test('v1 metrics count', () => { const c = setUp(); c.get('/api/stats'); assert.ok(JSON.parse(c.get('/metrics')[2]).requests >= 4); });

let ok = 0;
for (const [name, fn] of T) {
  try { fn(); ok += 1; console.log(`ok   ${name}`); } catch (e) { console.log(`FAIL ${name}: ${e.message}`); }
}
console.log(`${ok} of ${T.length} tests pass`);
process.exitCode = ok === T.length ? 0 : 1;
