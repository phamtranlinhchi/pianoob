import assert from 'node:assert/strict';
import test from 'node:test';
import { imageReference } from '../scripts/release-image.mjs';

test('image tags use semantic-release versions and explicit GHCR repositories', () => {
  assert.equal(imageReference('ghcr.io/phamtranlinhchi/pianoob', '1.2.3'), 'ghcr.io/phamtranlinhchi/pianoob:1.2.3');
  assert.throws(() => imageReference('docker.io/account/image', '1.2.3'), /GHCR/);
  assert.throws(() => imageReference('ghcr.io/account/image', 'latest'), /version/);
});
