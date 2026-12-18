// Practice data of the Full-stack Web internship, Level 2 (CareerByteCode). Node.js 18 or newer, nothing to install
// (no npm packages), offline. Every set (1-20) is one practice online store with a real-style catalogue export of 400
// products and their reviews, with the problems real exports have: the same SKU twice, prices typed as text ("Rs 1,299"),
// empty names with spaces, missing categories. You build a real product API on it: clean, search, pages, errors, caching,
// rate limits, ranking by reviews, tests, a load test and a page that uses it. Nothing here is about a real person.
'use strict';
const fs = require('fs');
const path = require('path');

const STORES = ['Anna Gadgets', 'Kaveri Home', 'Sri Ram Books', 'Lotus Fashion', 'Nila Sports', 'Green Valley Organics',
  'Vision Optics', 'Star Toys', 'Ganga Kitchen', 'Pearl Jewels', 'Orbit Electronics', 'Sunrise Stationery',
  'Bright Lights', 'Royal Footwear', 'Coral Beauty', 'Summit Outdoor', 'Lakeview Garden', 'Maple Furniture',
  'Horizon Travel Gear', 'Unity Pet Care'];
const CITIES = ['Chennai', 'Madurai', 'Bengaluru', 'Coimbatore', 'Pune', 'Hyderabad', 'Kochi', 'Mumbai', 'Delhi', 'Jaipur',
  'Lucknow', 'Kolkata', 'Ahmedabad', 'Mysuru', 'Trichy', 'Chandigarh', 'Indore', 'Goa', 'Vizag', 'Puducherry'];
const CATS = ['Basics', 'Premium', 'Kids', 'Gifts', 'Travel', 'Eco'];
const WORDS = ['classic', 'smart', 'mini', 'pro', 'soft', 'quick', 'eco', 'royal', 'urban', 'fresh', 'bright', 'cozy', 'swift', 'grand'];
const THINGS = ['bottle', 'lamp', 'bag', 'mat', 'set', 'box', 'kit', 'stand', 'case', 'cover', 'band', 'tray', 'pack', 'holder'];

function rng(seed) {               // mulberry32: the same seed gives the same numbers on every computer
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0; let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shop(s) {
  s = Math.max(1, Math.min(20, parseInt(s, 10) || 1));
  return { set: s, biz: STORES[s - 1], city: CITIES[s - 1], kind: 'online store with a product API', products: 400 };
}

function exportRows(s) {
  const A = shop(s); const r = rng(7300 + 97 * A.set); const pick = (xs) => xs[Math.floor(r() * xs.length)];
  const rows = [];
  for (let i = 1; i <= A.products; i++) {
    const cat = pick(CATS);
    const price = Math.round((99 + r() * (cat === 'Premium' ? 4900 : 1900)) / 10) * 10 - 1;
    const reviews = [];
    const q = 2.5 + r() * 2.4; const n = Math.floor(r() * r() * 60);
    for (let k = 0; k < n; k++) reviews.push(Math.max(1, Math.min(5, Math.round(q + (r() - 0.5) * 2.2))));
    rows.push({ sku: `${A.biz.slice(0, 2).toUpperCase()}-${String(1000 + i)}`, name: `${pick(WORDS)} ${pick(WORDS)} ${pick(THINGS)} ${i}`,
      category: cat, price: price, stock: Math.floor(r() * 80), added: `2025-${String(1 + Math.floor(r() * 12)).padStart(2, '0')}-${String(1 + Math.floor(r() * 28)).padStart(2, '0')}`,
      ratings: reviews });
  }
  for (let k = 0; k < 9; k++) rows.push(JSON.parse(JSON.stringify(rows[Math.floor(r() * A.products)])));   // the same SKU twice
  for (let k = 0; k < 12; k++) { const x = rows[Math.floor(r() * A.products)]; x.price = 'Rs ' + Number(x.price).toLocaleString('en-IN'); }
  for (let k = 0; k < 5; k++) rows[Math.floor(r() * A.products)].category = '';
  for (let k = 0; k < 4; k++) { const x = rows[Math.floor(r() * A.products)]; x.name = '  ' + x.name.toUpperCase() + '  '; }
  return rows;
}

function ensure(s, root) {
  const file = path.join(root || '.', 'data', 'catalog.json');
  if (!fs.existsSync(file)) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(exportRows(s), null, 1));
  }
  return file;
}

module.exports = { shop, exportRows, ensure, CATS };
