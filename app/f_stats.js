// app/f_stats_fast.js: F3 Stats, fast (Level 10 Optimizer): the store keeps running totals, so /api/stats reads no rows at all.
// Same answer as before. Day 5 copies this over app/f_stats.js.
'use strict';
const METHOD = 'GET'; const PATH = '/api/stats'; const NEED_KEY = false;
const DOES = 'Totals per label and the average score';

function handle(ctx, query, body) {
  const t = ctx.store.totals;
  const labels = {}; for (const k of Object.keys(t.labels).sort()) labels[k] = t.labels[k];
  const avg = t.scoreN ? Math.round((t.scoreSum / t.scoreN) * 10) / 10 : null;
  return [200, { total: t.n, labels, avg_score: avg }];
}

module.exports = { METHOD, PATH, NEED_KEY, DOES, handle };
