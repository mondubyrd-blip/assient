import test from 'node:test';
import assert from 'node:assert/strict';
import { PRESET_LAYERED_SVGS } from '../data/presetLayeredSvgs';
import {
  buildSafeSvgFilename,
  humanizeLayerId,
  isValidSvgDocumentMarkup,
  normalizeHexColor,
  reorderArrayItem,
} from './svgLayerLogic';

test('reorderArrayItem moves elements cleanly within bounds', () => {
  const initial = ['kernel', 'graphics', 'compositor', 'desktop'];
  assert.deepEqual(reorderArrayItem(initial, 1, 2), ['kernel', 'compositor', 'graphics', 'desktop']);
  assert.deepEqual(reorderArrayItem(initial, 0, -1), initial);
});

test('normalizeHexColor expands 3-digit hex and validates 6-digit hex', () => {
  assert.equal(normalizeHexColor('#0af'), '#00aaff');
  assert.equal(normalizeHexColor('#0284C7'), '#0284c7');
  assert.equal(normalizeHexColor('not-a-color', '#334155'), '#334155');
});

test('humanizeLayerId formats SVG group IDs cleanly', () => {
  assert.equal(humanizeLayerId('layer-display-server', 0), 'Display Server');
  assert.equal(humanizeLayerId('', 2), 'Layer 3');
});

test('buildSafeSvgFilename sanitizes file titles into .svg filenames', () => {
  assert.equal(
    buildSafeSvgFilename('Wayland vs X11 + XWayland!'),
    'wayland-vs-x11-xwayland.svg'
  );
});

test('all preset layered SVGs are valid multi-layer SVG documents', () => {
  assert.equal(PRESET_LAYERED_SVGS.length, 3);
  for (const preset of PRESET_LAYERED_SVGS) {
    assert.equal(isValidSvgDocumentMarkup(preset.svg), true);
    assert.ok(preset.svg.includes('<g '), `${preset.id} should include <g> layers`);
    assert.ok(preset.svg.includes('<text '), `${preset.id} should include editable <text> nodes`);
  }
});
