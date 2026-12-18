// tools/secret_scan.js (Level 8 Deployer): stops a push that carries a real key. Looks for GitHub tokens, OpenAI-style keys, AWS
// keys, private keys, Slack tokens and password = '...' lines. Skips folders that never go to git. Usage: node tools/secret_scan.js [folder]
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.dirname(__dirname);
const SKIP = new Set(['.git', 'data', 'dist', 'deploy_area', 'node_modules']);
const PATTERNS = [['GitHub token', /gh[pousr]_[A-Za-z0-9]{30,}/], ['API key (sk-)', /\bsk-[A-Za-z0-9]{20,}/], ['AWS key', /\bAKIA[0-9A-Z]{16}\b/],
  ['private key', /-----BEGIN [A-Z ]*PRIVATE KEY-----/], ['Slack token', /xox[abprs]-[A-Za-z0-9-]{10,}/],
  ['password in code', /\b(password|passwd|api_key|secret_key)\s*[:=]\s*['"][^'"\s]{8,}['"]/i]];

function scan(top = ROOT) {   // [[file, line, kind]]
  const found = [];
  const walk = (dir) => {
    for (const n of fs.readdirSync(dir).sort()) {
      const p = path.join(dir, n);
      if (fs.statSync(p).isDirectory()) { if (!SKIP.has(n)) walk(p); continue; }
      let text = '';
      try { text = fs.readFileSync(p, 'utf8'); } catch (e) { continue; }
      text.split('\n').forEach((line, i) => { for (const [kind, rx] of PATTERNS) if (rx.test(line)) found.push([path.relative(top, p).split(path.sep).join('/'), i + 1, kind]); });
    }
  };
  walk(top);
  return found;
}

if (require.main === module) {
  const f = scan(process.argv[2] || ROOT);
  for (const [p, no, kind] of f) console.log(`${p}:${no}: ${kind}`);
  console.log(`secret scan: ${f.length} secrets found`);
  process.exitCode = f.length ? 1 : 0;
}

module.exports = { scan };
