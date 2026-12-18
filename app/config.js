// app/config.js: settings from the environment (never in the code): PARTNER_URL, PARTNER_TOKEN and WEBHOOK_SECRET. Read at call
// time, so a new value needs no code change. On your free host, set them in the host's Environment page.
'use strict';
const NAMES = ['PARTNER_URL', 'PARTNER_TOKEN', 'WEBHOOK_SECRET'];
const get = (name, dflt = '') => process.env[name] || dflt;
const missing = () => NAMES.filter((n) => !process.env[n]);   // the names only, never values
module.exports = { NAMES, get, missing };
