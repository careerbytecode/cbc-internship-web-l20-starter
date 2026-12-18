// Level 12 Reviewer: a kind review. Checks review comments: no harsh words, and every comment says why and suggests a fix.
// Usage: node tools/tone.js project/REVIEWS.md. CareerByteCode Team.
'use strict';
const fs = require('fs');

const HARSH = ['stupid', 'obviously', 'lazy', 'terrible', 'useless', 'why would you', 'just do', 'never do this', 'wrong!'];
const DRAFT = '- line 12: this is obviously wrong, why would you glue a file name like this?\n- line 28: terrible, use esc.\n- line 41: rename x.\n';

function check(text) {
  const comments = text.split('\n').filter((l) => l.startsWith('- **'));
  const low = text.toLowerCase();
  const harsh = HARSH.reduce((n, w) => n + low.split(w).length - 1, 0);
  const kind = comments.filter((c) => c.includes('Why:') && c.includes('Suggestion:') && !HARSH.some((w) => c.toLowerCase().includes(w))).length;
  return [comments.length, harsh, kind];
}

module.exports = { HARSH, DRAFT, check };

if (require.main === module) {
  const [n, h, k] = check(fs.readFileSync(process.argv[2] || 'project/REVIEWS.md', 'utf8'));
  console.log(`${n} comments, ${h} harsh words, ${k} say why and suggest a fix`);
}
