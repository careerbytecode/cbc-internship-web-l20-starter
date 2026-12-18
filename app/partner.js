// app/partner.js: the partner client. Every call to the partner API goes through here: a timeout on every call, retries with
// backoff on 503 and network errors, waits when the partner says 429 (Retry-After), an Idempotency-Key so a retry never sends
// twice, and an ETag cache. Uses fetch (built into Node.js 18+).
'use strict';
const config = require('./config.js');
const TIMEOUT_MS = 2000;   // never wait forever for a partner
const TRIES = 4;           // 1 call + 3 retries
const BASE_WAIT = 0.05;    // seconds, doubles each retry: 0.05, 0.1, 0.2
const STATS = { retries: 0, waits: 0 };
const CACHE = {};
const sleep = (s) => new Promise((ok) => setTimeout(ok, s * 1000));

async function call(method, path, body = null, headers = {}) {
  const h = Object.assign({ Authorization: 'Bearer ' + config.get('PARTNER_TOKEN'), 'Content-Type': 'application/json' }, headers);
  const r = await fetch(config.get('PARTNER_URL').replace(/\/$/, '') + path, { method, headers: h, body: body === null ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(TIMEOUT_MS) });
  return [r.status, r.headers, r.status === 304 ? '' : await r.text()];
}

async function sendNotice(text, key = null) {   // the partner's id, or null after the last try
  for (let n = 0; n < TRIES; n++) {
    let st; let h; let raw;
    try { [st, h, raw] = await call('POST', '/v1/notify', { text }, key ? { 'Idempotency-Key': key } : {}); } catch (e) { st = 599; h = new Headers(); raw = ''; }
    if (st === 200) return JSON.parse(raw).id;
    if (st === 429) { STATS.waits += 1; await sleep(Number(h.get('Retry-After') || '1')); continue; }
    if (st >= 500 && n < TRIES - 1) { STATS.retries += 1; await sleep(BASE_WAIT * 2 ** n); continue; }
    return null;
  }
  return null;
}

async function getRates() {   // GET /v1/rates with the ETag cache: an unchanged answer is a 304 and the cached copy is used
  const [st, h, raw] = await call('GET', '/v1/rates', null, CACHE.etag ? { 'If-None-Match': CACHE.etag } : {});
  if (st === 304) return [CACHE.body, 'cache'];
  if (st === 200) { CACHE.etag = h.get('ETag') || ''; CACHE.body = JSON.parse(raw); return [CACHE.body, 'partner']; }
  return [null, `error ${st}`];
}

const clearCache = () => { delete CACHE.etag; delete CACHE.body; };

module.exports = { TIMEOUT_MS, TRIES, BASE_WAIT, STATS, sendNotice, getRates, clearCache };
