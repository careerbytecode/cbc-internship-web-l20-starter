// app/core.js: the core of the listing check. A new product is compared with the same category in your store's catalogue
// (the Level 2 export, cleaned): its price against the category median, its stock and its name. No web code here.
'use strict';
const DD = require('../catalog_data.js');

const { SET } = require('./my_set.js');   // Day 1 writes app/my_set.js with your set number;      // your set number: the store whose catalogue the check uses
const TITLE = 'Listing check';
const FIELDS = { name: { type: 'str', max_len: 80 }, category: { type: 'choice', choices: DD.CATS },
  price: { type: 'int', min: 1, max: 10000000 }, stock: { type: 'int', min: 0, max: 100000 } };

function toPrice(p) {                                     // "Rs 1,299" -> 1299 (the Level 2 clean step)
  const n = typeof p === 'number' ? p : Number(String(p).replace(/[^0-9.]/g, ''));
  return Number.isFinite(n) && n > 0 ? Math.round(n) : null;
}

function catalogue(s) {                                   // the cleaned catalogue: first copy of a SKU, numbers as numbers
  const seen = new Set(); const out = [];
  for (const x of DD.exportRows(s)) {
    if (seen.has(x.sku)) continue;
    seen.add(x.sku);
    out.push({ sku: x.sku, name: x.name.trim().toLowerCase(), category: x.category || 'Uncategorised', price: toPrice(x.price), stock: x.stock });
  }
  return out;
}

const ROWS = catalogue(SET);
const MEDIAN = {};                                        // the middle price of every category
for (const c of DD.CATS) {
  const p = ROWS.filter((r) => r.category === c && r.price).map((r) => r.price).sort((a, b) => a - b);
  MEDIAN[c] = p.length % 2 ? p[(p.length - 1) / 2] : Math.round((p[p.length / 2 - 1] + p[p.length / 2]) / 2);
}

function predict(x) {
  /* x = name, category, price (Rs), stock. Returns label (publish / fix first / block), score and the why. */
  const med = MEDIAN[x.category]; const ratio = x.price / med;
  const why = [`price Rs ${x.price} is ${ratio.toFixed(2)} x the ${x.category} median (Rs ${med})`];
  if (ratio < 0.03 || ratio > 10) return { label: 'block', score: 100, why: why.concat(['a price this far off is a typo or a fake listing']) };
  const fix = [];
  if (ratio < 0.1 || ratio > 3) fix.push('check the price: far from the category');
  if (x.stock === 0) fix.push('no stock: nobody can buy it');
  if (/[A-Z]/.test(x.name) && x.name === x.name.toUpperCase()) fix.push('the name is in CAPITALS');
  if (x.name.trim().split(/\s+/).length < 2) fix.push('the name is too short to find');
  if (fix.length) return { label: 'fix first', score: 50, why: why.concat(fix) };
  return { label: 'publish', score: 0, why: why.concat(['price, stock and name look right']) };
}

function sample(s, k) {
  /* The new listings sellers typed today: a catalogue product, some with the usual slips (a 4-pack price, no stock, CAPS, the price in hundreds). */
  const r = catalogue(s)[(k * 37 + s * 11) % 400];
  const x = { name: r.name, category: r.category === 'Uncategorised' ? DD.CATS[k % DD.CATS.length] : r.category, price: r.price || 499, stock: r.stock || 5 };
  const slip = k % 5;
  if (slip === 1) x.price = x.price * 4;                  // typed the price of a 4-pack
  if (slip === 2) x.stock = 0;
  if (slip === 3) x.name = x.name.toUpperCase();
  if (slip === 4) x.price = Math.max(1, Math.round(x.price / 100));  // typed the price in hundreds by mistake
  return x;
}

const CASES = [   // 8 listings a senior store manager checked
  [{ name: 'steel water bottle', category: 'Basics', price: 999, stock: 10 }, 'publish'],
  [{ name: 'travel neck pillow', category: 'Travel', price: 1100, stock: 5 }, 'publish'],
  [{ name: 'premium leather wallet', category: 'Premium', price: 2500, stock: 7 }, 'publish'],
  [{ name: 'SOFT TOY BEAR', category: 'Kids', price: 900, stock: 4 }, 'fix first'],
  [{ name: 'kids drawing set', category: 'Kids', price: 800, stock: 0 }, 'fix first'],
  [{ name: 'gift hamper box', category: 'Gifts', price: 4000, stock: 3 }, 'fix first'],
  [{ name: 'eco cotton bag', category: 'Eco', price: 9, stock: 50 }, 'block'],
  [{ name: 'premium watch', category: 'Premium', price: 999999, stock: 2 }, 'block'],
];

module.exports = { SET, TITLE, FIELDS, MEDIAN, predict, sample, CASES };
