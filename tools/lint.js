// tools/lint.js (Level 8 Deployer): the same quick checks on every push, here and in CI. Plain Node.js, no npm packages.
// Rules: the file compiles, no tab indents, no spaces at line ends, no debugger stops left in, no line over 300 characters.
// Usage: node tools/lint.js [folder ...]   (default: app tests tools partner). Exit 1 when a problem is found.
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ROOT = path.dirname(__dirname);
const STOP = 'debug' + 'ger;';   // written in two parts so this file does not flag itself
const MAX = 300;

function checkText(file, src) {
  const out = [];
  try { new vm.Script('(function (exports, require, module, __filename, __dirname) {' + src.replace(/^#!.*/, '') + '\n})', { filename: file }); } catch (e) { out.push([file, 0, 'does not compile']); }
  src.split('\n').forEach((line, i) => {
    const no = i + 1;
    if (/^ *\t/.test(line)) out.push([file, no, 'tab indent']);
    if (line !== line.replace(/\s+$/, '')) out.push([file, no, 'space at line end']);
    if (line.includes(STOP) && !line.trim().startsWith('//')) out.push([file, no, 'debugger stop left in']);
    if (line.length > MAX) out.push([file, no, `line over ${MAX} characters`]);
  });
  return out;
}

function walk(dir, out) {
  if (!fs.existsSync(dir)) return out;
  for (const n of fs.readdirSync(dir).sort()) {
    const p = path.join(dir, n);
    if (fs.statSync(p).isDirectory()) { if (n !== 'node_modules') walk(p, out); } else if (n.endsWith('.js')) out.push(p);
  }
  return out;
}

function lint(folders = ['app', 'tests', 'tools', 'partner'], root = ROOT) {
  let files = 0; const problems = [];
  for (const top of folders) {
    for (const p of walk(path.join(root, top), [])) { files += 1; problems.push(...checkText(path.relative(root, p).split(path.sep).join('/'), fs.readFileSync(p, 'utf8'))); }
  }
  return [files, problems];
}

if (require.main === module) {
  const [n, probs] = lint(process.argv.slice(2).length ? process.argv.slice(2) : undefined);
  for (const [p, no, rule] of probs) console.log(`${p}:${no}: ${rule}`);
  console.log(`lint: ${n} files checked, ${probs.length} problems`);
  process.exitCode = probs.length ? 1 : 0;
}

module.exports = { checkText, lint };
