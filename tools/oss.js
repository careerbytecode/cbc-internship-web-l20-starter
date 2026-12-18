// Level 19 Open-source Contributor: your first open-source contribution, step by step (CareerByteCode internships).
// A practice open-source project, textkit (a tiny text helper library), lives in oss/textkit/ with its own CONTRIBUTING.md,
// issues and a maintainer who reviews your pull request. Your set decides which issue is yours. Every function here makes
// the project again when a fresh copy does not have it. Plain Node.js, no npm packages.
'use strict';
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const ROOT = path.dirname(__dirname);
const PROJ = 'oss/textkit';
const P = (f) => path.join(ROOT, PROJ, f);

const LIB = `// textkit: tiny text helpers (MIT licence).
// Contributions welcome: read CONTRIBUTING.md first.
'use strict';

// Lower case, letters and digits joined by single dashes.
function slugify(text) {
  return text.toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/^-+|-+$/g, '');
}

// How many words are in the text.
function wordCount(text) {
  return text.split(' ').length;
}

// Cut the text to at most limit characters, ending with ... when it was cut.
function truncate(text, limit) {
  if (text.length <= limit) return text;
  return text.slice(0, limit) + '...';
}

// Every word starts with a capital letter.
function titleCase(text) {
  return text.split(' ').map((w) => w.slice(0, 1).toUpperCase() + w.slice(1)).join(' ');
}

module.exports = { slugify, wordCount, truncate, titleCase };
`;
const TESTS = `'use strict';
const path = require('path');
const assert = require('assert');
const { slugify, wordCount, truncate, titleCase } = require(path.join(path.dirname(__dirname), 'index.js'));
const T = [];
const test = (name, fn) => T.push([name, fn]);
test('slugify simple', () => assert.strictEqual(slugify('Hello World'), 'hello-world'));
test('slugify strip', () => assert.strictEqual(slugify('  Hi! '), 'hi'));
test('wordCount simple', () => assert.strictEqual(wordCount('one two three'), 3));
test('wordCount one', () => assert.strictEqual(wordCount('hello'), 1));
test('truncate short', () => assert.strictEqual(truncate('short', 10), 'short'));
test('truncate cut marked', () => assert.ok(truncate('a long sentence here', 6).endsWith('...')));
test('titleCase', () => assert.strictEqual(titleCase('good first issue'), 'Good First Issue'));
test('titleCase one', () => assert.strictEqual(titleCase('x'), 'X'));
// new tests go above this line
let ok = 0;
for (const [name, fn] of T) { try { fn(); ok++; } catch (e) { console.log('FAIL ' + name + ': ' + e.message); } }
console.log(\`\${ok} of \${T.length} tests pass\`);
process.exitCode = ok === T.length ? 0 : 1;
`;
const CONTRIBUTING = `# Contributing to textkit

Thank you for helping! Please follow these 6 rules:

1. Ask on the issue before you start, so two people do not fix the same thing.
2. One pull request fixes one issue. Branch name: fix/<issue number>-<one word>.
3. First add a test that fails because of the bug, then fix the code.
4. Style: lines of at most 88 characters, no spaces at the end of a line, a comment above every function.
5. Commit message: \`fix(<function>): <what changed>\` in at most 72 characters, then \`Closes #<issue>\`.
6. Add one line under \`## Unreleased\` in CHANGELOG.md.

Be kind: see CODE_OF_CONDUCT.md.
`;
const CONDUCT = '# Code of conduct\n\nBe kind, assume good intent, no insults, no harassment. Maintainers may remove comments that break this.\n';
const CHANGELOG = '# Changelog\n\n## Unreleased\n\n## 1.0.0\n- slugify, wordCount, truncate, titleCase\n';
const LICENSE = 'MIT License\n\nCopyright (c) 2025 textkit contributors\n\nPermission is hereby granted, free of charge, to any person obtaining a copy of this software, to deal in it without restriction. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND.\n';
const ISSUES = [
  { no: 11, title: "slugify('a  b') gives 'a--b' (double dash)", labels: ['bug', 'good first issue'], func: 'slugify', taken: false },
  { no: 12, title: 'wordCount counts empty words when there are 2 spaces', labels: ['bug', 'good first issue'], func: 'wordCount', taken: false },
  { no: 13, title: 'truncate gives a text longer than the limit', labels: ['bug', 'good first issue'], func: 'truncate', taken: false },
  { no: 9, title: 'Add a function to count sentences', labels: ['feature'], func: '', taken: false },
  { no: 7, title: 'Translate the README to Spanish', labels: ['docs'], func: '', taken: true },
  { no: 4, title: 'Rewrite textkit in Rust', labels: ['discussion'], func: '', taken: false },
];
// issue -> [failing test, buggy line, fixed line, comment before, comment with an example, changelog line]
const FIX = {
  11: ["test('slugify double space', () => assert.strictEqual(slugify('a  b'), 'a-b'));   // issue #11\n",
    "  return text.toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/^-+|-+$/g, '');", "  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');",
    '// Lower case, letters and digits joined by single dashes.', "// Lower case, letters and digits joined by single dashes.\n// example: slugify('Good  First Issue!') === 'good-first-issue'",
    '- slugify: several spaces or signs in a row give one dash (#11)'],
  12: ["test('wordCount double space', () => assert.strictEqual(wordCount('one  two'), 2));   // issue #12\n",
    "  return text.split(' ').length;", '  return text.split(/\\s+/).filter(Boolean).length;',
    '// How many words are in the text.', "// How many words are in the text.\n// example: wordCount('one  two   three') === 3",
    '- wordCount: extra spaces no longer count as words (#12)'],
  13: ["test('truncate within limit', () => assert.ok(truncate('a long sentence here', 6).length <= 6));   // issue #13\n",
    "  return text.slice(0, limit) + '...';", "  return text.slice(0, Math.max(0, limit - 3)) + '...';",
    '// Cut the text to at most limit characters, ending with ... when it was cut.', "// Cut the text to at most limit characters, ending with ... when it was cut.\n// example: truncate('a long sentence here', 9) === 'a long...'",
    '- truncate: the result is never longer than the limit (#13)'],
};

const myIssue = (s) => [11, 12, 13][s % 3];

function ensure(s) {   // makes oss/textkit again in a fresh copy: the library, its tests, CONTRIBUTING.md, issues and licence
  const files = { 'index.js': LIB, 'tests/test_textkit.js': TESTS, 'CONTRIBUTING.md': CONTRIBUTING, 'CODE_OF_CONDUCT.md': CONDUCT, 'CHANGELOG.md': CHANGELOG, LICENSE, 'ISSUES.json': JSON.stringify(ISSUES, null, 1) };
  for (const [f, body] of Object.entries(files)) if (!fs.existsSync(P(f))) { fs.mkdirSync(path.dirname(P(f)), { recursive: true }); fs.writeFileSync(P(f), body); }
}

function runTests() {   // [passed, total]
  const r = spawnSync(process.execPath, ['tests/test_textkit.js'], { cwd: path.join(ROOT, PROJ), encoding: 'utf8' });
  const m = (r.stdout + r.stderr).match(/(\d+) of (\d+) tests pass/);
  return m ? [+m[1], +m[2]] : [0, 0];
}

function edit(f, a, b) { const t = fs.readFileSync(P(f), 'utf8'); if (t.includes(a)) { fs.writeFileSync(P(f), t.replace(a, b)); return true; } return false; }

function addTest(s) {   // rule 3: the test that fails because of the bug (added once)
  ensure(s); const t = FIX[myIssue(s)][0]; const body = fs.readFileSync(P('tests/test_textkit.js'), 'utf8');
  if (!body.includes(t)) fs.writeFileSync(P('tests/test_textkit.js'), body.replace('// new tests go above this line', t + '// new tests go above this line'));
}

function applyFix(s) { addTest(s); const f = FIX[myIssue(s)]; edit('index.js', f[1], f[2]); }

function lint() {   // rule 4: [[file, line, problem]]
  const out = [];
  for (const f of ['index.js']) {   // the library code (the tests file has long assert lines on purpose)
    const lines = fs.readFileSync(P(f), 'utf8').split('\n');
    lines.forEach((l, i) => {
      if (l.length > 88) out.push([f, i + 1, 'longer than 88 characters']);
      if (l !== l.trimEnd()) out.push([f, i + 1, 'spaces at the end']);
      if (f === 'index.js' && l.startsWith('function ') && !(i > 0 && lines[i - 1].startsWith('//'))) out.push([f, i + 1, 'no comment above the function']);
    });
  }
  return out;
}

function commitMessage(s) {
  const no = myIssue(s); const func = ISSUES.find((i) => i.no === no).func;
  const what = { 11: 'join signs and spaces with one dash', 12: 'ignore extra spaces between words', 13: 'keep the result within the limit' }[no];
  return [`fix(${func}): ${what}`, `Closes #${no}`];
}

function checkCommit(subject, footer) {
  return [['type(scope): text', /^fix\([A-Za-z_]+\): \S/.test(subject)], ['at most 72 characters', subject.length <= 72],
    ['closes the issue', /^Closes #\d+$/.test(footer)], ['no full stop at the end', !subject.endsWith('.')]];
}

function maintainerReview(s) {   // what the maintainer asks for after reading your pull request
  const no = myIssue(s); const asks = [];
  if (!fs.readFileSync(P('index.js'), 'utf8').includes('// example: ')) asks.push('Please add a short example to the comment (// example: ...), so the fix is documented.');
  if (!fs.readFileSync(P('CHANGELOG.md'), 'utf8').includes(`(#${no})`)) asks.push('Please add a line under ## Unreleased in CHANGELOG.md (rule 6).');
  return asks;
}

function answerReview(s) {
  const f = FIX[myIssue(s)];
  if (!fs.readFileSync(P('index.js'), 'utf8').includes(f[4])) edit('index.js', f[3] + '\n', f[4] + '\n');
  if (!fs.readFileSync(P('CHANGELOG.md'), 'utf8').includes(f[5])) edit('CHANGELOG.md', '## Unreleased\n', '## Unreleased\n' + f[5] + '\n');
}

function docExamples() {   // [passed, failed] of every "// example: <expression>" line, run against the library
  delete require.cache[require.resolve(P('index.js'))];
  const lib = require(P('index.js')); let ok = 0; let bad = 0;
  for (const l of fs.readFileSync(P('index.js'), 'utf8').split('\n')) {
    const m = /^\/\/ example: (.+)$/.exec(l);
    if (m) { if (new Function(...Object.keys(lib), 'return (' + m[1] + ');')(...Object.values(lib)) === true) ok++; else bad++; }
  }
  return [ok, bad];
}

const GOOD_FIRST = [['Has a CONTRIBUTING file', 'the project tells you how to help'], ['Issues labelled good first issue', 'maintainers want newcomers'],
  ['A commit in the last 30 days', 'someone will see your pull request'], ['Maintainers answer issues within a week', 'you will not wait for months'],
  ['Tests run in CI', 'you can prove your fix works'], ['A licence file (MIT, Apache 2.0, BSD)', 'you may use and share the code']];

module.exports = { PROJ, ISSUES, FIX, CONTRIBUTING, CONDUCT, GOOD_FIRST, myIssue, ensure, runTests, addTest, applyFix, lint, commitMessage, checkCommit, maintainerReview, answerReview, docExamples };
