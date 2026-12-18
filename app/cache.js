// app/cache.js: answer cache (Level 10 Optimizer). The same input always gets the same answer, so the app keeps the last 256
// answers in memory and skips the model for a repeat. Every caller gets its own copy, so nobody can change the cached answer.
'use strict';
const { predict } = require('./core.js');

class LRU {
  constructor(size = 256) { this.size = size; this.data = new Map(); this.hits = 0; this.misses = 0; }

  get(key, make) {
    if (this.data.has(key)) { this.hits += 1; const v = this.data.get(key); this.data.delete(key); this.data.set(key, v); }
    else {
      this.misses += 1; this.data.set(key, make());
      if (this.data.size > this.size) this.data.delete(this.data.keys().next().value);   // the least recently used answer goes first
    }
    return JSON.parse(JSON.stringify(this.data.get(key)));
  }
}

const sortKeys = (x) => JSON.stringify(Object.keys(x).sort().reduce((o, k) => { o[k] = x[k]; return o; }, {}));
const CACHE = new LRU();
const cachedPredict = (x) => CACHE.get(sortKeys(x), () => predict(x));

module.exports = { LRU, CACHE, cachedPredict };
