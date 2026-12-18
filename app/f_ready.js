// app/f_ready.js: Ready check: GET /ready says 200 only when the store answers and every setting is there; else 503 with the missing names (never values).
'use strict';
const config = require('./config.js');
const METHOD = 'GET'; const PATH = '/ready'; const NEED_KEY = false;
const DOES = 'Can the app do its job? (store + settings)';

function handle(ctx, query, body) {
  const db = Array.isArray(ctx.store.rows); const missing = config.missing(); const ready = db && !missing.length;
  return [ready ? 200 : 503, { ready, database: db, missing }];
}

module.exports = { METHOD, PATH, NEED_KEY, DOES, handle };
