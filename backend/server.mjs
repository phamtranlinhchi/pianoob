import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { createAccess } from './access.mjs';
import { createAccounts } from './accounts.mjs';

const project = new URL('../', import.meta.url);
const securityHeaders = {
  'Content-Security-Policy': [
    "default-src 'none'", "script-src 'self'", "style-src 'self'",
    "img-src 'self' blob:", "connect-src 'self'", "base-uri 'none'",
    "form-action 'self'", "frame-ancestors 'none'",
  ].join('; '),
  'Cross-Origin-Resource-Policy': 'same-origin',
  'Permissions-Policy': 'camera=(), geolocation=(), microphone=(self)',
  'Referrer-Policy': 'same-origin',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
};
const assets = new Map([
  ['/', ['frontend/index.html', 'text/html; charset=utf-8']],
  ['/index.html', ['frontend/index.html', 'text/html; charset=utf-8']],
  ['/style.css', ['frontend/style.css', 'text/css; charset=utf-8']],
  ...['app', 'audio', 'microphone', 'notation', 'orientation', 'photos']
    .map((module) => [`/${module}.mjs`, [`frontend/${module}.mjs`, 'text/javascript; charset=utf-8']]),
  ...['lessons', 'photo-score', 'pitch', 'practice', 'progress', 'score', 'songs']
    .map((module) => [`/shared/${module}.mjs`, [`shared/${module}.mjs`, 'text/javascript; charset=utf-8']]),
]);

export function createAppServer({ accounts = createAccounts(), adminLocalOnly = true } = {}) {
  const access = createAccess(accounts, { adminLocalOnly });
  const server = createServer({ headersTimeout: 15_000, requestTimeout: 30_000 }, async (request, response) => {
    const send = (status, type, body) => {
      response.writeHead(status, {
        'Content-Type': type,
        'Content-Length': Buffer.byteLength(body),
        ...securityHeaders,
        'Cache-Control': 'no-store',
      });
      response.end(request.method === 'HEAD' ? undefined : body);
    };

    const path = request.url.split('?', 1)[0];
    try {
      const user = access.readUser(request);
      if (await access.handle(request, response, send, path, user)) return;
      if (request.method !== 'GET' && request.method !== 'HEAD') {
        response.setHeader('Allow', 'GET, HEAD');
        send(405, 'text/plain; charset=utf-8', 'Method Not Allowed');
        return;
      }
      if (path === '/healthz') {
        send(200, 'application/json; charset=utf-8', '{"status":"ok"}');
        return;
      }
      if (!user && path !== '/style.css') {
        response.setHeader('Location', '/login');
        send(303, 'text/plain; charset=utf-8', 'See Other');
        return;
      }
      const asset = assets.get(path);
      if (!asset) {
        send(404, 'text/plain; charset=utf-8', 'Not Found');
        return;
      }
      const [file, type] = asset;
      let body = await readFile(new URL(file, project));
      if (file.endsWith('index.html')) {
        body = body.toString('utf8').replace('<body>', `<body data-user="${user.username}" data-role="${user.role}">`);
      }
      send(200, type, body);
    } catch (error) {
      console.error('Pianoob request failed', error);
      if (!response.headersSent && !response.destroyed) send(500, 'text/plain; charset=utf-8', 'Internal Server Error');
    }
  });
  server.on('close', () => accounts.close());
  return server;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const host = process.env.HOST ?? '0.0.0.0';
  const port = Number(process.env.PORT ?? 8080);
  const accounts = createAccounts({
    path: process.env.PIANOOB_AUTH_DB ?? './data/accounts.sqlite',
    adminUsername: process.env.PIANOOB_ADMIN_USERNAME ?? 'admin',
    adminHash: process.env.PIANOOB_ADMIN_PASSWORD_HASH?.trim(),
  });
  const server = createAppServer({ accounts, adminLocalOnly: process.env.PIANOOB_ADMIN_ALLOW_REMOTE !== 'true' });
  server.listen(port, host, () => console.log(`Pianoob listening on http://${host}:${server.address().port}`));
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.on(signal, () => server.close());
  }
}
