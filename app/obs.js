// app/obs.js: observability: one log line per request (with an id and the time it took) and simple counters for /metrics.
'use strict';
let nextId = 1;

class Metrics {
  constructor() { this.requests = 0; this.errors = 0; this.byStatus = {}; this.slowestMs = 0; this.lines = []; }

  record(method, path, status, ms) {
    this.requests += 1; this.errors += status >= 500 ? 1 : 0; this.byStatus[status] = (this.byStatus[status] || 0) + 1;
    this.slowestMs = Math.max(this.slowestMs, ms);
    const line = JSON.stringify({ id: nextId++, method, path, status, ms: Math.round(ms * 10) / 10 });
    this.lines.push(line);
    return line;
  }

  asDict() {
    const by = {}; for (const k of Object.keys(this.byStatus).sort((a, b) => a - b)) by[k] = this.byStatus[k];
    return { requests: this.requests, errors: this.errors, by_status: by, slowest_ms: Math.round(this.slowestMs * 10) / 10 };
  }
}

function timer() {
  const t0 = process.hrtime.bigint();
  return () => Number(process.hrtime.bigint() - t0) / 1e6;
}

module.exports = { Metrics, timer };
