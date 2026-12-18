// app/v2.js: version 2 of your app: the v1.1 app plus every feature file app/f_*.js (each file adds one route). Nothing to install.
// Run it: node app/serve2.js (PORT and APP_KEY come from the environment). Test it: const { makeApp2 } = require('./app/v2.js').
'use strict';
const fs = require('fs');
const path = require('path');
const { RateLimit, keyHash, keyOk } = require('./auth.js');
const { timer } = require('./obs.js');
const { makeApp, MAX_BODY } = require('./web.js');

function features() {   // every feature module app/f_*.js, sorted by name: { METHOD, PATH, NEED_KEY, DOES, handle(ctx, query, body) }
  return fs.readdirSync(__dirname).filter((f) => /^f_.*\.js$/.test(f)).sort().map((f) => require(path.join(__dirname, f)));
}

function makeApp2({ dbPath = null, keys = null, perMinute = 30, clock = null } = {}) {
  const base = makeApp({ dbPath, keys, perMinute, clock });
  const rawKeys = keys !== null ? keys : String(process.env.APP_KEY || '').split(',').filter(Boolean);
  const hashes = rawKeys.map(keyHash); const limit = new RateLimit(perMinute, clock);
  const routes = new Map(features().map((m) => [m.METHOD + ' ' + m.PATH, m]));
  const ctx = { store: base.store, routes };
  const send = (status, body, ctype = 'application/json') => {
    const text = ctype === 'application/json' ? JSON.stringify(body) : body;
    return { status, headers: { 'Content-Type': ctype + '; charset=utf-8', 'Content-Length': String(Buffer.byteLength(text)), 'X-Content-Type-Options': 'nosniff' }, body: text };
  };

  function handle(req) {
    const method = req.method || 'GET'; const [p, qs = ''] = String(req.path || '/').split(/\?(.*)/s);
    const m = routes.get(method + ' ' + p);
    if (!m) return base.handle(Object.assign({}, req, { path: p }));   // every v1 route works as before
    const done = timer(); let res;
    try {
      const key = (req.headers || {})['x-api-key'] || ''; const body = req.body || '';
      if (Buffer.byteLength(body) > MAX_BODY) res = send(413, { error: `body too big (max ${MAX_BODY} bytes)` });
      else if (m.NEED_KEY && !keyOk(key, hashes)) res = send(401, { error: 'send your API key in the X-API-Key header' });
      else if (m.NEED_KEY && !limit.allow(keyHash(key))) res = send(429, { error: 'too many calls, wait a minute' });
      else { const [status, out, ctype] = m.handle(Object.assign({}, ctx, { headers: req.headers || {} }), Object.fromEntries(new URLSearchParams(qs)), body); res = send(status, out, ctype); }
    } catch (e) {                                        // never show a stack trace to a user
      res = send(500, { error: 'something went wrong, it is logged' });
    }
    base.metrics.record(method, p, res.status, done());
    return res;
  }

  return { handle, metrics: base.metrics, store: base.store, routes };
}

module.exports = { makeApp2, features };
