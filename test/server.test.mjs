import assert from 'node:assert/strict';
import { once } from 'node:events';
import test from 'node:test';
import { createAppServer } from '../backend/server.mjs';

test('HTTP serves the practice UI and assets with the correct MIME types', async (t) => {
  const server = createAppServer();
  server.listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}`;
  const response = await fetch(base);
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type'), /text\/html/);
  assert.match(await response.text(), /Luyện đọc sheet/);
  for (const path of ['app', 'audio', 'microphone', 'notation', 'orientation', 'shared/lessons', 'shared/pitch', 'shared/practice', 'shared/progress', 'shared/score', 'shared/songs']) {
    const asset = await fetch(`${base}/${path}.mjs?revision=1`);
    assert.equal(asset.status, 200);
    assert.match(asset.headers.get('content-type'), /text\/javascript/);
    assert.ok((await asset.text()).length > 0);
  }
  const stylesheet = await fetch(base + '/style.css');
  assert.match(stylesheet.headers.get('content-type'), /text\/css/);
  await stylesheet.text();
  assert.deepEqual(await (await fetch(base + '/healthz')).json(), { status: 'ok' });
  const head = await fetch(base + '/healthz', { method: 'HEAD' });
  assert.equal(head.status, 200);
  assert.equal(await head.text(), '');
  const unknown = await fetch(base + '/%2e%2e%2fpackage.json');
  assert.equal(unknown.status, 404);
  await unknown.text();
  const rejected = await fetch(base, { method: 'POST' });
  assert.equal(rejected.status, 405);
  assert.equal(rejected.headers.get('allow'), 'GET, HEAD');
  await rejected.text();
});
