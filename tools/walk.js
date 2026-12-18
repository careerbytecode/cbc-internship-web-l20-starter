// Level 12 Reviewer: interview 3 is about YOUR app. This reads your own code and drafts 8 answers with real facts in them
// (routes, modules, tests, versions, what each level added). Usage: node tools/walk.js  (writes project/INTERVIEW3.md).
// Then say every answer out loud in your own words. CareerByteCode Team.
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.dirname(__dirname);

function facts() {
  const rs = require(path.join(ROOT, 'tools/threats.js')).rows();
  const mods = fs.readdirSync(path.join(ROOT, 'app')).filter((f) => f.endsWith('.js') && f !== 'my_set.js').map((f) => f.slice(0, -3)).sort();
  const tests = fs.readdirSync(path.join(ROOT, 'tests')).filter((f) => /^test_.*\.js$/.test(f))
    .reduce((n, f) => n + (fs.readFileSync(path.join(ROOT, 'tests', f), 'utf8').match(/^test\(/gm) || []).length, 0);
  const ch = fs.existsSync(path.join(ROOT, 'CHANGELOG.md')) ? fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8') : '';
  const versions = [...ch.matchAll(/^## (v[0-9.]+)/gm)].map((x) => x[1]);
  delete require.cache[require.resolve(path.join(ROOT, 'app/version.js'))];
  return { routes: rs.length, keyed: rs.filter((r) => r[2]).length, modules: mods, tests, version: require(path.join(ROOT, 'app/version.js')).VERSION, versions };
}

function write(file = 'project/INTERVIEW3.md') {
  const f = facts();
  const QA = [
    ['Walk me through your app in 2 minutes.', `It is a small web app in plain Node.js with no npm packages: ${f.routes} routes (${f.keyed} need a key), ${f.modules.length} modules in app/, a JSON lines store, and ${f.tests} tests. It is at v${f.version}.`],
    ['How is the code organised?', `app/ holds one module per job (${f.modules.slice(0, 6).join(', ')} and more); tools/ holds the scripts I run (bench, deploy, security checks, review); tests/ holds the tests.`],
    ['How did the app grow?', `Release by release: ${f.versions.slice(0, 6).join(', ') || 'see CHANGELOG.md'}. Each release has a changelog entry and a case study on my portfolio.`],
    ['Tell me about a bug you found in review.', 'In a teammate\'s pull request a limit check used > instead of >=, so a person could save one search too many. An edge test that saves exactly LIMIT + 1 caught it.'],
    ['How do you review a pull request?', 'I read the description, run its tests in a sandbox, add edge tests, run my 8-rule review tool, then write kind comments: blocker, should or nit, each with why and a suggestion.'],
    ['How do you know your tests are good?', 'Mutation testing: I change the code on purpose (a flipped comparison, a changed number) and check that a test fails. A survivor showed me a missing test.'],
    ['How is the app kept safe?', 'Own field names only, escaped HTML, safe file names, security headers, a wrong-key lockout and 8 security checks in GitHub Actions on every push.'],
    ['What would you improve next?', 'Move from a JSON lines file to a real database when there are many writers, and add a review bot that comments the rubric findings on every pull request.'],
  ];
  const lines = ['# Interview 3 (Level 12 Reviewer): my own app', '', 'Drafted from my code by tools/walk.js. I say each answer out loud in my own words.', ''];
  QA.forEach(([q, a], i) => lines.push(`## ${i + 1}. ${q}`, a, ''));
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, lines.join('\n'));
  return [f, QA];
}

module.exports = { facts, write };

if (require.main === module) { write(); console.log(fs.readFileSync('project/INTERVIEW3.md', 'utf8')); }
