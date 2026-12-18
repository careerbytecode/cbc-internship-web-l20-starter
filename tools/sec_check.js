// Security checks (Level 11 Guardian), one function per check, practice store only. GitHub runs all of them on every push
// (.github/workflows/security.yml). Usage: node tools/sec_check.js  (exit 1 when one fails).
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const ROOT = path.dirname(__dirname);
const KEY = ['cbk', 'guardian', 'practice', 'key', '01'].join('_');   // the practice key (made from words)
const XSS = ['<script>alert(1)</script>', '"><img src=x onerror=alert(1)>', 'javascript:alert(1)//<svg onload=alert(1)>'];
const MUST = ['Content-Security-Policy', 'X-Frame-Options', 'Referrer-Policy', 'X-Content-Type-Options', 'Permissions-Policy'];

function practice(fn, { n = 40, clock = null } = {}) {   // fn(app, safe) on a seeded throwaway store; safe = secureApp(app) once Day 6 added it
  const { makeApp2 } = require(path.join(ROOT, 'app/v2.js')); const { seed } = require(path.join(ROOT, 'tools/seed.js'));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sec-')); const db = path.join(dir, 's.jsonl');
  try {
    seed(db, n); const app = makeApp2({ dbPath: db, keys: [KEY], perMinute: 1e9 });
    const sp = path.join(ROOT, 'app/secure.js');
    const safe = fs.existsSync(sp) ? require(sp).secureApp(app, { keys: [KEY], clock }) : app;
    return fn(app, safe);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}

function call(app, method, p, body = null, headers = {}, form = false, addr = '10.0.0.9') {
  const text = body === null ? '' : form ? new URLSearchParams(Object.entries(body).map(([k, v]) => [k, String(v)])).toString() : JSON.stringify(body);
  const h = {}; for (const [k, v] of Object.entries(headers)) h[k.toLowerCase()] = v;
  const r = app.handle({ addr, method, path: p, headers: h, body: text });
  return [r.status, r.headers, r.body];
}

function xss() {   // [payloads, how many came back as live HTML (must be 0), how many came back escaped]
  const { FIELDS } = require(path.join(ROOT, 'app/core.js'));
  return practice((app, safe) => {
    let live = 0; let esc = 0;
    for (const p of XSS) {
      const form = {}; for (const n of Object.keys(FIELDS)) form[n] = p; form[p] = p;
      const page = call(safe, 'POST', '/', form, {}, true)[2]; const page2 = call(safe, 'GET', '/')[2];
      live += page.includes(p) || page2.includes(p) ? 1 : 0; esc += page.includes('&lt;') || page.includes('&quot;') ? 1 : 0;
    }
    return [XSS.length, live, esc];
  });
}

function headers() {   // [{header: present} on the page, an API answer and a 404, API answers never cached]
  return practice((app, safe) => {
    const seen = ['/', '/api/stats', '/no-such-page'].map((p) => call(safe, 'GET', p)[1]);
    return [Object.fromEntries(MUST.map((h) => [h, seen.every((s) => h in s)])), seen[1]['Cache-Control'] === 'no-store'];
  });
}

function lockout() {   // [status after 10 wrong keys from one address, same address 61 s later, another address meanwhile]
  const now = [1000];
  return practice((app, safe) => {
    for (let i = 0; i < 10; i++) call(safe, 'POST', '/api/predict', {}, { 'X-API-Key': 'cbk_wrong' }, false, '10.0.0.66');
    const locked = call(safe, 'POST', '/api/predict', {}, { 'X-API-Key': KEY }, false, '10.0.0.66')[0];
    const other = call(safe, 'POST', '/api/predict', {}, { 'X-API-Key': KEY }, false, '10.0.0.7')[0];
    now[0] += 61;
    const later = call(safe, 'POST', '/api/predict', {}, { 'X-API-Key': KEY }, false, '10.0.0.66')[0];
    return [locked, later, other];
  }, { clock: () => now[0] });
}

function privacy() {   // {route: [inputs shown to a stranger, inputs shown with the key]} for the GET routes that list answers
  return practice((app, safe) => {
    const out = {}; const id = JSON.parse(call(safe, 'GET', '/api/recent')[2]).recent[0].id;
    for (const p of ['/api/recent', '/api/search?limit=5', '/api/range?limit=5', `/api/answer?id=${id}`]) {
      const [st, , t] = call(safe, 'GET', p); const t2 = call(safe, 'GET', p, null, { 'X-API-Key': KEY })[2];
      if (st === 200) out[p.split('?')[0]] = [t.includes('"input"'), t2.includes('"input"')];
    }
    return out;
  });
}

function logs() {   // [log lines read, lines that carry a key, answers that show a stack trace]
  return practice((app, safe) => {
    const before = app.metrics.lines.length; const bodies = [];
    for (let i = 0; i < 25; i++) {
      bodies.push(call(safe, 'POST', '/api/predict', { bad: i }, { 'X-API-Key': KEY })[2]);
      bodies.push(call(safe, 'GET', '/api/search?limit=abc', null, { 'X-API-Key': 'cbk_wrong_' + i })[2]);
    }
    const lines = app.metrics.lines.slice(before);
    return [lines.length, lines.filter((l) => l.includes(KEY) || l.includes('cbk_wrong')).length, bodies.filter((b) => /\bat .*\.js:\d+|Error: /.test(b)).length];
  });
}

function runAll(fuzzN = 120) {
  const { fuzz } = require(path.join(ROOT, 'tools/fuzz.js')); const { scan } = require(path.join(ROOT, 'tools/secret_scan.js'));
  const { check } = require(path.join(ROOT, 'tools/inject.js'));
  const [n, bad, slips] = fuzz(fuzzN); const [, live, broken] = check(); const [xn, xl] = xss(); const [hd, nostore] = headers();
  const [locked, later, other] = lockout(); const pv = privacy(); const [, leak, tb] = logs();
  return [['fuzz: 0 server errors, 0 bad inputs accepted', !bad.length && !slips.length, `${bad.length + slips.length} of ${n}`],
    ['injection: 0 live formulas, store intact', !live && !broken, `${live}/${broken}`], ['page: every payload escaped', xl === 0, `${xl} of ${xn} ran`],
    ['security headers', Object.values(hd).every(Boolean) && nostore, `${Object.values(hd).filter(Boolean).length} of ${MUST.length}`],
    ['wrong-key lockout', locked === 429 && later !== 429 && other !== 429, `${locked}/${later}/${other}`],
    ['strangers see no inputs', Object.keys(pv).length > 0 && Object.values(pv).every(([a, b]) => !a && b), `${Object.keys(pv).length} routes`],
    ['no keys or stack traces in logs', !leak && !tb, `${leak} keys, ${tb} traces`], ['secret scan', !scan().length, '']];
}

module.exports = { KEY, XSS, MUST, practice, call, xss, headers, lockout, privacy, logs, runAll };
if (require.main === module) {
  const res = runAll(); const ok = res.filter((r) => r[1]).length;
  for (const [name, good, why] of res) console.log((good ? 'OK   ' : 'FAIL ') + name + (why ? ` (${why})` : ''));
  console.log(`sec_check: ${ok} of ${res.length} security checks OK`);
  process.exit(ok === res.length ? 0 : 1);
}
