// Level 15 Innovator: 6 tests for your own idea (Try other values). Run: node tests/test_idea.js
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const assert = require('assert');
const ROOT = path.dirname(__dirname);
const { call } = require(path.join(ROOT, 'app/client.js'));
const { FIELDS, sample } = require(path.join(ROOT, 'app/core.js'));
const { makeApp2 } = require(path.join(ROOT, 'app/v2.js'));
const { scored, valuesFor } = require(path.join(ROOT, 'tools/idea.js'));

const T = [];
const test = (name, fn) => T.push([name, fn]);
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'idea-'));
const app = makeApp2({ dbPath: path.join(dir, 'i.jsonl'), keys: ['k1'], perMinute: 1000 });
const x = sample(1, 0); const f = Object.keys(FIELDS)[0];
const post = (body, key = true) => call(app, 'POST', '/api/whatif', JSON.stringify(body), key ? { 'X-API-Key': 'k1' } : {});

test('tries other values', () => {
  const [st, , b] = post({ input: x, field: f }); const r = JSON.parse(b);
  assert.strictEqual(st, 200); assert.ok(r.tries.length); assert.ok(!r.tries.some((t) => JSON.stringify(t.value) === JSON.stringify(x[f])));
});
test('changed answers first', () => { const fl = JSON.parse(post({ input: x, field: f })[2]).tries.map((t) => t.changed); assert.deepStrictEqual(fl, [...fl].sort((a, b) => Number(b) - Number(a))); });
test('ranks every field', () => { assert.deepStrictEqual(JSON.parse(post({ input: x })[2]).rank.map((r) => r.field).sort(), Object.keys(FIELDS).sort()); });
test('bad requests are 400', () => { for (const body of [{ input: x, field: 'nope' }, { input: {}, field: f }, { input: x, limit: 11 }]) assert.strictEqual(post(body)[0], 400, JSON.stringify(body)); });
test('needs the key', () => { assert.strictEqual(post({ input: x, field: f }, false)[0], 401); });
test('RICE and values', () => { assert.ok(scored()[0][1].startsWith('Try other values')); assert.ok(valuesFor(f, 1, 5).length <= 5); });

(async () => {
  let ok = 0;
  for (const [name, fn] of T) {
    try { await fn(); ok += 1; console.log(`ok   ${name}`); } catch (e) { console.log(`FAIL ${name}: ${e.message}`); }
  }
  fs.rmSync(dir, { recursive: true, force: true });
  console.log(`${ok} of ${T.length} tests pass`);
  process.exitCode = ok === T.length ? 0 : 1;
})();
