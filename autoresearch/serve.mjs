// 평가용 서버. GitHub Pages 처럼 /AIrony/ 아래 경로로, 글 파일은 gzip 으로 압축해서 내보낸다.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
const TYPE = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', mjs: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', svg: 'image/svg+xml', json: 'application/json', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', avif: 'image/avif', ico: 'image/x-icon', woff2: 'font/woff2', ics: 'text/calendar; charset=utf-8', txt: 'text/plain; charset=utf-8', webmanifest: 'application/manifest+json', mp4: 'video/mp4', webm: 'video/webm' };
export function serve(root, port = 0, base = '/AIrony/') {
  const s = http.createServer((q, r) => {
    const u = decodeURIComponent(q.url.split('?')[0]); if (!u.startsWith(base)) { r.writeHead(404).end(); return; }
    let f = path.join(root, u.slice(base.length)); if (!f.startsWith(root)) { r.writeHead(403).end(); return; }
    try { if (fs.statSync(f).isDirectory()) f = path.join(f, 'index.html'); } catch { /* 아래에서 404 */ }
    fs.readFile(f, (e, b) => {
      if (e) { r.writeHead(404, { 'content-type': 'text/plain' }).end('404'); return; }
      const x = path.extname(f).slice(1), h = { 'content-type': TYPE[x] || 'application/octet-stream', 'cache-control': 'max-age=600' };
      if (/html|js|css|svg|json|ics|txt|webmanifest/.test(x) && /gzip/.test(q.headers['accept-encoding'] || '')) { b = zlib.gzipSync(b); h['content-encoding'] = 'gzip'; }
      h['content-length'] = b.length; r.writeHead(200, h).end(b);
    });
  });
  return new Promise(k => s.listen(port, '127.0.0.1', () => { const o = `http://127.0.0.1:${s.address().port}`; k({ origin: o, url: o + base, port: s.address().port, close: () => s.close() }); }));
}
if (process.argv[1]?.endsWith('serve.mjs')) { const x = await serve(path.resolve(process.argv[2] || 'site'), +(process.argv[3] || 8000)); console.log(x.url); }
