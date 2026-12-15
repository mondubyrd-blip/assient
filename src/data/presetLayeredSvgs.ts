export interface LayeredSvgPreset {
  id: string;
  title: string;
  subtitle: string;
  svg: string;
}

export const PRESET_LAYERED_SVGS: LayeredSvgPreset[] = [
  {
    id: 'linux-stack-4-tier',
    title: 'Linux Graphical Stack (4 Layers)',
    subtitle: 'Desktop Environment, Display Server / Compositor, Graphics Stack, and Kernel hardware tiers.',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 880 520">
  <defs>
    <marker id="arrow-sky" markerWidth="10" markerHeight="10" refX="7" refY="3" orient="auto">
      <path d="M0,0 L0,6 L8,3 z" fill="#0284c7" />
    </marker>
  </defs>
  <g id="layer-canvas-grid" data-layer-name="Blueprint Grid">
    <rect x="0" y="0" width="880" height="520" rx="16" fill="#f8fafc" stroke="#e2e8f0" stroke-width="2" />
    <text x="40" y="42" font-family="Plus Jakarta Sans, sans-serif" font-size="18" font-weight="700" fill="#0f172a">Linux Desktop Graphical Architecture</text>
    <text x="40" y="64" font-family="IBM Plex Mono, monospace" font-size="12" fill="#475569">Hardware interrupts upward · Rendered surfaces downward</text>
  </g>
  <g id="layer-linux-kernel" data-layer-name="04 Linux Kernel">
    <rect x="60" y="402" width="760" height="84" rx="12" fill="#0f172a" stroke="#334155" stroke-width="2" />
    <text x="86" y="434" font-family="Bricolage Grotesque, sans-serif" font-size="17" font-weight="700" fill="#f8fafc">Linux Kernel (Hardware &amp; Device Management)</text>
    <text x="86" y="460" font-family="IBM Plex Mono, monospace" font-size="13" fill="#94a3b8">CPU · GPU · RAM · USB · Keyboard · Mouse · Storage · evdev</text>
  </g>
  <g id="layer-graphics-stack" data-layer-name="03 Graphics Stack">
    <rect x="60" y="294" width="760" height="84" rx="12" fill="#e0f2fe" stroke="#0284c7" stroke-width="2" />
    <text x="86" y="326" font-family="Bricolage Grotesque, sans-serif" font-size="17" font-weight="700" fill="#0c4a6e">Graphics Stack (Mesa · DRM · KMS)</text>
    <text x="86" y="352" font-family="IBM Plex Mono, monospace" font-size="13" fill="#0369a1">OpenGL / Vulkan user-space drivers · Kernel mode setting &amp; scanout</text>
  </g>
  <g id="layer-display-server" data-layer-name="02 Display Server / Compositor">
    <rect x="60" y="186" width="760" height="84" rx="12" fill="#ecfdf5" stroke="#059669" stroke-width="2" />
    <text x="86" y="218" font-family="Bricolage Grotesque, sans-serif" font-size="17" font-weight="700" fill="#064e3b">Display Server / Compositor (Wayland or X11)</text>
    <text x="86" y="244" font-family="IBM Plex Mono, monospace" font-size="13" fill="#047857">Displays windows · Handles input · Coordinates rendering (KWin, Mutter, Xorg)</text>
  </g>
  <g id="layer-desktop-environment" data-layer-name="01 Desktop Environment">
    <rect x="60" y="78" width="760" height="84" rx="12" fill="#ffffff" stroke="#475569" stroke-width="2" />
    <text x="86" y="110" font-family="Bricolage Grotesque, sans-serif" font-size="17" font-weight="700" fill="#0f172a">Desktop Environment (KDE Plasma · GNOME · Xfce · Cinnamon · LXQt)</text>
    <text x="86" y="136" font-family="IBM Plex Mono, monospace" font-size="13" fill="#334155">Panels · Menus · Settings · Notifications · Session &amp; Window Management</text>
  </g>
  <g id="layer-signal-arrows" data-layer-name="Signal Flow Vectors">
    <line x1="440" y1="162" x2="440" y2="184" stroke="#0284c7" stroke-width="2.5" marker-end="url(#arrow-sky)" />
    <line x1="440" y1="270" x2="440" y2="292" stroke="#0284c7" stroke-width="2.5" marker-end="url(#arrow-sky)" />
    <line x1="440" y1="378" x2="440" y2="400" stroke="#0284c7" stroke-width="2.5" marker-end="url(#arrow-sky)" />
  </g>
</svg>`,
  },
  {
    id: 'wayland-vs-x11-flow',
    title: 'Wayland vs X11 + XWayland',
    subtitle: 'Side-by-side comparison of direct compositor IPC vs separate Xorg server + XWayland bridge.',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 880 500">
  <g id="layer-background" data-layer-name="Diagram Canvas">
    <rect x="0" y="0" width="880" height="500" rx="16" fill="#f8fafc" stroke="#e2e8f0" stroke-width="2" />
    <text x="40" y="42" font-family="Bricolage Grotesque, sans-serif" font-size="18" font-weight="700" fill="#0f172a">Wayland Direct Compositor vs X11 Server Architecture</text>
  </g>
  <g id="layer-wayland-side" data-layer-name="Wayland Pipeline">
    <rect x="40" y="72" width="380" height="390" rx="14" fill="#ffffff" stroke="#0284c7" stroke-width="2" />
    <text x="64" y="106" font-family="Bricolage Grotesque, sans-serif" font-size="16" font-weight="700" fill="#0369a1">Wayland Session</text>
    <rect x="64" y="130" width="150" height="64" rx="8" fill="#e0f2fe" stroke="#0284c7" stroke-width="1.5" />
    <text x="82" y="166" font-family="Plus Jakarta Sans, sans-serif" font-size="13" font-weight="600" fill="#0c4a6e">Native Wayland App</text>
    <rect x="234" y="130" width="160" height="64" rx="8" fill="#fef3c7" stroke="#d97706" stroke-width="1.5" />
    <text x="254" y="166" font-family="Plus Jakarta Sans, sans-serif" font-size="13" font-weight="600" fill="#78350f">Legacy X11 Client</text>
    <rect x="234" y="218" width="160" height="54" rx="8" fill="#fffbeb" stroke="#d97706" stroke-width="1.5" />
    <text x="262" y="250" font-family="IBM Plex Mono, monospace" font-size="13" font-weight="600" fill="#92400e">XWayland Bridge</text>
    <rect x="64" y="298" width="330" height="72" rx="10" fill="#ecfdf5" stroke="#059669" stroke-width="2" />
    <text x="84" y="330" font-family="Bricolage Grotesque, sans-serif" font-size="15" font-weight="700" fill="#064e3b">Wayland Compositor (Mutter / KWin)</text>
    <text x="84" y="352" font-family="IBM Plex Mono, monospace" font-size="12" fill="#047857">Isolated surfaces · Direct input · Rendering</text>
    <rect x="64" y="392" width="330" height="48" rx="8" fill="#0f172a" stroke="#334155" stroke-width="1.5" />
    <text x="128" y="421" font-family="IBM Plex Mono, monospace" font-size="13" fill="#f8fafc">DRM / KMS / Kernel evdev</text>
  </g>
  <g id="layer-x11-side" data-layer-name="X11 Pipeline">
    <rect x="460" y="72" width="380" height="390" rx="14" fill="#ffffff" stroke="#d97706" stroke-width="2" />
    <text x="484" y="106" font-family="Bricolage Grotesque, sans-serif" font-size="16" font-weight="700" fill="#b45309">X11 / Xorg Session</text>
    <rect x="484" y="130" width="330" height="64" rx="8" fill="#fef3c7" stroke="#d97706" stroke-width="1.5" />
    <text x="546" y="166" font-family="Plus Jakarta Sans, sans-serif" font-size="13" font-weight="600" fill="#78350f">X11 Applications (GTK / Qt)</text>
    <rect x="484" y="218" width="330" height="58" rx="8" fill="#fffbeb" stroke="#d97706" stroke-width="2" />
    <text x="536" y="252" font-family="Bricolage Grotesque, sans-serif" font-size="15" font-weight="700" fill="#92400e">Separate Xorg Display Server</text>
    <rect x="484" y="298" width="330" height="72" rx="10" fill="#f1f5f9" stroke="#475569" stroke-width="1.5" />
    <text x="504" y="330" font-family="Bricolage Grotesque, sans-serif" font-size="15" font-weight="700" fill="#0f172a">Window Manager (Xfwm4 / Muffin)</text>
    <text x="504" y="352" font-family="IBM Plex Mono, monospace" font-size="12" fill="#475569">Decorations · Focus · Compositing extension</text>
    <rect x="484" y="392" width="330" height="48" rx="8" fill="#0f172a" stroke="#334155" stroke-width="1.5" />
    <text x="548" y="421" font-family="IBM Plex Mono, monospace" font-size="13" fill="#f8fafc">DRM / KMS / Kernel evdev</text>
  </g>
</svg>`,
  },
  {
    id: 'portals-and-pipewire',
    title: 'Desktop Portals & PipeWire',
    subtitle: 'How isolated applications request file selection, screenshots, camera, and screen sharing.',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 880 460">
  <g id="layer-backdrop" data-layer-name="Sandbox Frame">
    <rect x="0" y="0" width="880" height="460" rx="16" fill="#f8fafc" stroke="#e2e8f0" stroke-width="2" />
    <text x="40" y="42" font-family="Bricolage Grotesque, sans-serif" font-size="18" font-weight="700" fill="#0f172a">Desktop Portals &amp; PipeWire Permission Flow</text>
  </g>
  <g id="layer-sandboxed-app" data-layer-name="Application Layer">
    <rect x="52" y="90" width="230" height="290" rx="12" fill="#ffffff" stroke="#475569" stroke-width="2" />
    <text x="74" y="126" font-family="Bricolage Grotesque, sans-serif" font-size="16" font-weight="700" fill="#0f172a">Sandboxed App</text>
    <text x="74" y="154" font-family="IBM Plex Mono, monospace" font-size="12" fill="#475569">No direct window spying</text>
    <rect x="74" y="182" width="186" height="42" rx="8" fill="#f1f5f9" stroke="#cbd5e1" stroke-width="1" />
    <text x="90" y="208" font-family="Plus Jakarta Sans, sans-serif" font-size="13" fill="#0f172a">File Selection Request</text>
    <rect x="74" y="238" width="186" height="42" rx="8" fill="#f1f5f9" stroke="#cbd5e1" stroke-width="1" />
    <text x="90" y="264" font-family="Plus Jakarta Sans, sans-serif" font-size="13" fill="#0f172a">Screen Share / Capture</text>
    <rect x="74" y="294" width="186" height="42" rx="8" fill="#f1f5f9" stroke="#cbd5e1" stroke-width="1" />
    <text x="90" y="320" font-family="Plus Jakarta Sans, sans-serif" font-size="13" fill="#0f172a">Camera &amp; Notifications</text>
  </g>
  <g id="layer-portal-broker" data-layer-name="xdg-desktop-portal">
    <rect x="330" y="90" width="220" height="145" rx="12" fill="#e0f2fe" stroke="#0284c7" stroke-width="2" />
    <text x="352" y="128" font-family="Bricolage Grotesque, sans-serif" font-size="16" font-weight="700" fill="#0c4a6e">Desktop Portals</text>
    <text x="352" y="156" font-family="IBM Plex Mono, monospace" font-size="12" fill="#0369a1">xdg-desktop-portal</text>
    <text x="352" y="182" font-family="Plus Jakarta Sans, sans-serif" font-size="13" fill="#0c4a6e">Prompts user consent</text>
    <text x="352" y="204" font-family="Plus Jakarta Sans, sans-serif" font-size="13" fill="#0c4a6e">Grants scoped access</text>
  </g>
  <g id="layer-pipewire-bus" data-layer-name="PipeWire Multimedia">
    <rect x="330" y="255" width="220" height="125" rx="12" fill="#ecfdf5" stroke="#059669" stroke-width="2" />
    <text x="352" y="292" font-family="Bricolage Grotesque, sans-serif" font-size="16" font-weight="700" fill="#064e3b">PipeWire</text>
    <text x="352" y="320" font-family="Plus Jakarta Sans, sans-serif" font-size="13" fill="#047857">DMA-BUF video stream</text>
    <text x="352" y="344" font-family="Plus Jakarta Sans, sans-serif" font-size="13" fill="#047857">Camera &amp; audio routing</text>
  </g>
  <g id="layer-compositor-host" data-layer-name="Wayland Compositor">
    <rect x="598" y="90" width="230" height="290" rx="12" fill="#0f172a" stroke="#334155" stroke-width="2" />
    <text x="622" y="126" font-family="Bricolage Grotesque, sans-serif" font-size="16" font-weight="700" fill="#f8fafc">Compositor Host</text>
    <text x="622" y="154" font-family="IBM Plex Mono, monospace" font-size="12" fill="#94a3b8">Mutter · KWin · Sway</text>
    <text x="622" y="210" font-family="Plus Jakarta Sans, sans-serif" font-size="13" fill="#e2e8f0">Renders system dialogs</text>
    <text x="622" y="240" font-family="Plus Jakarta Sans, sans-serif" font-size="13" fill="#e2e8f0">Exports approved frame</text>
    <text x="622" y="270" font-family="Plus Jakarta Sans, sans-serif" font-size="13" fill="#e2e8f0">Enforces window isolation</text>
  </g>
</svg>`,
  },
];
