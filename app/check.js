// app/check.js: check every input before the app uses it. Bad input gets a clear message, never a crash.
'use strict';

function validate(raw, fields) {
  /* raw = what the user sent. Returns [clean object, list of error messages]. */
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) return [{}, ['send a JSON object']];
  const clean = {}; const errs = [];
  for (const [name, f] of Object.entries(fields)) {
    let v = raw[name];
    if (!Object.prototype.hasOwnProperty.call(raw, name) || v === '' || v === null || v === undefined) { errs.push(`${name}: missing`); continue; }
    if (typeof v === 'object' || typeof v === 'boolean') { errs.push(`${name}: must be a ${f.type}`); continue; }
    if (f.type === 'int' || f.type === 'float') {
      const n = Number(String(v).trim());
      if (String(v).trim() === '' || !Number.isFinite(n) || (f.type === 'int' && !Number.isInteger(n))) { errs.push(`${name}: must be a ${f.type}`); continue; }
      if (n < f.min || n > f.max) { errs.push(`${name}: must be between ${f.min} and ${f.max}`); continue; }
      v = n;
    } else {
      v = String(v).trim();
      if (f.type === 'choice' && !f.choices.map(String).includes(v)) { errs.push(`${name}: must be one of ${f.choices.join(', ')}`); continue; }
      const max = f.max_len || 200;
      if (f.type === 'str' && !(v.length >= 1 && v.length <= max)) { errs.push(`${name}: 1 to ${max} characters`); continue; }
    }
    clean[name] = v;
  }
  const extra = Object.keys(raw).filter((k) => !Object.prototype.hasOwnProperty.call(fields, k))   // v2.5: own names only (constructor is not a field).sort();
  if (extra.length) errs.push(`unknown field(s): ${extra.join(', ')}`);
  return [clean, errs];
}

module.exports = { validate };
