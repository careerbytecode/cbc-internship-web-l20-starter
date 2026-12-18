// partner/partner_api.js: a practice partner API (like an SMS or email provider) that runs on your laptop, so Level 7 needs no
// account and no money. Like real partners: a Bearer token, sometimes 503, sometimes 429 + Retry-After, Idempotency-Key memory,
// GET /v1/rates with an ETag, signed webhooks. start(mode) -> Promise of { server, url, partner }.
'use strict';
const http = require('http');
const crypto = require('crypto');
const TOKEN = 'partner-dev-token';   // the dev token; your app reads it from PARTNER_TOKEN
const RATES = { notice: 0.10, currency: 'INR', per: 'message' };

function makePartner(mode = 'ok') {
  const p = { mode, calls: 0, notices: [], keys: new Map() };
  p.handler = (req, res) => {
    const chunks = []; req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      const send = (status, body, extra = {}) => { const t = JSON.stringify(body); res.writeHead(status, Object.assign({ 'Content-Type': 'application/json' }, extra)); res.end(t); };
      if (req.headers.authorization !== 'Bearer ' + TOKEN) return send(401, { error: 'bad token' });
      if (req.method === 'GET' && req.url === '/v1/rates') {
        const etag = '"' + crypto.createHash('sha256').update(JSON.stringify(RATES)).digest('hex').slice(0, 16) + '"';
        if (req.headers['if-none-match'] === etag) { res.writeHead(304, { ETag: etag }); return res.end(); }
        return send(200, RATES, { ETag: etag });
      }
      if (req.method === 'POST' && req.url === '/v1/notify') {
        p.calls += 1; const n = p.calls;
        if (p.mode === 'flaky' && n % 3 === 1) return send(503, { error: 'busy, try again' });
        if (p.mode === 'limit' && n % 4 === 0) return send(429, { error: 'slow down' }, { 'Retry-After': '0.05' });
        const body = JSON.parse(Buffer.concat(chunks).toString() || '{}'); const key = req.headers['idempotency-key'] || '';
        if (key && p.keys.has(key)) return send(200, { id: p.keys.get(key), again: true });
        const id = `n${p.notices.length + 1}`; p.notices.push(Object.assign({}, body, { id }));
        if (key) p.keys.set(key, id);
        return send(200, { id });
      }
      return send(404, { error: 'no such route' });
    });
  };
  return p;
}

function start(mode = 'ok') {
  const partner = makePartner(mode); const server = http.createServer(partner.handler);
  return new Promise((ok) => server.listen(0, '127.0.0.1', () => ok({ server, url: `http://127.0.0.1:${server.address().port}`, partner })));
}

const sign = (secret, body) => crypto.createHmac('sha256', secret).update(body).digest('hex');   // how the partner signs a webhook

module.exports = { TOKEN, start, sign };
