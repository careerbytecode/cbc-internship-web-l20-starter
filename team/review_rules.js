// team/review_rules.js: the 5 review rules your team agreed (CONTRIBUTING.md). review(text) gives one line per problem: [rule, line, the line].
'use strict';
const RULES = [
  ['R1 every feature file starts with a comment that says what it does', null],
  ['R2 no console.log in app code (it logs through obs instead)', /^\s*console\.log\(/],
  ['R3 no user text run as code (no eval, no new Function)', /\beval\(|new Function\(/],
  ['R4 no error text sent to users (no e.message)', /e\.message/],
  ['R5 every number from the user is checked and capped', null],
];

function review(text) {
  const lines = text.split('\n'); const out = [];
  if (!text.trimStart().startsWith('//')) out.push([RULES[0][0], 1, lines[0] || '']);
  for (const [rule, rx] of RULES.slice(1, 4)) lines.forEach((l, i) => { if (rx.test(l)) out.push([rule, i + 1, l.trim()]); });
  if (text.includes('query.') && !/\/\^\\d\+\$\/\.test\(/.test(text)) {
    const i = lines.findIndex((l) => /query\.\w+/.test(l)); out.push([RULES[4][0], i + 1, lines[i].trim()]);
  } else if (text.includes('query.') && !/MAX_|<=\s*\d|>\s*\d/.test(text)) {
    out.push([RULES[4][0], 1, 'no cap on the numbers']);
  }
  return out;
}

const TEST_RULES = [
  ['T1 every test checks something (assert...)', null],
  ['T2 no test that always passes (assert.ok(true))', /assert\.ok\(true\)/],
  ['T3 no waiting in tests (slow and flaky)', /while \(Date\.now\(\)|setTimeout\(/],
  ['T4 no shared app made at load time (tests must not depend on each other)', /^const APP = /],
];

function reviewTests(text) {
  const lines = text.split('\n'); const out = [];
  const rx = /test\('([^']+)', \(\) => \{\n([\s\S]*?)\n\}\);/g; let m;
  while ((m = rx.exec(text))) { if (!m[2].includes('assert.')) out.push([TEST_RULES[0][0], text.slice(0, m.index).split('\n').length, `test('${m[1]}')`]); }
  for (const [rule, r] of TEST_RULES.slice(1)) lines.forEach((l, i) => { if (r.test(l)) out.push([rule, i + 1, l.trim()]); });
  return out;
}

module.exports = { RULES, review, TEST_RULES, reviewTests };
