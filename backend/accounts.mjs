import { randomBytes, createHash, scrypt, timingSafeEqual } from 'node:crypto';
import { chmodSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { promisify } from 'node:util';

const derive = promisify(scrypt);
const hashPattern = /^scrypt:([a-f0-9]{32}):([a-f0-9]{128})$/;
const missingAccountHash = `scrypt:${'0'.repeat(32)}:${'0'.repeat(128)}`;
const identityPattern = /^[a-z0-9][a-z0-9._-]{2,31}$/;
const maxSessionSeconds = 4 * 60 * 60;

export const normalizeUsername = (value) => value.trim().toLowerCase();
export class AccountInputError extends Error {}
const digest = (token) => createHash('sha256').update(token).digest('hex');

export async function hashPassword(password) {
  const salt = randomBytes(16);
  const key = await derive(password, salt, 64);
  return `scrypt:${salt.toString('hex')}:${key.toString('hex')}`;
}

async function verifiesPassword(password, encoded) {
  const [, salt, expected] = hashPattern.exec(encoded);
  const actual = await derive(password, Buffer.from(salt, 'hex'), 64);
  return timingSafeEqual(actual, Buffer.from(expected, 'hex'));
}

export function createAccounts({ path = ':memory:', adminUsername = 'admin', adminHash = '' } = {}) {
  if (!identityPattern.test(adminUsername)) throw new Error('Invalid configured admin username');
  if (adminHash && !hashPattern.test(adminHash)) throw new Error('Invalid configured admin password hash');
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
  const database = new DatabaseSync(path);
  if (path !== ':memory:') chmodSync(path, 0o600);
  database.exec(`
    PRAGMA busy_timeout = 3000;
    CREATE TABLE IF NOT EXISTS users (
      username TEXT PRIMARY KEY, password_hash TEXT NOT NULL, role TEXT NOT NULL CHECK(role IN ('admin', 'learner'))
    ) STRICT;
    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      username TEXT NOT NULL REFERENCES users(username) ON DELETE CASCADE,
      expires INTEGER NOT NULL
    ) STRICT;
  `);
  const find = database.prepare('SELECT * FROM users WHERE username = ?');
  const create = database.prepare('INSERT OR IGNORE INTO users (username, password_hash, role) VALUES (?, ?, ?)');
  const revoke = database.prepare('DELETE FROM sessions WHERE token_hash = ?');
  const list = database.prepare('SELECT username FROM users WHERE role = ? ORDER BY username LIMIT 500');
  const sessionUser = database.prepare(
    'SELECT u.username, u.role FROM sessions s JOIN users u ON u.username = s.username WHERE token_hash = ? AND expires > ?',
  );
  const saveSession = database.prepare('INSERT INTO sessions VALUES (?, ?, ?)');
  const purge = database.prepare('DELETE FROM sessions WHERE expires <= ?');

  if (adminHash) {
    const current = find.get(adminUsername);
    if (current?.role === 'learner') throw new Error('Configured admin username is already a learner');
    if (!current) create.run(adminUsername, adminHash, 'admin');
    else if (current.password_hash !== adminHash) {
      database.exec('BEGIN');
      try {
        database.prepare('UPDATE users SET password_hash = ? WHERE username = ?').run(adminHash, adminUsername);
        database.prepare('DELETE FROM sessions WHERE username = ?').run(adminUsername);
        database.exec('COMMIT');
      } catch (error) {
        database.exec('ROLLBACK');
        throw error;
      }
    }
  }

  return {
    async authenticate(username, password) {
      const account = find.get(normalizeUsername(username));
      const valid = await verifiesPassword(password, account?.password_hash ?? missingAccountHash);
      return valid && account ? { username: account.username, role: account.role } : null;
    },
    async createLearner(username, password) {
      const normalized = normalizeUsername(username);
      if (!identityPattern.test(normalized)) throw new AccountInputError('Tên đăng nhập có 3–32 ký tự chữ cái, số, dấu chấm, gạch dưới hoặc gạch ngang.');
      if (password.length < 12 || Buffer.byteLength(password) > 128) throw new AccountInputError('Mật khẩu học viên cần ít nhất 12 ký tự và tối đa 128 byte.');
      const passwordHash = await hashPassword(password);
      if (!create.run(normalized, passwordHash, 'learner').changes) throw new AccountInputError('Tên đăng nhập này đã được dùng.');
    },
    learners: () => list.all('learner').map(({ username }) => username),
    issueSession(username) {
      const now = Date.now();
      const token = randomBytes(32).toString('base64url');
      purge.run(now);
      saveSession.run(digest(token), username, now + maxSessionSeconds * 1000);
      return { token, seconds: maxSessionSeconds };
    },
    sessionUser: (token) => token && sessionUser.get(digest(token), Date.now()),
    endSession: (token) => token && revoke.run(digest(token)),
    close: () => database.close(),
  };
}
