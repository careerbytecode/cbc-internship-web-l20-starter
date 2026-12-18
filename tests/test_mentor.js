// Level 14 Mentor: 6 tests for the mentoring tools. Run: node tests/test_mentor.js
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const assert = require('assert');
const { spawnSync } = require('child_process');
const ROOT = path.dirname(__dirname);
const M = require(path.join(ROOT, 'tools/mentor.js'));

const T = [];
const test = (name, fn) => T.push([name, fn]);
const old = M.ROOT;
const fresh = () => { M.ROOT = fs.mkdtempSync(path.join(os.tmpdir(), 'mt-')); M.setupMentee(1, true); };
const src = () => fs.readFileSync(path.join(M.ROOT, 'mentee', 'shop.js'), 'utf8');

test('finds all 6 mistakes', () => { fresh(); assert.deepStrictEqual(M.find(src()).map((x) => x[0]), ['M1', 'M2', 'M3', 'M4', 'M5', 'M6']); });
test('the fixed code is clean', () => { fresh(); M.session(1, 3); assert.deepStrictEqual(M.find(src()), []); });
test('a level-1 hint has no code', () => { for (const [c] of M.MISTAKES) assert.ok(!/[()[\]=]/.test(M.hints(c)[0]), c); });
test('sessions raise the tests', () => {
  fresh(); const seen = [1, 2, 3].map((n) => { M.session(1, n); return M.runTests()[0]; });
  assert.deepStrictEqual(seen, [...seen].sort((a, b) => a - b)); assert.strictEqual(seen[2], 6);
});
test('every error is explained', () => {
  fresh();
  for (const [name, snip] of M.ERRORS) assert.strictEqual(M.explain(spawnSync(process.execPath, ['-e', snip], { cwd: M.ROOT, encoding: 'utf8' }).stderr)[0], name);
});
test('each set has its own mentee', () => { assert.notDeepStrictEqual(M.menteeFor(1), M.menteeFor(2)); });

(async () => {
  let ok = 0;
  for (const [name, fn] of T) {
    try { await fn(); ok += 1; console.log(`ok   ${name}`); } catch (e) { console.log(`FAIL ${name}: ${e.message}`); }
  }
  M.ROOT = old;
  console.log(`${ok} of ${T.length} tests pass`);
  process.exitCode = ok === T.length ? 0 : 1;
})();
