// app/f_batch.js: F4 Batch: POST /api/batch with the API key and a JSON list of up to 20 inputs gives one answer (or the errors) for each.
'use strict';
const { validate } = require('./check.js');
const { FIELDS, predict } = require('./core.js');
const METHOD = 'POST'; const PATH = '/api/batch'; const NEED_KEY = true;
const DOES = 'Up to 20 inputs in one call';
const MAX_ITEMS = 20;

function handle(ctx, query, body) {
  let items;
  try { items = JSON.parse(body || 'null'); } catch (e) { return [400, { error: 'the body is not JSON' }]; }
  if (!Array.isArray(items) || !items.length) return [400, { error: 'send a JSON list of inputs' }];
  if (items.length > MAX_ITEMS) return [400, { error: `at most ${MAX_ITEMS} inputs in one batch` }];
  const results = items.map((raw) => {
    const [clean, errs] = validate(raw, FIELDS);
    if (errs.length) return { ok: false, errors: errs };
    const out = predict(clean); out.id = ctx.store.save(clean, out);
    return Object.assign(out, { ok: true });
  });
  return [200, { done: results.filter((x) => x.ok).length, failed: results.filter((x) => !x.ok).length, results }];
}

module.exports = { METHOD, PATH, NEED_KEY, DOES, handle, MAX_ITEMS };
