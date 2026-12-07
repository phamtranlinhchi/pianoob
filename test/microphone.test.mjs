import assert from 'node:assert/strict';
import test from 'node:test';
import { microphoneErrorMessage, openMicrophone } from '../frontend/microphone.mjs';

function provideGlobal(testContext, key, value) {
  const original = Object.getOwnPropertyDescriptor(globalThis, key);
  Object.defineProperty(globalThis, key, { configurable: true, value });
  testContext.after(() => {
    if (original) Object.defineProperty(globalThis, key, original);
    else Reflect.deleteProperty(globalThis, key);
  });
}

test('permission errors and insecure addresses have actionable feedback', async (t) => {
  provideGlobal(t, 'isSecureContext', false);
  await assert.rejects(openMicrophone({}), { name: 'InsecureContext' });
  assert.match(microphoneErrorMessage({ name: 'InsecureContext' }), /HTTPS hoặc localhost/);
  assert.match(microphoneErrorMessage({ name: 'NotAllowedError' }), /cấp quyền mic/);
});

test('canceling a pending microphone request closes the device if permission arrives later', async (t) => {
  let closeCount = 0;
  let stopCount = 0;
  let grant;
  const permission = new Promise((resolve) => { grant = resolve; });
  provideGlobal(t, 'isSecureContext', true);
  provideGlobal(t, 'navigator', { mediaDevices: { getUserMedia: () => permission } });
  provideGlobal(t, 'AudioContext', class {
    async resume() {}
    async close() { closeCount += 1; }
  });
  const controller = new AbortController();
  const opening = openMicrophone({ signal: controller.signal });
  controller.abort();
  grant({ getTracks: () => [{ stop: () => { stopCount += 1; } }] });
  await assert.rejects(opening, { name: 'AbortError' });
  assert.equal(closeCount, 1);
  assert.equal(stopCount, 1);
});
