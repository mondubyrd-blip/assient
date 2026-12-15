export type LayerId = 'desktop-env' | 'display-server' | 'graphics-stack' | 'linux-kernel';

export type DisplayProtocol = 'wayland' | 'x11';

export type DesktopEnvironmentId =
  | 'kde'
  | 'gnome'
  | 'xfce'
  | 'cinnamon'
  | 'lxqt'
  | 'sway'
  | 'i3';

export interface StackLayerInfo {
  id: LayerId;
  order: number;
  title: string;
  tierLabel: string;
  components: string[];
  summary: string;
  responsibilities: string[];
  signalRoleWayland: string;
  signalRoleX11: string;
}

export interface DesktopEnvironmentInfo {
  id: DesktopEnvironmentId;
  name: string;
  kind: 'Desktop Environment' | 'Tiling Compositor' | 'Tiling Window Manager';
  windowSystem: string;
  toolkit: 'Qt' | 'GTK' | 'wlroots / GTK' | 'Xlib / XCB';
  displayManager: 'SDDM' | 'GDM' | 'LightDM';
  waylandSupport: string;
  preferredProtocol: DisplayProtocol;
  supportsX11: boolean;
  supportsWayland: boolean;
  footprint: 'Lightweight' | 'Balanced' | 'Full-Featured';
  summary: string;
  highlights: string[];
  layoutStyle: 'plasma' | 'gnome' | 'xfce' | 'cinnamon' | 'lxqt' | 'tiling';
}

export interface DistroStackEntry {
  id: string;
  distribution: string;
  family: 'Fedora' | 'Debian / Ubuntu' | 'Arch' | 'openSUSE';
  commonDesktop: string;
  desktopId: DesktopEnvironmentId;
  displaySystem: string;
  protocolCategory: 'wayland' | 'x11' | 'configurable';
  displayManager: 'GDM' | 'SDDM' | 'LightDM';
  toolkit: 'GTK' | 'Qt' | 'Lightweight X11';
  kernelVersion: string;
  osReleaseId: string;
  osPrettyName: string;
  gpuSample: string;
  notes: string;
}

export interface ComponentGlossaryRow {
  component: string;
  responsibility: string;
  layer: string;
}

export interface SubsystemItem {
  name: string;
  category: 'Display Manager' | 'Toolkit' | 'Desktop Portal & Media';
  association: string;
  role: string;
}

export const STACK_LAYERS: StackLayerInfo[] = [
  {
    id: 'desktop-env',
    order: 1,
    title: 'Desktop Environment',
    tierLabel: 'User Interface',
    components: ['KDE Plasma', 'GNOME', 'Xfce', 'Cinnamon', 'LXQt'],
    summary:
      'Provides panels, menus, system settings, notifications, lock screens, and session management that turn raw windows into a cohesive workspace.',
    responsibilities: [
      'Panels, application launchers, and system trays',
      'Window and session management orchestration',
      'Notifications, theming, and accessibility settings',
    ],
    signalRoleWayland:
      'Applications built with GTK or Qt paint client buffers and request sandboxed capabilities (screenshots, file pickers) through Desktop Portals.',
    signalRoleX11:
      'Applications and desktop shells exchange window properties, geometry requests, and root-window events through the X server.',
  },
  {
    id: 'display-server',
    order: 2,
    title: 'Display Server / Compositor',
    tierLabel: 'Window & Input Coordination',
    components: ['Wayland Compositor', 'X11 / Xorg', 'XWayland'],
    summary:
      'Coordinates windows, routes keyboard and pointer input, composites application buffers, and handles graphics communication.',
    responsibilities: [
      'Displays and composites application window surfaces',
      'Routes keyboard, mouse, and touchscreen input events',
      'Isolates clients (Wayland) or mediates X protocol calls (X11)',
    ],
    signalRoleWayland:
      'A Wayland compositor (such as Mutter, KWin, or Sway) acts directly as the display server, combining window management and compositing in one process.',
    signalRoleX11:
      'Applications speak to a separate Xorg server, which relays damage and geometry to a separate window manager and compositor.',
  },
  {
    id: 'graphics-stack',
    order: 3,
    title: 'Graphics Stack',
    tierLabel: 'Rendering & Display Modes',
    components: ['Mesa (OpenGL / Vulkan)', 'DRM', 'KMS'],
    summary:
      'Bridges user-space 3D rendering libraries with kernel-level GPU memory allocation and physical display mode setting.',
    responsibilities: [
      'Mesa provides open-source OpenGL and Vulkan drivers',
      'DRM (Direct Rendering Manager) arbitrates GPU command submission',
      'KMS (Kernel Mode Setting) configures resolution, refresh rate, and scanout',
    ],
    signalRoleWayland:
      'The compositor submits the final composited buffer directly to DRM/KMS for tear-free atomic page flips.',
    signalRoleX11:
      'Mesa renders client buffers and Xorg coordinates scanout or compositor redirection through DRM/KMS.',
  },
  {
    id: 'linux-kernel',
    order: 4,
    title: 'Linux Kernel',
    tierLabel: 'Hardware & Device Management',
    components: ['CPU', 'GPU', 'RAM', 'USB', 'Keyboard', 'Mouse', 'Storage'],
    summary:
      'Controls physical hardware, exposes evdev input streams, schedules GPU queues, and manages memory and storage.',
    responsibilities: [
      'Captures raw hardware interrupts via evdev / libinput',
      'Schedules CPU threads and GPU DMA buffers',
      'Drives physical monitors, storage, and USB peripherals',
    ],
    signalRoleWayland:
      'Kernel evdev delivers input interrupts directly to the Wayland compositor, which forwards events solely to the focused surface.',
    signalRoleX11:
      'Kernel evdev feeds Xorg, which broadcasts or routes input events according to X11 focus and passive grab rules.',
  },
];

export const COMPONENT_GLOSSARY: ComponentGlossaryRow[] = [
  {
    component: 'Desktop environment',
    responsibility: 'The overall desktop experience',
    layer: 'User Interface',
  },
  {
    component: 'Window manager',
    responsibility: 'Arranges and manages application windows',
    layer: 'User Interface / Compositor',
  },
  {
    component: 'Display server / compositor',
    responsibility: 'Coordinates windows, graphics and input',
    layer: 'Display Server',
  },
  {
    component: 'Wayland',
    responsibility: 'Modern display protocol',
    layer: 'Display Protocol',
  },
  {
    component: 'X11',
    responsibility: 'Older display-system protocol',
    layer: 'Display Protocol',
  },
  {
    component: 'Mesa',
    responsibility: 'Open-source graphics implementation',
    layer: 'Graphics Stack',
  },
  {
    component: 'DRM / KMS',
    responsibility: 'Kernel graphics and display management',
    layer: 'Graphics Stack / Kernel',
  },
  {
    component: 'Linux kernel',
    responsibility: 'Controls hardware and system resources',
    layer: 'Hardware Layer',
  },
];

export const DESKTOP_ENVIRONMENTS: DesktopEnvironmentInfo[] = [
  {
    id: 'kde',
    name: 'KDE Plasma',
    kind: 'Desktop Environment',
    windowSystem: 'KWin',
    toolkit: 'Qt',
    displayManager: 'SDDM',
    waylandSupport: 'Wayland and X11 support, depending on release',
    preferredProtocol: 'wayland',
    supportsX11: true,
    supportsWayland: true,
    footprint: 'Full-Featured',
    summary:
      'Highly customizable desktop with flexible panels, widgets, themes, desktop effects, and granular system settings.',
    highlights: ['KWin compositor & window manager', 'Qt application ecosystem', 'SDDM login manager'],
    layoutStyle: 'plasma',
  },
  {
    id: 'gnome',
    name: 'GNOME',
    kind: 'Desktop Environment',
    windowSystem: 'Mutter',
    toolkit: 'GTK',
    displayManager: 'GDM',
    waylandSupport: 'Strong native Wayland support',
    preferredProtocol: 'wayland',
    supportsX11: true,
    supportsWayland: true,
    footprint: 'Full-Featured',
    summary:
      'Integrated, distraction-free desktop centered around an activities overview, dynamic workspaces, and unified launcher.',
    highlights: ['Mutter Wayland compositor', 'GTK / Libadwaita applications', 'GDM login manager'],
    layoutStyle: 'gnome',
  },
  {
    id: 'xfce',
    name: 'Xfce',
    kind: 'Desktop Environment',
    windowSystem: 'Xfwm4',
    toolkit: 'GTK',
    displayManager: 'LightDM',
    waylandSupport: 'Primarily X11 today; Wayland development is ongoing',
    preferredProtocol: 'x11',
    supportsX11: true,
    supportsWayland: false,
    footprint: 'Lightweight',
    summary:
      'Lightweight, modular traditional desktop tailored for fast response on hardware with limited resources.',
    highlights: ['Xfwm4 window manager', 'Low memory footprint', 'Modular GTK panels'],
    layoutStyle: 'xfce',
  },
  {
    id: 'cinnamon',
    name: 'Cinnamon',
    kind: 'Desktop Environment',
    windowSystem: 'Muffin',
    toolkit: 'GTK',
    displayManager: 'LightDM',
    waylandSupport: 'X11 remains the established session; Wayland support is developing',
    preferredProtocol: 'x11',
    supportsX11: true,
    supportsWayland: false,
    footprint: 'Balanced',
    summary:
      'Traditional desktop layout featuring familiar application menus, bottom taskbar, and applet bar.',
    highlights: ['Muffin window manager', 'Classic taskbar workflow', 'Commonly ships with Linux Mint'],
    layoutStyle: 'cinnamon',
  },
  {
    id: 'lxqt',
    name: 'LXQt',
    kind: 'Desktop Environment',
    windowSystem: 'Configurable (Openbox / KWin)',
    toolkit: 'Qt',
    displayManager: 'SDDM',
    waylandSupport: 'Depends on selected window manager / compositor session',
    preferredProtocol: 'x11',
    supportsX11: true,
    supportsWayland: true,
    footprint: 'Lightweight',
    summary:
      'Lightweight Qt-based desktop environment built for efficiency on older or resource-constrained machines.',
    highlights: ['Window manager agnostic', 'Minimal Qt resource usage', 'Modular panel & runner'],
    layoutStyle: 'lxqt',
  },
  {
    id: 'sway',
    name: 'Sway',
    kind: 'Tiling Compositor',
    windowSystem: 'Sway (wlroots)',
    toolkit: 'wlroots / GTK',
    displayManager: 'LightDM',
    waylandSupport: 'Native Wayland compositor (drop-in i3 compatible)',
    preferredProtocol: 'wayland',
    supportsX11: false,
    supportsWayland: true,
    footprint: 'Lightweight',
    summary:
      'Keyboard-driven tiling Wayland compositor compatible with i3 configuration syntax, running without an X server.',
    highlights: ['Native Wayland compositor', 'Keyboard tiling workflow', 'Supports XWayland for legacy apps'],
    layoutStyle: 'tiling',
  },
  {
    id: 'i3',
    name: 'i3',
    kind: 'Tiling Window Manager',
    windowSystem: 'i3wm',
    toolkit: 'Xlib / XCB',
    displayManager: 'LightDM',
    waylandSupport: 'X11-only window manager (use Sway for Wayland)',
    preferredProtocol: 'x11',
    supportsX11: true,
    supportsWayland: false,
    footprint: 'Lightweight',
    summary:
      'Standalone tiling window manager built strictly on X11, managing window trees via Xorg.',
    highlights: ['Standalone X11 window manager', 'Tree-based tiling layout', 'Minimal memory overhead'],
    layoutStyle: 'tiling',
  },
];

export const PROTOCOL_COMPARISON = {
  wayland: {
    name: 'Wayland',
    subtitle: 'Modern Display Protocol',
    summary:
      'Applications communicate directly with the compositor, which manages windows, coordinates input, and handles rendering in one secure layer.',
    points: [
      'Better application isolation (apps cannot spy on other windows)',
      'Modern graphics handling with atomic DRM/KMS page flips',
      'Designed around compositors (no separate X server hop)',
      'Native touchscreen and mixed-DPI scaling support',
    ],
  },
  x11: {
    name: 'X11 / Xorg',
    subtitle: 'Legacy Display-System Architecture',
    summary:
      'Applications communicate with a separate Xorg server, which relays geometry, input, and buffers to an external window manager and compositor.',
    points: [
      'Mature compatibility across decades of Unix software',
      'Broad support for older utilities and window automation tools',
      'Network-transparent client-server protocol design',
      'Long-established tooling (xrandr, xinput, xprop)',
    ],
  },
  xwaylandNote:
    'XWayland acts as a compatibility X11 server running inside a Wayland session, allowing legacy X11 applications to run seamlessly without forcing a full-system Xorg session.',
};

export const SUBSYSTEM_ITEMS: SubsystemItem[] = [
  {
    name: 'GDM',
    category: 'Display Manager',
    association: 'GNOME',
    role: 'Graphical login screen that authenticates the user and launches the selected Wayland or X11 session.',
  },
  {
    name: 'SDDM',
    category: 'Display Manager',
    association: 'KDE Plasma & LXQt',
    role: 'QML-based graphical login manager handling authentication and Wayland/X11 session startup.',
  },
  {
    name: 'LightDM',
    category: 'Display Manager',
    association: 'Xfce, Cinnamon, MATE',
    role: 'Lightweight cross-desktop display manager supporting modular greeters and session switching.',
  },
  {
    name: 'GTK',
    category: 'Toolkit',
    association: 'GNOME, Xfce, Cinnamon',
    role: 'Software framework for constructing widgets, buttons, dialogs, and accessibility trees inside applications.',
  },
  {
    name: 'Qt',
    category: 'Toolkit',
    association: 'KDE Plasma, LXQt',
    role: 'Cross-platform C++ UI toolkit powering KDE applications and QML shells across Wayland and X11.',
  },
  {
    name: 'EFL',
    category: 'Toolkit',
    association: 'Enlightenment applications',
    role: 'Enlightenment Foundation Libraries toolkit providing fast canvas rendering and UI primitives.',
  },
  {
    name: 'xdg-desktop-portal',
    category: 'Desktop Portal & Media',
    association: 'Wayland & Sandboxed Apps',
    role: 'Standardized D-Bus interface for requesting file selection, screenshots, camera access, notifications, and permissions.',
  },
  {
    name: 'PipeWire',
    category: 'Desktop Portal & Media',
    association: 'Screen Capture & Multimedia',
    role: 'Low-latency multimedia graph coordinating secure screen sharing and camera streams between compositors and apps.',
  },
];

export const DISTRO_MATRIX: DistroStackEntry[] = [
  {
    id: 'fedora-workstation',
    distribution: 'Fedora Workstation',
    family: 'Fedora',
    commonDesktop: 'GNOME',
    desktopId: 'gnome',
    displaySystem: 'Wayland',
    protocolCategory: 'wayland',
    displayManager: 'GDM',
    toolkit: 'GTK',
    kernelVersion: '6.12.6-200.fc41.x86_64',
    osReleaseId: 'fedora',
    osPrettyName: 'Fedora Linux 41 (Workstation Edition)',
    gpuSample: '00:02.0 VGA compatible controller: Intel Corporation Iris Xe Graphics (rev 04)',
    notes: 'Wayland-first desktop shipping pure Mutter and PipeWire screen sharing.',
  },
  {
    id: 'fedora-kde',
    distribution: 'Fedora KDE Spin',
    family: 'Fedora',
    commonDesktop: 'KDE Plasma',
    desktopId: 'kde',
    displaySystem: 'Wayland',
    protocolCategory: 'wayland',
    displayManager: 'SDDM',
    toolkit: 'Qt',
    kernelVersion: '6.12.6-200.fc41.x86_64',
    osReleaseId: 'fedora',
    osPrettyName: 'Fedora Linux 41 (KDE Plasma)',
    gpuSample: '03:00.0 VGA compatible controller: Advanced Micro Devices, Inc. [AMD/ATI] Radeon RX 7700 XT',
    notes: 'Runs Plasma 6 natively on Wayland with KWin and SDDM.',
  },
  {
    id: 'ubuntu-desktop',
    distribution: 'Ubuntu Desktop',
    family: 'Debian / Ubuntu',
    commonDesktop: 'GNOME',
    desktopId: 'gnome',
    displaySystem: 'Wayland by default',
    protocolCategory: 'wayland',
    displayManager: 'GDM',
    toolkit: 'GTK',
    kernelVersion: '6.11.0-13-generic',
    osReleaseId: 'ubuntu',
    osPrettyName: 'Ubuntu 24.10',
    gpuSample: '00:02.0 VGA compatible controller: Intel Corporation UHD Graphics 770',
    notes: 'Defaults to Wayland on compatible GPUs with Xorg selectable at GDM login.',
  },
  {
    id: 'kubuntu',
    distribution: 'Kubuntu',
    family: 'Debian / Ubuntu',
    commonDesktop: 'KDE Plasma',
    desktopId: 'kde',
    displaySystem: 'Wayland-capable',
    protocolCategory: 'wayland',
    displayManager: 'SDDM',
    toolkit: 'Qt',
    kernelVersion: '6.11.0-13-generic',
    osReleaseId: 'ubuntu',
    osPrettyName: 'Ubuntu 24.10 (Kubuntu)',
    gpuSample: '01:00.0 VGA compatible controller: NVIDIA Corporation AD104 [GeForce RTX 4070]',
    notes: 'Supports both KWin Wayland and X11 sessions from SDDM.',
  },
  {
    id: 'debian',
    distribution: 'Debian',
    family: 'Debian / Ubuntu',
    commonDesktop: 'GNOME',
    desktopId: 'gnome',
    displaySystem: 'Wayland by default in current releases',
    protocolCategory: 'wayland',
    displayManager: 'GDM',
    toolkit: 'GTK',
    kernelVersion: '6.1.0-28-amd64',
    osReleaseId: 'debian',
    osPrettyName: 'Debian GNU/Linux 12 (bookworm)',
    gpuSample: '00:02.0 VGA compatible controller: Intel Corporation HD Graphics 630',
    notes: 'Uses GNOME on Wayland by default while supporting KDE, Xfce, and LXQt tasks.',
  },
  {
    id: 'linux-mint',
    distribution: 'Linux Mint',
    family: 'Debian / Ubuntu',
    commonDesktop: 'Cinnamon',
    desktopId: 'cinnamon',
    displaySystem: 'X11',
    protocolCategory: 'x11',
    displayManager: 'LightDM',
    toolkit: 'GTK',
    kernelVersion: '6.8.0-51-generic',
    osReleaseId: 'linuxmint',
    osPrettyName: 'Linux Mint 22.1',
    gpuSample: '03:00.0 VGA compatible controller: Advanced Micro Devices, Inc. [AMD/ATI] Cezanne',
    notes: 'Established X11 Cinnamon session via Muffin; experimental Wayland preview available.',
  },
  {
    id: 'xubuntu',
    distribution: 'Xubuntu',
    family: 'Debian / Ubuntu',
    commonDesktop: 'Xfce',
    desktopId: 'xfce',
    displaySystem: 'X11',
    protocolCategory: 'x11',
    displayManager: 'LightDM',
    toolkit: 'GTK',
    kernelVersion: '6.8.0-51-generic',
    osReleaseId: 'ubuntu',
    osPrettyName: 'Ubuntu 24.04.1 LTS (Xubuntu)',
    gpuSample: '00:02.0 VGA compatible controller: Intel Corporation Atom/Celeron/Pentium Processor',
    notes: 'Lightweight Xfce + Xfwm4 stack tuned for older or resource-constrained PCs.',
  },
  {
    id: 'lubuntu',
    distribution: 'Lubuntu',
    family: 'Debian / Ubuntu',
    commonDesktop: 'LXQt',
    desktopId: 'lxqt',
    displaySystem: 'Depends on session',
    protocolCategory: 'configurable',
    displayManager: 'SDDM',
    toolkit: 'Qt',
    kernelVersion: '6.11.0-13-generic',
    osReleaseId: 'ubuntu',
    osPrettyName: 'Ubuntu 24.10 (Lubuntu)',
    gpuSample: '00:02.0 VGA compatible controller: Intel Corporation Core Processor Integrated Graphics',
    notes: 'Ships LXQt with configurable window manager/compositor backends.',
  },
  {
    id: 'antix',
    distribution: 'antiX',
    family: 'Debian / Ubuntu',
    commonDesktop: 'IceWM / Fluxbox',
    desktopId: 'i3',
    displaySystem: 'X11',
    protocolCategory: 'x11',
    displayManager: 'LightDM',
    toolkit: 'Lightweight X11',
    kernelVersion: '6.1.105-antix.1-amd64-smp',
    osReleaseId: 'debian',
    osPrettyName: 'antiX 23.2 (Arditi del Popolo)',
    gpuSample: '00:02.0 VGA compatible controller: Intel Corporation Mobile 4 Series Chipset',
    notes: 'Ultra-light X11 window manager stack without heavy desktop environment services.',
  },
  {
    id: 'kali-gnome',
    distribution: 'Kali GNOME',
    family: 'Debian / Ubuntu',
    commonDesktop: 'GNOME',
    desktopId: 'gnome',
    displaySystem: 'Wayland',
    protocolCategory: 'wayland',
    displayManager: 'GDM',
    toolkit: 'GTK',
    kernelVersion: '6.11.2-amd64',
    osReleaseId: 'kali',
    osPrettyName: 'Kali GNU/Linux Rolling',
    gpuSample: '00:02.0 VGA compatible controller: VMware SVGA II Adapter',
    notes: 'Rolling Debian derivative offering GNOME with Wayland session.',
  },
  {
    id: 'kali-xfce',
    distribution: 'Kali Xfce',
    family: 'Debian / Ubuntu',
    commonDesktop: 'Xfce',
    desktopId: 'xfce',
    displaySystem: 'X11',
    protocolCategory: 'x11',
    displayManager: 'LightDM',
    toolkit: 'GTK',
    kernelVersion: '6.11.2-amd64',
    osReleaseId: 'kali',
    osPrettyName: 'Kali GNU/Linux Rolling (Xfce)',
    gpuSample: '00:02.0 VGA compatible controller: Red Hat, Inc. Virtio 1.0 GPU',
    notes: 'Default Kali desktop pairing Xfce and Xfwm4 on X11.',
  },
  {
    id: 'arch-linux',
    distribution: 'Arch Linux',
    family: 'Arch',
    commonDesktop: 'User-selected',
    desktopId: 'sway',
    displaySystem: 'User-selected',
    protocolCategory: 'configurable',
    displayManager: 'SDDM',
    toolkit: 'Qt',
    kernelVersion: '6.12.7-arch1-1',
    osReleaseId: 'arch',
    osPrettyName: 'Arch Linux',
    gpuSample: '03:00.0 VGA compatible controller: Advanced Micro Devices, Inc. [AMD/ATI] Navi 31',
    notes: 'Minimal base installation where the user installs any DE, WM, compositor, and display manager.',
  },
  {
    id: 'opensuse',
    distribution: 'openSUSE',
    family: 'openSUSE',
    commonDesktop: 'GNOME / KDE',
    desktopId: 'kde',
    displaySystem: 'Wayland-capable',
    protocolCategory: 'wayland',
    displayManager: 'SDDM',
    toolkit: 'Qt',
    kernelVersion: '6.12.6-1-default',
    osReleaseId: 'opensuse-tumbleweed',
    osPrettyName: 'openSUSE Tumbleweed',
    gpuSample: '01:00.0 3D controller: NVIDIA Corporation GA106M [GeForce RTX 3060 Mobile]',
    notes: 'First-class GNOME and KDE Plasma support with Wayland and X11 session choices.',
  },
];

export const DIAGNOSTIC_COMMANDS = [
  {
    id: 'os-release',
    command: 'cat /etc/os-release',
    label: 'Identify Linux distribution',
  },
  {
    id: 'current-desktop',
    command: 'echo $XDG_CURRENT_DESKTOP',
    label: 'Identify desktop environment',
  },
  {
    id: 'session-type',
    command: 'echo $XDG_SESSION_TYPE',
    label: 'Identify display protocol',
  },
  {
    id: 'display-manager',
    command: 'systemctl status display-manager',
    label: 'Identify display manager',
  },
  {
    id: 'graphics-hardware',
    command: "lspci | grep -Ei 'VGA|3D|Display'",
    label: 'Identify graphics hardware',
  },
  {
    id: 'kernel',
    command: 'uname -r',
    label: 'Identify kernel',
  },
] as const;

export type DiagnosticCommandId = (typeof DIAGNOSTIC_COMMANDS)[number]['id'];
