// Level 9 Pro: 4 tests for the portfolio site (generator, escaping, audit, sitemap). Run: node tests/test_site.js
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const assert = require('assert');
const ROOT = path.dirname(__dirname);
const { build, releases } = require(path.join(ROOT, 'tools/site.js'));
const { audit } = require(path.join(ROOT, 'tools/audit.js'));

const T = [];
const test = (name, fn) => T.push([name, fn]);
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'l9-'));

test('one case study per release', () => {
  const pages = build(ROOT, path.join(tmp(), 'd'));
  assert.strictEqual(pages.filter((p) => p.startsWith('projects/')).length, releases().length);
});
test('every page passes the audit', () => {
  const d = path.join(tmp(), 'd'); build(ROOT, d);
  const res = audit(d);
  assert.ok(Object.values(res).every((rows) => rows.every((r) => r[1])), JSON.stringify(res));
});
test('text is escaped', () => {
  const root = path.join(tmp(), 'r'); fs.mkdirSync(path.join(root, 'site'), { recursive: true });
  fs.copyFileSync(path.join(ROOT, 'CHANGELOG.md'), path.join(root, 'CHANGELOG.md'));
  const P = JSON.parse(fs.readFileSync(path.join(ROOT, 'site', 'portfolio.json'), 'utf8')); P.name = '<script>x</script>';
  fs.writeFileSync(path.join(root, 'site', 'portfolio.json'), JSON.stringify(P));
  build(root, path.join(root, 'docs'));
  assert.ok(!fs.readFileSync(path.join(root, 'docs', 'index.html'), 'utf8').includes('<script>x'));
});
test('sitemap lists pages but not 404', () => {
  const d = path.join(tmp(), 'd'); build(ROOT, d);
  const s = fs.readFileSync(path.join(d, 'sitemap.xml'), 'utf8');
  assert.ok(s.includes('about.html')); assert.ok(!s.includes('404'));
});

(async () => {
  let ok = 0;
  for (const [name, fn] of T) {
    try { await fn(); ok += 1; console.log(`ok   ${name}`); } catch (e) { console.log(`FAIL ${name}: ${e.message}`); }
  }
  console.log(`${ok} of ${T.length} tests pass`);
  process.exitCode = ok === T.length ? 0 : 1;
})();
