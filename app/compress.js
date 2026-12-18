// app/compress.js: gzip (Level 10 Optimizer). Big answers (over 1 KB) are sent compressed when the browser says it can read
// gzip. Small answers stay plain (compressing them costs more than it saves). Wraps any app: gzipApp(makeApp2(...)).
'use strict';
const zlib = require('zlib');
const MIN = 1024;

function gzipApp(app) {
  const handle = (req) => {
    const out = app.handle(req);
    const ae = String(((req.headers || {})['accept-encoding']) || '');
    const body = Buffer.from(out.body);
    if (!ae.includes('gzip') || body.length < MIN) return out;
    const z = zlib.gzipSync(body, { level: 6 });
    return { status: out.status, headers: Object.assign({}, out.headers, { 'Content-Encoding': 'gzip', Vary: 'Accept-Encoding', 'Content-Length': String(z.length) }), body: z };
  };
  return Object.assign({}, app, { handle });
}

module.exports = { MIN, gzipApp };
