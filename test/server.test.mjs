import assert from 'node:assert/strict';
import { once } from 'node:events';
import { request } from 'node:http';
import test from 'node:test';
import { createAccounts, hashPassword } from '../backend/accounts.mjs';
import { createAppServer } from '../backend/server.mjs';

async function fixture(t) {
  const adminPassword = 'fixture admin password';
  const accounts = createAccounts({ adminHash: await hashPassword(adminPassword) });
  const server = createAppServer({ accounts });
  server.listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}`;
  const post = (path, fields, cookie = '', overrides = {}) => fetch(base + path, {
    method: 'POST', redirect: 'manual', body: new URLSearchParams(fields),
    headers: { Origin: base, Cookie: cookie, ...overrides },
  });
  const login = async (username, password) => {
    const response = await post('/login', { username, password });
    const cookies = response.headers.get('set-cookie');
    await response.text();
    return { response, cookies, token: cookies?.split(';', 1)[0] };
  };
  return { base, post, login, adminPassword };
}

test('guests see login and security headers while authenticated learners receive JS and scores', async (t) => {
  const { base, post, login, adminPassword } = await fixture(t);
  const guest = await fetch(base, { redirect: 'manual' });
  assert.equal(guest.status, 303);
  assert.equal(guest.headers.get('location'), '/login');
  assert.match(guest.headers.get('content-security-policy'), /frame-ancestors 'none'/);
  assert.match(guest.headers.get('permissions-policy'), /microphone=\(self\)/);
  assert.equal(guest.headers.get('cache-control'), 'no-store');
  const landing = await fetch(base);
  assert.match(await landing.text(), /Đăng nhập bằng tài khoản/);
  const unauthenticatedAsset = await fetch(base + '/shared/songs.mjs', { redirect: 'manual' });
  assert.equal(unauthenticatedAsset.status, 303);
  await unauthenticatedAsset.text();
  const admin = await login('admin', adminPassword);
  assert.equal(admin.response.headers.get('location'), '/admin');
  assert.match(admin.cookies, /HttpOnly; SameSite=Strict/);
  const created = await post('/admin/users', { username: 'student', password: 'learner secret fixture' }, admin.token);
  assert.equal(created.status, 303);
  await created.text();
  const student = await login('student', 'learner secret fixture');
  assert.equal(student.response.headers.get('location'), '/');
  const headers = { Cookie: student.token };
  const page = await fetch(base, { headers });
  assert.match(await page.text(), /<body data-user="student" data-role="learner">/);
  const forbidden = await fetch(base + '/admin', { headers });
  assert.equal(forbidden.status, 403);
  await forbidden.text();

  for (const path of ['app', 'audio', 'microphone', 'notation', 'orientation', 'photos', 'shared/lessons', 'shared/photo-score', 'shared/pitch', 'shared/practice', 'shared/progress', 'shared/score', 'shared/songs']) {
    const asset = await fetch(`${base}/${path}.mjs?revision=1`, { headers });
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
  const unknown = await fetch(base + '/%2e%2e%2fpackage.json', { headers });
  assert.equal(unknown.status, 404);
  await unknown.text();
  const loggedOut = await post('/logout', {}, student.token);
  assert.equal(loggedOut.status, 303);
  assert.match(loggedOut.headers.get('set-cookie'), /Max-Age=0/);
  const expired = await fetch(base, { headers, redirect: 'manual' });
  assert.equal(expired.headers.get('location'), '/login');
});

test('hosted sign-in requires same-origin HTTPS and keeps admin local by default', async (t) => {
  const { base, post, login, adminPassword } = await fixture(t);
  const invalid = await login('admin', 'incorrect fixture');
  assert.equal(invalid.response.status, 401);
  const crossSite = await post('/login', { username: 'admin', password: adminPassword }, '', { Origin: 'https://other.example' });
  assert.equal(crossSite.status, 403);
  await crossSite.text();

  const hosted = 'pianoob.example';
  function hostedLogin(username, password) {
    const body = new URLSearchParams({ username, password }).toString();
    return new Promise((resolve, reject) => {
      const incoming = request(base + '/login', {
        method: 'POST',
        headers: {
          Host: hosted, Origin: `https://${hosted}`, 'X-Forwarded-Proto': 'https',
          'Content-Type': 'application/x-www-form-urlencoded', 'Content-Length': Buffer.byteLength(body),
        },
      }, (response) => {
        response.resume();
        resolve(response);
      });
      incoming.on('error', reject);
      incoming.end(body);
    });
  }
  const remoteAdmin = await hostedLogin('admin', adminPassword);
  assert.equal(remoteAdmin.statusCode, 401);
  const admin = await login('admin', adminPassword);
  await (await post('/admin/users', { username: 'student', password: 'learner secret fixture' }, admin.token)).text();
  const remoteStudent = await hostedLogin('student', 'learner secret fixture');
  assert.equal(remoteStudent.statusCode, 303);
  assert.match(remoteStudent.headers['set-cookie'][0], /; Secure/);
});
