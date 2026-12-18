// Level 14 Mentor: tools to help a Level 1 student (your mentee) without doing the work for them.
// setupMentee() copies a real beginner script with 6 typical mistakes into mentee/; find() spots them; hints() gives 3 levels
// (a question, a pointer, the fix); explain() turns an error message into plain words; session(n) applies the fixes the mentee
// makes in sessions 1 to n. Plain Node.js, no npm packages. CareerByteCode Team.
'use strict';
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const M = { ROOT: path.dirname(__dirname) };
const NAMES = ['Asha', 'Ravi', 'Meena', 'Arjun', 'Divya', 'Karthik', 'Priya', 'Sanjay', 'Lakshmi', 'Vikram',
  'Nisha', 'Rahul', 'Kavya', 'Imran', 'Pooja', 'Suresh', 'Anita', 'Farhan', 'Deepa', 'Manoj'];
const ITEMS = ['pen', 'book', 'bag', 'lamp', 'cup', 'mat', 'fan', 'clock', 'shoe', 'cap'];

const SHOP = (m) => `// shop.js by ${m.name} (Level 1). A cart total with a discount code. Run: node mentee/shop.js
const fs = require('fs');
const path = require('path');
const CART = [];

function loadPrices(file) {
  const text = fs.readFileSync(file);
  const prices = {};
  for (const line of text.split('\\n').slice(1)) {
    if (!line) continue;
    const [name, price] = line.trim().split(',');
    prices[name] = price;
  }
  return prices;
}

function addItem(item, cart = CART) {
  cart.push(item);
  return cart;
}

function total(cart, prices) {
  let t = 0;
  for (let i = 0; i < cart.length - 1; i++) {
    t += prices[cart[i]];
  }
  return t;
}

function qty(text) {
  const n = parseInt(text, 10);
  return n || 0;
}

function pay(t, code) {
  if (code === 'SAVE10') {
    t = t * 0.9;
  }
  return t;
}

module.exports = { loadPrices, addItem, total, qty, pay };
if (require.main === module) {
  const p = loadPrices(path.join(__dirname, 'prices.csv'));
  addItem('${m.a}');
  console.log(pay(total(addItem('${m.b}'), p), 'SAVE10'));
}
`;
// [code, beginner text, fixed text, the mistake, hint 1 = a question, hint 2 = a pointer, hint 3 = the fix]
const MISTAKES = [
  ['M1', "fs.readFileSync(file);", "fs.readFileSync(file, 'utf8');", 'the file comes back as bytes, not text', 'What does readFileSync give you when you do not say utf8?',
    'console.log(typeof text) right after you read the file', "read it as text: fs.readFileSync(file, 'utf8')"],
  ['M2', 'prices[name] = price;', 'prices[name] = Number(price);', 'prices stay text, so + glues them together', 'After you split the line, is price text or a number?',
    'console.log(typeof price) inside loadPrices', 'turn it into a number: Number(price)'],
  ['M3', 'function addItem(item, cart = CART) {', 'function addItem(item, cart = []) {', 'every call shares one cart list', 'Call addItem twice: what is in the second cart?',
    'CART is made once, when the file loads', 'use cart = [] so each call gets a new list'],
  ['M4', 'i < cart.length - 1;', 'i < cart.length;', 'the loop skips the last item', 'How many times does the loop run for a cart of 3?',
    'console.log(i) in the loop and compare with cart.length', 'loop while i < cart.length'],
  ['M5', '  return n || 0;\n', "  if (Number.isNaN(n)) throw new Error('not a number: ' + text);\n  return n;\n", 'bad input quietly becomes 0',
    'When someone types two instead of 2, should they get a silent 0 or an error they can see?', 'parseInt gives NaN for words, and NaN || 0 is 0', 'throw an Error when Number.isNaN(n)'],
  ['M6', '  return t;\n}\n\nmodule', '  return Math.round(t * 100) / 100;\n}\n\nmodule', 'money is not rounded (99.00000000000001)', 'How many decimals should a price have?',
    "console.log(pay(110.3, 'SAVE10'))", 'return Math.round(t * 100) / 100'],
];
const DETECT = { M1: 'fs.readFileSync(file);', M2: '!Number(price)', M3: 'cart = CART', M4: 'cart.length - 1', M5: 'n || 0', M6: '!Math.round(t * 100)' };   // ! = missing
const TESTS = (m) => `// 6 tests for shop.js, one per mistake. Run: node mentee/test_shop.js
'use strict';
const path = require('path');
const assert = require('assert');
const shop = require('./shop.js');
const P = path.join(__dirname, 'prices.csv');
const T = [];
const test = (name, fn) => T.push([name, fn]);
test('M1 the file is read as text', () => { shop.loadPrices(P); });
test('M2 prices are numbers', () => { assert.ok(Object.values(shop.loadPrices(P)).every((v) => typeof v === 'number')); });
test('M3 a new cart each time', () => { shop.addItem('x'); assert.deepStrictEqual(shop.addItem('y'), ['y']); });
test('M4 every item counted', () => { assert.strictEqual(shop.total(['a', 'b', 'c'], { a: 1, b: 2, c: ${m.c} }), ${m.t}); });
test('M5 a bad quantity is an error', () => { assert.throws(() => shop.qty('two')); });
test('M6 money is rounded', () => { assert.strictEqual(shop.pay(${m.p}, 'SAVE10'), ${m.r}); });
let ok = 0;
for (const [name, fn] of T) { try { fn(); ok += 1; console.log('ok   ' + name); } catch (e) { console.log('FAIL ' + name + ': ' + e.message); } }
console.log(ok + ' of ' + T.length + ' tests pass');
`;
const SESSIONS = { 1: ['M1', 'M2'], 2: ['M3', 'M4'], 3: ['M5', 'M6'] };

function menteeFor(set) {
  const name = NAMES[(set - 1) % NAMES.length];
  const a = ITEMS[set % 10]; let b = ITEMS[(set * 3 + 1) % 10];
  if (a === b) b = ITEMS[(set + 5) % 10];
  const prices = {}; ITEMS.forEach((it, k) => { prices[it] = 10 + ((set * 7 + k * 13) % 90); });
  const c = 3 + (set % 7);
  let p = 0;
  for (let k = 1; k < 10; k++) { const v = Math.round((100 + set * 11 + k / 10) * 10) / 10; if (v * 0.9 !== Math.round(v * 90) / 100) { p = v; break; } }   // a price that shows the rounding bug
  return { name, a, b, prices, c, t: 3 + c, p, r: Math.round(p * 90) / 100 };
}

function setupMentee(set, force = false) {   // the original mentee code, with all 6 mistakes
  const m = menteeFor(set); const d = path.join(M.ROOT, 'mentee');
  fs.mkdirSync(d, { recursive: true });
  if (force || !fs.existsSync(path.join(d, 'shop.js'))) fs.writeFileSync(path.join(d, 'shop.js'), SHOP(m));
  fs.writeFileSync(path.join(d, 'test_shop.js'), TESTS(m));
  fs.writeFileSync(path.join(d, 'prices.csv'), 'item,price\n' + Object.entries(m.prices).map(([k, v]) => `${k},${v}\n`).join(''));
  return m;
}

function find(src) {   // [[code, line, the mistake]] for every beginner mistake still in the code
  const out = [];
  for (const [code, bad, , what] of MISTAKES) {
    const mark = DETECT[code];
    const there = mark.startsWith('!') ? !src.includes(mark.slice(1)) : src.includes(mark);
    if (there) { let at = src.indexOf(bad); if (at < 0) at = src.indexOf(bad.trim().split('\n')[0].trim()); else at += bad.length - bad.trimStart().length; out.push([code, at >= 0 ? src.slice(0, at).split('\n').length : 0, what]); }
  }
  return out;
}

function hints(code) { const x = MISTAKES.find((r) => r[0] === code); if (!x) throw new Error(code); return x.slice(4, 7); }

function session(set, n) {   // the code after the mentee's own fixes in sessions 1..n (0 = the original)
  const m = setupMentee(set); let src = SHOP(m); const fixed = [];
  for (let k = 1; k <= n; k++) {
    for (const code of SESSIONS[k]) { const [, bad, good] = MISTAKES.find((r) => r[0] === code); src = src.replace(bad, good); fixed.push(code); }
  }
  fs.writeFileSync(path.join(M.ROOT, 'mentee', 'shop.js'), src);
  return fixed;
}

function runTests() {   // [passed, total] of mentee/test_shop.js
  const r = spawnSync(process.execPath, ['mentee/test_shop.js'], { cwd: M.ROOT, encoding: 'utf8' });
  const g = (r.stdout + r.stderr).match(/(\d+) of (\d+) tests pass/);
  return g ? [+g[1], +g[2]] : [0, 6];
}

const ERRORS = [['ReferenceError', 'console.log(totl)', 'ReferenceError', 'a name is used before it exists: check the spelling or declare it first'],
  ['SyntaxError', 'if (true) {', 'Unexpected end of input', 'a bracket { or ( is opened and never closed'],
  ['TypeError: null', 'null.length', 'Cannot read properties of null', 'the value is null or undefined: check where it should have been set'],
  ['TypeError: not a function', '[1].mapp((x) => x)', 'is not a function', 'that name is not a function: check the spelling (map, not mapp)'],
  ['RangeError', 'new Array(-1)', 'RangeError', 'a number is outside what is allowed: print it before you use it'],
  ['ENOENT', "require('fs').readFileSync('nope.csv')", 'ENOENT', 'the file is not where Node looks: console.log(process.cwd()) and check the path'],
  ['MODULE_NOT_FOUND', "require('expresz')", 'Cannot find module', 'Node cannot find that module: check the spelling or the path'],
  ['JSON', "JSON.parse('{a:1}')", 'JSON', 'the text is not valid JSON: keys need double quotes']];

function explain(text) {   // plain words for an error message: find the line that names the error
  const line = text.split('\n').find((l) => /^(\w*Error|Error)\b.*:/.test(l.trim())) || '';
  for (const [name, , key, words] of ERRORS) if (line.includes(key)) return [name, words];
  return [null, 'find the line that starts with the error name: the lines above it show where'];
}

module.exports = Object.assign(M, { NAMES, MISTAKES, SESSIONS, ERRORS, menteeFor, setupMentee, find, hints, session, runTests, explain });
