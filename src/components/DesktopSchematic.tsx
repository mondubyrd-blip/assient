import { DesktopEnvironmentInfo, DisplayProtocol } from '../data/linuxStackData';

interface DesktopSchematicProps {
  desktop: DesktopEnvironmentInfo;
  effectiveProtocol: DisplayProtocol;
}

export function DesktopSchematic({ desktop, effectiveProtocol }: DesktopSchematicProps) {
  const accentStroke = effectiveProtocol === 'wayland' ? '#0284c7' : '#d97706';
  const accentTint = effectiveProtocol === 'wayland' ? '#e0f2fe' : '#fef3c7';

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h4 className="font-display text-sm font-semibold text-slate-900">
            {desktop.name} Layout Schematic
          </h4>
          <p className="text-xs text-slate-600">
            {desktop.windowSystem} · {desktop.toolkit} · {desktop.displayManager}
          </p>
        </div>
        <span className="font-mono text-xs font-medium text-slate-700 tabular-nums">
          {effectiveProtocol === 'wayland' ? 'Session: Wayland' : 'Session: X11 / Xorg'}
        </span>
      </div>

      <svg
        viewBox="0 0 360 164"
        className="w-full rounded-lg border border-slate-200 bg-white"
        role="img"
        aria-label={`Desktop window schematic for ${desktop.name} running on ${effectiveProtocol}`}
      >
        {/* Background desktop canvas */}
        <rect x="0" y="0" width="360" height="164" fill="#f8fafc" />

        {desktop.layoutStyle === 'gnome' && (
          <>
            {/* Top GNOME bar */}
            <rect x="0" y="0" width="360" height="18" fill="#0f172a" />
            <rect x="10" y="5" width="32" height="8" rx="4" fill="#38bdf8" />
            <rect x="156" y="5" width="48" height="8" rx="4" fill="#475569" />
            {/* Centered app window */}
            <rect x="44" y="32" width="184" height="104" rx="8" fill="#ffffff" stroke={accentStroke} strokeWidth="1.5" />
            <rect x="44" y="32" width="184" height="18" rx="8" fill="#f1f5f9" />
            <rect x="56" y="60" width="110" height="10" rx="3" fill={accentTint} />
            <rect x="56" y="78" width="150" height="8" rx="3" fill="#e2e8f0" />
            <rect x="56" y="94" width="128" height="8" rx="3" fill="#e2e8f0" />
            {/* Secondary workspace card */}
            <rect x="242" y="42" width="96" height="82" rx="8" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.2" />
            <rect x="252" y="56" width="66" height="8" rx="3" fill="#e2e8f0" />
            {/* Bottom dock */}
            <rect x="112" y="140" width="136" height="16" rx="6" fill="#0f172a" />
            <circle cx="136" cy="148" r="4" fill="#38bdf8" />
            <circle cx="158" cy="148" r="4" fill="#94a3b8" />
            <circle cx="180" cy="148" r="4" fill="#94a3b8" />
            <circle cx="202" cy="148" r="4" fill="#94a3b8" />
            <circle cx="224" cy="148" r="4" fill="#10b981" />
          </>
        )}

        {(desktop.layoutStyle === 'plasma' || desktop.layoutStyle === 'cinnamon' || desktop.layoutStyle === 'lxqt') && (
          <>
            {/* Overlapping windows */}
            <rect x="28" y="20" width="176" height="98" rx="6" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.2" />
            <rect x="28" y="20" width="176" height="16" rx="6" fill="#f1f5f9" />
            <rect x="40" y="46" width="96" height="8" rx="2" fill="#e2e8f0" />
            <rect x="132" y="34" width="198" height="98" rx="6" fill="#ffffff" stroke={accentStroke} strokeWidth="1.5" />
            <rect x="132" y="34" width="198" height="18" rx="6" fill={accentTint} />
            <rect x="146" y="64" width="130" height="9" rx="3" fill="#e2e8f0" />
            <rect x="146" y="81" width="164" height="8" rx="3" fill="#f1f5f9" />
            <rect x="146" y="97" width="118" height="8" rx="3" fill="#f1f5f9" />
            {/* Bottom taskbar */}
            <rect x="0" y="142" width="360" height="22" fill="#0f172a" />
            <rect x="8" y="147" width="24" height="12" rx="3" fill={accentStroke} />
            <rect x="40" y="147" width="52" height="12" rx="3" fill="#334155" />
            <rect x="98" y="147" width="52" height="12" rx="3" fill="#1e293b" />
            <rect x="308" y="147" width="42" height="12" rx="3" fill="#334155" />
          </>
        )}

        {desktop.layoutStyle === 'xfce' && (
          <>
            {/* Top Xfce panel */}
            <rect x="0" y="0" width="360" height="18" fill="#1e293b" />
            <rect x="8" y="4" width="42" height="10" rx="2" fill={accentStroke} />
            <rect x="58" y="4" width="60" height="10" rx="2" fill="#334155" />
            {/* Classic lightweight window */}
            <rect x="40" y="34" width="232" height="100" rx="4" fill="#ffffff" stroke={accentStroke} strokeWidth="1.5" />
            <rect x="40" y="34" width="232" height="16" rx="4" fill={accentTint} />
            <rect x="54" y="60" width="140" height="8" rx="2" fill="#cbd5e1" />
            <rect x="54" y="76" width="180" height="8" rx="2" fill="#e2e8f0" />
            {/* Bottom mini dock */}
            <rect x="122" y="144" width="116" height="14" rx="4" fill="#1e293b" />
            <rect x="132" y="147" width="14" height="8" rx="2" fill="#94a3b8" />
            <rect x="154" y="147" width="14" height="8" rx="2" fill="#38bdf8" />
            <rect x="176" y="147" width="14" height="8" rx="2" fill="#94a3b8" />
            <rect x="198" y="147" width="14" height="8" rx="2" fill="#94a3b8" />
            <rect x="220" y="147" width="10" height="8" rx="2" fill="#10b981" />
          </>
        )}

        {desktop.layoutStyle === 'tiling' && (
          <>
            {/* Tiling bar */}
            <rect x="0" y="0" width="360" height="16" fill="#0f172a" />
            <rect x="8" y="3" width="16" height="10" fill={accentStroke} />
            <rect x="28" y="3" width="16" height="10" fill="#334155" />
            <rect x="48" y="3" width="16" height="10" fill="#334155" />
            {/* Master + stack tiled panes */}
            <rect x="8" y="24" width="174" height="132" rx="2" fill="#ffffff" stroke={accentStroke} strokeWidth="1.8" />
            <rect x="20" y="36" width="90" height="8" rx="2" fill={accentTint} />
            <rect x="20" y="52" width="130" height="7" rx="2" fill="#e2e8f0" />
            <rect x="190" y="24" width="162" height="62" rx="2" fill="#ffffff" stroke="#94a3b8" strokeWidth="1.2" />
            <rect x="202" y="36" width="84" height="7" rx="2" fill="#e2e8f0" />
            <rect x="190" y="94" width="162" height="62" rx="2" fill="#ffffff" stroke="#94a3b8" strokeWidth="1.2" />
            <rect x="202" y="106" width="96" height="7" rx="2" fill="#e2e8f0" />
          </>
        )}
      </svg>
    </div>
  );
}
