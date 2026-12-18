// Level 12 Reviewer: the practice pull requests from 4 other interns, the edge tests, and the merge.
// A pull request here is a new version of one file (+ its tests). review/ is the sandbox: nothing in app/ changes until you merge.
// CareerByteCode Team.
'use strict';
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const HEAD_A = [
  "'use strict';",
  "// Saved searches: a person keeps up to LIMIT searches, one file per person in the data folder.",
  "const fs = require('fs');",
  "const path = require('path');",
  "const { SET } = require('./my_set.js');",
  "",
  "function _limitFor(setNo) {",
  "  return 3 + (setNo % 5);",
  "}",
  "const LIMIT = _limitFor(SET);",
  "",
].join('\n');

const GOOD_HEAD = [
  "'use strict';",
  "// Saved searches (Level 12): merged from reviewed pull requests A, B and C. A person keeps up to LIMIT searches, one file per person.",
  "const fs = require('fs');",
  "const path = require('path');",
  "const { SET } = require('./my_set.js');",
  "",
  "function _limitFor(setNo) {",
  "  return 3 + (setNo % 5);",
  "}",
  "const LIMIT = _limitFor(SET);",
  "",
].join('\n');

const FILE_BAD = [
  "",
  "function fileOf(dir, who) {",
  "  return `${dir}/${who}.jsonl`;",
  "}",
  "",
].join('\n');

const FILE_OK = [
  "",
  "function fileOf(dir, who) {",
  "  return path.join(dir, Buffer.from(String(who)).toString('hex') + '.jsonl');   // any name is safe: only 0-9 and a-f",
  "}",
  "",
].join('\n');

const ROWS = [
  "",
  "function rows(dir, who) {",
  "  const file = fileOf(dir, who);",
  "  return fs.existsSync(file) ? fs.readFileSync(file, 'utf8').split('\\n').filter(Boolean).map((line) => JSON.parse(line)) : [];",
  "}",
  "",
].join('\n');

const SAVE_BAD = [
  "",
  "function save(dir, who, q, at) {",
  "  if (rows(dir, who).length > LIMIT) return false;",
  "  fs.mkdirSync(dir, { recursive: true });",
  "  fs.appendFileSync(fileOf(dir, who), JSON.stringify({ q, at }) + '\\n');",
  "  return true;",
  "}",
  "",
].join('\n');

const SAVE_OK = [
  "",
  "function save(dir, who, q, at) {",
  "  if (rows(dir, who).length >= LIMIT) return false;",
  "  fs.mkdirSync(dir, { recursive: true });",
  "  fs.appendFileSync(fileOf(dir, who), JSON.stringify({ q, at }) + '\\n');",
  "  return true;",
  "}",
  "",
].join('\n');

const LIST_BAD = [
  "",
  "function latest(dir, who) {",
  "  const mine = path.basename(fileOf(dir, who));",
  "  const out = [];",
  "  for (const f of fs.existsSync(dir) ? fs.readdirSync(dir) : []) {",
  "    const list = fs.readFileSync(path.join(dir, f), 'utf8').split('\\n').filter(Boolean).map((line) => JSON.parse(line));",
  "    if (f == mine) out.push(...list);",
  "  }",
  "  return out.sort((a, b) => b.at - a.at).map((row) => row.q);",
  "}",
  "",
  "function page(items) {",
  "  return '<ul>' + items.map((q) => `<li>${q}</li>`).join('') + '</ul>';",
  "}",
  "",
].join('\n');

const LIST_OK = [
  "",
  "function latest(dir, who) {",
  "  return rows(dir, who).sort((a, b) => b.at - a.at).map((row) => row.q);",
  "}",
  "",
  "function esc(s) {",
  "  return String(s).replace(/[&<>\"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '\"': '&quot;', \"'\": '&#39;' }[c]));",
  "}",
  "",
  "function page(items) {",
  "  return '<ul>' + items.map((q) => `<li>${esc(q)}</li>`).join('') + '</ul>';",
  "}",
  "",
].join('\n');

const CLEAR_NIT = [
  "",
  "function clear(dir, who) {",
  "  const x = rows(dir, who).length;",
  "  const file = fileOf(dir, who);",
  "  if (fs.existsSync(file)) fs.unlinkSync(file);",
  "  return x;",
  "}",
  "",
].join('\n');

const CLEAR_OK = [
  "",
  "function clear(dir, who) {",
  "  const count = rows(dir, who).length;",
  "  const file = fileOf(dir, who);",
  "  if (fs.existsSync(file)) fs.unlinkSync(file);",
  "  return count;",
  "}",
  "",
].join('\n');

const EXP_A = [
  "",
  "module.exports = { LIMIT, _limitFor, save };",
  "",
].join('\n');

const EXP_B = [
  "",
  "module.exports = { LIMIT, _limitFor, save, latest, page };",
  "",
].join('\n');

const EXP_C = [
  "",
  "module.exports = { LIMIT, _limitFor, save, latest, page, clear };",
  "",
].join('\n');

const EXPORT_D = [
  "'use strict';",
  "// Export a person's saved searches to a CSV file.",
  "const fs = require('fs');",
  "",
  "function exportCsv(dir, who, out) {",
  "  let list = [];",
  "  try {",
  "    list = fs.readFileSync(`${dir}/${who}.jsonl`, 'utf8').split('\\n').filter(Boolean).map((line) => JSON.parse(line));",
  "  } catch (e) {}",
  "  console.log('exporting', list.length);",
  "  if (list.length == 0) return 0;",
  "  fs.writeFileSync(out, list.map((row) => row.q + ',' + row.at).join('\\n'));",
  "  return list.length;",
  "}",
  "",
  "module.exports = { exportCsv };",
  "",
].join('\n');

const T_HEAD = [
  "// Tests for app/saved.js. Run: node tests/test_saved.js   (ONLY=name1,name2 runs only those)",
  "'use strict';",
  "const fs = require('fs');",
  "const os = require('os');",
  "const path = require('path');",
  "const assert = require('assert');",
  "const saved = require(path.join(path.dirname(__dirname), 'app/saved.js'));",
  "const T = [];",
  "const test = (name, fn) => T.push([name, fn]);",
  "const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'saved-'));",
  "",
].join('\n');

const T_A = [
  "",
  "test('save_one', () => { assert.strictEqual(saved.save(tmp(), 'asha', 'price of rice', 1), true); });",
  "test('save_counts', () => { const d = tmp(); saved.save(d, 'asha', 'a', 1); saved.save(d, 'asha', 'b', 2); assert.strictEqual(fs.readdirSync(d).length, 1); });",
  "test('save_twice_people', () => { const d = tmp(); saved.save(d, 'asha', 'a', 1); saved.save(d, 'ravi', 'b', 2); assert.strictEqual(fs.readdirSync(d).length, 2); });",
  "",
].join('\n');

const T_B = [
  "",
  "test('latest_newest_first', () => { const d = tmp(); saved.save(d, 'asha', 'old', 1); saved.save(d, 'asha', 'new', 2); assert.strictEqual(saved.latest(d, 'asha')[0], 'new'); });",
  "test('page_lists', () => { assert.ok(saved.page(['tea']).includes('<li>tea</li>')); });",
  "",
].join('\n');

const T_C = [
  "",
  "test('clear', () => { const d = tmp(); saved.save(d, 'asha', 'a', 1); assert.strictEqual(saved.clear(d, 'asha'), 1); });",
  "",
].join('\n');

const EDGE = [
  "",
  "test('edge_limit', () => {",
  "  const d = tmp();",
  "  for (let k = 0; k < saved.LIMIT; k++) assert.strictEqual(saved.save(d, 'ravi', 'q' + k, k), true);",
  "  assert.strictEqual(saved.save(d, 'ravi', 'one too many', 99), false);",
  "});",
  "test('edge_name_with_dots', () => {",
  "  const root = tmp(); const d = path.join(root, 'data');",
  "  saved.save(d, '../outside', 'tea', 1);",
  "  assert.deepStrictEqual(fs.readdirSync(root), ['data']);   // nothing written next to the data folder",
  "});",
  "test('edge_people_apart', () => { const d = tmp(); saved.save(d, 'asha', 'mine', 1); saved.save(d, 'ravi', 'his', 2); assert.deepStrictEqual(saved.latest(d, 'asha'), ['mine']); });",
  "test('edge_escape', () => { assert.ok(!saved.page(['<script>alert(1)</script>']).includes('<script>')); });",
  "test('edge_clear_only_mine', () => { const d = tmp(); saved.save(d, 'asha', 'a', 1); saved.save(d, 'ravi', 'b', 2); saved.clear(d, 'asha'); assert.deepStrictEqual(saved.latest(d, 'ravi'), ['b']); });",
  "",
].join('\n');

const RULE_TEST = [
  "",
  "test('limit_rule', () => {   // added after the mutation test: a changed limit rule must fail a test, for every set",
  "  const sets = Array.from({ length: 20 }, (_, i) => i + 1);",
  "  assert.deepStrictEqual(sets.map((s) => saved._limitFor(s)), sets.map((s) => 3 + (s % 5)));",
  "});",
  "",
].join('\n');

const T_RUN = [
  "",
  "(async () => {",
  "  const only = process.env.ONLY ? process.env.ONLY.split(',') : null;",
  "  let ok = 0; let ran = 0;",
  "  for (const [name, fn] of T) {",
  "    if (only && !only.includes(name)) continue;",
  "    ran += 1;",
  "    try { await fn(); ok += 1; console.log(`ok   ${name}`); } catch (e) { console.log(`FAIL ${name}: ${e.message}`); }",
  "  }",
  "  console.log(`${ok} of ${ran} tests pass`);",
  "  process.exitCode = ok === ran ? 0 : 1;",
  "})();",
  "",
].join('\n');

const GOOD = GOOD_HEAD + FILE_OK + ROWS + SAVE_OK + LIST_OK + CLEAR_OK + EXP_C;
const PRS = { // name: [author, title, base file, new file, tests]
  A: ['Ravi (intern)', 'Saved searches: save up to LIMIT per person', '', HEAD_A + FILE_BAD + ROWS + SAVE_BAD + EXP_A, T_HEAD + T_A],
  B: ['Meera (intern)', 'Saved searches: newest first + a small page', HEAD_A + FILE_OK + ROWS + SAVE_OK + EXP_A, HEAD_A + FILE_OK + ROWS + SAVE_OK + LIST_BAD + EXP_B, T_HEAD + T_A + T_B],
  C: ['Kiran (intern)', 'Saved searches: clear my list', GOOD_HEAD + FILE_OK + ROWS + SAVE_OK + LIST_OK + EXP_B, GOOD_HEAD + FILE_OK + ROWS + SAVE_OK + LIST_OK + CLEAR_NIT + EXP_C, T_HEAD + T_A + T_B + T_C],
  D: ['Sam (intern)', 'Export saved searches to CSV', '', EXPORT_D, ''],
};
const FIXED = { C: GOOD };
const EDGE_FOR = { A: ['edge_limit', 'edge_name_with_dots'], B: ['edge_people_apart', 'edge_escape'], C: ['edge_clear_only_mine'] };
const EDGE_SAYS = { // what a failing edge test means, written as a kind review comment
  edge_limit: 'a person can save LIMIT + 1 searches (the check uses > where it needs >=)',
  edge_name_with_dots: 'a name like ../outside writes a file outside the data folder',
  edge_people_apart: 'one person sees another person\'s searches',
  edge_escape: 'a search typed as <script> comes back as live HTML',
  edge_clear_only_mine: 'clear removes other people\'s searches too',
};

// A tiny line diff: - for removed lines, + for added lines (same idea as git diff).
function diff(name) {
  const [author, title, base, neu] = PRS[name];
  const file = name === 'D' ? 'app/export_saved.js' : 'app/saved.js';
  const a = base ? base.split('\n') : []; const b = neu.split('\n');
  const out = [`Pull request ${name}: ${title} (by ${author})`, `--- a/${file}`, `+++ b/${file}`];
  let i = 0; let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) { i += 1; j += 1; continue; }
    const k = b.indexOf(a[i], j);
    if (i < a.length && (k < 0 || j >= b.length)) { out.push('-' + a[i]); i += 1; } else { out.push('+' + b[j]); j += 1; }
  }
  return out.join('\n');
}

// review/<name>/: a throwaway copy with only this file + its tests, so a pull request never touches your app.
function sandbox(name, src = null, tests = '') {
  const root = path.join('review', name);
  fs.mkdirSync(path.join(root, 'app'), { recursive: true }); fs.mkdirSync(path.join(root, 'tests'), { recursive: true });
  fs.writeFileSync(path.join(root, 'app/my_set.js'), fs.readFileSync('app/my_set.js', 'utf8'));
  fs.writeFileSync(path.join(root, 'app/saved.js'), src === null ? PRS[name][3] : src);
  fs.writeFileSync(path.join(root, 'tests/test_saved.js'), (PRS[name][4] || T_HEAD) + tests + T_RUN);
  return root;
}

// Run the sandbox tests (or only the named ones). Returns [passed, ran, names of the failing tests].
function runTests(root, names = null) {
  const env = Object.assign({}, process.env, { ONLY: names ? names.join(',') : '' });
  const r = spawnSync(process.execPath, ['tests/test_saved.js'], { cwd: root, encoding: 'utf8', env });
  const o = r.stdout + r.stderr; const m = o.match(/(\d+) of (\d+) tests pass/);
  return [m ? Number(m[1]) : 0, m ? Number(m[2]) : 0, [...o.matchAll(/^FAIL (\w+)/gm)].map((x) => x[1])];
}

// Put the reviewed, fixed feature into your app: app/saved.js + tests/test_saved.js (11 tests; 12 after the mutation test day).
function merge(ruleTest = false) {
  const want = { 'app/saved.js': GOOD, 'tests/test_saved.js': T_HEAD + T_A + T_B + T_C + EDGE.replace(/test\('edge_/g, "test('") + (ruleTest ? RULE_TEST : '') + T_RUN };
  for (const [p, s] of Object.entries(want)) if (!fs.existsSync(p) || fs.readFileSync(p, 'utf8') !== s) fs.writeFileSync(p, s);
  return Object.keys(want);
}

// Review one pull request: the rubric findings, the edge tests in a sandbox, kind comments and a decision.
// Writes (or rewrites) its section in project/REVIEWS.md. Returns [findings, failing edge tests, decision].
function reviewPr(name, write = true) {
  const { review, comment, decision } = require('./review.js');
  const [author, title, , neu, tests] = PRS[name];
  const fsx = review(neu, tests);
  let fails = [];
  if (EDGE_FOR[name]) fails = [...new Set(runTests(sandbox(name, null, EDGE), EDGE_FOR[name])[2])].sort();
  const dec = decision(fsx, fails.length);
  const lines = [`## Pull request ${name}: ${title} (by ${author})`, '', ...fsx.map(comment),
    ...fails.map((t) => `- **bug** (edge test ${t}) ${EDGE_SAYS[t]}. Why: the tests in the pull request do not try this case. Suggestion: add this test to the pull request and make it pass.`)];
  if (!fsx.length && !fails.length) lines.push('- **praise** Clear, small and tested. Why: easy to review and easy to undo. Suggestion: keep pull requests this size.');
  lines.push('', `Decision: ${dec}`, '');
  if (write) {
    fs.mkdirSync('project', { recursive: true });
    const file = 'project/REVIEWS.md';
    const old = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '# My code reviews (Level 12 Reviewer)\n\n';
    const parts = old.split(/(?=^## Pull request )/m);
    const keep = parts.slice(1).filter((p) => !p.startsWith(`## Pull request ${name}:`));
    const secs = keep.concat([lines.join('\n') + '\n']).sort((x, y) => x[16].localeCompare(y[16]));
    fs.writeFileSync(file, parts[0] + secs.join(''));
  }
  return [fsx, fails, dec];
}

// One plain line about a review, for example: PR A review: 1 rule finding (1 blocker), 2 edge tests fail -> request changes.
function say(name, fsx, fails, dec) {
  const groups = ['blocker', 'should', 'nit'].map((s) => [fsx.filter((f) => f[1] === s).length, s]).filter(([n]) => n).map(([n, s]) => `${n} ${s}`);
  const found = `${fsx.length} rule finding${fsx.length === 1 ? '' : 's'}${groups.length ? ` (${groups.join(', ')})` : ''}`;
  let edge = `${fails.length} edge test${fails.length === 1 ? ' fails' : 's fail'}`;
  if (fails.length) edge += ` (${fails.map((t) => t.replace('edge_', '').replace(/_/g, ' ')).join(', ')})`;
  return `PR ${name} review: ${found}, ${edge} -> ${dec}`;
}

module.exports = { PRS, FIXED, GOOD, EDGE, EDGE_FOR, diff, sandbox, runTests, merge, reviewPr, say };
