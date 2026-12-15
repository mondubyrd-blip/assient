import DOMPurify from 'dompurify';
import {
  humanizeLayerId,
  normalizeHexColor,
  SvgLayerSummary,
  SvgTextEntry,
} from './svgLayerLogic';

export function sanitizeSvgForMount(rawSvg: string): string {
  const sanitized = DOMPurify.sanitize(rawSvg, {
    USE_PROFILES: { svg: true },
    ADD_TAGS: ['g', 'text', 'tspan', 'rect', 'circle', 'path', 'line', 'polyline', 'polygon', 'defs', 'marker', 'linearGradient', 'stop'],
    ADD_ATTR: ['viewBox', 'xmlns', 'id', 'data-layer-name', 'fill', 'stroke', 'stroke-width', 'stroke-dasharray', 'rx', 'ry', 'x', 'y', 'dx', 'dy', 'width', 'height', 'cx', 'cy', 'r', 'd', 'x1', 'y1', 'x2', 'y2', 'font-family', 'font-size', 'font-weight', 'text-anchor', 'opacity', 'display', 'transform', 'marker-end', 'orient', 'refX', 'refY', 'markerWidth', 'markerHeight'],
  });
  return sanitized;
}

function parseSvgDom(svgMarkup: string): { doc: Document; svgEl: SVGSVGElement } | null {
  if (typeof DOMParser === 'undefined') return null;
  const sanitized = sanitizeSvgForMount(svgMarkup);
  const parser = new DOMParser();
  const doc = parser.parseFromString(sanitized, 'image/svg+xml');
  const svgEl = doc.querySelector('svg');
  if (!svgEl) return null;
  return { doc, svgEl };
}

function serializeSvgDom(svgEl: SVGSVGElement): string {
  const serializer = new XMLSerializer();
  return sanitizeSvgForMount(serializer.serializeToString(svgEl));
}

function getDirectGroupLayers(svgEl: SVGSVGElement): SVGGElement[] {
  const groups: SVGGElement[] = [];
  for (const child of Array.from(svgEl.children)) {
    if (child.tagName.toLowerCase() === 'g') {
      groups.push(child as SVGGElement);
    }
  }
  return groups;
}

export function inspectSanitizedSvg(svgMarkup: string): {
  sanitizedSvg: string;
  layers: SvgLayerSummary[];
  texts: SvgTextEntry[];
} {
  const parsed = parseSvgDom(svgMarkup);
  if (!parsed) {
    return { sanitizedSvg: '', layers: [], texts: [] };
  }
  const { svgEl } = parsed;
  const groups = getDirectGroupLayers(svgEl);

  const layers: SvgLayerSummary[] = groups.map((group, index) => {
    const rawId = group.getAttribute('id') || `layer-${index + 1}`;
    const explicitLabel = group.getAttribute('data-layer-name');
    const label = explicitLabel ? explicitLabel : humanizeLayerId(rawId, index);
    const displayAttr = group.getAttribute('display');
    const styleAttr = group.getAttribute('style') || '';
    const visible = displayAttr !== 'none' && !styleAttr.includes('display: none');
    const textCount = group.querySelectorAll('text').length;

    const firstShape = group.querySelector('rect, path, circle, polygon');
    const rawFill =
      firstShape?.getAttribute('stroke') ||
      firstShape?.getAttribute('fill') ||
      group.getAttribute('fill') ||
      '#0284c7';
    const primaryFill = normalizeHexColor(rawFill, '#0284c7');

    return {
      domIndex: index,
      id: rawId,
      label,
      visible,
      textCount,
      primaryFill,
    };
  });

  const allTextNodes = Array.from(svgEl.querySelectorAll('text'));
  const texts: SvgTextEntry[] = allTextNodes.map((textEl, idx) => {
    const parentGroup = textEl.closest('svg > g');
    const layerId = parentGroup?.getAttribute('id') || 'root';
    return {
      domIndex: idx,
      layerId,
      content: (textEl.textContent ?? '').trim(),
    };
  });

  return {
    sanitizedSvg: serializeSvgDom(svgEl),
    layers,
    texts,
  };
}

export function toggleSvgGroupVisibility(svgMarkup: string, layerIndex: number): string {
  const parsed = parseSvgDom(svgMarkup);
  if (!parsed) return svgMarkup;
  const groups = getDirectGroupLayers(parsed.svgEl);
  const target = groups[layerIndex];
  if (!target) return svgMarkup;

  const isHidden = target.getAttribute('display') === 'none';
  if (isHidden) {
    target.removeAttribute('display');
  } else {
    target.setAttribute('display', 'none');
  }
  return serializeSvgDom(parsed.svgEl);
}

export function moveSvgGroupLayer(
  svgMarkup: string,
  fromIndex: number,
  direction: 'up' | 'down'
): string {
  const parsed = parseSvgDom(svgMarkup);
  if (!parsed) return svgMarkup;
  const groups = getDirectGroupLayers(parsed.svgEl);
  const toIndex = direction === 'up' ? fromIndex - 1 : fromIndex + 1;
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= groups.length ||
    toIndex >= groups.length
  ) {
    return svgMarkup;
  }

  const movingNode = groups[fromIndex];
  const anchorNode = groups[toIndex];

  if (direction === 'up') {
    parsed.svgEl.insertBefore(movingNode, anchorNode);
  } else {
    parsed.svgEl.insertBefore(movingNode, anchorNode.nextSibling);
  }

  return serializeSvgDom(parsed.svgEl);
}

export function updateSvgTextContent(
  svgMarkup: string,
  textIndex: number,
  nextContent: string
): string {
  const parsed = parseSvgDom(svgMarkup);
  if (!parsed) return svgMarkup;
  const allTextNodes = Array.from(parsed.svgEl.querySelectorAll('text'));
  const target = allTextNodes[textIndex];
  if (!target) return svgMarkup;

  target.textContent = nextContent;
  return serializeSvgDom(parsed.svgEl);
}

export function restyleSvgGroupColor(
  svgMarkup: string,
  layerIndex: number,
  nextHexColor: string,
  applyTarget: 'accent' | 'fill' = 'accent'
): string {
  const parsed = parseSvgDom(svgMarkup);
  if (!parsed) return svgMarkup;
  const groups = getDirectGroupLayers(parsed.svgEl);
  const target = groups[layerIndex];
  if (!target) return svgMarkup;

  const hex = normalizeHexColor(nextHexColor);
  const shapes = Array.from(
    target.querySelectorAll('rect, path, circle, polygon, line, polyline')
  );

  for (const shape of shapes) {
    const stroke = shape.getAttribute('stroke');
    const fill = shape.getAttribute('fill');
    if (applyTarget === 'accent') {
      if (stroke && stroke !== 'none') {
        shape.setAttribute('stroke', hex);
      }
      if (fill && fill !== 'none' && fill !== '#ffffff' && fill !== '#f8fafc' && fill !== '#f1f5f9') {
        shape.setAttribute('fill', hex);
      }
    } else {
      if (fill && fill !== 'none') {
        shape.setAttribute('fill', hex);
      }
    }
  }

  return serializeSvgDom(parsed.svgEl);
}
