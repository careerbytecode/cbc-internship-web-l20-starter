// Level 12 Reviewer: the code review rubric as a tool. It reads JavaScript files and lists findings: rule, severity, line,
// what is wrong, why it matters and a suggestion. A blocker stops a merge; "should" needs a fix or a reason; a nit is optional.
// Usage: node tools/review.js app/saved.js   (or: review(source, testsSource) from your own script). CareerByteCode Team.
'use strict';
const fs = require('fs');

const RULES = [ // [id, severity, what, why, suggestion]
  ['R1', 'blocker', 'file path built from changing text', 'a name like ../../app sends the write outside your data folder', 'turn the name into a safe file name first (for example its hex code) and use path.join'],
  ['R2', 'blocker', 'HTML not escaped', 'text typed by a person could run as a script in someone else\'s browser', 'wrap every value in esc() before it goes into HTML'],
  ['R3', 'should', 'reads every person\'s file, then filters', 'it gets slower with every new person and pulls other people\'s data into memory', 'open only this person\'s file'],
  ['R4', 'should', 'exported function without a test', 'nobody will notice when it breaks', 'add one test that calls it with a normal value and one edge value'],
  ['R5', 'should', 'error swallowed (empty catch)', 'it hides real bugs, even a typo, and the caller never knows', 'catch only what you expect, and say what happened'],
  ['R8', 'should', '== instead of ===', '== converts types first, so 0 == \'\' is true', 'use === (and !==)'],
  ['R6', 'nit', 'console.log left in library code', 'it fills the logs and the test output with noise', 'remove it, or use the logger in app/obs.js'],
  ['R7', 'nit', 'one-letter name', 'the next reader has to guess what it holds', 'use a name that says what it is, for example count or row'],
];
const BY = Object.fromEntries(RULES.map((r) => [r[0], r]));
const SHORT_OK = new Set(['i', 'j', 'k', 'n', '_']);

// Blank out strings and comments (same length) so a rule never matches text inside them.
function mask(src) {
  return src.replace(/\/\/[^\n]*|'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"/g, (m) => m[0] === '/' ? ' '.repeat(m.length) : m[0] + ' '.repeat(m.length - 2) + m[0]);
}
const lineOf = (src, at) => src.slice(0, at).split('\n').length;

function review(src, testsSrc = '') {
  const m = mask(src); const out = [];
  const add = (id, at) => out.push([id, BY[id][1], lineOf(src, at)]);
  let r;
  const filePath = /`[^`\n]*\$\{[^}]*\}[^`\n]*\.(?:jsonl|json|csv|txt)`/g;   // a file name glued from values
  while ((r = filePath.exec(src))) add('R1', r.index);
  const tpl = /`([^`]*)`/g;
  while ((r = tpl.exec(src))) {
    const t = r[1]; if (!t.includes('<')) continue;
    const vals = [...t.matchAll(/\$\{([^}]*)\}/g)].map((x) => x[1].trim());
    if (vals.some((v) => !/^esc\(/.test(v))) add('R2', r.index);
  }
  const fn = /function (\w+)\(([^)]*)\)\s*\{/g;
  while ((r = fn.exec(m))) {
    const args = r[2].split(',').map((a) => a.trim());
    let depth = 0; let end = r.index + r[0].length - 1;
    for (; end < m.length; end++) { if (m[end] === '{') depth++; else if (m[end] === '}' && --depth === 0) break; }
    const body = m.slice(r.index, end);
    if (args.includes('who') && body.includes('readdirSync(')) add('R3', r.index + body.indexOf('readdirSync('));
  }
  const ex = m.match(/module\.exports\s*=\s*\{([^}]*)\}/);
  if (ex) {
    for (const name of ex[1].split(',').map((x) => x.split(':')[0].trim()).filter(Boolean)) {
      if (!name.startsWith('_') && name !== name.toUpperCase() && !testsSrc.includes(name)) add('R4', m.indexOf('function ' + name) >= 0 ? m.indexOf('function ' + name) : ex.index);
    }
  }
  const empty = /catch\s*(\(\s*\w*\s*\))?\s*\{\s*\}/g;
  while ((r = empty.exec(m))) add('R5', r.index);
  const eq = /[^=!<>]==[^=]|!=[^=]/g;
  while ((r = eq.exec(m))) add('R8', r.index + 1);
  const log = /console\.log\(/g;
  while ((r = log.exec(m))) add('R6', r.index);
  const short = /\b(?:const|let|var)\s+([A-Za-z_$])\s*=/g;
  while ((r = short.exec(m))) if (!SHORT_OK.has(r[1])) add('R7', r.index);
  const order = Object.fromEntries(RULES.map((x, i) => [x[0], i]));
  const seen = new Set();
  return out.filter((f) => { const key = f.join('|'); if (seen.has(key)) return false; seen.add(key); return true; })
    .sort((a, b) => order[a[0]] - order[b[0]] || a[2] - b[2]);
}

function comment(f) {
  const [id, sev, line] = f; const [, , what, why, sug] = BY[id];
  return `- **${sev}** (line ${line}, ${id}) ${what}. Why: ${why}. Suggestion: ${sug}.`;
}

function decision(findings, bugs = 0) {
  return bugs || findings.some((f) => f[1] === 'blocker' || f[1] === 'should') ? 'request changes' : 'approve';
}

module.exports = { RULES, review, comment, decision };

if (require.main === module) {
  let blockers = 0;
  for (const p of process.argv.slice(2).length ? process.argv.slice(2) : ['app/saved.js']) {
    const fsx = review(fs.readFileSync(p, 'utf8'));
    console.log(`${p} : ${fsx.length} findings`);
    for (const f of fsx) console.log('  ' + comment(f));
    blockers += fsx.filter((f) => f[1] === 'blocker').length;
  }
  process.exitCode = blockers ? 1 : 0;
}
