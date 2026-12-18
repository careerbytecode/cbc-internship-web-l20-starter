// tools/rollback.js (Level 8 Deployer): one command puts the previous GOOD release back live (CURRENT moves back one step).
// Data and migrations stay: migrations are additive, so the older code still works on the newer store. Usage: node tools/rollback.js
'use strict';
const fs = require('fs');
const path = require('path');
const { AREA, current, good } = require('./deploy.js');

function rollback(area = AREA) {   // [from, to]; to === '' when there is nothing older to go back to
  const g = good(area); const cur = current(area); const i = g.indexOf(cur);
  if (i <= 0) return [cur, ''];
  fs.writeFileSync(path.join(area, 'CURRENT'), g[i - 1] + '\n');
  return [cur, g[i - 1]];
}

if (require.main === module) {
  const [a, b] = rollback();
  console.log(b ? `rollback: ${a} -> ${b}` : `rollback: nothing older than ${a || 'none'} to go back to`);
  process.exitCode = b ? 0 : 1;
}

module.exports = { rollback };
