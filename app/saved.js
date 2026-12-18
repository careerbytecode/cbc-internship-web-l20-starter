'use strict';
// Saved searches (Level 12): merged from reviewed pull requests A, B and C. A person keeps up to LIMIT searches, one file per person.
const fs = require('fs');
const path = require('path');
const { SET } = require('./my_set.js');

function _limitFor(setNo) {
  return 3 + (setNo % 5);
}
const LIMIT = _limitFor(SET);

function fileOf(dir, who) {
  return path.join(dir, Buffer.from(String(who)).toString('hex') + '.jsonl');   // any name is safe: only 0-9 and a-f
}

function rows(dir, who) {
  const file = fileOf(dir, who);
  return fs.existsSync(file) ? fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).map((line) => JSON.parse(line)) : [];
}

function save(dir, who, q, at) {
  if (rows(dir, who).length >= LIMIT) return false;
  fs.mkdirSync(dir, { recursive: true });
  fs.appendFileSync(fileOf(dir, who), JSON.stringify({ q, at }) + '\n');
  return true;
}

function latest(dir, who) {
  return rows(dir, who).sort((a, b) => b.at - a.at).map((row) => row.q);
}

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function page(items) {
  return '<ul>' + items.map((q) => `<li>${esc(q)}</li>`).join('') + '</ul>';
}

function clear(dir, who) {
  const count = rows(dir, who).length;
  const file = fileOf(dir, who);
  if (fs.existsSync(file)) fs.unlinkSync(file);
  return count;
}

module.exports = { LIMIT, _limitFor, save, latest, page, clear };
