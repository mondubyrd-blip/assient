import test from 'node:test';
import assert from 'node:assert/strict';
import { DISTRO_MATRIX } from '../data/linuxStackData';
import {
  buildDiagnosticOutputs,
  buildSignalFlowSteps,
  filterDistributions,
  resolveEffectiveProtocol,
} from './stackSimulation';

test('resolveEffectiveProtocol falls back to X11 for X11-only desktops like Xfce or i3', () => {
  const xfce = resolveEffectiveProtocol('xfce', 'wayland');
  assert.equal(xfce.protocol, 'x11');
  assert.equal(xfce.usedFallback, true);

  const i3 = resolveEffectiveProtocol('i3', 'wayland');
  assert.equal(i3.protocol, 'x11');
  assert.equal(i3.usedFallback, true);
});

test('resolveEffectiveProtocol forces Wayland for native Wayland compositors like Sway', () => {
  const sway = resolveEffectiveProtocol('sway', 'x11');
  assert.equal(sway.protocol, 'wayland');
  assert.equal(sway.usedFallback, true);
});

test('buildSignalFlowSteps inserts XWayland bridge when running legacy X11 app inside Wayland', () => {
  const steps = buildSignalFlowSteps('gnome', 'wayland', 'legacy-xwayland');
  assert.equal(steps.length, 4);
  assert.ok(steps.some((step) => step.actor.includes('XWayland')));
});

test('filterDistributions filters by protocol category and search query', () => {
  const waylandDistros = filterDistributions(DISTRO_MATRIX, 'wayland', '');
  assert.ok(waylandDistros.length >= 5);
  assert.ok(waylandDistros.every((d) => d.protocolCategory === 'wayland'));

  const mintResults = filterDistributions(DISTRO_MATRIX, 'all', 'mint');
  assert.equal(mintResults.length, 1);
  assert.equal(mintResults[0].distribution, 'Linux Mint');
});

test('buildDiagnosticOutputs reflects selected distro and session type', () => {
  const fedoraKde = DISTRO_MATRIX.find((d) => d.id === 'fedora-kde');
  assert.ok(fedoraKde);
  const outputs = buildDiagnosticOutputs(fedoraKde);
  assert.equal(outputs['current-desktop'], 'KDE');
  assert.equal(outputs['session-type'], 'wayland');
  assert.ok(outputs['display-manager'].includes('sddm.service'));
  assert.ok(outputs['os-release'].includes('Fedora'));
});
