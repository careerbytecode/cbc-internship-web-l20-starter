// app/f_version.js: Pair feature (you drive, Asha navigates): GET /api/version says the app version and how many feature routes it has.
'use strict';
const path = require('path');
const METHOD = 'GET'; const PATH = '/api/version'; const NEED_KEY = false;
const DOES = 'The app version and its feature routes';

function handle(ctx, query, body) {
  const { VERSION } = require(path.join(__dirname, 'version.js'));
  return [200, { version: VERSION, features: ctx.routes.size }];
}

module.exports = { METHOD, PATH, NEED_KEY, DOES, handle };
