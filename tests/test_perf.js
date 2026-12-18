// Level 10 Optimizer: 4 tests for the speed work (index, stats, cache, gzip). Run: node tests/test_perf.js
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const zlib = require('zlib');
const assert = require('assert');
const ROOT = path.dirname(__dirname);
const { call } = require(path.join(ROOT, 'app/client.js'));
const { LRU } = require(path.join(ROOT, 'app/cache.js'));
const { gzipApp } = require(path.join(ROOT, 'app/compress.js'));
const { makeApp2 } = require(path.join(ROOT, 'app/v2.js'));
const { seed } = require(path.join(ROOT, 'tools/seed.js'));
const { countReads } = require(path.join(ROOT, 'tools/reads.js'));

const T = [];
const test = (name, fn) => T.push([name, fn]);
const db = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'l10-')), 'p.jsonl'); seed(db, 300);

test('search by label reads only its rows', () => {
  const app = makeApp2({ dbPath: db, keys: [] }); const label = app.store.rows[0].label;
  const [, n] = countReads(app, () => call(app, 'GET', '/api/search?label=' + encodeURIComponent(label) + '&limit=5'));
  assert.ok(n <= 5, `read ${n} rows`);
});
test('stats match a count of every row', () => {
  const app = makeApp2({ dbPath: db, keys: [] }); const res = JSON.parse(call(app, 'GET', '/api/stats')[2]);
  const nums = app.store.rows.map((r) => r.output.score).filter((s) => typeof s === 'number');
  assert.strictEqual(res.total, app.store.rows.length);
  assert.strictEqual(res.avg_score, nums.length ? Math.round((nums.reduce((a, b) => a + b, 0) / nums.length) * 10) / 10 : null);
});
test('cache gives copies', () => {
  const c = new LRU(2); const a = c.get('k', () => ({ v: 1 })); a.v = 9;
  assert.deepStrictEqual(c.get('k', () => ({ v: 2 })), { v: 1 }); assert.deepStrictEqual([c.hits, c.misses], [1, 1]);
  c.get('a', () => ({})); c.get('b', () => ({})); assert.ok(!c.data.has('k'));
});
test('gzip only when asked and big', () => {
  const app = gzipApp(makeApp2({ dbPath: db, keys: [] }));
  const z = app.handle({ method: 'GET', path: '/api/search?limit=100', headers: { 'accept-encoding': 'gzip' }, body: '' });
  const p = app.handle({ method: 'GET', path: '/api/search?limit=100', headers: {}, body: '' });
  assert.strictEqual(z.headers['Content-Encoding'], 'gzip'); assert.ok(zlib.gunzipSync(z.body).equals(Buffer.from(p.body))); assert.ok(z.body.length < Buffer.byteLength(p.body));
});

(async () => {
  let ok = 0;
  for (const [name, fn] of T) {
    try { await fn(); ok += 1; console.log(`ok   ${name}`); } catch (e) { console.log(`FAIL ${name}: ${e.message}`); }
  }
  console.log(`${ok} of ${T.length} tests pass`);
  process.exitCode = ok === T.length ? 0 : 1;
})();
