// Fuzz test (Level 11 Guardian): sends hundreds of wrong, strange and broken requests to every route of your app. It counts
// server errors (500) and bad input that was ACCEPTED (a field the app does not have, yet the answer was 200).
// Practice store only. Usage: node tools/fuzz.js [how many] (default 300).
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const ROOT = path.dirname(__dirname);
const KEY = ['cbk', 'fuzz', 'practice', 'key', '0001'].join('_');   // the practice key (made from words, so no key-shaped text sits in the file)
const BAD_BODIES = ['', 'null', '[1,2,3]', '"text"', '{', '\u0000\uffff', '{"a":' + '9'.repeat(400) + '}', JSON.stringify({ x: 'A'.repeat(5000) }), '{"x":{"y":[1,{"z":null}]}}', '{"name":"\u0928\u092e\u0938\u094d\u0924\u0947 \ud83d\ude00"}'];
const BAD_QUERY = ['limit=abc', 'limit=-1', 'limit=99999999999999999999', "label=%27+OR+%271%27%3D%271", 'id=0', 'id=-3', 'id=abc', 'from=zz&to=yy', 'q=%3Cscript%3E', 'label=' + 'x'.repeat(3000), 'limit=', 'a=1&a=2'];
const PROTO = ['constructor', 'toString', '__proto__', 'hasOwnProperty', 'valueOf'];

function routes(app) {
  const V1 = [['GET', '/', false], ['POST', '/', false], ['GET', '/health', false], ['GET', '/metrics', false], ['GET', '/api/recent', false], ['POST', '/api/predict', true]];
  return V1.concat([...app.routes.values()].sort((a, b) => (a.PATH < b.PATH ? -1 : 1)).map((m) => [m.METHOD, m.PATH, !!m.NEED_KEY]));
}

function rand(seed) { let s = seed >>> 0 || 1; return () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; }; }

function fuzz(n = 300, seed = 1) {   // [requests sent, [[method, path, what]] that got a 500, [[method, path, what]] accepted though wrong]
  const { makeApp2 } = require(path.join(ROOT, 'app/v2.js'));
  const { seed: make, inputs } = require(path.join(ROOT, 'tools/seed.js'));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fuzz-')); const db = path.join(dir, 'fuzz.jsonl');
  try {
    make(db, 60); const app = makeApp2({ dbPath: db, keys: [KEY], perMinute: 1e9 });
    const rnd = rand(seed); const pick = (a) => a[Math.floor(rnd() * a.length)]; const rs = routes(app); const good = inputs(5);
    const crashes = []; const slips = [];
    for (let i = 0; i < n; i++) {
      const [m, p, need] = rs[i % rs.length];
      let body = pick(BAD_BODIES); const q = pick(BAD_QUERY); let proto = '';
      if ((p === '/api/predict' || p === '/') && m === 'POST' && rnd() < 0.5) {   // a good input + one field the app does not have
        proto = pick(PROTO); const x = Object.assign({}, pick(good));
        body = p === '/' ? new URLSearchParams(Object.entries(x).concat([[proto, '1']])).toString() : JSON.stringify(x).slice(0, -1) + `,"${proto}":1}`;
      }
      const headers = {}; if (need || rnd() < 0.5) headers['x-api-key'] = rnd() < 0.8 ? KEY : 'cbk_wrong';
      if (need && proto) headers['x-api-key'] = KEY;
      const r = app.handle({ method: m, path: p + '?' + q, headers, body });
      if (r.status === 500) crashes.push([m, p, `body ${JSON.stringify(body.slice(0, 30))} query ${q.slice(0, 30)}`]);
      if (proto && r.status < 400) slips.push([m, p, `extra field "${proto}" was accepted`]);
    }
    return [n, crashes, slips];
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}

module.exports = { fuzz, routes, KEY, PROTO };
if (require.main === module) {
  const [sent, bad, slips] = fuzz(Number(process.argv[2] || 300));
  for (const [m, p, w] of bad.concat(slips).slice(0, 10)) console.log(`${m} ${p}: ${w}`);
  console.log(`fuzz: ${sent} bad requests, ${bad.length} server errors, ${slips.length} bad inputs accepted`);
  process.exit(bad.length || slips.length ? 1 : 0);
}
