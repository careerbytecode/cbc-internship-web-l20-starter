// app/f_export.js: F1 Export: GET /api/export.csv with the API key gives every answer as a CSV file (opens in any spreadsheet).
'use strict';
const METHOD = 'GET'; const PATH = '/api/export.csv'; const NEED_KEY = true;
const DOES = 'Every answer as CSV for a spreadsheet';

function cell(v) {   // quotes around a cell with a comma, quote or new line; a ' in front of text that starts with = + - @ (a spreadsheet formula)
  let s = v === undefined || v === null ? '' : String(v);
  if (typeof v === 'string' && /^[=+\-@]/.test(s)) s = "'" + s;
  return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

function handle(ctx, query, body) {
  const rows = ctx.store.rows;
  const names = [...new Set(rows.flatMap((r) => Object.keys(r.input)))].sort();
  const lines = [['id', ...names, 'label', 'score'].join(',')];
  for (const r of rows) lines.push([r.id, ...names.map((n) => cell(r.input[n])), cell(r.output.label), cell(r.output.score)].join(','));
  return [200, lines.join('\n') + '\n', 'text/csv'];
}

module.exports = { METHOD, PATH, NEED_KEY, DOES, handle, cell };
