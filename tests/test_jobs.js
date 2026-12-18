// Level 13 Architect: 6 tests for the job queue and the API contract. Run: node tests/test_jobs.js
'use strict';
const path = require('path');
const assert = require('assert');
const ROOT = path.dirname(__dirname);
const { Queue } = require(path.join(ROOT, 'app/jobs.js'));

const T = [];
const test = (name, fn) => T.push([name, fn]);
const fresh = () => { const clock = { t: 1000 }; return [new Queue(null, () => clock.t), clock]; };

test('a job runs and is done', () => { const [q] = fresh(); const id = q.add('ok', {}); assert.deepStrictEqual(q.runOnce({ ok: () => null }), [id, 'done']); });
test('nothing due = null', () => { const [q] = fresh(); assert.strictEqual(q.runOnce({}), null); });
test('3 failed tries = dead', () => {
  const [q, clock] = fresh(); const id = q.add('bad', {}); const bad = () => { throw new Error('no'); };
  for (const wait of [0, 2, 4]) { clock.t += wait; q.runOnce({ bad }); }
  assert.strictEqual(q.get(id).state, 'dead'); assert.strictEqual(q.get(id).tries, 3);
});
test('a failed job waits before the next try', () => {
  const [q] = fresh(); q.add('bad', {}); q.runOnce({ bad: () => { throw new Error('x'); } });
  assert.strictEqual(q.runOnce({ bad: () => null }), null);   // not due yet: it waits 2 seconds
});
test('the same key = one job', () => { const [q] = fresh(); assert.strictEqual(q.add('x', {}, 'k1'), q.add('x', {}, 'k1')); });
test('openapi.json matches every route', () => {
  const c = require(path.join(ROOT, 'tools/contract.js')).check(); assert.deepStrictEqual([c.missing, c.extra], [[], []]);
});

(async () => {
  let ok = 0;
  for (const [name, fn] of T) {
    try { await fn(); ok += 1; console.log(`ok   ${name}`); } catch (e) { console.log(`FAIL ${name}: ${e.message}`); }
  }
  console.log(`${ok} of ${T.length} tests pass`);
  process.exitCode = ok === T.length ? 0 : 1;
})();
