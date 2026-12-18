// app/serve2.js: run version 2 for real on your laptop or a free host: node app/serve2.js (PORT and APP_KEY come from the environment).
'use strict';
const http = require('http');
const { MAX_BODY } = require('./web.js');
const { makeApp2 } = require('./v2.js');

function server(opts = {}) {
  const app = require('./compress.js').gzipApp(require('./secure.js').secureApp(makeApp2(opts)));   // v2.4: big answers go out gzipped
  const s = http.createServer((req, res) => {
    const chunks = []; let size = 0;
    req.on('data', (c) => { size += c.length; if (size <= MAX_BODY + 1) chunks.push(c); });   // never keep a huge body in memory
    req.on('end', () => {
      const out = app.handle({ addr: req.socket.remoteAddress, method: req.method, path: req.url, headers: req.headers,
        body: Buffer.concat(chunks).toString('utf8') + (size > MAX_BODY + 1 ? 'x' : '') });
      res.writeHead(out.status, out.headers); res.end(out.body);
    });
  });
  s.app = app;
  return s;
}

if (require.main === module) {
  if (!process.env.APP_KEY) console.log('Set APP_KEY first, for example: APP_KEY=cbk_... node app/serve2.js');
  const port = Number(process.env.PORT || 8000);
  server().listen(port, () => console.log(`Open http://localhost:${port}/  (Ctrl+C stops it)`));
}

module.exports = { server };
