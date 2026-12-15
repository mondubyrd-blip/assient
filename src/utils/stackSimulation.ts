import {
  DesktopEnvironmentId,
  DESKTOP_ENVIRONMENTS,
  DiagnosticCommandId,
  DisplayProtocol,
  DISTRO_MATRIX,
  DistroStackEntry,
  LayerId,
} from '../data/linuxStackData';

export type SignalScenario = 'input-to-ui' | 'legacy-xwayland' | 'screen-portal';

export interface SignalStep {
  stepIndex: number;
  layerId: LayerId;
  actor: string;
  action: string;
  detail: string;
}

export function getDesktopEnvironment(id: DesktopEnvironmentId) {
  return DESKTOP_ENVIRONMENTS.find((de) => de.id === id) ?? DESKTOP_ENVIRONMENTS[0];
}

export function resolveEffectiveProtocol(
  desktopId: DesktopEnvironmentId,
  requestedProtocol: DisplayProtocol
): {
  protocol: DisplayProtocol;
  usedFallback: boolean;
  reason: string;
} {
  const de = getDesktopEnvironment(desktopId);
  if (requestedProtocol === 'wayland' && !de.supportsWayland) {
    return {
      protocol: 'x11',
      usedFallback: true,
      reason: `${de.name} (${de.windowSystem}) runs on X11 today; Wayland is not yet its production session.`,
    };
  }
  if (requestedProtocol === 'x11' && !de.supportsX11) {
    return {
      protocol: 'wayland',
      usedFallback: true,
      reason: `${de.name} is a native Wayland compositor and does not run as an X11 window manager.`,
    };
  }
  return {
    protocol: requestedProtocol,
    usedFallback: false,
    reason:
      requestedProtocol === 'wayland'
        ? `${de.name} coordinates surfaces directly through ${de.windowSystem} using the Wayland protocol.`
        : `${de.name} manages windows through ${de.windowSystem} atop a separate X11 / Xorg server.`,
  };
}

export function buildSignalFlowSteps(
  desktopId: DesktopEnvironmentId,
  requestedProtocol: DisplayProtocol,
  scenario: SignalScenario
): SignalStep[] {
  const de = getDesktopEnvironment(desktopId);
  const { protocol } = resolveEffectiveProtocol(desktopId, requestedProtocol);

  if (scenario === 'legacy-xwayland') {
    if (protocol === 'wayland') {
      return [
        {
          stepIndex: 0,
          layerId: 'desktop-env',
          actor: 'Legacy X11 App',
          action: 'Issues X11 drawing and window calls',
          detail: `An older X11-only client runs inside your ${de.name} Wayland session without needing a full Xorg switch.`,
        },
        {
          stepIndex: 1,
          layerId: 'display-server',
          actor: 'XWayland Bridge',
          action: 'Translates X11 protocol to Wayland surfaces',
          detail: `XWayland acts as a rootless X server inside ${de.windowSystem}, converting X11 pixmaps into Wayland buffers.`,
        },
        {
          stepIndex: 2,
          layerId: 'graphics-stack',
          actor: 'Mesa + DRM',
          action: 'Shares DMA-BUF framebuffers with GPU',
          detail: 'Mesa renders the translated window buffer via DRM so the compositor can blend it cleanly.',
        },
        {
          stepIndex: 3,
          layerId: 'linux-kernel',
          actor: 'KMS Scanout',
          action: 'Flips final composite frame to display',
          detail: 'Kernel Mode Setting outputs the unified Wayland + XWayland desktop frame to your monitor.',
        },
      ];
    }

    return [
      {
        stepIndex: 0,
        layerId: 'desktop-env',
        actor: 'Legacy X11 App',
        action: 'Connects directly to :0 Xorg socket',
        detail: `Inside an X11 session, the legacy client communicates directly with the Xorg server.`,
      },
      {
        stepIndex: 1,
        layerId: 'display-server',
        actor: `Xorg + ${de.windowSystem}`,
        action: 'Reparents window decorations and routes events',
        detail: `${de.windowSystem} applies titlebars and focus rules while Xorg manages screen geometry.`,
      },
      {
        stepIndex: 2,
        layerId: 'graphics-stack',
        actor: 'Mesa + DRI3',
        action: 'Uploads window textures to GPU',
        detail: 'Mesa renders client surfaces into GPU buffers managed by DRM.',
      },
      {
        stepIndex: 3,
        layerId: 'linux-kernel',
        actor: 'KMS Display Engine',
        action: 'Presents frame buffer to physical output',
        detail: 'The Linux kernel scans out the X11 desktop frame to the connected display.',
      },
    ];
  }

  if (scenario === 'screen-portal') {
    return [
      {
        stepIndex: 0,
        layerId: 'desktop-env',
        actor: `${de.toolkit} Application`,
        action: 'Requests screen share via Desktop Portal',
        detail:
          protocol === 'wayland'
            ? 'Under Wayland, applications cannot read arbitrary windows directly and must ask xdg-desktop-portal.'
            : 'Portal-aware apps request screen capture consistently through xdg-desktop-portal permissions.',
      },
      {
        stepIndex: 1,
        layerId: 'display-server',
        actor: `${de.windowSystem} + PipeWire`,
        action: 'Prompts user and opens PipeWire stream',
        detail: `The user selects a window or monitor; ${de.windowSystem} streams only that approved surface over PipeWire.`,
      },
      {
        stepIndex: 2,
        layerId: 'graphics-stack',
        actor: 'DRM / DMA-BUF',
        action: 'Exports zero-copy video frame handle',
        detail: 'Graphics memory handles pass frames efficiently without copying raw pixels through CPU memory.',
      },
      {
        stepIndex: 3,
        layerId: 'linux-kernel',
        actor: 'Kernel Memory & Scheduler',
        action: 'Synchronizes GPU fences and stream buffers',
        detail: 'Kernel synchronization primitives keep capture frames in sync with hardware refresh cycles.',
      },
    ];
  }

  // Default: input-to-ui
  return [
    {
      stepIndex: 0,
      layerId: 'linux-kernel',
      actor: 'Linux Kernel (evdev)',
      action: 'Captures raw keyboard / pointer interrupt',
      detail: 'USB / HID hardware events arrive in kernel space and are exposed via /dev/input devices.',
    },
    {
      stepIndex: 1,
      layerId: 'display-server',
      actor: protocol === 'wayland' ? `${de.windowSystem} (Wayland)` : `Xorg Server + ${de.windowSystem}`,
      action:
        protocol === 'wayland'
          ? 'Routes event strictly to focused surface'
          : 'Dispatches X11 event across server & WM',
      detail:
        protocol === 'wayland'
          ? `Because ${de.windowSystem} is both compositor and display server, input goes directly to the active app.`
          : `Xorg receives input via libinput, coordinates focus with ${de.windowSystem}, and forwards events to the window.`,
    },
    {
      stepIndex: 2,
      layerId: 'desktop-env',
      actor: `${de.name} (${de.toolkit})`,
      action: 'Updates widget state and redraws window buffer',
      detail: `The ${de.toolkit} UI toolkit handles the interaction, updates components, and commits a new frame buffer.`,
    },
    {
      stepIndex: 3,
      layerId: 'graphics-stack',
      actor: 'Mesa · DRM · KMS',
      action: 'Composites surface and sets display scanout',
      detail: 'Mesa accelerates GPU drawing while DRM/KMS schedules the atomic page flip on the monitor.',
    },
  ];
}

export function filterDistributions(
  entries: DistroStackEntry[],
  protocolFilter: 'all' | 'wayland' | 'x11' | 'configurable',
  query: string
): DistroStackEntry[] {
  const normalizedQuery = query.trim().toLowerCase();
  return entries.filter((entry) => {
    if (protocolFilter !== 'all' && entry.protocolCategory !== protocolFilter) {
      return false;
    }
    if (!normalizedQuery) return true;
    return (
      entry.distribution.toLowerCase().includes(normalizedQuery) ||
      entry.commonDesktop.toLowerCase().includes(normalizedQuery) ||
      entry.displaySystem.toLowerCase().includes(normalizedQuery) ||
      entry.family.toLowerCase().includes(normalizedQuery)
    );
  });
}

export function buildDiagnosticOutputs(
  distro: DistroStackEntry,
  overrideProtocol?: DisplayProtocol
): Record<DiagnosticCommandId, string> {
  const de = getDesktopEnvironment(distro.desktopId);
  const effectiveProtocol =
    overrideProtocol ?? (distro.protocolCategory === 'x11' ? 'x11' : 'wayland');
  const dmUnit =
    distro.displayManager === 'GDM'
      ? 'gdm.service'
      : distro.displayManager === 'SDDM'
      ? 'sddm.service'
      : 'lightdm.service';

  const desktopEnvVar =
    distro.desktopId === 'kde'
      ? 'KDE'
      : distro.desktopId === 'gnome'
      ? 'GNOME'
      : distro.desktopId === 'xfce'
      ? 'XFCE'
      : distro.desktopId === 'cinnamon'
      ? 'X-Cinnamon'
      : distro.desktopId === 'lxqt'
      ? 'LXQt'
      : distro.desktopId === 'sway'
      ? 'sway'
      : 'i3';

  return {
    'os-release': [
      `NAME="${distro.distribution}"`,
      `ID=${distro.osReleaseId}`,
      `PRETTY_NAME="${distro.osPrettyName}"`,
    ].join('\n'),
    'current-desktop': desktopEnvVar,
    'session-type': effectiveProtocol,
    'display-manager': [
      `● ${dmUnit} - ${distro.displayManager} Display Manager`,
      `     Loaded: loaded (/usr/lib/systemd/system/${dmUnit}; enabled)`,
      `     Active: active (running) — launching ${de.name} (${effectiveProtocol})`,
    ].join('\n'),
    'graphics-hardware': distro.gpuSample,
    kernel: distro.kernelVersion,
  };
}

export function getDefaultDistro(): DistroStackEntry {
  return DISTRO_MATRIX[0];
}
