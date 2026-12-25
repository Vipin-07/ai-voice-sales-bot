// Local development server; built-in Node APIs, no third-party packages required.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import chat from './api/chat.js';
import status from './api/status.js';

const root = fileURLToPath(new URL('.', import.meta.url));
const publicDir = path.resolve(root, 'public');
for (const envFile of ['.env.local', '.env']) {
  const envPath = path.join(root, envFile);
  if (!fs.existsSync(envPath)) continue;
  for (const line of fs.readFileSync(envPath, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/)) {
    const match = line.trim().replace(/^export\s+/, '').match(/^([A-Z_][A-Z0-9_]*)\s*=\s*(.*)$/);
    if (match && !process.env[match[1]]) process.env[match[1]] = match[2].replace(/^(['"])(.*)\1$/, '$2').trim();
  }
}

function reply(res, code, body) {
  res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  res.end(JSON.stringify(body));
}
function adapter(res) {
  return { status(code) { res.statusCode = code; return this; }, json(body) {
    res.setHeader('content-type', 'application/json; charset=utf-8'); res.setHeader('cache-control', 'no-store'); res.end(JSON.stringify(body));
  } };
}
const mime = { '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8', '.js':'application/javascript; charset=utf-8', '.svg':'image/svg+xml', '.png':'image/png', '.webp':'image/webp' };

export const server = http.createServer(async (req, res) => {
  try {
    const pathname = new URL(req.url, 'http://localhost').pathname;
    if (pathname === '/api/status') return status(req, adapter(res));
    if (pathname === '/api/chat') {
      if (req.method !== 'POST') return reply(res, 405, { error:'POST only' });
      let raw = '';
      for await (const chunk of req) {
        raw += chunk;
        if (Buffer.byteLength(raw) > 35000) return reply(res, 413, { error:'Request body is too large.' });
      }
      try { req.body = JSON.parse(raw || '{}'); } catch { return reply(res, 400, { error:'Invalid JSON.' }); }
      return chat(req, adapter(res));
    }
    if (!['GET','HEAD'].includes(req.method)) return reply(res, 405, { error:'GET and HEAD only' });
    const relative = pathname === '/' ? 'index.html' : decodeURIComponent(pathname).replace(/^\/+/, '');
    const target = path.resolve(publicDir, relative);
    if (!target.startsWith(publicDir + path.sep) || !mime[path.extname(target)] || !fs.existsSync(target) || !fs.statSync(target).isFile()) {
      return reply(res, 404, { error:'Not found' });
    }
    res.writeHead(200, { 'content-type':mime[path.extname(target)], 'x-content-type-options':'nosniff' });
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(target).pipe(res);
  } catch {
    if (!res.headersSent) reply(res, 400, { error:'Unable to process the request.' });
  }
});

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT || 3000);
  server.listen(port, '127.0.0.1', () => {
    console.log('Aria is running at http://localhost:' + server.address().port);
    console.log(process.env.GROQ_API_KEY ? 'AI mode is configured.' : 'Demo mode — no external AI key needed.');
  });
}
