// app/jobs.js: slow work goes to a queue (Level 13 Architect). A job waits in a JSON file; a worker runs it later, so the person
// never waits. Failed jobs are tried again after 2, 4 and 8 seconds; after 3 failed tries a job is 'dead' and a person looks at it.
// The same idempotency key twice = one job (a double click never makes two exports). Plain Node.js, nothing to install.
'use strict';
const fs = require('fs');
const path = require('path');
const MAX_TRIES = 3;

class Queue {
  constructor(file = null, clock = null) {   // file null = in memory only (tests)
    this.file = file; this.clock = clock || (() => Date.now() / 1000);
    this.jobs = file && fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : [];
  }

  saveFile() {   // write to a temp file, then rename: a crash never leaves half a queue
    if (!this.file) return;
    fs.mkdirSync(path.dirname(path.resolve(this.file)), { recursive: true });
    fs.writeFileSync(this.file + '.tmp', JSON.stringify(this.jobs)); fs.renameSync(this.file + '.tmp', this.file);
  }

  add(kind, payload, key = null) {   // queue one job; returns its id. The same key again returns the first job's id.
    if (key) { const old = this.jobs.find((j) => j.ikey === key); if (old) return old.id; }
    const id = this.jobs.length ? this.jobs[this.jobs.length - 1].id + 1 : 1;
    this.jobs.push({ id, kind, payload, ikey: key, state: 'waiting', tries: 0, run_at: this.clock(), error: '' });
    this.saveFile();
    return id;
  }

  runOnce(handlers) {   // run the oldest job that is due. Returns [id, new state] or null when nothing is due.
    const now = this.clock();
    const due = this.jobs.filter((j) => j.state === 'waiting' && j.run_at <= now).sort((a, b) => a.run_at - b.run_at || a.id - b.id);
    if (!due.length) return null;
    const j = due[0];
    try {
      handlers[j.kind](j.payload);
      j.state = 'done'; j.tries += 1;
    } catch (e) {   // the job failed: try again later, or give up after MAX_TRIES
      j.tries += 1; j.state = j.tries >= MAX_TRIES ? 'dead' : 'waiting';
      j.run_at = now + 2 ** j.tries; j.error = (e && e.name ? e.name : 'Error') + ': ' + String(e && e.message).slice(0, 200);
    }
    this.saveFile();
    return [j.id, j.state];
  }

  counts() { const c = {}; for (const j of this.jobs) c[j.state] = (c[j.state] || 0) + 1; return c; }

  get(id) { const j = this.jobs.find((x) => x.id === id); return j ? { id: j.id, kind: j.kind, state: j.state, tries: j.tries, error: j.error } : null; }
}

function exportCsv(store, file) {   // the export job: every saved answer to a CSV file (the slow part of F1 Export, done by the worker)
  const q = (v) => '"' + String(v).replace(/"/g, '""') + '"';
  fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true });
  fs.writeFileSync(file, ['id,label,input'].concat(store.rows.map((r) => [r.id, q(r.label), q(JSON.stringify(r.input))].join(','))).join('\n') + '\n');
  return store.rows.length;
}

module.exports = { Queue, exportCsv, MAX_TRIES };
