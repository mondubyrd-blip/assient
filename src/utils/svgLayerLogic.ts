export interface SvgLayerSummary {
  domIndex: number;
  id: string;
  label: string;
  visible: boolean;
  textCount: number;
  primaryFill: string;
}

export interface SvgTextEntry {
  domIndex: number;
  layerId: string;
  content: string;
}

export function reorderArrayItem<T>(items: T[], fromIndex: number, toIndex: number): T[] {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= items.length ||
    toIndex >= items.length ||
    fromIndex === toIndex
  ) {
    return items.slice();
  }
  const next = items.slice();
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

export function normalizeHexColor(value: string, fallback = '#0284c7'): string {
  const trimmed = value.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) {
    return trimmed.toLowerCase();
  }
  if (/^#[0-9a-fA-F]{3}$/.test(trimmed)) {
    const r = trimmed[1];
    const g = trimmed[2];
    const b = trimmed[3];
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
  }
  return fallback.toLowerCase();
}

export function humanizeLayerId(rawId: string, fallbackIndex: number): string {
  const cleaned = rawId
    .replace(/^layer[-_]?/i, '')
    .replace(/[-_]+/g, ' ')
    .trim();
  if (!cleaned) {
    return `Layer ${fallbackIndex + 1}`;
  }
  return cleaned
    .split(/\s+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

export function buildSafeSvgFilename(title: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `${slug || 'linux-desktop-layers'}.svg`;
}

export function isValidSvgDocumentMarkup(markup: string): boolean {
  const trimmed = markup.trim();
  return trimmed.includes('<svg') && trimmed.includes('</svg>');
}
