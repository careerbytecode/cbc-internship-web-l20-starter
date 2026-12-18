// app/f_answer.js: F5 One answer: GET /api/answer?id=N gives one saved answer (400 for a bad id, 404 when there is no such answer).
'use strict';
const METHOD = 'GET'; const PATH = '/api/answer'; const NEED_KEY = false;
const DOES = 'One saved answer by its id';

function handle(ctx, query, body) {
  if (!/^\d+$/.test(query.id || '')) return [400, { error: 'id must be a whole number' }];
  const no = Number(query.id); const r = ctx.store.rows.find((x) => x.id === no);
  if (!r) return [404, { error: `no answer ${no}` }];
  return [200, { id: r.id, input: r.input, output: r.output }];
}

module.exports = { METHOD, PATH, NEED_KEY, DOES, handle };
