// app/auth.js: API keys and a rate limit. The app keeps only a hash of each key, and allows N calls a minute per key.
'use strict';
const crypto = require('crypto');

function makeKey() {          // a new random key, shown once to its owner. Keep it in an environment variable, never in the code.
  return 'cbk_' + crypto.randomBytes(16).toString('hex');
}

function keyHash(key) {
  return crypto.createHash('sha256').update(String(key || '')).digest('hex');
}

function keyOk(key, hashes) { // timingSafeEqual: the time taken never tells an attacker how much of the key was right
  const h = Buffer.from(keyHash(key));
  return hashes.some((x) => crypto.timingSafeEqual(h, Buffer.from(x)));
}

class RateLimit {
  constructor(perMinute = 30, clock = null) { this.n = perMinute; this.clock = clock || (() => Date.now() / 1000); this.hits = new Map(); }

  allow(who) {
    const now = this.clock(); const h = (this.hits.get(who) || []).filter((t) => now - t < 60);
    if (h.length >= this.n) { this.hits.set(who, h); return false; }
    h.push(now); this.hits.set(who, h); return true;
  }
}

const mask = (key) => String(key || '').slice(0, 8) + '****';

module.exports = { makeKey, keyHash, keyOk, RateLimit, mask };
