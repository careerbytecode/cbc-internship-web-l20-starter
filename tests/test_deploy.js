// Level 8 Deployer: 4 tests for the pipeline itself (build, migrations, secret scan, health gate). Run: node tests/test_deploy.js
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const assert = require('assert');
const ROOT = path.dirname(__dirname);
process.chdir(ROOT);
const { build, verify } = require(path.join(ROOT, 'tools/build.js'));
const { current, deploy } = require(path.join(ROOT, 'tools/deploy.js'));
const { migrate } = require(path.join(ROOT, 'tools/migrate.js'));
const { scan } = require(path.join(ROOT, 'tools/secret_scan.js'));

const T = [];
const test = (name, fn) => T.push([name, fn]);
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'l8-'));

test('build manifest catches a change', () => {
  const d = tmp(); const [out, , man] = build(ROOT, path.join(d, 'b'));
  assert.deepStrictEqual(verify(out), []); assert.ok(!Object.keys(man).some((p) => p.startsWith('tests/')));
  fs.appendFileSync(path.join(out, 'app', 'version.js'), '// changed after the build\n');
  assert.deepStrictEqual(verify(out), ['app/version.js']);
});
test('migrations run once', () => {
  const db = path.join(tmp(), 'm.json');
  assert.deepStrictEqual(migrate(db), [2, 2]); assert.deepStrictEqual(migrate(db), [0, 2]);
});
test('secret scan finds a planted key', () => {
  const d = tmp(); fs.writeFileSync(path.join(d, 'x.js'), "const KEY = '" + 'gh' + 'p_' + 'a1B2'.repeat(9) + "';\n");
  assert.deepStrictEqual(scan(d).map((r) => r[2]), ['GitHub token']);
});
test('health gate lets a good build go live', async () => {
  const d = tmp(); const [out] = build(ROOT, path.join(d, 'b'));
  const [live, name, rows] = await deploy(out, path.join(d, 'area'));
  assert.ok(live, JSON.stringify(rows)); assert.strictEqual(current(path.join(d, 'area')), name);
});

(async () => {
  let ok = 0;
  for (const [name, fn] of T) {
    try { await fn(); ok += 1; console.log(`ok   ${name}`); } catch (e) { console.log(`FAIL ${name}: ${e.message}`); }
  }
  console.log(`${ok} of ${T.length} tests pass`);
  process.exitCode = ok === T.length ? 0 : 1;
})();
