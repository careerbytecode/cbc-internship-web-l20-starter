// Integration tests for v2.2: the partner client and the webhook. Run: node tests/test_integration.js
'use strict';
const path = require('path');
const assert = require('assert');
const ROOT = path.dirname(__dirname);
process.chdir(ROOT);
const partner = require(path.join(ROOT, 'app/partner.js'));
const { call } = require(path.join(ROOT, 'app/client.js'));
const { TOKEN, sign, start } = require(path.join(ROOT, 'partner/partner_api.js'));
const { appWith } = require(path.join(ROOT, 'requests_v2.js'));

const T = []; const test = (name, fn) => T.push([name, fn]);
async function use(mode) {
  const s = await start(mode); Object.assign(process.env, { PARTNER_URL: s.url, PARTNER_TOKEN: TOKEN, WEBHOOK_SECRET: 'whsec-test' }); partner.clearCache(); return s;
}

test('retry on 503', async () => {
  const s = await use('flaky'); try { assert.ok(await partner.sendNotice('hello')); assert.strictEqual(s.partner.notices.length, 1); } finally { s.server.close(); }
});
test('wait on 429', async () => {
  const s = await use('limit'); try { const ids = []; for (let i = 0; i < 5; i++) ids.push(await partner.sendNotice('m' + i)); assert.ok(ids.every(Boolean)); assert.strictEqual(s.partner.notices.length, 5); } finally { s.server.close(); }
});
test('idempotency key', async () => {
  const s = await use('ok'); try { const a = await partner.sendNotice('once', 'k-1'); const b = await partner.sendNotice('once', 'k-1'); assert.strictEqual(a, b); assert.strictEqual(s.partner.notices.length, 1); } finally { s.server.close(); }
});
test('etag cache', async () => {
  const s = await use('ok'); try { assert.strictEqual((await partner.getRates())[1], 'partner'); assert.strictEqual((await partner.getRates())[1], 'cache'); } finally { s.server.close(); }
});
test('webhook signature', async () => {
  const s = await use('ok'); try {
    const [app] = appWith(0); const body = JSON.stringify({ id: 'e1', type: 'delivered' });
    assert.strictEqual(call(app, 'POST', '/hooks/partner', body, { 'X-Signature': sign('whsec-test', body) })[0], 200);
    assert.strictEqual(call(app, 'POST', '/hooks/partner', body, { 'X-Signature': '0'.repeat(64) })[0], 401);
  } finally { s.server.close(); }
});
test('ready needs settings', async () => {
  const s = await use('ok'); try {
    const [app] = appWith(0); assert.strictEqual(call(app, 'GET', '/ready')[0], 200);
    const old = process.env.WEBHOOK_SECRET; delete process.env.WEBHOOK_SECRET;
    try { const [st, , t] = call(app, 'GET', '/ready'); assert.strictEqual(st, 503); assert.deepStrictEqual(JSON.parse(t).missing, ['WEBHOOK_SECRET']); } finally { process.env.WEBHOOK_SECRET = old; }
  } finally { s.server.close(); }
});

(async () => {
  let ok = 0;
  for (const [name, fn] of T) {
    try { await fn(); ok += 1; console.log(`ok   ${name}`); } catch (e) { console.log(`FAIL ${name}: ${e.message}`); }
  }
  console.log(`${ok} of ${T.length} tests pass`);
  process.exitCode = ok === T.length ? 0 : 1;
})();
