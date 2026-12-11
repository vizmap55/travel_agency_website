/*
 * TRIP — 로컬 미리보기 서버 (의존성 없음)
 * 사용: npm run serve  → http://localhost:5173
 * - 정적 파일 + Range 요청(영상 탐색) 지원
 * - 실제 배포 서버처럼 글자 파일(html, css, js)을 gzip으로 압축해 보냅니다.
 * - 확장자 없는 주소(/alps → /alps.html)도 처리합니다.
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const ROOT = path.resolve(__dirname, '..');
const PORT = Number(process.env.PORT || process.argv[2] || 5173);
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.png': 'image/png', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.mp4': 'video/mp4',
  '.xml': 'application/xml; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.webmanifest': 'application/manifest+json',
};
const LONG_CACHE = /\.(webp|jpg|png|woff2|mp4|svg)$/;
const COMPRESS = /\.(html|css|js|json|svg|xml|txt|webmanifest)$/;
const gzCache = new Map();
function gzipped(file) {
  const mtime = fs.statSync(file).mtimeMs;
  const hit = gzCache.get(file);
  if (hit && hit.mtime === mtime) return hit.buf;
  const buf = zlib.gzipSync(fs.readFileSync(file), { level: 9 });
  gzCache.set(file, { mtime, buf });
  return buf;
}

function resolveFile(urlPath) {
  let p = decodeURIComponent(urlPath.split('?')[0]);
  if (p.endsWith('/')) p += 'index.html';
  let file = path.join(ROOT, path.normalize(p));
  if (!file.startsWith(ROOT)) return null;
  if (!path.extname(file) && fs.existsSync(file + '.html')) file += '.html';
  return fs.existsSync(file) && fs.statSync(file).isFile() ? file : null;
}

function handler(req, res) {
  const file = resolveFile(req.url);
  if (!file || /[\\/](node_modules|tools|tests|partials|templates|pictures)[\\/]/.test(file.slice(ROOT.length))) {
    const nf = path.join(ROOT, '404.html');
    res.writeHead(404, { 'Content-Type': TYPES['.html'] });
    return fs.existsSync(nf) ? fs.createReadStream(nf).pipe(res) : res.end('Not found');
  }
  const ext = path.extname(file).toLowerCase();
  const { size } = fs.statSync(file);
  const headers = {
    'Content-Type': TYPES[ext] || 'application/octet-stream',
    'Accept-Ranges': 'bytes',
    'Cache-Control': LONG_CACHE.test(ext) ? 'public, max-age=604800' : 'no-cache',
  };
  const range = /bytes=(\d*)-(\d*)/.exec(req.headers.range || '');
  if (range) {
    const start = range[1] ? +range[1] : size - +range[2];
    const end = range[1] && range[2] ? Math.min(+range[2], size - 1) : size - 1;
    if (start >= size || start > end) { res.writeHead(416, { 'Content-Range': `bytes */${size}` }); return res.end(); }
    res.writeHead(206, { ...headers, 'Content-Range': `bytes ${start}-${end}/${size}`, 'Content-Length': end - start + 1 });
    return req.method === 'HEAD' ? res.end() : fs.createReadStream(file, { start, end }).pipe(res);
  }
  if (COMPRESS.test(ext) && /\bgzip\b/.test(req.headers['accept-encoding'] || '')) {
    const buf = gzipped(file);
    res.writeHead(200, { ...headers, 'Content-Encoding': 'gzip', 'Vary': 'Accept-Encoding', 'Content-Length': buf.length });
    return req.method === 'HEAD' ? res.end() : res.end(buf);
  }
  res.writeHead(200, { ...headers, 'Content-Length': size });
  req.method === 'HEAD' ? res.end() : fs.createReadStream(file).pipe(res);
}

/* 테스트에서 불러 쓸 수 있게 내보냅니다. port 0 이면 빈 포트를 고릅니다. */
function start(port) {
  return new Promise(resolve => {
    const server = http.createServer(handler).listen(port, () => resolve(server));
  });
}
module.exports = { start };

if (require.main === module) {
  start(PORT).then(() => console.log(`TRIP 미리보기: http://localhost:${PORT}`));
}
