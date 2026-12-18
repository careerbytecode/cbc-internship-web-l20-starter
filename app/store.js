// app/store.js: every answer the app gives is saved, one JSON line per answer in a file (plain Node.js, nothing to install).
// One line at a time with appendFileSync: a crash never leaves half a file. Ids keep counting after a restart.
'use strict';
const fs = require('fs');
const path = require('path');

class Store {
  constructor(file) {
    this.file = file; fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true });
    this.rows = fs.existsSync(file) ? fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : [];
    this.index();
  }

  index() {   // v2.4: rows per label + running totals, so search and stats never read every row
    this.byLabel = new Map(); this.totals = { n: 0, labels: {}, scoreSum: 0, scoreN: 0 };
    for (const r of this.rows) this.add(r);
  }

  add(r) {
    if (!this.byLabel.has(r.label)) this.byLabel.set(r.label, []);
    this.byLabel.get(r.label).push(r);
    const t = this.totals; t.n += 1; t.labels[r.label] = (t.labels[r.label] || 0) + 1;
    if (typeof r.output.score === 'number') { t.scoreSum += r.output.score; t.scoreN += 1; }
  }

  save(input, output) {
    const row = { id: this.rows.length ? this.rows[this.rows.length - 1].id + 1 : 1, at: Date.now(), input, output, label: String(output.label || '') };
    fs.appendFileSync(this.file, JSON.stringify(row) + '\n'); this.rows.push(row); this.add(row);
    return row.id;
  }

  recent(n = 10) {
    return this.rows.slice(-Math.max(0, n | 0)).reverse().map((r) => ({ id: r.id, input: r.input, output: r.output }));
  }

  count(label) {
    return label === undefined ? this.rows.length : this.rows.filter((r) => r.label === label).length;
  }
}

module.exports = { Store };
