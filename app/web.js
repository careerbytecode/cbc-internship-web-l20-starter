// app/web.js: the app as ONE handler function: a request object in, a response object out. Every route, every check, one place.
// The real server (Day 9) and the test client (below) both call the same handle(), so what you test is what runs.
'use strict';
const { RateLimit, keyHash, keyOk } = require('./auth.js');
const { validate } = require('./check.js');
const { FIELDS, TITLE } = require('./core.js');
const { cachedPredict: predict } = require('./cache.js');   // v2.4: repeats come from the cache
const { Metrics, timer } = require('./obs.js');
const { render } = require('./page.js');
const { Store } = require('./store.js');

const MAX_BODY = 10000;        // bytes; bigger requests get 413

function makeApp({ dbPath = null, keys = null, perMinute = 30, clock = null } = {}) {
  /* keys = API keys allowed to call POST /api/predict (default: the APP_KEY environment variable, comma separated). */
  const store = new Store(dbPath || process.env.APP_DB || 'data/app.jsonl');
  const rawKeys = keys !== null ? keys : String(process.env.APP_KEY || '').split(',').filter(Boolean);
  const hashes = rawKeys.map(keyHash); const limit = new RateLimit(perMinute, clock); const metrics = new Metrics();

  const send = (status, body, ctype = 'application/json') => {
    const text = ctype === 'application/json' ? JSON.stringify(body) : body;
    return { status, headers: { 'Content-Type': ctype + '; charset=utf-8', 'Content-Length': String(Buffer.byteLength(text)), 'X-Content-Type-Options': 'nosniff' }, body: text };
  };

  function route(req) {
    const method = req.method || 'GET'; const p = req.path || '/'; const body = req.body || '';
    if (Buffer.byteLength(body) > MAX_BODY) return send(413, { error: `body too big (max ${MAX_BODY} bytes)` });
    if (p === '/health' && method === 'GET') return send(200, { ok: true, answers: store.count() });
    if (p === '/metrics' && method === 'GET') return send(200, metrics.asDict());
    if (p === '/api/recent' && method === 'GET') return send(200, { recent: store.recent(10) });
    if (p === '/api/predict' && method === 'POST') {
      const key = (req.headers || {})['x-api-key'] || '';
      if (!keyOk(key, hashes)) return send(401, { error: 'send your API key in the X-API-Key header' });
      if (!limit.allow(keyHash(key))) return send(429, { error: 'too many calls, wait a minute' });
      let raw;
      try { raw = JSON.parse(body || 'null'); } catch (e) { return send(400, { error: 'the body is not JSON' }); }
      const [clean, errs] = validate(raw, FIELDS);
      if (errs.length) return send(400, { errors: errs });
      const out = predict(clean); out.id = store.save(clean, out);
      return send(200, out);
    }
    if (p === '/' && (method === 'GET' || method === 'POST')) {
      if (method === 'POST') {
        const form = Object.fromEntries(new URLSearchParams(body));
        const [clean, errs] = validate(form, FIELDS);
        let ans = null;
        if (!errs.length) { ans = predict(clean); store.save(clean, ans); }
        return send(errs.length ? 400 : 200, render(TITLE, FIELDS, form, ans, errs, store.recent(10)), 'text/html');
      }
      return send(200, render(TITLE, FIELDS, {}, null, null, store.recent(10)), 'text/html');
    }
    return send(404, { error: 'no such page' });
  }

  function handle(req) {
    const done = timer(); let res;
    try { res = route(req); } catch (e) {               // never show a stack trace to a user
      res = send(500, { error: 'something went wrong, it is logged' });
    }
    metrics.record(req.method || 'GET', req.path || '/', res.status, done());
    return res;
  }

  return { handle, metrics, store };
}

module.exports = { makeApp, MAX_BODY };
