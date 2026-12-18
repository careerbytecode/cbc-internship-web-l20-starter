// app/f_range.js: Team feature (Asha's PR 1, fixed after review): GET /api/range?from=1&to=10 gives the answers with ids from..to (at most 50).
'use strict';
const METHOD = 'GET'; const PATH = '/api/range'; const NEED_KEY = false;
const DOES = 'Answers by a range of ids (at most 50)';
const MAX_ROWS = 50;

function handle(ctx, query, body) {
  const a = query.from === undefined ? '1' : query.from; const b = query.to === undefined ? '10' : query.to;
  if (!/^\d+$/.test(a) || !/^\d+$/.test(b)) return [400, { error: 'from and to must be whole numbers' }];
  const from = Number(a); const to = Number(b);
  if (from < 1 || to < from || to - from + 1 > MAX_ROWS) return [400, { error: `from must be 1 or more, to at least from, at most ${MAX_ROWS} rows` }];
  const results = ctx.store.rows.filter((r) => r.id >= from && r.id <= to).map((r) => ({ id: r.id, input: r.input, output: r.output }));
  return [200, { count: results.length, results }];
}

module.exports = { METHOD, PATH, NEED_KEY, DOES, handle };
