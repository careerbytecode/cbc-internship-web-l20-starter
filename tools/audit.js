// Portfolio audit (Level 9 Pro): checks every page in docs/ like a reviewer, a search engine and a screen reader would.
// 8 rules: lang on <html>, one <title>, a meta description, a viewport, exactly one <h1>, alt text on every image, every
// internal link works, and the page stays under the 30 KB budget with no scripts. Usage: node tools/audit.js [folder]
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.dirname(__dirname);
const BUDGET = 30 * 1024;
const RULES = ['lang', 'title', 'description', 'viewport', 'one h1', 'img alt', 'links work', 'budget, no scripts'];

function attrs(s) {   // {name: value} of one start tag's attributes
  const a = {}; const re = /([a-zA-Z:-]+)(?:\s*=\s*"([^"]*)"|\s*=\s*'([^']*)')?/g; let m;
  while ((m = re.exec(s))) a[m[1].toLowerCase()] = m[2] !== undefined ? m[2] : (m[3] !== undefined ? m[3] : '');
  return a;
}
function parse(src) {   // what the 8 rules need from one page
  const p = { lang: false, titles: 0, desc: false, vp: false, h1: 0, noalt: 0, links: [], scripts: 0 };
  const re = /<([a-zA-Z][a-zA-Z0-9]*)(\s[^>]*)?>/g; let m;
  while ((m = re.exec(src))) {
    const tag = m[1].toLowerCase(); const a = attrs(m[2] || '');
    if (tag === 'html' && a.lang) p.lang = true;
    else if (tag === 'title') p.titles += 1;
    else if (tag === 'meta' && a.name === 'description' && a.content) p.desc = true;
    else if (tag === 'meta' && a.name === 'viewport') p.vp = true;
    else if (tag === 'h1') p.h1 += 1;
    else if (tag === 'img' && !a.alt) p.noalt += 1;
    else if (tag === 'a' && a.href) p.links.push(a.href);
    else if (tag === 'script') p.scripts += 1;
  }
  return p;
}
const internal = (href) => !/^(https?:\/\/|mailto:|#)/.test(href);

function check(rel, folder) {   // [[rule, ok]] for one page
  const full = path.join(folder, rel); const src = fs.readFileSync(full, 'utf8');
  const p = parse(src); const here = path.dirname(full);
  const broken = p.links.filter((h) => internal(h) && !fs.existsSync(path.normalize(path.join(here, h.split('#')[0]))));
  return [['lang', p.lang], ['title', p.titles === 1], ['description', p.desc], ['viewport', p.vp], ['one h1', p.h1 === 1],
    ['img alt', p.noalt === 0], ['links work', broken.length === 0], ['budget, no scripts', Buffer.byteLength(src) <= BUDGET && p.scripts === 0]];
}

function audit(folder = path.join(ROOT, 'docs')) {   // {page: [[rule, ok]]} for every .html page
  const out = {};
  const walk = (d) => {
    for (const n of fs.readdirSync(d).sort()) {
      const f = path.join(d, n);
      if (fs.statSync(f).isDirectory()) walk(f);
      else if (n.endsWith('.html')) { const rel = path.relative(folder, f).split(path.sep).join('/'); out[rel] = check(rel, folder); }
    }
  };
  walk(folder);
  return out;
}

module.exports = { BUDGET, RULES, parse, internal, check, audit };
if (require.main === module) {
  const res = audit(process.argv[2] || path.join(ROOT, 'docs'));
  let good = 0;
  for (const [pg, rows] of Object.entries(res)) {
    const bad = rows.filter((r) => !r[1]).map((r) => r[0]);
    if (!bad.length) good += 1;
    console.log((bad.length ? 'FIX  ' : 'OK   ') + pg + (bad.length ? ': ' + bad.join(', ') : ''));
  }
  console.log(`audit: ${good} of ${Object.keys(res).length} pages pass all ${RULES.length} rules`);
  process.exitCode = good === Object.keys(res).length ? 0 : 1;
}
