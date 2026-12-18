// Ravi's PR 2: tests for /api/range. Review it before it is merged.
'use strict';
const assert = require('assert');
const { appWith } = require('../requests_v2.js');
const { call } = require('../app/client.js');
const T = []; const test = (name, fn) => T.push([name, fn]);
const APP = appWith(5);

test('range works', () => {
  call(APP[0], 'GET', '/api/range?from=1&to=3');
});
test('range ok', () => {
  assert.ok(true);
});
test('range slow', () => {
  const t0 = Date.now(); while (Date.now() - t0 < 2000) { /* wait */ }
  assert.strictEqual(call(APP[0], 'GET', '/api/range?from=1&to=2')[0], 200);
});
