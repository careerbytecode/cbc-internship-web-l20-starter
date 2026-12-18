// Level 12 Reviewer: mutation testing. Makes small wrong copies of a file (a flipped comparison, a changed number, the sort turned
// around, a missing escape, true for false, return 0) and runs the tests on each. A good test suite fails on every one ("caught").
// A mutant that survives = a gap in the tests. Usage: node tools/mutate.js app/saved.js. CareerByteCode Team.
'use strict';
const fs = require('fs');
const { spawnSync } = require('child_process');

// Blank out strings, comments and regular expressions (same length) so a change never lands inside them.
function mask(src) {
  return src.replace(/\/\/[^\n]*|\/\[[^\]\n]*\][^/\n]*\/g|'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"/g, (m) => ' '.repeat(m.length));
}
const FLIP = { '>=': '>', '<=': '<', '===': '!==', '!==': '===' };

function sites(src) {
  const m = mask(src); const out = []; let r;
  const add = (kind, at, len, to) => out.push({ kind, at, len, to, line: src.slice(0, at).split('\n').length });
  const cmp = /===|!==|>=|<=/g;
  while ((r = cmp.exec(m))) if (m[r.index - 1] !== '=') add('compare', r.index, r[0].length, FLIP[r[0]]);
  const num = /\b\d+\b/g;
  while ((r = num.exec(m))) add('number', r.index, r[0].length, String(Number(r[0]) + 1));
  const bool = /return (true|false)\b/g;
  while ((r = bool.exec(m))) add('bool', r.index + 7, r[1].length, r[1] === 'true' ? 'false' : 'true');
  const order = /b\.at - a\.at/g;
  while ((r = order.exec(m))) add('order', r.index, r[0].length, 'a.at - b.at');
  const esc = /\$\{esc\((\w+)\)\}/g;
  while ((r = esc.exec(src))) add('escape', r.index, r[0].length, '${' + r[1] + '}');
  const ret = /return (?!true\b|false\b)([a-z]\w*);/g;
  while ((r = ret.exec(m))) add('return', r.index + 7, r[1].length, '0');
  return out.sort((a, b) => a.at - b.at);
}

function run(file = 'app/saved.js', tests = 'tests/test_saved.js') {
  const orig = fs.readFileSync(file, 'utf8'); const res = [];
  try {
    for (const s of sites(orig)) {
      fs.writeFileSync(file, orig.slice(0, s.at) + s.to + orig.slice(s.at + s.len));
      const r = spawnSync(process.execPath, [tests], { encoding: 'utf8', env: Object.assign({}, process.env, { ONLY: '' }) });
      res.push([s.kind, s.line, r.status !== 0]);
    }
  } finally {
    fs.writeFileSync(file, orig);
  }
  return res;
}

module.exports = { sites, run };

if (require.main === module) {
  const res = run(process.argv[2] || 'app/saved.js');
  for (const [kind, line, caught] of res) console.log(`${caught ? 'caught   ' : 'SURVIVED '}line ${line}: ${kind}`);
  console.log(`${res.filter((x) => x[2]).length} of ${res.length} mutants caught`);
}
