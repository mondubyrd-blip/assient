import { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Cpu,
  Layers,
  Monitor,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  StepForward,
} from 'lucide-react';
import {
  DESKTOP_ENVIRONMENTS,
  DesktopEnvironmentId,
  DisplayProtocol,
  LayerId,
  STACK_LAYERS,
} from '../data/linuxStackData';
import {
  buildSignalFlowSteps,
  getDesktopEnvironment,
  resolveEffectiveProtocol,
  SignalScenario,
} from '../utils/stackSimulation';
import { DesktopSchematic } from './DesktopSchematic';

interface StackSimulatorProps {
  selectedDesktopId: DesktopEnvironmentId;
  onChangeDesktopId: (id: DesktopEnvironmentId) => void;
  selectedProtocol: DisplayProtocol;
  onChangeProtocol: (protocol: DisplayProtocol) => void;
  onOpenLayerStudio: () => void;
}

const SCENARIOS: { id: SignalScenario; label: string }[] = [
  { id: 'input-to-ui', label: 'Keyboard / Pointer to Screen' },
  { id: 'legacy-xwayland', label: 'Legacy X11 App Compatibility' },
  { id: 'screen-portal', label: 'Screen Share via Portal & PipeWire' },
];

export function StackSimulator({
  selectedDesktopId,
  onChangeDesktopId,
  selectedProtocol,
  onChangeProtocol,
  onOpenLayerStudio,
}: StackSimulatorProps) {
  const [selectedLayerId, setSelectedLayerId] = useState<LayerId>('display-server');
  const [scenario, setScenario] = useState<SignalScenario>('input-to-ui');
  const [activeStepIndex, setActiveStepIndex] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  const activeDesktop = getDesktopEnvironment(selectedDesktopId);
  const protocolResolution = resolveEffectiveProtocol(selectedDesktopId, selectedProtocol);
  const effectiveProtocol = protocolResolution.protocol;

  const steps = buildSignalFlowSteps(selectedDesktopId, selectedProtocol, scenario);
  const currentStep = steps[activeStepIndex] ?? steps[0];
  const selectedLayer =
    STACK_LAYERS.find((layer) => layer.id === selectedLayerId) ?? STACK_LAYERS[1];

  useEffect(() => {
    setSelectedLayerId(currentStep.layerId);
  }, [currentStep.layerId]);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setActiveStepIndex((prev) => (prev + 1) % steps.length);
    }, 1800);
    return () => window.clearInterval(timer);
  }, [isPlaying, steps.length]);

  const handleStepForward = () => {
    setIsPlaying(false);
    setActiveStepIndex((prev) => (prev + 1) % steps.length);
  };

  const handleReset = () => {
    setIsPlaying(false);
    setActiveStepIndex(0);
    setSelectedLayerId(steps[0].layerId);
  };

  return (
    <section aria-labelledby="stack-simulator-heading" className="space-y-8">
      {/* Editorial Hero Header */}
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-medium text-sky-700">
            Interactive Architecture Sandbox · From Hardware to Screen
          </p>
          <h1
            id="stack-simulator-heading"
            className="font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl [text-wrap:balance]"
          >
            Understanding the Linux Desktop Layers
          </h1>
          <p className="text-base leading-relaxed text-slate-600">
            Wayland is not a desktop environment. KDE is not a display server. GNOME is not a window
            manager. Inspect how each layer cooperates and trace live signal flow across the stack.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenLayerStudio}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Layers className="h-4 w-4 text-sky-700" aria-hidden="true" />
            Edit Stack Layers as SVG
          </button>
        </div>
      </div>

      {/* Two-Zone Sandbox Layout: Left Interactive Stage (65%) + Right Control Deck (35%) */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        {/* Left Zone: Interactive 4-Layer Architectural Stack */}
        <div className="space-y-6 lg:col-span-7">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-semibold text-slate-900">
                  The Linux Graphical Stack
                </h2>
                <p className="text-xs text-slate-500">
                  Click any tier to inspect its role · Active step highlights the signal path
                </p>
              </div>
              <div className="flex items-center gap-2 text-xs font-medium text-slate-700">
                <ShieldCheck
                  className={`h-4 w-4 ${
                    effectiveProtocol === 'wayland' ? 'text-sky-600' : 'text-amber-600'
                  }`}
                  aria-hidden="true"
                />
                <span>
                  {effectiveProtocol === 'wayland'
                    ? 'Wayland Compositor Active'
                    : 'X11 / Xorg Server Active'}
                </span>
              </div>
            </div>

            {/* 4 Interactive Stack Layers */}
            <div className="space-y-3" data-testid="graphical-stack-layers">
              {STACK_LAYERS.map((layer, index) => {
                const isSelected = selectedLayerId === layer.id;
                const isSignalHere = currentStep.layerId === layer.id;

                let dynamicSubtitle = layer.components.join(' · ');
                if (layer.id === 'desktop-env') {
                  dynamicSubtitle = `${activeDesktop.name} (${activeDesktop.toolkit}) · ${activeDesktop.windowSystem} · ${activeDesktop.displayManager}`;
                } else if (layer.id === 'display-server') {
                  dynamicSubtitle =
                    effectiveProtocol === 'wayland'
                      ? `${activeDesktop.windowSystem} acting as Wayland Compositor${
                          scenario === 'legacy-xwayland' ? ' + XWayland Bridge' : ''
                        }`
                      : `Xorg Display Server + ${activeDesktop.windowSystem} Window Manager`;
                }

                return (
                  <div key={layer.id} className="space-y-2">
                    <button
                      type="button"
                      onClick={() => setSelectedLayerId(layer.id)}
                      aria-pressed={isSelected}
                      className={`w-full rounded-xl border p-4 text-left transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 ${
                        isSignalHere
                          ? 'border-sky-600 bg-sky-50/70'
                          : isSelected
                          ? 'border-slate-900 bg-slate-50'
                          : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                            <span className="font-mono font-medium tabular-nums text-slate-700">
                              0{layer.order}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{layer.tierLabel}</span>
                          </div>
                          <h3 className="font-display text-base font-semibold text-slate-900">
                            {layer.title}
                          </h3>
                        </div>

                        {isSignalHere && (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700">
                            <Monitor className="h-3.5 w-3.5" aria-hidden="true" />
                            Step {currentStep.stepIndex + 1} Active
                          </span>
                        )}
                      </div>

                      <p className="mt-2 font-mono text-xs text-slate-700">{dynamicSubtitle}</p>
                    </button>

                    {index < STACK_LAYERS.length - 1 && (
                      <div className="flex items-center justify-center gap-3 py-0.5 text-[11px] font-medium text-slate-400">
                        <ArrowUp className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                        <span>
                          {index === 0
                            ? 'Window surfaces & portal requests'
                            : index === 1
                            ? 'Graphics communication (DMA-BUF)'
                            : 'Hardware interrupts & GPU scanout'}
                        </span>
                        <ArrowDown className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Selected Layer Inspection Panel */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <p className="text-xs font-medium text-slate-500">
                  Layer 0{selectedLayer.order} Inspection · {selectedLayer.tierLabel}
                </p>
                <h3 className="font-display text-xl font-semibold text-slate-900">
                  {selectedLayer.title}
                </h3>
              </div>
              <span className="font-mono text-xs text-slate-600">
                {effectiveProtocol === 'wayland' ? 'Wayland View' : 'X11 View'}
              </span>
            </div>

            <p className="mt-3 text-sm leading-relaxed text-slate-700">{selectedLayer.summary}</p>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <h4 className="text-xs font-semibold text-slate-900">Core Responsibilities</h4>
                <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-600">
                  {selectedLayer.responsibilities.map((item) => (
                    <li key={item}>• {item}</li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <h4 className="text-xs font-semibold text-slate-900">
                  Behavior on {effectiveProtocol === 'wayland' ? 'Wayland' : 'X11'}
                </h4>
                <p className="mt-2 text-xs leading-relaxed text-slate-700">
                  {effectiveProtocol === 'wayland'
                    ? selectedLayer.signalRoleWayland
                    : selectedLayer.signalRoleX11}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Zone: Configuration & Signal Flow Control Deck */}
        <aside className="space-y-6 lg:col-span-5" aria-label="Stack configuration controls">
          {/* Desktop & Protocol Configurator */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900">
                Configure Desktop Stack
              </h2>
              <p className="text-xs text-slate-500">
                Swap desktop environments and protocols independently
              </p>
            </div>

            {/* Display Protocol Switch */}
            <div className="space-y-2">
              <span className="block text-xs font-semibold text-slate-700">
                Display Protocol
              </span>
              <div
                role="group"
                aria-label="Display protocol selection"
                className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1"
              >
                <button
                  type="button"
                  onClick={() => onChangeProtocol('wayland')}
                  aria-pressed={selectedProtocol === 'wayland'}
                  className={`rounded-md px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    selectedProtocol === 'wayland'
                      ? 'bg-white text-sky-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Wayland (Modern)
                </button>
                <button
                  type="button"
                  onClick={() => onChangeProtocol('x11')}
                  aria-pressed={selectedProtocol === 'x11'}
                  className={`rounded-md px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    selectedProtocol === 'x11'
                      ? 'bg-white text-amber-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  X11 / Xorg (Legacy)
                </button>
              </div>
              {protocolResolution.usedFallback && (
                <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                  Fallback applied: {protocolResolution.reason}
                </p>
              )}
            </div>

            {/* Desktop Environment Selector */}
            <div className="space-y-2">
              <label
                htmlFor="desktop-env-select"
                className="block text-xs font-semibold text-slate-700"
              >
                Desktop Environment / Window Manager
              </label>
              <select
                id="desktop-env-select"
                value={selectedDesktopId}
                onChange={(e) => onChangeDesktopId(e.target.value as DesktopEnvironmentId)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-900 focus:border-sky-600 focus:outline-none"
              >
                {DESKTOP_ENVIRONMENTS.map((de) => (
                  <option key={de.id} value={de.id}>
                    {de.name} — {de.windowSystem} ({de.toolkit})
                  </option>
                ))}
              </select>
            </div>

            {/* Active Desktop Schematic */}
            <DesktopSchematic desktop={activeDesktop} effectiveProtocol={effectiveProtocol} />

            {/* Unboxed Metadata Readout */}
            <div className="space-y-2 border-t border-slate-100 pt-4 text-xs text-slate-600">
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium text-slate-500">Window System</span>
                <span className="font-mono font-medium text-slate-900">
                  {activeDesktop.windowSystem}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium text-slate-500">Application Toolkit</span>
                <span className="font-mono font-medium text-slate-900">{activeDesktop.toolkit}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium text-slate-500">Display Manager</span>
                <span className="font-mono font-medium text-slate-900">
                  {activeDesktop.displayManager}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium text-slate-500">Resource Footprint</span>
                <span className="font-medium text-slate-900">{activeDesktop.footprint}</span>
              </div>
              <p className="pt-1 leading-relaxed text-slate-600">{activeDesktop.summary}</p>
            </div>
          </div>

          {/* Live Signal Simulation Deck */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Cpu className="h-4 w-4 text-sky-700" aria-hidden="true" />
                <h2 className="font-display text-lg font-semibold text-slate-900">
                  Signal Flow Simulation
                </h2>
              </div>
              <span className="font-mono text-xs text-slate-500 tabular-nums">
                Step {activeStepIndex + 1} / {steps.length}
              </span>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="scenario-select" className="block text-xs font-semibold text-slate-700">
                Simulation Scenario
              </label>
              <select
                id="scenario-select"
                value={scenario}
                onChange={(e) => {
                  setScenario(e.target.value as SignalScenario);
                  setActiveStepIndex(0);
                  setIsPlaying(false);
                }}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:border-sky-600 focus:outline-none"
              >
                {SCENARIOS.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Playback Controls */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setIsPlaying((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-sky-700 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isPlaying ? (
                  <>
                    <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                    Pause
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                    Play Flow
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleStepForward}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <StepForward className="h-3.5 w-3.5" aria-hidden="true" />
                Step Forward
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset
              </button>
            </div>

            {/* Current Step Callout */}
            <div className="rounded-xl border border-sky-200 bg-sky-50/60 p-4 space-y-1.5">
              <p className="font-mono text-xs font-semibold text-sky-800">
                {currentStep.actor}
              </p>
              <p className="text-sm font-semibold text-slate-900">{currentStep.action}</p>
              <p className="text-xs leading-relaxed text-slate-700">{currentStep.detail}</p>
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}
