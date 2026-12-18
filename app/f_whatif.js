// app/f_whatif.js: F7 Try other values (Level 15 Innovator, your own idea): POST /api/whatif with the API key and
// {"input": {...}, "field": "name"} answers what your app would say if that ONE field had other values real people used.
// Without "field" it ranks every field by how often it changes the answer. "limit" = 3 to 10 values (default 5).
'use strict';
const path = require('path');
const { validate } = require('./check.js');
const { FIELDS } = require('./core.js');
const METHOD = 'POST'; const PATH = '/api/whatif'; const NEED_KEY = true;
const DOES = 'Try other values: what your app would answer if one field had other values';

function handle(ctx, query, body) {
  const { explain, whatif } = require(path.join(__dirname, '..', 'tools', 'idea.js'));
  let SET = 1; try { SET = require('./my_set.js').SET; } catch (e) { /* no set file: set 1 */ }
  let req;
  try { req = JSON.parse(body || 'null'); } catch (e) { return [400, { error: 'the body is not JSON' }]; }
  if (!req || typeof req !== 'object' || Array.isArray(req)) return [400, { error: 'send a JSON object with input and field' }];
  const [clean, errs] = validate(req.input, FIELDS);
  if (errs.length) return [400, { error: 'bad input', errors: errs }];
  const limit = req.limit === undefined ? 5 : req.limit;
  if (!Number.isInteger(limit) || limit < 3 || limit > 10) return [400, { error: 'limit must be a whole number from 3 to 10' }];
  if (req.field === undefined) return [200, { rank: explain(clean, SET, limit).map(([field, changes, tries]) => ({ field, changes, tries })) }];
  if (typeof req.field !== 'string' || !Object.prototype.hasOwnProperty.call(FIELDS, req.field)) return [400, { error: `field must be one of ${Object.keys(FIELDS).join(', ')}` }];
  const [base, tries] = whatif(clean, req.field, SET, limit);
  tries.sort((a, b) => Number(b[2]) - Number(a[2]));   // answers that change come first
  return [200, { field: req.field, answer: base, tries: tries.map(([value, answer, changed]) => ({ value, answer, changed })) }];
}

module.exports = { METHOD, PATH, NEED_KEY, DOES, handle };
