// Tags store (pull request 1 by Vikram): save tags for any listing in data/tags.json.
'use strict';
const fs = require('fs');
const path = require('path');
const T = { file: 'data/tags.json' };
const LIMIT = 10;

function load() {
  return fs.existsSync(T.file) ? JSON.parse(fs.readFileSync(T.file, 'utf8')) : {};
}

function save(d) {
  fs.mkdirSync(path.dirname(T.file), { recursive: true });
  fs.writeFileSync(T.file + '.tmp', JSON.stringify(d));
  fs.renameSync(T.file + '.tmp', T.file);
}

function norm(tag) {
  return String(tag).trim().toLowerCase().replace(/ /g, '-').slice(0, 30);
}

// API (pull request 2 by Arjun): addTag, tagsOf, removeTag and find.
function addTag(item, tag) {
  const t = norm(tag);
  if (!t) throw new Error('empty tag');
  const d = load();
  const tags = d[String(item)] = d[String(item)] || [];
  if (!tags.includes(t)) {
    if (tags.length >= LIMIT) throw new Error('at most 10 tags');
    tags.push(t);
  }
  save(d);
  return tags.slice().sort();
}

function tagsOf(item) {
  return (load()[String(item)] || []).slice().sort();
}

function removeTag(item, tag) {
  const d = load();
  try {
    d[String(item)].splice(d[String(item)].indexOf(norm(tag)) >>> 0, d[String(item)].includes(norm(tag)) ? 1 : 0);
  } catch (e) {
    if (!(e instanceof TypeError)) throw e;   // only "no tags yet" is fine
  }
  save(d);
  return (d[String(item)] || []).slice().sort();
}

function find(tag) {
  const t = norm(tag); const d = load();
  return Object.keys(d).filter((k) => d[k].includes(t)).sort();
}

module.exports = { T, LIMIT, norm, addTag, tagsOf, removeTag, find };
