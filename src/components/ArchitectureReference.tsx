import { useState } from 'react';
import {
  COMPONENT_GLOSSARY,
  DESKTOP_ENVIRONMENTS,
  PROTOCOL_COMPARISON,
  SUBSYSTEM_ITEMS,
} from '../data/linuxStackData';

export function ArchitectureReference() {
  const [focusView, setFocusView] = useState<'compare' | 'xwayland'>('compare');
  const [subsystemFilter, setSubsystemFilter] = useState<
    'All' | 'Display Manager' | 'Toolkit' | 'Desktop Portal & Media'
  >('All');

  const visibleSubsystems =
    subsystemFilter === 'All'
      ? SUBSYSTEM_ITEMS
      : SUBSYSTEM_ITEMS.filter((item) => item.category === subsystemFilter);

  return (
    <section aria-labelledby="architecture-heading" className="space-y-10">
      <div className="max-w-3xl space-y-2 border-b border-slate-200 pb-6">
        <p className="text-xs font-medium text-sky-700">
          Display Protocols · Window Systems · Subsystems
        </p>
        <h1
          id="architecture-heading"
          className="font-display text-3xl font-bold tracking-tight text-slate-900 [text-wrap:balance]"
        >
          Wayland vs X11, Desktop Environments &amp; Core Subsystems
        </h1>
        <p className="text-base leading-relaxed text-slate-600">
          Wayland is a protocol rather than a single program; a Wayland compositor implements that
          protocol to handle display and input directly. Compare that with the legacy X11
          client-server model and explore the subsystems connecting login, toolkits, and portals.
        </p>
      </div>

      {/* Wayland vs X11 + XWayland Interactive Architecture */}
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="font-display text-xl font-semibold text-slate-900">
            01. Wayland versus X11 &amp; XWayland
          </h2>
          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setFocusView('compare')}
              aria-pressed={focusView === 'compare'}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                focusView === 'compare'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Protocol Comparison
            </button>
            <button
              type="button"
              onClick={() => setFocusView('xwayland')}
              aria-pressed={focusView === 'xwayland'}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                focusView === 'xwayland'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              How XWayland Bridges Legacy Apps
            </button>
          </div>
        </div>

        {focusView === 'compare' ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <article className="rounded-2xl border border-sky-200 bg-white p-6 space-y-4">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="font-display text-xl font-semibold text-slate-900">
                  {PROTOCOL_COMPARISON.wayland.name}
                </h3>
                <span className="text-xs font-semibold text-sky-700">
                  {PROTOCOL_COMPARISON.wayland.subtitle}
                </span>
              </div>
              <p className="text-sm leading-relaxed text-slate-600">
                {PROTOCOL_COMPARISON.wayland.summary}
              </p>
              <ul className="space-y-2 border-t border-slate-100 pt-4 text-sm text-slate-700">
                {PROTOCOL_COMPARISON.wayland.points.map((pt) => (
                  <li key={pt}>• {pt}</li>
                ))}
              </ul>
            </article>

            <article className="rounded-2xl border border-amber-200 bg-white p-6 space-y-4">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="font-display text-xl font-semibold text-slate-900">
                  {PROTOCOL_COMPARISON.x11.name}
                </h3>
                <span className="text-xs font-semibold text-amber-700">
                  {PROTOCOL_COMPARISON.x11.subtitle}
                </span>
              </div>
              <p className="text-sm leading-relaxed text-slate-600">
                {PROTOCOL_COMPARISON.x11.summary}
              </p>
              <ul className="space-y-2 border-t border-slate-100 pt-4 text-sm text-slate-700">
                {PROTOCOL_COMPARISON.x11.points.map((pt) => (
                  <li key={pt}>• {pt}</li>
                ))}
              </ul>
            </article>
          </div>
        ) : (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
            <h3 className="font-display text-lg font-semibold text-slate-900">
              XWayland Compatibility Architecture
            </h3>
            <p className="text-sm leading-relaxed text-slate-700">
              {PROTOCOL_COMPARISON.xwaylandNote}
            </p>
            <div className="grid grid-cols-1 gap-4 pt-2 md:grid-cols-3">
              <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 space-y-1">
                <p className="font-mono text-xs font-semibold text-amber-800">
                  1. Legacy X11 App
                </p>
                <p className="text-xs leading-relaxed text-slate-700">
                  Calls classic Xlib / XCB APIs unaware that the desktop is running Wayland.
                </p>
              </div>
              <div className="rounded-xl border border-sky-200 bg-sky-50/50 p-4 space-y-1">
                <p className="font-mono text-xs font-semibold text-sky-800">
                  2. Rootless XWayland Server
                </p>
                <p className="text-xs leading-relaxed text-slate-700">
                  Acts as a local X server inside the session and translates each window into a
                  Wayland surface.
                </p>
              </div>
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 space-y-1">
                <p className="font-mono text-xs font-semibold text-emerald-800">
                  3. Wayland Compositor
                </p>
                <p className="text-xs leading-relaxed text-slate-700">
                  Composites XWayland surfaces alongside native Wayland apps cleanly onto DRM/KMS.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Component Responsibilities Table */}
      <div className="space-y-4">
        <h2 className="font-display text-xl font-semibold text-slate-900">
          02. What Each Component Actually Does
        </h2>
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700">
                <th className="px-5 py-3.5">Component</th>
                <th className="px-5 py-3.5">Responsibility</th>
                <th className="px-5 py-3.5">Architectural Layer</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {COMPONENT_GLOSSARY.map((row) => (
                <tr key={row.component} className="hover:bg-slate-50/60">
                  <td className="px-5 py-3 font-medium text-slate-900">{row.component}</td>
                  <td className="px-5 py-3 text-slate-700">{row.responsibility}</td>
                  <td className="px-5 py-3 font-mono text-xs text-slate-600">{row.layer}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Major Desktop Environments & Standalone WMs */}
      <div className="space-y-4">
        <div className="space-y-1">
          <h2 className="font-display text-xl font-semibold text-slate-900">
            03. Major Desktop Environments &amp; Standalone Window Managers
          </h2>
          <p className="text-sm text-slate-600">
            Remember the tiling distinction: Sway is a Wayland compositor, whereas i3 is an X11
            window manager.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {DESKTOP_ENVIRONMENTS.map((de) => (
            <article
              key={de.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 space-y-2.5"
            >
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="font-display text-lg font-semibold text-slate-900">{de.name}</h3>
                <span className="font-mono text-xs text-slate-500">{de.windowSystem}</span>
              </div>
              <p className="text-xs text-slate-500">
                {de.kind} · {de.toolkit} · {de.displayManager}
              </p>
              <p className="text-sm leading-relaxed text-slate-700">{de.summary}</p>
              <p className="border-t border-slate-100 pt-2.5 text-xs font-medium text-sky-800">
                {de.waylandSupport}
              </p>
            </article>
          ))}
        </div>
      </div>

      {/* Three Overlooked Subsystems */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="font-display text-xl font-semibold text-slate-900">
            04. Display Managers, Toolkits &amp; Desktop Portals
          </h2>
          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
            {(['All', 'Display Manager', 'Toolkit', 'Desktop Portal & Media'] as const).map(
              (cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSubsystemFilter(cat)}
                  aria-pressed={subsystemFilter === cat}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    subsystemFilter === cat
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {cat}
                </button>
              )
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          {visibleSubsystems.map((item) => (
            <article
              key={item.name}
              className="rounded-xl border border-slate-200 bg-white p-4 space-y-2"
            >
              <p className="text-xs text-slate-500">
                {item.category} · {item.association}
              </p>
              <h3 className="font-display text-base font-semibold text-slate-900">{item.name}</h3>
              <p className="text-xs leading-relaxed text-slate-700">{item.role}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
