// app/f_hook.js: Webhook: POST /hooks/partner receives events from the partner. Only a correct X-Signature (HMAC-SHA256 of the body with WEBHOOK_SECRET) is accepted; an event id seen before is ignored.
'use strict';
const crypto = require('crypto');
const config = require('./config.js');
const METHOD = 'POST'; const PATH = '/hooks/partner'; const NEED_KEY = false;
const DOES = 'Signed webhook events from the partner, each once';

function handle(ctx, query, body) {
  const secret = config.get('WEBHOOK_SECRET'); const sig = String((ctx.headers || {})['x-signature'] || '');
  const good = secret ? crypto.createHmac('sha256', secret).update(body).digest('hex') : '';
  if (!secret || sig.length !== good.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(good))) return [401, { error: 'bad signature' }];
  let ev; try { ev = JSON.parse(body); } catch (e) { ev = null; }
  if (!ev || ev.id === undefined || ev.type === undefined) return [400, { error: 'send JSON with id and type' }];
  const seen = ctx.store.hooks || (ctx.store.hooks = new Map());   // event id -> type (a real app keeps them in its database)
  const again = seen.has(String(ev.id));
  if (!again) seen.set(String(ev.id), String(ev.type));
  return [200, { ok: true, again }];
}

module.exports = { METHOD, PATH, NEED_KEY, DOES, handle };
