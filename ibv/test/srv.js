// Kleiner Server für die Browser-Tests. Wird von lernen.js und seite.js benutzt.
const http = require('http'), fs = require('fs'), path = require('path');
const typ = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
module.exports = (ordner, port = 0) => new Promise(fertig => {
  const s = http.createServer((q, r) => {
    const p = path.join(ordner, q.url.split('?')[0].slice(1) || 'index.html');
    fs.readFile(p, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': typ[path.extname(p)] || 'text/plain', 'cache-control': 'no-store' }); r.end(e ? '' : b); });
  });
  s.listen(port, '127.0.0.1', () => fertig({ url: `http://127.0.0.1:${s.address().port}/`, zu: () => { s.close(); s.closeAllConnections(); } }));
});
