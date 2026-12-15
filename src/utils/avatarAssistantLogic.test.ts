import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeAvatarNormalization,
  resolveDesktopActionEffect,
  runQuickOsCommand,
  validateAvatarModelFile,
} from './avatarAssistantLogic';

test('validateAvatarModelFile accepts .glb and .gltf files within limits', () => {
  assert.deepEqual(validateAvatarModelFile('companion.glb', 1024), { valid: true });
  assert.deepEqual(validateAvatarModelFile('model.GLTF', 4096), { valid: true });
});

test('validateAvatarModelFile rejects unsupported formats and empty files', () => {
  const badExt = validateAvatarModelFile('character.obj', 1024);
  assert.equal(badExt.valid, false);
  assert.ok(badExt.error?.includes('.glb'));

  const emptyFile = validateAvatarModelFile('character.glb', 0);
  assert.equal(emptyFile.valid, false);
});

test('computeAvatarNormalization centers XZ and grounds minY flush at y=0', () => {
  const result = computeAvatarNormalization(
    {
      minX: -1,
      maxX: 3,
      minY: -0.5,
      maxY: 3.5,
      minZ: 2,
      maxZ: 4,
    },
    2.0
  );
  // height is 4.0 -> scale = 0.5; centerX = 1 -> offsetX = -0.5; minY = -0.5 -> offsetY = 0.25
  assert.equal(result.scale, 0.5);
  assert.equal(result.offsetX, -0.5);
  assert.equal(result.offsetY, 0.25);
  assert.equal(result.offsetZ, -1.5);
});

test('resolveDesktopActionEffect maps assistant system actions cleanly', () => {
  assert.equal(resolveDesktopActionEffect('switch_x11').nextProtocol, 'x11');
  assert.equal(resolveDesktopActionEffect('select_gnome').nextDesktopId, 'gnome');
  assert.equal(resolveDesktopActionEffect('open_terminal').openTerminal, true);
});

test('runQuickOsCommand includes active avatar and protocol in OS output', () => {
  const osOut = runQuickOsCommand('os-release', 'GNOME', 'Mutter', 'wayland', 'Nova.glb');
  assert.ok(osOut.includes('AvatarOS Linux'));
  assert.ok(osOut.includes('Nova.glb'));
  assert.equal(runQuickOsCommand('session-type', 'GNOME', 'Mutter', 'wayland', 'Nova.glb'), 'wayland');
});
