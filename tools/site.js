// Portfolio site generator (Level 9 Pro): builds your portfolio website in docs/ (GitHub Pages serves that folder) from
// site/portfolio.json and your CHANGELOG.md. Plain Node.js, no npm packages, no JavaScript in the pages: fast, private, easy to read.
// Pages: index, about, resume, 404 and one case study per release (projects/v1-0.html ...), plus style.css, sitemap.xml,
// robots.txt and a share image. Every text is escaped. Usage: node tools/site.js
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.dirname(__dirname);
const E = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;');

function releases(root = ROOT) {   // [[version, level title, [lines]]] from CHANGELOG.md, oldest first
  const text = fs.readFileSync(path.join(root, 'CHANGELOG.md'), 'utf8');
  const out = [];
  const re = /^## v([0-9.]+)(?: \(([^)]*)\))?\n([\s\S]*?)(?=^## |(?![\s\S]))/gm;
  let m;
  while ((m = re.exec(text))) {
    const lines = m[3].split('\n').filter((l) => l.startsWith('- ')).map((l) => l.slice(2).trim());
    out.push([m[1], m[2] || 'Level 3 Maker', lines]);
  }
  return out.reverse();
}
const profile = (root = ROOT) => JSON.parse(fs.readFileSync(path.join(root, 'site', 'portfolio.json'), 'utf8'));
const slug = (ver) => 'v' + ver.replace(/\./g, '-');

function page(P, p, title, desc, body) {
  const up = '../'.repeat((p.match(/\//g) || []).length);
  const base = P.base_url.replace(/\/+$/, '');
  const url = base + '/' + (p === 'index.html' ? '' : p);
  const nav = [['index.html', 'Home'], ['about.html', 'About'], ['resume.html', 'Resume']].map(([h, t]) => `<a href="${up}${h}">${E(t)}</a>`).join('');
  return '<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n'
    + `<title>${E(title)}</title>\n<meta name="description" content="${E(desc)}">\n<link rel="canonical" href="${E(url)}">\n`
    + `<meta property="og:title" content="${E(title)}">\n<meta property="og:description" content="${E(desc)}">\n`
    + `<meta property="og:image" content="${E(base + '/og.svg')}">\n<link rel="stylesheet" href="${up}style.css">\n</head>\n`
    + `<body>\n<header><nav>${nav}</nav></header>\n<main>\n${body}\n</main>\n`
    + `<footer><p>${E(P.name)} · ${E(P.headline)} · <a href="mailto:${E(P.email)}">Email me</a> · No tracking, no cookies.</p></footer>\n</body>\n</html>\n`;
}

const CSS = (c) => 'body{margin:0;font-family:system-ui,sans-serif;line-height:1.6;color:#1f2937;background:#fff}header,main,footer{max-width:760px;margin:auto;padding:16px}'
  + `nav a{margin-right:16px;color:${c};font-weight:600}h1{color:${c}}a{color:${c}}.card{border:1px solid #e5e7eb;border-radius:12px;padding:16px;margin:12px 0}`
  + 'footer{color:#6b7280;font-size:14px}@media(max-width:480px){h1{font-size:26px}}\n';

function build(root = ROOT, out = null) {   // writes the site; returns the page paths (relative to docs/)
  out = out || path.join(root, 'docs');
  const P = profile(root); const R = releases(root);
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(path.join(out, 'projects'), { recursive: true });
  const pages = {};
  const first = (L) => (L.length ? L[0] : '');
  const cards = R.map(([v, t, L]) => `<div class="card"><h2><a href="projects/${slug(v)}.html">v${E(v)}: ${E(t)}</a></h2><p>${E(first(L))}</p></div>`).join('');
  pages['index.html'] = [`${P.name}: ${P.headline}`, `${P.headline}. ${R.length} releases of ${P.project}, each with proof.`,
    `<h1>${E(P.name)}</h1>\n<p>${E(P.headline)}</p>\n<p>${E(P.summary)}</p>\n<h2>${E(P.project)}: ${R.length} releases</h2>\n${cards}`];
  pages['about.html'] = [`About ${P.name}`, `Who ${P.name} is and how they work.`,
    `<h1>About me</h1>\n<p>${E(P.about)}</p>\n<p>Find me on <a href="${E(P.github)}">GitHub</a> and <a href="${E(P.bytespace)}">ByteSpace</a>.</p>`];
  const skills = P.skills.map((s) => `<li>${E(s)}</li>`).join('');
  const proj = R.map(([v, t, L]) => `<li>v${E(v)} (${E(t)}): ${E(first(L))}</li>`).join('');
  pages['resume.html'] = [`${P.name}: resume`, `Skills and projects of ${P.name}.`,
    `<h1>Resume</h1>\n<h2>Skills</h2>\n<ul>${skills}</ul>\n<h2>Projects</h2>\n<ul>${proj}</ul>\n<p><a href="resume.txt">Plain-text resume</a></p>`];
  pages['404.html'] = ['Page not found', 'This page does not exist.', '<h1>Page not found</h1>\n<p><a href="index.html">Go to the home page</a></p>'];
  for (const [v, t, L] of R) {
    const items = L.map((x) => `<li>${E(x)}</li>`).join('');
    pages[`projects/${slug(v)}.html`] = [`v${v}: ${t} - ${P.project}`, `Case study: what v${v} of ${P.project} added and how it was proven.`,
      `<h1>v${E(v)}: ${E(t)}</h1>\n<h2>The problem</h2>\n<p>${E(P.problem)}</p>\n<h2>What I built</h2>\n<ul>${items}</ul>\n`
      + '<h2>Proof</h2>\n<p>Every release passed its own checks before it shipped (see the repo: tests, CHANGELOG and the day scripts).</p>\n'
      + `<h2>What I learned</h2>\n<p>${E(t)}: one level, one new way of working.</p>\n<p><a href="../index.html">All releases</a></p>`];
  }
  for (const [p, [title, desc, body]] of Object.entries(pages)) fs.writeFileSync(path.join(out, p), page(P, p, title, desc, body));
  fs.writeFileSync(path.join(out, 'style.css'), CSS(P.color));
  const base = P.base_url.replace(/\/+$/, '');
  const names = Object.keys(pages).sort();
  const urls = names.filter((p) => p !== '404.html').map((p) => base + '/' + (p === 'index.html' ? '' : p));
  fs.writeFileSync(path.join(out, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    + urls.map((u) => `  <url><loc>${E(u)}</loc></url>\n`).join('') + '</urlset>\n');
  fs.writeFileSync(path.join(out, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${base}/sitemap.xml\n`);
  fs.writeFileSync(path.join(out, 'og.svg'), `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><rect width="1200" height="630" fill="${E(P.color)}"/>`
    + `<text x="60" y="300" font-size="64" fill="#fff" font-family="sans-serif">${E(P.name)}</text>`
    + `<text x="60" y="380" font-size="36" fill="#fff" font-family="sans-serif">${E(P.headline)}</text></svg>\n`);
  fs.writeFileSync(path.join(out, 'resume.txt'), `${P.name}\n${P.headline}\n${P.email}\n\nSKILLS\n` + P.skills.map((s) => `- ${s}\n`).join('')
    + '\nPROJECTS\n' + R.map(([v, t, L]) => `- v${v} (${t}): ${first(L)}\n`).join(''));
  fs.writeFileSync(path.join(out, '.nojekyll'), '');
  return names;
}

module.exports = { ROOT, E, releases, profile, slug, build };
if (require.main === module) {
  const ps = build();
  console.log(`site: ${ps.length} pages in docs/ (${ps.slice(0, 4).join(', ')} ...)`);
}
