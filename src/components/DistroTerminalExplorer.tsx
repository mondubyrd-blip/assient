import { useState } from 'react';
import { Check, Copy, Search, Terminal } from 'lucide-react';
import {
  DIAGNOSTIC_COMMANDS,
  DiagnosticCommandId,
  DISTRO_MATRIX,
  DistroStackEntry,
} from '../data/linuxStackData';
import { buildDiagnosticOutputs, filterDistributions } from '../utils/stackSimulation';

interface DistroTerminalExplorerProps {
  onLoadInSimulator: (distro: DistroStackEntry) => void;
}

export function DistroTerminalExplorer({ onLoadInSimulator }: DistroTerminalExplorerProps) {
  const [protocolFilter, setProtocolFilter] = useState<'all' | 'wayland' | 'x11' | 'configurable'>(
    'all'
  );
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedDistroId, setSelectedDistroId] = useState<string>(DISTRO_MATRIX[0].id);
  const [activeCommandId, setActiveCommandId] = useState<DiagnosticCommandId>('os-release');
  const [copiedCommandId, setCopiedCommandId] = useState<string | null>(null);

  const filteredDistros = filterDistributions(DISTRO_MATRIX, protocolFilter, searchQuery);
  const selectedDistro =
    DISTRO_MATRIX.find((d) => d.id === selectedDistroId) ?? DISTRO_MATRIX[0];

  const diagnosticOutputs = buildDiagnosticOutputs(selectedDistro);
  const activeCommand =
    DIAGNOSTIC_COMMANDS.find((cmd) => cmd.id === activeCommandId) ?? DIAGNOSTIC_COMMANDS[0];

  const handleCopyCommand = async (cmdId: string, commandText: string) => {
    try {
      await navigator.clipboard.writeText(commandText);
      setCopiedCommandId(cmdId);
      window.setTimeout(() => setCopiedCommandId(null), 1600);
    } catch {
      // Clipboard API may be unavailable in restricted contexts; ignore silently
    }
  };

  return (
    <section aria-labelledby="distros-heading" className="space-y-8">
      <div className="max-w-3xl space-y-2 border-b border-slate-200 pb-6">
        <p className="text-xs font-medium text-sky-700">
          Distribution Defaults · Read-Only Stack Inspection
        </p>
        <h1
          id="distros-heading"
          className="font-display text-3xl font-bold tracking-tight text-slate-900 [text-wrap:balance]"
        >
          Distributions, Defaults &amp; Diagnostic Commands
        </h1>
        <p className="text-base leading-relaxed text-slate-600">
          A distribution sets the package ecosystem, kernel, and release policies—desktop
          environments and display protocols remain separate choices. Select any distribution to
          inspect its stack with read-only shell commands.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        {/* Left: Filterable Distribution Matrix */}
        <div className="space-y-4 lg:col-span-7">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div
              role="group"
              aria-label="Filter distributions by display protocol"
              className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1"
            >
              {(
                [
                  { id: 'all', label: 'All (13)' },
                  { id: 'wayland', label: 'Wayland' },
                  { id: 'x11', label: 'X11' },
                  { id: 'configurable', label: 'Configurable' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setProtocolFilter(tab.id)}
                  aria-pressed={protocolFilter === tab.id}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    protocolFilter === tab.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-64">
              <label htmlFor="distro-search" className="sr-only">
                Search distributions or desktops
              </label>
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="distro-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter distro or desktop..."
                className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-xs text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700">
                  <th className="px-4 py-3">Distribution</th>
                  <th className="px-4 py-3">Common Desktop</th>
                  <th className="px-4 py-3">Display System</th>
                  <th className="px-4 py-3 text-right">Inspect</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredDistros.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-sm text-slate-500">
                      No distributions match your current filter. Try clearing the search box.
                    </td>
                  </tr>
                ) : (
                  filteredDistros.map((entry) => {
                    const isSelected = entry.id === selectedDistro.id;
                    return (
                      <tr
                        key={entry.id}
                        className={`transition-colors ${
                          isSelected ? 'bg-sky-50/70' : 'hover:bg-slate-50/70'
                        }`}
                      >
                        <td className="px-4 py-3">
                          <div className="font-semibold text-slate-900">{entry.distribution}</div>
                          <div className="text-xs text-slate-500">
                            {entry.family} · {entry.displayManager}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-slate-800">{entry.commonDesktop}</td>
                        <td className="px-4 py-3 font-mono text-xs text-slate-700">
                          {entry.displaySystem}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedDistroId(entry.id)}
                            aria-label={`Inspect ${entry.distribution} stack`}
                            className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                              isSelected
                                ? 'bg-sky-600 text-white'
                                : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            {isSelected ? 'Selected' : 'Inspect'}
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right: Interactive Read-Only Stack Inspector Shell */}
        <aside className="space-y-4 lg:col-span-5" aria-label="Read-only diagnostic terminal">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <p className="text-xs text-slate-500">
                  Selected Target · {selectedDistro.family}
                </p>
                <h2 className="font-display text-lg font-semibold text-slate-900">
                  {selectedDistro.distribution}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onLoadInSimulator(selectedDistro)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Load in Simulator
              </button>
            </div>

            <p className="text-xs leading-relaxed text-slate-600">{selectedDistro.notes}</p>

            {/* Command Picker List */}
            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-700">
                Read-Only Stack Diagnostic Commands
              </p>
              <div className="space-y-1.5">
                {DIAGNOSTIC_COMMANDS.map((cmd) => {
                  const isActive = cmd.id === activeCommand.id;
                  return (
                    <div
                      key={cmd.id}
                      className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 transition-colors ${
                        isActive
                          ? 'border-sky-600 bg-sky-50/70'
                          : 'border-slate-200 bg-slate-50/50 hover:border-slate-300'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setActiveCommandId(cmd.id)}
                        className="min-w-0 flex-1 text-left cursor-pointer"
                      >
                        <div className="truncate font-mono text-xs font-medium text-slate-900">
                          {cmd.command}
                        </div>
                        <div className="text-[11px] text-slate-500">{cmd.label}</div>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCopyCommand(cmd.id, cmd.command)}
                        aria-label={`Copy command ${cmd.command}`}
                        className="rounded-md p-1.5 text-slate-500 transition-colors hover:bg-white hover:text-slate-900 shrink-0 cursor-pointer"
                      >
                        {copiedCommandId === cmd.id ? (
                          <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Simulated Read-Only Terminal Output */}
            <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-950 text-slate-100">
              <div className="flex items-center justify-between border-b border-slate-800 px-4 py-2 text-xs text-slate-400">
                <span className="inline-flex items-center gap-2 font-mono">
                  <Terminal className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
                  {selectedDistro.osReleaseId}@desktop
                </span>
                <span className="text-[11px] text-slate-400">Read-only inspection</span>
              </div>
              <div className="space-y-2 p-4 font-mono text-xs leading-relaxed">
                <div className="text-sky-300">$ {activeCommand.command}</div>
                <pre
                  data-testid="terminal-output"
                  className="whitespace-pre-wrap break-words text-slate-100"
                >
                  {diagnosticOutputs[activeCommand.id]}
                </pre>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}
