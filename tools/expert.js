// Level 16 Expert: tools for the Expert badge. BUGS lists 6 real bugs that slip into apps like yours; hunt() copies your repo
// into a sandbox (review/expert/), plants the bugs of your set and runs YOUR tests there, one bug at a time, to see which bugs
// your tests catch; health() runs every check you built in Levels 8 to 15 at once. Plain Node.js. CareerByteCode Team.
'use strict';
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const ROOT = path.dirname(__dirname);
const SANDBOX = path.join(ROOT, 'review', 'expert');
// [id, file, the good code, the buggy code, what goes wrong, which test catches it in tests/test_expert.js]
const BUGS = [['B1', 'app/check.js', 'if (n < f.min || n > f.max)', 'if (n <= f.min || n > f.max)', 'the smallest allowed number is refused', 'the smallest number is allowed'],
  ['B2', 'app/check.js', 'v.length <= max)', 'v.length < max)', 'the longest allowed text is refused', 'the longest text is allowed'],
  ['B3', 'app/auth.js', 'if (h.length >= this.n)', 'if (h.length > this.n)', 'the rate limit lets one extra call through', 'the limit is exact'],
  ['B4', 'app/auth.js', 'now - t < 60)', 'now - t < 6)', 'the rate limit forgets calls after 6 seconds, not 60', 'the limit window is a minute'],
  ['B5', 'app/store.js', '.slice(-Math.max(0, n | 0)).reverse()', '.slice(0, Math.max(0, n | 0))', "'recent' shows the oldest answers", 'recent is newest first'],
  ['B6', 'app/check.js', "|| v === '' || v === null", '|| v === null', "an empty text is accepted instead of 'missing'", 'empty is missing']];

function applicable() {   // the bugs that can happen in YOUR app (B1 needs a number field, B2 a text field)
  const { FIELDS } = require(path.join(ROOT, 'app/core.js'));
  const kinds = new Set(Object.values(FIELDS).map((f) => f.type));
  return BUGS.filter((b) => (b[0] !== 'B1' || kinds.has('int') || kinds.has('float')) && (b[0] !== 'B2' || kinds.has('str')));
}

function planted(set) {   // the 3 bugs planted for your set
  const a = applicable();
  return a.length > 3 ? [0, 1, 2].map((k) => a[(set + k * 2) % a.length]) : a.slice(0, 3);
}

const SKIP = new Set(['review', 'data', 'out', 'dist', 'deploy_area', '.git', 'node_modules', 'mentee']);
function copy() {   // every top-level file and folder of your repo except SKIP (Node refuses to copy a folder into itself)
  fs.rmSync(SANDBOX, { recursive: true, force: true }); fs.mkdirSync(SANDBOX, { recursive: true });
  for (const n of fs.readdirSync(ROOT)) {
    if (SKIP.has(n) || n.startsWith('day-')) continue;
    fs.cpSync(path.join(ROOT, n), path.join(SANDBOX, n), { recursive: true });
  }
}

function plant(bug, fix = false) {
  const [id, f, good, bad] = bug; const p = path.join(SANDBOX, f); const s = fs.readFileSync(p, 'utf8');
  const [a, b] = fix ? [bad, good] : [good, bad];
  if (!s.includes(a)) throw new Error(`${id}: code not found: your file differs from the Level 3 version`);
  fs.writeFileSync(p, s.replace(a, b));
}

function runTests(folder) {   // [passed, total, [failing test names]] of every test file in a folder copy of your repo
  let ok = 0; let all = 0; const fails = [];
  for (const f of fs.readdirSync(path.join(folder, 'tests')).filter((x) => x.endsWith('.js')).sort()) {
    const r = spawnSync(process.execPath, ['tests/' + f], { cwd: folder, encoding: 'utf8' });
    const o = r.stdout + r.stderr; const m = o.match(/(\d+) of (\d+) tests pass/);
    if (m) { ok += +m[1]; all += +m[2]; } else all += 1;
    for (const g of o.matchAll(/^FAIL (.+?):/gm)) fails.push(g[1]);
  }
  return [ok, all, [...new Set(fails)].sort()];
}

function hunt(set) {   // [[bug, caught?, failing tests]] with each planted bug alone in a fresh sandbox
  return planted(set).map((bug) => { copy(); plant(bug); const [ok, all, fails] = runTests(SANDBOX); return [bug, ok < all, fails]; });
}

function fixed(set) {   // plant all 3, then fix them. Returns [broken result, fixed result]
  copy(); for (const b of planted(set)) plant(b);
  const broken = runTests(SANDBOX);
  for (const b of planted(set)) plant(b, true);
  return [broken, runTests(SANDBOX)];
}

function health() {   // [[check, ok, detail]] for every check you built in Levels 8 to 15
  const need = (m) => require(path.join(ROOT, m));
  const out = [];
  const [files, problems] = need('tools/lint.js').lint(); out.push(['lint (Level 8)', !problems.length, `${files} files, ${problems.length} problems`]);
  const found = need('tools/secret_scan.js').scan(); out.push(['secret scan (Level 8)', !found.length, `${found.length} secrets`]);
  const [h, nostore] = need('tools/sec_check.js').headers(); out.push(['security headers (Level 11)', Object.values(h).every(Boolean) && nostore, `${Object.values(h).filter(Boolean).length} of ${Object.keys(h).length} headers`]);
  const [n, live] = need('tools/sec_check.js').xss(); out.push(['escaped output (Level 11)', live === 0, `${n} payloads, ${live} live`]);
  const c = need('tools/contract.js').check(); out.push(['API contract (Level 13)', !c.missing.length && !c.extra.length, `${c.routes} routes, drift ${c.missing.length + c.extra.length}`]);
  const rs = need('tools/threats.js').rows(); out.push(['threat model covers every route (Level 11)', rs.every((r) => r[4].length), `${rs.length} routes`]);
  const [ok, all] = runTests(ROOT); out.push(['every test (Levels 5 to 16)', ok === all && all > 0, `${ok} of ${all}`]);
  return out;
}

function releases() {   // [[version, title]] from CHANGELOG.md, oldest first
  const p = path.join(ROOT, 'CHANGELOG.md'); const s = fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : '';
  return [...s.matchAll(/^## v([0-9.]+) \(([^)]*)\)/gm)].map((m) => [m[1], m[2]]).reverse();
}

module.exports = { ROOT, SANDBOX, BUGS, applicable, planted, hunt, fixed, health, runTests, releases };
