// Your security fixes as small, repeatable edits (Level 11 Guardian). Each one checks first, so running it twice changes nothing,
// and a fresh copy of your repo gets every fix again. Usage: node tools/harden.js (applies what is ready).
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.dirname(__dirname);

function edit(rel, test, old, neu) {
  const p = path.join(ROOT, rel); const s = fs.readFileSync(p, 'utf8');
  if (s.includes(test)) return false;
  if (!s.includes(old)) throw new Error(`${rel}: the line to change was not found`);
  fs.writeFileSync(p, s.replace(old, () => neu)); delete require.cache[require.resolve(p)];
  return true;
}

const OWN = 'Object.prototype.hasOwnProperty.call';
const STEPS = {
  // Day 3: a field named constructor, toString or __proto__ is NOT one of your fields: check own names only.
  own: () => [edit('app/check.js', `!${OWN}(raw, name)`, 'if (!(name in raw) ||', `if (!${OWN}(raw, name) ||`),
    edit('app/check.js', `!${OWN}(fields, k)`, '.filter((k) => !(k in fields))', `.filter((k) => !${OWN}(fields, k))   // v2.5: own names only (constructor is not a field)`)].some(Boolean),
  // Day 6: the real server wraps the app in app/secure.js (headers, wrong-key lockout, no inputs for strangers) and passes the address.
  secure: () => [edit('app/serve2.js', 'secureApp', 'gzipApp(makeApp2(opts))', "gzipApp(require('./secure.js').secureApp(makeApp2(opts)))"),
    edit('app/serve2.js', 'addr: req.socket', 'const out = app.handle({ method: req.method,', 'const out = app.handle({ addr: req.socket.remoteAddress, method: req.method,')].some(Boolean),
};
const ready = () => Object.keys(STEPS).filter((n) => n !== 'secure' || fs.existsSync(path.join(ROOT, 'app/secure.js')));

function apply(...names) {   // applies the named fixes (all that are ready if none); returns the names that changed a file now
  return (names.length ? names : ready()).filter((n) => STEPS[n]());
}

module.exports = { STEPS, apply };
if (require.main === module) {
  const done = apply();
  console.log('changed now:', done.join(', ') || 'nothing (all fixes were already in)');
  console.log(`harden: ${ready().length} of ${Object.keys(STEPS).length} security fixes in`);
}
