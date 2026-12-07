import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { createAccounts, hashPassword } from '../backend/accounts.mjs';

test('accounts and sessions survive a restart, and admin password rotation revokes admin sessions', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'pianoob-accounts-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const path = join(dir, 'accounts.sqlite');
  const adminHash = await hashPassword('fixture original password');
  let accounts = createAccounts({ path, adminHash });
  await accounts.createLearner('Example', 'fixture learner password');
  await assert.rejects(accounts.createLearner('example', 'some other password'), /đã được dùng/);
  const learnerSession = accounts.issueSession('example').token;
  const adminSession = accounts.issueSession('admin').token;
  accounts.close();
  accounts = createAccounts({ path, adminHash: await hashPassword('fixture rotated password') });
  t.after(() => accounts.close());
  assert.equal(accounts.sessionUser(learnerSession).username, 'example');
  assert.equal(accounts.sessionUser(adminSession), undefined);
  assert.equal((await accounts.authenticate('admin', 'fixture rotated password')).role, 'admin');
  assert.equal(await accounts.authenticate('admin', 'fixture original password'), null);
});
