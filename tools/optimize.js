// Your speed changes as small, repeatable edits (Level 10 Optimizer). Each one checks first, so running it twice changes
// nothing, and a fresh copy of your repo gets every change again. Usage: node tools/optimize.js (applies all 4).
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.dirname(__dirname);

function edit(rel, test, old, neu) {
  const p = path.join(ROOT, rel); const s = fs.readFileSync(p, 'utf8');
  if (s.includes(test)) return false;
  if (!s.includes(old)) throw new Error(`${rel}: the line to change was not found`);
  fs.writeFileSync(p, s.replace(old, () => neu)); delete require.cache[require.resolve(p)];
  return true;
}

const STEPS = {
  index: () => [
    () => edit('app/store.js', 'byLabel', "  save(input, output) {\n",   // day 4: rows per label, kept up to date on every save
    "  index() {   // v2.4: rows per label + running totals, so search and stats never read every row\n"
    + "    this.byLabel = new Map(); this.totals = { n: 0, labels: {}, scoreSum: 0, scoreN: 0 };\n"
    + "    for (const r of this.rows) this.add(r);\n  }\n\n"
    + "  add(r) {\n    if (!this.byLabel.has(r.label)) this.byLabel.set(r.label, []);\n    this.byLabel.get(r.label).push(r);\n"
    + "    const t = this.totals; t.n += 1; t.labels[r.label] = (t.labels[r.label] || 0) + 1;\n"
    + "    if (typeof r.output.score === 'number') { t.scoreSum += r.output.score; t.scoreN += 1; }\n  }\n\n  save(input, output) {\n"),
    () => edit('app/store.js', 'this.index();', ".map((l) => JSON.parse(l)) : [];\n  }\n", ".map((l) => JSON.parse(l)) : [];\n    this.index();\n  }\n"),
    () => edit('app/store.js', 'this.add(row);', 'this.rows.push(row);', 'this.rows.push(row); this.add(row);'),
    () => edit('app/f_search.js', 'byLabel', "const rows = ctx.store.rows.filter((r) => query.label === undefined || r.label === query.label).slice(-limit).reverse();",
      "const pool = query.label === undefined ? ctx.store.rows : (ctx.store.byLabel.get(query.label) || []);   // v2.4: only this label's rows\n  const rows = pool.slice(-limit).reverse();")].map((f) => f()).some(Boolean),
  stats: () => { const p = path.join(ROOT, 'app/f_stats.js'); if (fs.readFileSync(p, 'utf8').includes('totals')) return false; fs.copyFileSync(path.join(ROOT, 'app/f_stats_fast.js'), p); delete require.cache[require.resolve(p)]; return true; },
  cache: () => edit('app/web.js', 'cachedPredict', "const { FIELDS, TITLE, predict } = require('./core.js');",
    "const { FIELDS, TITLE } = require('./core.js');\nconst { cachedPredict: predict } = require('./cache.js');   // v2.4: repeats come from the cache"),
  gzip: () => edit('app/serve2.js', 'gzipApp', "const app = makeApp2(opts);", "const app = require('./compress.js').gzipApp(makeApp2(opts));   // v2.4: big answers go out gzipped"),
};

function apply(...names) {   // applies the named changes (all if none); returns the names that changed a file now
  return (names.length ? names : Object.keys(STEPS)).filter((n) => STEPS[n]());
}

module.exports = { STEPS, apply };
if (require.main === module) {
  const done = apply();
  console.log('changed now:', done.join(', ') || 'nothing (all 4 were already in)');
  console.log(`optimize: ${Object.keys(STEPS).length} of ${Object.keys(STEPS).length} speed changes in`);
}
