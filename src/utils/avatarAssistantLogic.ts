import { DesktopEnvironmentId, DiagnosticCommandId, DisplayProtocol } from '../data/linuxStackData';

export type AvatarMood = 'ready' | 'happy' | 'focused' | 'alert';

export type AssistantDesktopAction =
  | 'none'
  | 'switch_wayland'
  | 'switch_x11'
  | 'select_kde'
  | 'select_gnome'
  | 'select_xfce'
  | 'select_sway'
  | 'open_terminal'
  | 'open_stack_sim';

export type VoiceOption = 'Kore' | 'Puck' | 'Charon' | 'Fenrir' | 'Zephyr';

export type CameraPresetId = 'portrait' | 'full-body' | 'workstation';

export interface BoxBoundsInput {
  minX: number;
  minY: number;
  minZ: number;
  maxX: number;
  maxY: number;
  maxZ: number;
}

export interface NormalizedModelTransform {
  scale: number;
  offsetX: number;
  offsetY: number;
  offsetZ: number;
}

export const VOICE_OPTIONS: { id: VoiceOption; label: string; tone: string }[] = [
  { id: 'Kore', label: 'Kore', tone: 'Balanced & Clear' },
  { id: 'Zephyr', label: 'Zephyr', tone: 'Warm & Conversational' },
  { id: 'Puck', label: 'Puck', tone: 'Bright & Energetic' },
  { id: 'Charon', label: 'Charon', tone: 'Calm & Measured' },
  { id: 'Fenrir', label: 'Fenrir', tone: 'Deep & Steady' },
];

export function validateAvatarModelFile(fileName: string, byteLength: number): {
  valid: boolean;
  error?: string;
} {
  const lower = fileName.trim().toLowerCase();
  if (!lower.endsWith('.glb') && !lower.endsWith('.gltf')) {
    return {
      valid: false,
      error: 'Unsupported 3D file format. Upload a binary .glb or self-contained .gltf character model.',
    };
  }
  if (byteLength <= 0) {
    return {
      valid: false,
      error: 'The selected 3D model file is empty.',
    };
  }
  const maxBytes = 50 * 1024 * 1024;
  if (byteLength > maxBytes) {
    return {
      valid: false,
      error: '3D character model exceeds the 50 MB browser memory limit.',
    };
  }
  return { valid: true };
}

export function computeAvatarNormalization(
  bounds: BoxBoundsInput,
  targetHeight = 1.85
): NormalizedModelTransform {
  const width = Math.max(0.001, bounds.maxX - bounds.minX);
  const height = Math.max(0.001, bounds.maxY - bounds.minY);
  const depth = Math.max(0.001, bounds.maxZ - bounds.minZ);

  const referenceDim = Math.max(height, width * 0.7, depth * 0.7);
  const scale = targetHeight / referenceDim;

  const centerX = (bounds.minX + bounds.maxX) / 2;
  const centerZ = (bounds.minZ + bounds.maxZ) / 2;

  return {
    scale,
    offsetX: -centerX * scale,
    offsetY: -bounds.minY * scale,
    offsetZ: -centerZ * scale,
  };
}

export function resolveDesktopActionEffect(action: AssistantDesktopAction): {
  nextProtocol?: DisplayProtocol;
  nextDesktopId?: DesktopEnvironmentId;
  openTerminal?: boolean;
  navigateToSimulator?: boolean;
  summary: string | null;
} {
  switch (action) {
    case 'switch_wayland':
      return { nextProtocol: 'wayland', summary: 'Switched display protocol to Wayland' };
    case 'switch_x11':
      return { nextProtocol: 'x11', summary: 'Switched display protocol to X11 / Xorg' };
    case 'select_kde':
      return { nextDesktopId: 'kde', summary: 'Activated KDE Plasma (KWin)' };
    case 'select_gnome':
      return { nextDesktopId: 'gnome', summary: 'Activated GNOME (Mutter)' };
    case 'select_xfce':
      return { nextDesktopId: 'xfce', summary: 'Activated Xfce (Xfwm4)' };
    case 'select_sway':
      return { nextDesktopId: 'sway', summary: 'Activated Sway (Wayland tiling compositor)' };
    case 'open_terminal':
      return { openTerminal: true, summary: 'Opened system shell drawer' };
    case 'open_stack_sim':
      return { navigateToSimulator: true, summary: 'Opened Stack Simulator' };
    default:
      return { summary: null };
  }
}

export function runQuickOsCommand(
  commandId: DiagnosticCommandId,
  desktopName: string,
  windowSystem: string,
  protocol: DisplayProtocol,
  avatarName: string
): string {
  switch (commandId) {
    case 'os-release':
      return `NAME="AvatarOS Linux"\nID=avataros\nPRETTY_NAME="AvatarOS Linux 26 (3D Compositor Edition)"\nACTIVE_AVATAR="${avatarName}"`;
    case 'current-desktop':
      return desktopName;
    case 'session-type':
      return protocol;
    case 'display-manager':
      return `● avatar-greeter.service - Wayland/X11 Avatar Session\n   Active: active (running) — ${desktopName} / ${windowSystem}`;
    case 'graphics-hardware':
      return '00:02.0 VGA compatible controller: WebGL2 / Mesa Virtualized GPU';
    case 'kernel':
      return '6.12.7-avataros-1-generic';
  }
}
