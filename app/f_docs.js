// app/f_docs.js: F6 API docs: GET /api/docs lists every route of the app (v1 and v2), whether it needs the key, and what it does.
'use strict';
const METHOD = 'GET'; const PATH = '/api/docs'; const NEED_KEY = false;
const DOES = 'Every route of the app';
const V1 = [['GET', '/', false, 'The page: a form and the last answers'], ['POST', '/', false, 'The form sends one input'],
  ['GET', '/health', false, 'Is the app up? (and how many answers)'], ['GET', '/metrics', false, 'Requests, errors, slowest call'],
  ['GET', '/api/recent', false, 'The 10 newest answers'], ['POST', '/api/predict', true, 'One answer for one JSON input']];

function handle(ctx, query, body) {
  const routes = V1.map(([method, path, key, does]) => ({ method, path, key, does }));
  for (const m of [...ctx.routes.values()].sort((a, b) => (a.PATH < b.PATH ? -1 : 1))) routes.push({ method: m.METHOD, path: m.PATH, key: !!m.NEED_KEY, does: m.DOES });
  return [200, { routes, count: routes.length }];
}

module.exports = { METHOD, PATH, NEED_KEY, DOES, handle };
