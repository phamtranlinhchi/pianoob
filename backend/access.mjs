import { isIP } from 'node:net';
import { AccountInputError } from './accounts.mjs';

const sessionCookie = 'pianoob_session';
const loopbackHosts = new Set(['localhost', '127.0.0.1', '[::1]']);
const loopbackAddresses = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);
const formType = 'application/x-www-form-urlencoded';
const authPaths = new Set(['/login', '/logout', '/admin', '/admin/users']);

const inputFields = (newUser) => `
  <label for="username">Tên đăng nhập</label>
  <input id="username" name="username" autocomplete="${newUser ? 'off' : 'username'}" maxlength="32" required>
  <label for="password">Mật khẩu</label>
  <input id="password" name="password" type="password" autocomplete="${newUser ? 'new-password' : 'current-password'}"${newUser ? ' minlength="12"' : ''} maxlength="128" required>`;

const page = (title, content) => `<!doctype html>
<html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} · Pianoob</title><link rel="stylesheet" href="/style.css"></head>
<body><main class="auth-main"><section class="card auth-card"><p class="eyebrow violet">PIANOOB</p><h1>${title}</h1>${content}</section></main></body></html>`;

const loginPage = (message = '') => page('Đăng nhập', `
  ${message ? `<p role="alert">${message}</p>` : '<p>Đăng nhập bằng tài khoản do quản trị viên cấp.</p>'}
  <form class="auth-form" method="post" action="/login">
    ${inputFields(false)}
    <button class="primary" type="submit">Đăng nhập</button>
  </form>`);

const adminPage = (learners, message = '') => page('Tạo tài khoản học viên', `
  ${message ? `<p role="status">${message}</p>` : ''}
  <form class="auth-form" method="post" action="/admin/users">
    ${inputFields(true)}
    <button class="primary" type="submit">Tạo học viên</button>
  </form>
  ${learners.length ? `<h2>Học viên</h2><ul>${learners.map((username) => `<li>${username}</li>`).join('')}</ul>` : ''}
  <div class="song-actions"><a href="/">Vào phòng tập</a><form action="/logout" method="post"><button class="quiet">Đăng xuất</button></form></div>`);

export function requestConnection(request) {
  const secure = request.socket.encrypted === true || request.headers['x-forwarded-proto'] === 'https';
  const host = request.headers.host ?? '';
  let hostname;
  try {
    hostname = new URL(`http://${host}`).hostname;
  } catch {
    hostname = '';
  }
  const local = loopbackHosts.has(hostname) && loopbackAddresses.has(request.socket.remoteAddress);
  const origin = host ? `${secure ? 'https' : 'http'}://${host}` : '';
  return { secure, local, origin };
}

function tokenFor(request) {
  return /(?:^|;\s*)pianoob_session=([a-zA-Z0-9_-]{43})(?:;|$)/.exec(request.headers.cookie ?? '')?.[1];
}

function originMatches(request, connection) {
  return Boolean(connection.origin) && request.headers.origin === connection.origin &&
    (!request.headers['sec-fetch-site'] || request.headers['sec-fetch-site'] === 'same-origin');
}

async function readForm(request) {
  if (request.headers['content-type']?.split(';', 1)[0] !== formType) return null;
  const buffers = [];
  let size = 0;
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > 2048) return null;
    buffers.push(chunk);
  }
  return new URLSearchParams(Buffer.concat(buffers).toString('utf8'));
}

function redirect(response, send, target) {
  response.setHeader('Location', target);
  send(303, 'text/plain; charset=utf-8', 'See Other');
}

function cookie(response, connection, token, seconds) {
  const secure = connection.secure ? '; Secure' : '';
  response.setHeader('Set-Cookie', `${sessionCookie}=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${seconds}${secure}`);
}

export function createAccess(accounts, { adminLocalOnly = true } = {}) {
  const recent = new Map();
  const windowMs = 10 * 60 * 1000;
  let inFlight = 0;

  function limited(address) {
    const now = Date.now();
    for (const [ip, record] of recent) {
      if (record.until <= now) recent.delete(ip);
    }
    if (!recent.has(address) && recent.size >= 1024) return true;
    const record = recent.get(address) ?? { count: 0, until: now + windowMs };
    record.count += 1;
    recent.set(address, record);
    return record.count > 8 || inFlight >= 4;
  }

  return {
    readUser(request) {
      const user = accounts.sessionUser(tokenFor(request));
      return user?.role === 'admin' && adminLocalOnly && !requestConnection(request).local ? null : user;
    },
    async handle(request, response, send, path, user) {
      if (!authPaths.has(path)) return false;
      const connection = requestConnection(request);
      const html = (status, content) => send(status, 'text/html; charset=utf-8', content);
      if (request.method === 'GET' || request.method === 'HEAD') {
        if (path === '/login') {
          if (user) redirect(response, send, user.role === 'admin' ? '/admin' : '/');
          else html(200, loginPage());
        } else if (path === '/admin') {
          if (!user) redirect(response, send, '/login');
          else if (user.role === 'admin') html(200, adminPage(accounts.learners()));
          else send(403, 'text/plain; charset=utf-8', 'Forbidden');
        } else {
          response.setHeader('Allow', 'POST');
          send(405, 'text/plain; charset=utf-8', 'Method Not Allowed');
        }
        return true;
      }
      if (request.method !== 'POST' || path === '/admin') {
        response.setHeader('Allow', path === '/admin' ? 'GET, HEAD' : path === '/login' ? 'GET, HEAD, POST' : 'POST');
        send(405, 'text/plain; charset=utf-8', 'Method Not Allowed');
        return true;
      }
      if ((!connection.secure && !connection.local) || !originMatches(request, connection)) {
        send(403, 'text/plain; charset=utf-8', 'Use the same HTTPS origin or localhost.');
        return true;
      }
      if (path === '/logout') {
        accounts.endSession(tokenFor(request));
        cookie(response, connection, '', 0);
        redirect(response, send, '/login');
        return true;
      }
      if (path === '/admin/users' && user?.role !== 'admin') {
        send(403, 'text/plain; charset=utf-8', 'Forbidden');
        return true;
      }
      const form = await readForm(request);
      const username = form?.get('username') ?? '';
      const password = form?.get('password') ?? '';
      if (!form || !username || !password || username.length > 32 || Buffer.byteLength(password) > 128) {
        html(400, path === '/login' ? loginPage('Kiểm tra tên đăng nhập và mật khẩu.') : adminPage(accounts.learners(), 'Kiểm tra tên đăng nhập và mật khẩu.'));
        return true;
      }
      if (path === '/admin/users') {
        try {
          await accounts.createLearner(username, password);
          redirect(response, send, '/admin');
        } catch (error) {
          if (!(error instanceof AccountInputError)) throw error;
          html(400, adminPage(accounts.learners(), error.message));
        }
        return true;
      }
      const forwarded = request.headers['cf-connecting-ip'];
      const address = isIP(forwarded ?? '') ? forwarded : request.socket.remoteAddress;
      if (limited(address)) {
        html(429, loginPage('Có nhiều lần đăng nhập. Hãy đợi vài phút rồi thử lại.'));
        return true;
      }
      inFlight += 1;
      let account;
      try {
        account = await accounts.authenticate(username, password);
      } finally {
        inFlight -= 1;
      }
      if (!account || (account.role === 'admin' && adminLocalOnly && !connection.local)) {
        html(401, loginPage('Tên đăng nhập hoặc mật khẩu chưa đúng. Quản trị viên dùng địa chỉ localhost.'));
        return true;
      }
      const record = recent.get(address);
      if (record) record.count -= 1;
      accounts.endSession(tokenFor(request));
      const session = accounts.issueSession(account.username);
      cookie(response, connection, session.token, session.seconds);
      redirect(response, send, account.role === 'admin' ? '/admin' : '/');
      return true;
    },
  };
}
