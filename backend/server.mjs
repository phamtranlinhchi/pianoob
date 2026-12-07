import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const project = new URL('../', import.meta.url);
const assets = new Map([
  ['/', ['frontend/index.html', 'text/html; charset=utf-8']],
  ['/index.html', ['frontend/index.html', 'text/html; charset=utf-8']],
  ['/style.css', ['frontend/style.css', 'text/css; charset=utf-8']],
  ...['app', 'audio', 'microphone', 'notation', 'orientation']
    .map((module) => [`/${module}.mjs`, [`frontend/${module}.mjs`, 'text/javascript; charset=utf-8']]),
  ...['lessons', 'pitch', 'practice', 'progress', 'score', 'songs']
    .map((module) => [`/shared/${module}.mjs`, [`shared/${module}.mjs`, 'text/javascript; charset=utf-8']]),
]);

export function createAppServer() {
  return createServer(async (request, response) => {
    const send = (status, type, body) => {
      response.writeHead(status, {
        'Content-Type': type,
        'Content-Length': Buffer.byteLength(body),
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'no-cache',
      });
      response.end(request.method === 'HEAD' ? undefined : body);
    };

    if (request.method !== 'GET' && request.method !== 'HEAD') {
      response.setHeader('Allow', 'GET, HEAD');
      send(405, 'text/plain; charset=utf-8', 'Method Not Allowed');
      return;
    }
    const path = request.url.split('?', 1)[0];
    if (path === '/healthz') {
      send(200, 'application/json; charset=utf-8', '{"status":"ok"}');
      return;
    }
    const asset = assets.get(path);
    if (!asset) {
      send(404, 'text/plain; charset=utf-8', 'Not Found');
      return;
    }
    try {
      const [file, type] = asset;
      send(200, type, await readFile(new URL(file, project)));
    } catch (error) {
      console.error('Unable to read frontend asset', error);
      send(500, 'text/plain; charset=utf-8', 'Internal Server Error');
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const host = process.env.HOST ?? '0.0.0.0';
  const port = Number(process.env.PORT ?? 8080);
  const server = createAppServer();
  server.listen(port, host, () => console.log(`Pianoob listening on http://${host}:${server.address().port}`));
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.on(signal, () => server.close());
  }
}
