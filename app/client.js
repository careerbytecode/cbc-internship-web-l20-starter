// app/client.js: a test client: call the app directly, no network, no server. Returns [status, headers, body text].
'use strict';

function call(app, method, path, body = null, headers = {}, form = false) {
  let text = '';
  if (body !== null && body !== undefined) {
    if (form) text = new URLSearchParams(Object.entries(body).map(([k, v]) => [k, String(v)])).toString();
    else text = typeof body === 'string' ? body : JSON.stringify(body);
  }
  const h = {}; for (const [k, v] of Object.entries(headers || {})) h[k.toLowerCase()] = v;   // Node gives headers in lower case
  const res = app.handle({ method, path, headers: h, body: text });
  return [res.status, res.headers, res.body];
}

const js = (text) => JSON.parse(text);

module.exports = { call, js };
