// app/secure.js: security wrapper (Level 11 Guardian). Wraps any app: secureApp(makeApp2(...)).
// 1. Security headers on every answer (no framing, no outside scripts, no referrer, API answers never cached).
// 2. Wrong-key lockout: 10 wrong API keys from one address in a minute = that address waits (429). Others are not affected.
// 3. Privacy: without a valid key, public API answers never show what people typed (the "input" part is left out).
'use strict';
const { keyHash, keyOk } = require('./auth.js');

const HEADERS = { 'Content-Security-Policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; form-action 'self'",
  'X-Frame-Options': 'DENY', 'Referrer-Policy': 'no-referrer', 'Permissions-Policy': 'camera=(), microphone=(), geolocation=()' };
const MAX_FAILS = 10;

const strip = (x) => (Array.isArray(x) ? x.map(strip) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).filter(([k]) => k !== 'input').map(([k, v]) => [k, strip(v)])) : x);

function secureApp(app, { keys = null, clock = null, maxFails = MAX_FAILS } = {}) {
  const raw = keys !== null ? keys : String(process.env.APP_KEY || '').split(',').filter(Boolean);
  const hashes = raw.map(keyHash); const now = clock || (() => Date.now() / 1000); const fails = new Map();
  function handle(req) {
    const who = req.addr || '?'; const t = now();
    const recent = (fails.get(who) || []).filter((x) => t - x < 60); fails.set(who, recent);
    const key = (req.headers || {})['x-api-key'] || ''; const p = String(req.path || '/').split('?')[0];
    if (key && recent.length >= maxFails) {
      const body = JSON.stringify({ error: 'too many wrong keys from your address, wait a minute' });
      return { status: 429, headers: Object.assign({ 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': String(Buffer.byteLength(body)) }, HEADERS), body };
    }
    const res = app.handle(req);
    if (key && res.status === 401) recent.push(t);
    let body = res.body; const headers = Object.assign({}, res.headers);
    if ((req.method || 'GET') === 'GET' && p.startsWith('/api/') && String(headers['Content-Type'] || '').startsWith('application/json') && !keyOk(key, hashes)) {
      try { body = JSON.stringify(strip(JSON.parse(body))); } catch (e) { /* not JSON: leave it */ }
    }
    for (const [k, v] of Object.entries(HEADERS)) if (!(k in headers)) headers[k] = v;
    if (p.startsWith('/api/')) headers['Cache-Control'] = 'no-store';
    headers['Content-Length'] = String(Buffer.byteLength(body));
    return { status: res.status, headers, body };
  }
  return { handle, metrics: app.metrics, store: app.store, routes: app.routes, fails };
}

module.exports = { HEADERS, MAX_FAILS, secureApp };
