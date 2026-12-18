// Level 17 Leader: lead a small team project to v3.1 (CareerByteCode internships).
// You lead 3 practice teammates (their names and skills come from your set). Together you add tags to your app:
// app/tags.js (tag any saved listing, find listings by tag). Your teammates' pull requests live in lead/ and every
// function here makes them again when a fresh copy does not have them. Plain Node.js, no npm packages.
'use strict';
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const ROOT = path.dirname(__dirname);
const P = (f) => path.join(ROOT, f);
const read = (f) => fs.readFileSync(P(f), 'utf8');

const FIRST = ['Asha', 'Ravi', 'Meena', 'Karthik', 'Divya', 'Arjun', 'Priya', 'Vikram', 'Nila', 'Sanjay', 'Kavya', 'Rahul'];
const TASKS = [   // id, title, skill, points, waits for
  ['T1', 'store: save tags for a listing', 'store', 3, []],
  ['T2', 'api: addTag, tagsOf and find', 'api', 3, ['T1']],
  ['T3', 'tests: 6 tag tests', 'tests', 2, ['T2']],
  ['T4', 'docs: a Tags section in README.md', 'docs', 1, ['T2']],
  ['T5', 'api: removeTag', 'api', 2, ['T1']],
  ['T6', 'store: the same tag in any case', 'store', 2, ['T1']],
];
const RULES = ['Small pull requests (under 150 lines)', 'Every pull request has a test or says why not', 'Review within one working day',
  'Kind comments: say why and suggest a fix', 'Blocked for 2 hours? Say it in the standup chat', 'main stays green: never merge on red'];

function team(s) {   // your 3 teammates for set s: name, strong skill, second skill
  const three = ['store', 'api', 'tests'];
  return [0, 1, 2].map((k) => ({ name: FIRST[(s * 5 + k * 7) % 12], skill: three[(s + k) % 3], also: k === s % 3 ? 'docs' : three[(s + k + 1) % 3] }));
}

function assign(s) {   // each task goes to the person whose strong skill fits, with the lowest load; nobody fits = the second skill
  const people = team(s).concat([{ name: 'You', skill: 'lead', also: '' }]);
  const load = {}; for (const p of people) load[p.name] = 0;
  const out = [];
  for (const [id, title, skill, points, waits] of TASKS) {
    let fit = people.filter((p) => p.skill === skill);
    if (!fit.length) fit = people.filter((p) => p.also === skill);
    if (!fit.length) fit = people;
    const who = fit.slice().sort((a, b) => load[a.name] - load[b.name] || (a.name < b.name ? -1 : 1))[0];
    load[who.name] += points;
    out.push({ id, title, skill, points, waits, owner: who.name, match: who.skill === skill });
  }
  return [out, load];
}

function blocker(s) {   // the owner of T2 (the API) waits for T1 (the store)
  const by = {}; for (const t of assign(s)[0]) by[t.id] = t.owner;
  return [by.T2, by.T1];
}

const PR1 = (who) => `// Tags store (pull request 1 by ${who}): save tags for any listing in data/tags.json.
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
  return String(tag).trim().replace(/ /g, '-').slice(0, 30);
}
`;
const PR1_FIX = ["  return String(tag).trim().replace(/ /g, '-').slice(0, 30);", "  return String(tag).trim().toLowerCase().replace(/ /g, '-').slice(0, 30);"];
const PR2 = (who) => `
// API (pull request 2 by ${who}): addTag, tagsOf, removeTag and find.
function addTag(item, tag) {
  const t = norm(tag);
  if (!t) throw new Error('empty tag');
  const d = load();
  const tags = d[String(item)] = d[String(item)] || [];
  if (!tags.includes(t)) {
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
  } catch (e) {}
  save(d);
  return (d[String(item)] || []).slice().sort();
}

function find(tag) {
  const t = norm(tag); const d = load();
  return Object.keys(d).filter((k) => d[k].includes(t)).sort();
}

module.exports = { T, LIMIT, norm, addTag, tagsOf, removeTag, find };
`;
const PR2_FIX = [["  if (!tags.includes(t)) {\n    tags.push(t);", "  if (!tags.includes(t)) {\n    if (tags.length >= LIMIT) throw new Error('at most 10 tags');\n    tags.push(t);"],
  ['  } catch (e) {}', '  } catch (e) {\n    if (!(e instanceof TypeError)) throw e;   // only "no tags yet" is fine\n  }']];
const PR3 = (who) => `## Tags (pull request 3 by ${who})
Tag any saved listing and find listings by tag (app/tags.js):

    const { addTag, tagsOf, find } = require('./app/tags.js');
    tagAdd(7, 'Urgent');      // -> ['urgent']
    tagsOf(7);                // -> ['urgent']
    find('urgent');           // -> ['7']

Tags are the same in any case ('Urgent' = 'urgent'), at most 10 per listing.
`;
const PR3_FIX = ["    tagAdd(7, 'Urgent');      // -> ['urgent']", "    addTag(7, 'Urgent');      // -> ['urgent']"];
const TESTS = (who) => `// 6 tag tests (written by ${who}, Level 17 team project). Run: node tests/test_tags.js
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const assert = require('assert');
const G = require(path.join(path.dirname(__dirname), 'app/tags.js'));
const T = [];
const test = (name, fn) => T.push([name, fn]);
test('add and read', () => { assert.deepStrictEqual(G.addTag(1, 'Urgent'), ['urgent']); assert.deepStrictEqual(G.tagsOf(1), ['urgent']); });
test('the same tag in any case', () => { G.addTag(1, 'Python'); G.addTag(1, 'python '); assert.deepStrictEqual(G.tagsOf(1), ['python']); });
test('find', () => { G.addTag(1, 'red'); G.addTag(2, 'red'); G.addTag(3, 'blue'); assert.deepStrictEqual(G.find('RED'), ['1', '2']); });
test('remove', () => { G.addTag(1, 'a'); G.addTag(1, 'b'); assert.deepStrictEqual(G.removeTag(1, 'A'), ['b']); assert.deepStrictEqual(G.removeTag(9, 'x'), []); });
test('at most 10 tags', () => { for (let i = 0; i < 10; i++) G.addTag(1, 't' + i); assert.throws(() => G.addTag(1, 'one-more')); });
test('an empty tag is refused', () => { assert.throws(() => G.addTag(1, '   ')); });
let ok = 0;
for (const [name, fn] of T) {
  G.T.file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'tags-')), 'tags.json');
  try { fn(); ok++; console.log('ok   ' + name); } catch (e) { console.log('FAIL ' + name + ': ' + e.message); }
}
console.log(\`\${ok} of \${T.length} tests pass\`);
process.exitCode = ok === T.length ? 0 : 1;
`;

function prs(s) {
  const by = {}; for (const t of assign(s)[0]) by[t.id] = t.owner;
  return { 'lead/pr1_store.js': PR1(by.T1), 'lead/pr2_api.js': PR2(by.T2), 'lead/pr3_docs.md': PR3(by.T4), 'lead/test_tags.js': TESTS(by.T3) };
}

function standupText(s) {
  const [b, store] = blocker(s);
  return team(s).map((p) => (p.name === b
    ? `${p.name}: yesterday: started the API. today: addTag. blocked: the store check fails, "Python" and "python" become 2 tags (waiting for ${store}).`
    : `${p.name}: yesterday: read the task. today: my part of the tags feature. blocked: no.`)).join('\n') + '\n';
}

function log(s) {   // hours from the start of the week: opened, first review, merged
  return ['store', 'api', 'docs'].map((name, k) => {
    const o = 2 + k * 9 + (s % 3); const r = o + 2 + ((s + k) % 5); const m = r + 3 + ((s * 2 + k) % 4);
    return { pr: name, opened: o, first_review: r, merged: m };
  });
}

function ensure(s) {   // makes lead/ again in a fresh copy: the pull requests, the standup chat and the team log
  fs.mkdirSync(P('lead'), { recursive: true });
  for (const [f, body] of Object.entries(prs(s))) if (!fs.existsSync(P(f))) fs.writeFileSync(P(f), body);
  if (!fs.existsSync(P('lead/standup.txt'))) fs.writeFileSync(P('lead/standup.txt'), standupText(s));
  if (!fs.existsSync(P('lead/log.json'))) fs.writeFileSync(P('lead/log.json'), JSON.stringify(log(s), null, 1));
}

function storeChecks(src) {   // 3 quick checks of the store part (pull request 1)
  const norm = new Function(src.slice(src.indexOf('function norm')) + '\nreturn norm;')();
  return [['same tag in any case', norm('Python ') === norm('python')], ['spaces become -', norm('big sale') === 'big-sale'], ['at most 30 letters', norm('x'.repeat(50)).length === 30]];
}

function reviewTexts(p1, p2, p3) {   // your review of the 3 pull requests from their text: [file, comments, decision]
  const c1 = storeChecks(p1).every((c) => c[1]) ? [] : ["norm(): 'Python' and 'python' become 2 tags; add .toLowerCase() so a tag is the same in any case."];
  const c2 = [];
  if (!p2.includes('tags.length >= LIMIT')) c2.push('addTag(): no limit, one listing could get 1000 tags; stop at LIMIT (10) with an error.');
  if (p2.includes('catch (e) {}')) c2.push('removeTag(): an empty catch hides every error; let only "no tags yet" through.');
  const c3 = p3.includes('tagAdd(') ? ['The example calls tagAdd(), the function is addTag(); a reader who copies it gets an error.'] : [];
  return [['lead/pr1_store.js', c1], ['lead/pr2_api.js', c2], ['lead/pr3_docs.md', c3]].map(([f, c]) => [f, c, c.length ? 'request changes' : 'approve']);
}

function unblock(s) {   // day 6: the store fix you made with its author (a fresh copy makes it again)
  ensure(s);
  const t = read('lead/pr1_store.js');
  if (t.includes(PR1_FIX[0])) fs.writeFileSync(P('lead/pr1_store.js'), t.replace(PR1_FIX[0], PR1_FIX[1]));
}

function review(s) { ensure(s); return reviewTexts(read('lead/pr1_store.js'), read('lead/pr2_api.js'), read('lead/pr3_docs.md')); }

function firstReview(s) {   // the review you wrote on day 7 (after the day 6 unblock), the same on every copy
  const p = prs(s);
  return reviewTexts(p['lead/pr1_store.js'].replace(PR1_FIX[0], PR1_FIX[1]), p['lead/pr2_api.js'], p['lead/pr3_docs.md']);
}

function fixPrs(s) {   // the authors push their fixes after your review
  ensure(s);
  for (const [f, pairs] of [['lead/pr1_store.js', [PR1_FIX]], ['lead/pr2_api.js', PR2_FIX], ['lead/pr3_docs.md', [PR3_FIX]]]) {
    let t = read(f);
    for (const [a, b] of pairs) t = t.replace(a, b);
    fs.writeFileSync(P(f), t);
  }
}

function merge(s) {   // merges in the order the tasks wait for each other: store, api, docs, then the tests
  fixPrs(s);
  fs.writeFileSync(P('app/tags.js'), read('lead/pr1_store.js') + read('lead/pr2_api.js'));
  fs.mkdirSync(P('tests'), { recursive: true });
  fs.writeFileSync(P('tests/test_tags.js'), read('lead/test_tags.js'));
  const readme = fs.existsSync(P('README.md')) ? read('README.md') : '';
  if (!readme.includes('## Tags')) fs.writeFileSync(P('README.md'), readme.trimEnd() + '\n\n' + read('lead/pr3_docs.md'));
  return ['store', 'api', 'docs'];
}

function runTagsTests() {   // [passed, total, output]
  const r = spawnSync(process.execPath, ['tests/test_tags.js'], { cwd: ROOT, encoding: 'utf8' });
  const o = r.stdout + r.stderr; const m = o.match(/(\d+) of (\d+) tests pass/);
  return m ? [+m[1], +m[2], o] : [0, 0, o];
}

function risks(s) {
  const [, load] = assign(s); const [, store] = blocker(s);
  const top = Object.keys(load).sort((a, b) => load[b] - load[a] || (a < b ? 1 : -1))[0];
  return [[`${store} owns the store (T1) and 4 tasks wait for it`, store, 'T1 first; pair on it on day 1 if it slips'],
    [`${top} has the most points (${load[top]})`, top, 'move one small task if they fall behind'],
    ['Only one person knows the store code', 'You', 'the code tour in docs/ONBOARDING.md + a second reviewer'],
    ['A merge on a red build breaks main for everyone', 'You', 'rule 6: never merge on red; CI must pass first']];
}

function burndown(s) {   // each person does up to 3 points a day; a task starts only when the task it waits for is done
  const [a] = assign(s); const left = {}; for (const t of a) left[t.id] = t.points;
  const done = new Set(); const days = []; const total = a.reduce((x, t) => x + t.points, 0); let rest = total;
  for (let day = 1; day <= 10; day++) {
    const cap = {}; const fin = [];
    for (const t of a) {
      if (done.has(t.id) || t.waits.some((w) => !done.has(w))) continue;
      const c = t.owner in cap ? cap[t.owner] : 3; const use = Math.min(c, left[t.id]);
      left[t.id] -= use; cap[t.owner] = c - use; rest -= use;
      if (left[t.id] === 0) fin.push(t.id);
    }
    for (const f of fin) done.add(f);
    days.push(rest);
    if (rest === 0) break;
  }
  return [total, days];
}

function median(xs) { const v = xs.slice().sort((a, b) => a - b); const n = v.length; return n % 2 ? v[(n - 1) / 2] : (v[n / 2 - 1] + v[n / 2]) / 2; }

function onboardingSteps() {
  return [['Read the README', 'README.md'], ['See what changed in each level', 'CHANGELOG.md'], ['Start the app', 'app/serve.js'],
    ['The routes', 'openapi.json'], ['Where data is kept', 'app/store.js'], ['The tags feature', 'app/tags.js'],
    ['Run the tag tests', 'tests/test_tags.js'], ['The security rules', 'SECURITY.md']];
}

module.exports = { TASKS, RULES, team, assign, blocker, prs, ensure, standupText, storeChecks, review, firstReview, unblock, fixPrs, merge,
  runTagsTests, risks, burndown, log, median, onboardingSteps, PR1_FIX };
