// app/f_search.js: F2 Search: GET /api/search?label=...&limit=... gives the newest answers, only one label if you ask (limit 1 to 100).
'use strict';
const METHOD = 'GET'; const PATH = '/api/search'; const NEED_KEY = false;
const DOES = 'Newest answers, one label if asked';

function handle(ctx, query, body) {
  const raw = query.limit === undefined ? '10' : query.limit;
  if (!/^\d+$/.test(raw)) return [400, { error: 'limit must be a whole number' }];
  const limit = Number(raw);
  if (limit < 1 || limit > 100) return [400, { error: 'limit must be between 1 and 100' }];
  const pool = query.label === undefined ? ctx.store.rows : (ctx.store.byLabel.get(query.label) || []);   // v2.4: only this label's rows
  const rows = pool.slice(-limit).reverse();
  const results = rows.map((r) => ({ id: r.id, input: r.input, output: r.output }));
  return [200, { count: results.length, results }];
}

module.exports = { METHOD, PATH, NEED_KEY, DOES, handle };
