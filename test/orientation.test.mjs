import assert from 'node:assert/strict';
import test from 'node:test';
import { requestLandscape } from '../frontend/orientation.mjs';

test('rotation uses the physical orientation or falls back to device rotation', async () => {
  assert.equal(await requestLandscape({}, undefined), 'manual');
  assert.equal(await requestLandscape({}, { type: 'landscape-primary' }), 'landscape');
});

test('native orientation lock requests fullscreen and cleans up on denial', async () => {
  const page = { fullscreenEnabled: true, fullscreenElement: null };
  page.documentElement = {
    async requestFullscreen() { page.fullscreenElement = this; },
  };
  page.exitFullscreen = async () => { page.fullscreenElement = null; };
  const orientation = {
    async lock(requested) {
      assert.equal(requested, 'landscape');
      assert.equal(page.fullscreenElement, page.documentElement);
    },
  };
  assert.equal(await requestLandscape(page, orientation), 'landscape');
  await page.exitFullscreen();
  assert.equal(await requestLandscape(page, {
    async lock() { throw new Error('Permission denied'); },
  }), 'manual');
  assert.equal(page.fullscreenElement, null);
});
