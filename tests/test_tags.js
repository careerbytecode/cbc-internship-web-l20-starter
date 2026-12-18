// 6 tag tests (written by Asha, Level 17 team project). Run: node tests/test_tags.js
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
console.log(`${ok} of ${T.length} tests pass`);
process.exitCode = ok === T.length ? 0 : 1;
