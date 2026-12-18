// tools/migrate.js (Level 8 Deployer): store changes as numbered files in migrations/ (001_..., 002_...), each applied once, in
// order. The store file remembers what ran (schema_version) and is replaced in one step (write a new file, then rename), so a
// crash never leaves half a change. Running it again changes nothing. Usage: node tools/migrate.js [store file]
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.dirname(__dirname);

function migrate(dbPath, folder = path.join(ROOT, 'migrations')) {
  fs.mkdirSync(path.dirname(path.resolve(dbPath)), { recursive: true });
  const db = fs.existsSync(dbPath) ? JSON.parse(fs.readFileSync(dbPath, 'utf8')) : { schema_version: [], tables: {}, indexes: {} };
  const done = new Set(db.schema_version.map((r) => r.version));
  let applied = 0;
  for (const name of fs.readdirSync(folder).sort()) {
    if (!/^\d{3}_.*\.js$/.test(name)) continue;
    const v = Number(name.slice(0, 3));
    if (done.has(v)) continue;
    const next = JSON.parse(JSON.stringify(db));   // change a copy: all or nothing
    require(path.resolve(folder, name)).up(next);
    next.schema_version.push({ version: v, name, applied_at: new Date().toISOString() });
    fs.writeFileSync(dbPath + '.tmp', JSON.stringify(next)); fs.renameSync(dbPath + '.tmp', dbPath);
    Object.assign(db, next); applied += 1;
  }
  const ver = Math.max(0, ...db.schema_version.map((r) => r.version));
  return [applied, ver];
}

if (require.main === module) {
  const [a, v] = migrate(process.argv[2] || path.join(ROOT, 'data', 'schema.json'));
  console.log(`migrate: ${a} applied, schema version ${v}`);
}

module.exports = { migrate };
