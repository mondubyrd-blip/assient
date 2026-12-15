import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Download,
  Eye,
  EyeOff,
  Layers,
  Loader2,
  Palette,
  RotateCcw,
  Sparkles,
  Type as TypeIcon,
} from 'lucide-react';
import { PRESET_LAYERED_SVGS } from '../data/presetLayeredSvgs';
import { buildSafeSvgFilename } from '../utils/svgLayerLogic';
import {
  inspectSanitizedSvg,
  moveSvgGroupLayer,
  restyleSvgGroupColor,
  sanitizeSvgForMount,
  toggleSvgGroupVisibility,
  updateSvgTextContent,
} from '../utils/svgSanitizer';

const PALETTE_SWATCHES = [
  { hex: '#0284c7', label: 'Azure' },
  { hex: '#059669', label: 'Emerald' },
  { hex: '#d97706', label: 'Amber' },
  { hex: '#475569', label: 'Slate' },
  { hex: '#0f172a', label: 'Ink' },
  { hex: '#7c3aed', label: 'Violet' },
];

export function EditableLayerStudio() {
  const [activePresetId, setActivePresetId] = useState<string>(PRESET_LAYERED_SVGS[0].id);
  const [diagramTitle, setDiagramTitle] = useState<string>(PRESET_LAYERED_SVGS[0].title);
  const [svgMarkup, setSvgMarkup] = useState<string>(() =>
    sanitizeSvgForMount(PRESET_LAYERED_SVGS[0].svg)
  );
  const [selectedLayerIndex, setSelectedLayerIndex] = useState<number>(0);

  // Nano Banana 3 generation form state
  const [prompt, setPrompt] = useState<string>('');
  const [aspectRatio, setAspectRatio] = useState<string>('16:9');
  const [thinkingLevel, setThinkingLevel] = useState<'MEDIUM' | 'HIGH'>('MEDIUM');
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [previewPngDataUrl, setPreviewPngDataUrl] = useState<string | null>(null);

  const inspected = useMemo(() => inspectSanitizedSvg(svgMarkup), [svgMarkup]);
  const layers = inspected.layers;
  const texts = inspected.texts;

  const safeSelectedLayerIndex =
    selectedLayerIndex < layers.length ? selectedLayerIndex : Math.max(0, layers.length - 1);
  const selectedLayer = layers[safeSelectedLayerIndex] ?? null;

  const handleSelectPreset = (presetId: string) => {
    const found = PRESET_LAYERED_SVGS.find((p) => p.id === presetId);
    if (!found) return;
    setActivePresetId(found.id);
    setDiagramTitle(found.title);
    setSvgMarkup(sanitizeSvgForMount(found.svg));
    setSelectedLayerIndex(0);
    setPreviewPngDataUrl(null);
    setGenerationError(null);
  };

  const handleResetActivePreset = () => {
    const found =
      PRESET_LAYERED_SVGS.find((p) => p.id === activePresetId) ?? PRESET_LAYERED_SVGS[0];
    setDiagramTitle(found.title);
    setSvgMarkup(sanitizeSvgForMount(found.svg));
    setSelectedLayerIndex(0);
    setPreviewPngDataUrl(null);
    setGenerationError(null);
  };

  const handleToggleLayer = (index: number) => {
    setSvgMarkup((prev) => toggleSvgGroupVisibility(prev, index));
  };

  const handleMoveLayer = (index: number, direction: 'up' | 'down') => {
    setSvgMarkup((prev) => moveSvgGroupLayer(prev, index, direction));
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex >= 0 && targetIndex < layers.length) {
      setSelectedLayerIndex(targetIndex);
    }
  };

  const handleUpdateText = (textIndex: number, nextValue: string) => {
    setSvgMarkup((prev) => updateSvgTextContent(prev, textIndex, nextValue));
  };

  const handleRestyleLayer = (hexColor: string) => {
    if (!selectedLayer) return;
    setSvgMarkup((prev) => restyleSvgGroupColor(prev, safeSelectedLayerIndex, hexColor, 'accent'));
  };

  const handleExportSvg = () => {
    const cleanSvg = sanitizeSvgForMount(inspected.sanitizedSvg || svgMarkup);
    const blob = new Blob([cleanSvg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = buildSafeSvgFilename(diagramTitle);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleGenerateLayeredSvg = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = prompt.trim();
    if (!trimmed) {
      setGenerationError(
        'Enter a diagram description (for example: "Linux audio stack with PipeWire, WirePlumber, and ALSA layers").'
      );
      return;
    }

    setIsGenerating(true);
    setGenerationError(null);

    try {
      const response = await fetch('/api/generate-layered-svg', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: trimmed,
          aspectRatio,
          thinkingLevel,
        }),
      });
      const payload = await response.json();
      if (!response.ok) {
        setGenerationError(
          payload?.error || 'Unable to generate layered SVG from the server.'
        );
        return;
      }

      if (typeof payload?.svg === 'string' && payload.svg.trim()) {
        const sanitized = sanitizeSvgForMount(payload.svg);
        setSvgMarkup(sanitized);
        setDiagramTitle(trimmed.slice(0, 48));
        setSelectedLayerIndex(0);
        setPreviewPngDataUrl(payload.previewPngDataUrl ?? null);
      } else {
        setGenerationError('Server returned an empty SVG payload.');
      }
    } catch {
      setGenerationError('Network error while contacting the SVG generation endpoint.');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <section aria-labelledby="layer-studio-heading" className="space-y-8">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-medium text-sky-700">
            DOMPurify-Sanitized SVG Editor · Nano Banana 3 Layered SVG
          </p>
          <h1
            id="layer-studio-heading"
            className="font-display text-3xl font-bold tracking-tight text-slate-900 [text-wrap:balance]"
          >
            Editable Architecture Layer Studio
          </h1>
          <p className="text-base leading-relaxed text-slate-600">
            Toggle and reorder <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">&lt;g&gt;</code>{' '}
            layers, edit <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">&lt;text&gt;</code>{' '}
            labels live, restyle layer palettes, or generate new layered SVG diagrams with Nano
            Banana 3.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleResetActivePreset}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset Layers
          </button>
          <button
            type="button"
            onClick={handleExportSvg}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export .svg
          </button>
        </div>
      </div>

      {/* Preset Selector Bar + Nano Banana 3 Prompt Generator */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-5 space-y-3">
          <h2 className="font-display text-sm font-semibold text-slate-900">
            Curated Linux Stack Presets
          </h2>
          <div className="space-y-2">
            {PRESET_LAYERED_SVGS.map((preset) => {
              const isSelected = activePresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSelectPreset(preset.id)}
                  aria-pressed={isSelected}
                  className={`w-full rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-sky-600 bg-sky-50/70'
                      : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <div className="text-xs font-semibold text-slate-900">{preset.title}</div>
                  <div className="mt-0.5 text-[11px] leading-snug text-slate-600">
                    {preset.subtitle}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <form
          onSubmit={handleGenerateLayeredSvg}
          noValidate
          className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-7 space-y-4"
        >
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="font-display text-sm font-semibold text-slate-900">
              Generate Custom Layered SVG
            </h2>
            <span className="text-xs text-slate-500">
              Editable groups &amp; text layers
            </span>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="svg-prompt-input" className="block text-xs font-semibold text-slate-700">
              Diagram Prompt
            </label>
            <textarea
              id="svg-prompt-input"
              rows={2}
              value={prompt}
              onChange={(e) => {
                setPrompt(e.target.value);
                if (generationError) setGenerationError(null);
              }}
              placeholder="Describe a layered technical diagram (e.g., Wayland compositor buffer pipeline with client, compositor, DRM, and monitor layers)"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <div>
                <label
                  htmlFor="svg-aspect-select"
                  className="mb-1 block text-[11px] font-semibold text-slate-600"
                >
                  Aspect Ratio
                </label>
                <select
                  id="svg-aspect-select"
                  value={aspectRatio}
                  onChange={(e) => setAspectRatio(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-900 focus:border-sky-600 focus:outline-none"
                >
                  <option value="16:9">16:9 Landscape</option>
                  <option value="4:3">4:3 Diagram</option>
                  <option value="1:1">1:1 Square</option>
                  <option value="3:2">3:2 Classic</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="svg-thinking-select"
                  className="mb-1 block text-[11px] font-semibold text-slate-600"
                >
                  Thinking Depth
                </label>
                <select
                  id="svg-thinking-select"
                  value={thinkingLevel}
                  onChange={(e) => setThinkingLevel(e.target.value as 'MEDIUM' | 'HIGH')}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-900 focus:border-sky-600 focus:outline-none"
                >
                  <option value="MEDIUM">Medium (Balanced)</option>
                  <option value="HIGH">High (Detailed Layers)</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={isGenerating}
              className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  Generating SVG...
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Generate Layered SVG
                </>
              )}
            </button>
          </div>

          {generationError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
              <div className="space-y-1">
                <p className="font-semibold">Generation Notice</p>
                <p className="leading-relaxed">{generationError}</p>
              </div>
            </div>
          )}
        </form>
      </div>

      {/* Main Editor Workspace: Sanitized SVG Stage + Layer/Text/Color Controls */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        {/* Left: Sanitized Live SVG Canvas */}
        <div className="space-y-4 lg:col-span-7">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900">
                  {diagramTitle}
                </h2>
                <p className="text-xs text-slate-500">
                  {layers.length} top-level &lt;g&gt; layers · {texts.length} editable &lt;text&gt;
                  nodes
                </p>
              </div>
              <span className="font-mono text-xs text-emerald-700">DOMPurify Sanitized</span>
            </div>

            <div
              data-testid="svg-canvas-stage"
              className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-3 [&>svg]:block [&>svg]:h-auto [&>svg]:w-full"
              // Markup is sanitized via DOMPurify.sanitize(svg, { USE_PROFILES: { svg: true } })
              dangerouslySetInnerHTML={{ __html: inspected.sanitizedSvg }}
            />
          </div>

          {previewPngDataUrl && (
            <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2">
              <p className="text-xs font-semibold text-slate-700">Model PNG Reference Preview</p>
              <img
                src={previewPngDataUrl}
                alt="Reference PNG preview returned alongside the layered SVG"
                referrerPolicy="no-referrer"
                className="w-full rounded-lg border border-slate-200 object-contain"
              />
            </div>
          )}
        </div>

        {/* Right: Layer Stack, Color Restyler, Live Text Copy Editor */}
        <aside className="space-y-5 lg:col-span-5" aria-label="SVG layer editing controls">
          {/* Layer Visibility & Z-Order Stack */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-sky-700" aria-hidden="true" />
                <h2 className="font-display text-sm font-semibold text-slate-900">
                  &lt;g&gt; Layers ({layers.length})
                </h2>
              </div>
              <span className="text-[11px] text-slate-500">Back → Front order</span>
            </div>

            <div className="space-y-2" data-testid="svg-layer-list">
              {layers.map((layer, index) => {
                const isSelected = index === safeSelectedLayerIndex;
                return (
                  <div
                    key={`${layer.id}-${index}`}
                    className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 transition-colors ${
                      isSelected
                        ? 'border-sky-600 bg-sky-50/70'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedLayerIndex(index)}
                      className="flex min-w-0 flex-1 items-center gap-2.5 text-left cursor-pointer"
                    >
                      <span
                        className="h-3.5 w-3.5 shrink-0 rounded-sm border border-slate-300"
                        style={{ backgroundColor: layer.primaryFill }}
                        aria-hidden="true"
                      />
                      <span className="min-w-0 flex-1">
                        <span
                          className={`block truncate text-xs font-semibold ${
                            layer.visible ? 'text-slate-900' : 'text-slate-400 line-through'
                          }`}
                        >
                          {layer.label}
                        </span>
                        <span className="block truncate font-mono text-[11px] text-slate-500">
                          #{layer.id} · {layer.textCount} text
                        </span>
                      </span>
                    </button>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleToggleLayer(index)}
                        aria-label={`${layer.visible ? 'Hide' : 'Show'} layer ${layer.label}`}
                        className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                      >
                        {layer.visible ? (
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <EyeOff className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMoveLayer(index, 'up')}
                        disabled={index === 0}
                        aria-label={`Move ${layer.label} backward`}
                        className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                      >
                        <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMoveLayer(index, 'down')}
                        disabled={index === layers.length - 1}
                        aria-label={`Move ${layer.label} forward`}
                        className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                      >
                        <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Layer Accent Color Restyler */}
          {selectedLayer && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
              <div className="flex items-center gap-2">
                <Palette className="h-4 w-4 text-sky-700" aria-hidden="true" />
                <h2 className="font-display text-sm font-semibold text-slate-900">
                  Restyle Layer: {selectedLayer.label}
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {PALETTE_SWATCHES.map((swatch) => (
                  <button
                    key={swatch.hex}
                    type="button"
                    onClick={() => handleRestyleLayer(swatch.hex)}
                    aria-label={`Apply ${swatch.label} (${swatch.hex}) to ${selectedLayer.label}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-slate-400 cursor-pointer"
                  >
                    <span
                      className="h-3 w-3 rounded-sm"
                      style={{ backgroundColor: swatch.hex }}
                      aria-hidden="true"
                    />
                    {swatch.label}
                  </button>
                ))}
                <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 cursor-pointer">
                  <span>Custom</span>
                  <input
                    type="color"
                    value={selectedLayer.primaryFill}
                    onChange={(e) => handleRestyleLayer(e.target.value)}
                    aria-label={`Pick custom color for ${selectedLayer.label}`}
                    className="h-5 w-6 cursor-pointer border-0 bg-transparent p-0"
                  />
                </label>
              </div>
            </div>
          )}

          {/* Live <text> Copy Editor */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
            <div className="flex items-center gap-2">
              <TypeIcon className="h-4 w-4 text-sky-700" aria-hidden="true" />
              <h2 className="font-display text-sm font-semibold text-slate-900">
                Live &lt;text&gt; Copy Editor ({texts.length})
              </h2>
            </div>

            {texts.length === 0 ? (
              <p className="text-xs text-slate-500">
                No &lt;text&gt; elements found in this SVG.
              </p>
            ) : (
              <div className="max-h-72 space-y-2.5 overflow-y-auto pr-1">
                {texts.map((textNode) => (
                  <div key={`${textNode.layerId}-${textNode.domIndex}`} className="space-y-1">
                    <label
                      htmlFor={`svg-text-${textNode.domIndex}`}
                      className="block font-mono text-[11px] text-slate-500"
                    >
                      #{textNode.layerId} · text[{textNode.domIndex}]
                    </label>
                    <input
                      id={`svg-text-${textNode.domIndex}`}
                      type="text"
                      value={textNode.content}
                      onChange={(e) => handleUpdateText(textNode.domIndex, e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-sky-600 focus:outline-none"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>
    </section>
  );
}
