import React, { useEffect, useState } from 'react';
import {
  Sparkles,
  Loader2,
  X,
  ArrowLeftRight,
  ChevronDown,
  ChevronRight,
  RotateCcw,
  CopyCheck,
} from 'lucide-react';
import type {
  AspectRatioOption,
  DestinationType,
  FitMode,
  ImageAdjustments,
  ImageFramingOverrides,
  OutputFormat,
  ProcessingSettings,
  ResizePreset,
} from '../types';

import type { Translation } from '../lib/i18n';
import {
  getAspectLabel,
  getFormatShortLabel,
  hasActiveAdjustments,
  supportsTransparency,
} from '../lib/imageProcessor';

interface InspectorSidebarProps {
  t: Translation;
  settings: ProcessingSettings;
  onChange: (patch: Partial<ProcessingSettings>) => void;
  onChangeFraming: (patch: ImageFramingOverrides) => void;
  onApplyZoomToAll: () => void;
  onApplyEdgeFadeToAll: () => void;
  adjustments: ImageAdjustments;
  hasSelectedImage: boolean;
  queueCount: number;
  onChangeAdjustments: (patch: Partial<ImageAdjustments>) => void;
  onResetAdjustments: () => void;
  onApplyAdjustmentsToAll: () => void;
  destination: DestinationType;
  destinationSummary: string;
  onOpenDestinations: () => void;
  canAnalyzeAi: boolean;
  isAnalyzingAi: boolean;
  onAnalyzeAi: () => void;
  onCloseDrawer: () => void;
}

type SectionKey = 'aspect' | 'fit' | 'adjustments' | 'format' | 'destination';

const ACCORDION_STORAGE_KEY = 'mopukuxc_accordion_v1';

const DEFAULT_OPEN_SECTIONS: Record<SectionKey, boolean> = {
  aspect: true,
  fit: false,
  adjustments: false,
  format: true,
  destination: true,
};

function loadOpenSections(): Record<SectionKey, boolean> {
  try {
    const raw = localStorage.getItem(ACCORDION_STORAGE_KEY);
    if (!raw) return DEFAULT_OPEN_SECTIONS;
    return { ...DEFAULT_OPEN_SECTIONS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_OPEN_SECTIONS;
  }
}

const LANDSCAPE_ASPECT_OPTIONS: { id: AspectRatioOption; label: string }[] = [
  { id: '16:9', label: '16:9' },
  { id: '4:3', label: '4:3' },
  { id: '5:4', label: '5:4' },
  { id: '1.9:1', label: '1.9:1' },
];

const PORTRAIT_ASPECT_OPTIONS: { id: AspectRatioOption; label: string }[] = [
  { id: '9:16', label: '9:16' },
  { id: '3:4', label: '3:4' },
  { id: '4:5', label: '4:5' },
];

const SWAP_RATIO_MAP: Partial<Record<AspectRatioOption, AspectRatioOption>> = {
  '16:9': '9:16',
  '9:16': '16:9',
  '4:3': '3:4',
  '3:4': '4:3',
  '5:4': '4:5',
  '4:5': '5:4',
};

const FIT_ORDER: FitMode[] = ['crop', 'mirror', 'blur', 'ai-gradient', 'solid'];

const FORMAT_OPTIONS: { id: OutputFormat; label: string }[] = [
  { id: 'image/webp', label: 'WebP' },
  { id: 'image/jpeg', label: 'JPEG' },
  { id: 'image/png', label: 'PNG' },
  { id: 'image/gif', label: 'GIF' },
  { id: 'image/avif', label: 'AVIF' },
  { id: 'image/heic', label: 'HEIC' },
  { id: 'image/jxl', label: 'JXL' },
  { id: 'image/svg+xml', label: 'SVG' },
];

const ANCHOR_POINTS = [
  { x: 0, y: 0, label: 'Superior esquerdo' },
  { x: 0.5, y: 0, label: 'Superior centro' },
  { x: 1, y: 0, label: 'Superior direito' },
  { x: 0, y: 0.5, label: 'Centro esquerdo' },
  { x: 0.5, y: 0.5, label: 'Centro' },
  { x: 1, y: 0.5, label: 'Centro direito' },
  { x: 0, y: 1, label: 'Inferior esquerdo' },
  { x: 0.5, y: 1, label: 'Inferior centro' },
  { x: 1, y: 1, label: 'Inferior direito' },
];

const SOLID_SWATCHES = ['#171a1e', '#000000', '#1f2937', '#334155', '#cbd5e1', '#ffffff'];

interface AccordionSectionProps {
  id: SectionKey;
  title: string;
  summary?: string;
  summaryAccent?: boolean;
  isOpen: boolean;
  onToggle: (id: SectionKey) => void;
  children: React.ReactNode;
}

const AccordionSection: React.FC<AccordionSectionProps> = ({
  id,
  title,
  summary,
  summaryAccent = false,
  isOpen,
  onToggle,
  children,
}) => {
  return (
    <section className="border-b border-[#2d323a]">
      <button
        type="button"
        onClick={() => onToggle(id)}
        aria-expanded={isOpen}
        aria-controls={`inspector-sec-${id}`}
        className="w-full px-3 py-2 flex items-center justify-between gap-2 text-left hover:bg-white/[0.03] transition-colors"
      >
        <span className="flex items-center gap-1.5 min-w-0">
          {isOpen ? (
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
          ) : (
            <ChevronRight className="w-3.5 h-3.5 text-slate-500 shrink-0" aria-hidden="true" />
          )}
          <span className="text-[11px] font-semibold text-slate-300 tracking-wide truncate">
            {title}
          </span>
        </span>
        {summary && (
          <span
            className={`text-[10px] font-mono tabular-nums truncate max-w-[92px] shrink-0 ${
              summaryAccent ? 'text-[#4dd7ee]' : 'text-slate-500'
            }`}
            title={summary}
          >
            {summary}
          </span>
        )}
      </button>
      {isOpen && (
        <div id={`inspector-sec-${id}`} className="px-3 pb-3 pt-1 space-y-2.5">
          {children}
        </div>
      )}
    </section>
  );
};

export const InspectorSidebar: React.FC<InspectorSidebarProps> = ({
  t,
  settings,
  onChange,
  onChangeFraming,
  onApplyZoomToAll,
  onApplyEdgeFadeToAll,
  adjustments,
  hasSelectedImage,
  queueCount,
  onChangeAdjustments,
  onResetAdjustments,
  onApplyAdjustmentsToAll,
  destination,
  destinationSummary,
  onOpenDestinations,
  canAnalyzeAi,
  isAnalyzingAi,
  onAnalyzeAi,
  onCloseDrawer,
}) => {
  const [openSections, setOpenSections] = useState<Record<SectionKey, boolean>>(loadOpenSections);

  useEffect(() => {
    try {
      localStorage.setItem(ACCORDION_STORAGE_KEY, JSON.stringify(openSections));
    } catch {
      // Ignore storage errors
    }
  }, [openSections]);

  const toggleSection = (key: SectionKey) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const baseAspectOptions: { id: AspectRatioOption; label: string }[] = [
    { id: 'original', label: t.original },
    { id: '1:1', label: '1:1' },
    { id: 'custom', label: t.custom },
  ];

  const fitLabels: Record<FitMode, string> = {
    crop: t.fitCrop,
    mirror: t.fitMirror,
    blur: t.fitBlur,
    'ai-gradient': t.fitAiGradient,
    solid: t.fitSolid,
  };

  const fitShortLabels: Record<FitMode, string> = {
    crop: t.fitCropShort,
    mirror: t.fitMirrorShort,
    blur: t.fitBlurShort,
    'ai-gradient': t.fitAiGradientShort,
    solid: t.fitSolidShort,
  };

  const resizeOptions: { id: ResizePreset; label: string }[] = [
    { id: 'original', label: t.origShort },
    { id: '3840', label: '4K' },
    { id: '1920', label: '1920' },
    { id: '1280', label: '1280' },
    { id: '1080', label: '1080' },
    { id: 'custom', label: t.custom },
  ];

  const handleSwapOrientation = () => {
    if (settings.aspectRatio === 'custom') {
      onChange({
        customAspectW: settings.customAspectH,
        customAspectH: settings.customAspectW,
      });
      return;
    }
    if (settings.aspectRatio === '1.9:1') {
      onChange({
        aspectRatio: 'custom',
        customAspectW: 1,
        customAspectH: 1.9,
      });
      return;
    }
    const swapped = SWAP_RATIO_MAP[settings.aspectRatio];
    if (swapped) {
      onChange({ aspectRatio: swapped });
    }
  };

  const canSwap =
    settings.aspectRatio !== 'original' && settings.aspectRatio !== '1:1';

  const isEdited = hasActiveAdjustments(adjustments);
  const formatSummary = supportsTransparency(settings.format)
    ? `${getFormatShortLabel(settings.format)}${settings.transparentBg ? ' · α' : ''}`
    : `${getFormatShortLabel(settings.format)} · ${Math.round(settings.quality * 100)}%`;

  const signedVal = (v: number) => (v > 0 ? `+${v}` : `${v}`);

  const adjSliders: {
    key: keyof ImageAdjustments;
    label: string;
    min: number;
    max: number;
    value: number;
    isTemp?: boolean;
  }[] = [
    { key: 'sharpness', label: t.sharpness, min: 0, max: 100, value: adjustments.sharpness },
    { key: 'contrast', label: t.contrast, min: -100, max: 100, value: adjustments.contrast },
    { key: 'brightness', label: t.brightness, min: -100, max: 100, value: adjustments.brightness },
    { key: 'saturation', label: t.saturation, min: -100, max: 100, value: adjustments.saturation },
    {
      key: 'temperature',
      label: t.colorTemp,
      min: -100,
      max: 100,
      value: adjustments.temperature,
      isTemp: true,
    },
  ];

  const anchorX = Number.isFinite(Number(settings.anchorX))
    ? Math.min(1, Math.max(0, Number(settings.anchorX)))
    : 0.5;
  const anchorY = Number.isFinite(Number(settings.anchorY))
    ? Math.min(1, Math.max(0, Number(settings.anchorY)))
    : 0.5;

  const zoomValue = Number.isFinite(Number(settings.zoom))
    ? Math.min(300, Math.max(100, Number(settings.zoom)))
    : 100;
  const edgeFadeValue = Number.isFinite(Number(settings.edgeFadePercent))
    ? Math.min(50, Math.max(0, Number(settings.edgeFadePercent)))
    : 0;
  const isZoomModified =
    zoomValue > 100 ||
    Math.abs(anchorX - 0.5) > 0.01 ||
    Math.abs(anchorY - 0.5) > 0.01;

  const renderFocalGrid = () => (
    <div className="pt-1">
      <div className="flex items-center justify-between mb-1.5">
        <span
          className="text-[11px] text-slate-400 cursor-pointer select-none"
          title={t.resetAdjustments}
          onDoubleClick={() => onChangeFraming({ anchorX: 0.5, anchorY: 0.5 })}
        >
          {t.focalPoint}
        </span>
        <span className="text-[10.5px] font-mono tabular-nums text-slate-400">
          {Math.round(anchorX * 100)}%, {Math.round(anchorY * 100)}%
        </span>
      </div>
      <div className="grid grid-cols-3 gap-1 w-24">
        {ANCHOR_POINTS.map((pt) => {
          const isSelected =
            Math.abs(anchorX - pt.x) < 0.1 &&
            Math.abs(anchorY - pt.y) < 0.1;
          return (
            <button
              key={pt.label}
              type="button"
              title={pt.label}
              aria-label={pt.label}
              onClick={() => onChangeFraming({ anchorX: pt.x, anchorY: pt.y })}
              className={`h-6 rounded flex items-center justify-center border transition-colors ${
                isSelected
                  ? 'bg-[#00b8d4]/20 border-[#00b8d4]'
                  : 'bg-[#171a1e] border-[#2d323a] hover:border-[#4b5563]'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  isSelected ? 'bg-[#00b8d4]' : 'bg-slate-500'
                }`}
              />
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <aside className="w-[248px] shrink-0 bg-[#1d2025] border-r border-[#2d323a] flex flex-col min-h-0 overflow-hidden">
      {/* Drawer Header matching NotepadLX */}
      <div className="h-[34px] shrink-0 px-3 flex items-center justify-between border-b border-[#2d323a]">
        <span className="text-[11.5px] font-semibold text-slate-200 tracking-wide">
          {t.batchSettings}
        </span>
        <button
          type="button"
          onClick={onCloseDrawer}
          aria-label={t.collapsePanel}
          className="text-slate-400 hover:text-white p-0.5 rounded transition-colors"
        >
          <X className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto">
        {/* 1. Aspect Ratio */}
        <AccordionSection
          id="aspect"
          title={t.aspectRatio}
          summary={
            (settings.zoom ?? 100) > 100
              ? `${getAspectLabel(settings)} · ${settings.zoom}%`
              : getAspectLabel(settings)
          }
          isOpen={openSections.aspect}
          onToggle={toggleSection}
        >
          <div className="flex items-center justify-end">
            <button
              type="button"
              onClick={handleSwapOrientation}
              disabled={!canSwap}
              title={`${t.swap} (${t.landscape} ↔ ${t.portrait})`}
              aria-label={t.swap}
              className="inline-flex items-center gap-1 text-[10.5px] text-slate-400 hover:text-[#4dd7ee] disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
            >
              <ArrowLeftRight className="w-3 h-3" aria-hidden="true" />
              <span>{t.swap}</span>
            </button>
          </div>

          {/* Base: Original / 1:1 / Custom */}
          <div className="grid grid-cols-3 gap-1 p-0.5 rounded bg-[#171a1e] border border-[#2d323a]">
            {baseAspectOptions.map((opt) => {
              const active = settings.aspectRatio === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChange({ aspectRatio: opt.id })}
                  className={`px-1 py-1.5 rounded-[3px] text-[11px] font-medium whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-[#00b8d4]/18 text-[#4dd7ee] border border-[#00b8d4]/45'
                      : 'text-slate-400 border border-transparent hover:text-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {/* Landscape presets */}
          <div>
            <div className="text-[10.5px] text-slate-500 mb-1">{t.landscape}</div>
            <div className="grid grid-cols-4 gap-1">
              {LANDSCAPE_ASPECT_OPTIONS.map((opt) => {
                const active = settings.aspectRatio === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChange({ aspectRatio: opt.id })}
                    className={`px-1 py-1.5 rounded text-[11px] font-mono tabular-nums whitespace-nowrap border transition-colors ${
                      active
                        ? 'bg-[#00b8d4]/18 text-[#4dd7ee] border-[#00b8d4]/45'
                        : 'bg-[#171a1e] text-slate-400 border-[#2d323a] hover:text-slate-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Portrait presets */}
          <div>
            <div className="text-[10.5px] text-slate-500 mb-1">{t.portrait}</div>
            <div className="grid grid-cols-3 gap-1">
              {PORTRAIT_ASPECT_OPTIONS.map((opt) => {
                const active = settings.aspectRatio === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChange({ aspectRatio: opt.id })}
                    className={`px-1 py-1.5 rounded text-[11px] font-mono tabular-nums whitespace-nowrap border transition-colors ${
                      active
                        ? 'bg-[#00b8d4]/18 text-[#4dd7ee] border-[#00b8d4]/45'
                        : 'bg-[#171a1e] text-slate-400 border-[#2d323a] hover:text-slate-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Custom ratio / pixels inputs */}
          {settings.aspectRatio === 'custom' && (
            <div className="pt-1 space-y-2">
              <div className="grid grid-cols-2 gap-1 p-0.5 rounded bg-[#171a1e] border border-[#2d323a]">
                {(['ratio', 'px'] as const).map((unit) => {
                  const active = (settings.customAspectUnit || 'ratio') === unit;
                  return (
                    <button
                      key={unit}
                      type="button"
                      onClick={() => {
                        if (unit === settings.customAspectUnit) return;
                        const w = Number(settings.customAspectW) || 16;
                        const h = Number(settings.customAspectH) || 9;
                        if (unit === 'px') {
                          if (w >= 64 && h >= 64) {
                            onChange({
                              customAspectUnit: 'px',
                              customAspectW: Math.min(8192, Math.round(w)),
                              customAspectH: Math.min(8192, Math.round(h)),
                            });
                          } else {
                            const scale = 1920 / Math.max(w, h, 0.1);
                            onChange({
                              customAspectUnit: 'px',
                              customAspectW: Math.max(1, Math.min(8192, Math.round(w * scale))),
                              customAspectH: Math.max(1, Math.min(8192, Math.round(h * scale))),
                            });
                          }
                        } else {
                          const iw = Math.max(1, Math.round(w));
                          const ih = Math.max(1, Math.round(h));
                          const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
                          const d = gcd(iw, ih);
                          onChange({
                            customAspectUnit: 'ratio',
                            customAspectW: iw >= 64 && ih >= 64 ? iw / d : w,
                            customAspectH: iw >= 64 && ih >= 64 ? ih / d : h,
                          });
                        }
                      }}
                      className={`px-1.5 py-1 rounded-[3px] text-[10.5px] font-medium whitespace-nowrap transition-colors ${
                        active
                          ? 'bg-[#00b8d4]/18 text-[#4dd7ee] border border-[#00b8d4]/45'
                          : 'text-slate-400 border border-transparent hover:text-slate-200'
                      }`}
                    >
                      {unit === 'ratio' ? t.ratioUnit : t.pixelsUnit}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-1.5">
                <div className="flex-1">
                  <label htmlFor="custom-aspect-w" className="block text-[10px] text-slate-500 mb-0.5">
                    {settings.customAspectUnit === 'px' ? `${t.width} (px)` : t.width}
                  </label>
                  <input
                    id="custom-aspect-w"
                    type="number"
                    min={settings.customAspectUnit === 'px' ? 1 : 0.1}
                    max={settings.customAspectUnit === 'px' ? 8192 : 10000}
                    step={settings.customAspectUnit === 'px' ? '1' : '0.1'}
                    value={settings.customAspectW}
                    onChange={(e) => {
                      const raw = Number(e.target.value);
                      if (settings.customAspectUnit === 'px') {
                        onChange({
                          customAspectW: Math.max(1, Math.min(8192, Math.round(raw || 1))),
                        });
                      } else {
                        onChange({ customAspectW: Math.max(0.1, raw || 1) });
                      }
                    }}
                    className="w-full px-2 py-1 rounded bg-[#171a1e] border border-[#383e47] text-[11.5px] font-mono tabular-nums text-white focus:outline-none focus:border-[#00b8d4]"
                  />
                </div>
                <span className="text-slate-500 font-mono text-xs pt-3.5">
                  {settings.customAspectUnit === 'px' ? '×' : ':'}
                </span>
                <div className="flex-1">
                  <label htmlFor="custom-aspect-h" className="block text-[10px] text-slate-500 mb-0.5">
                    {settings.customAspectUnit === 'px' ? `${t.height} (px)` : t.height}
                  </label>
                  <input
                    id="custom-aspect-h"
                    type="number"
                    min={settings.customAspectUnit === 'px' ? 1 : 0.1}
                    max={settings.customAspectUnit === 'px' ? 8192 : 10000}
                    step={settings.customAspectUnit === 'px' ? '1' : '0.1'}
                    value={settings.customAspectH}
                    onChange={(e) => {
                      const raw = Number(e.target.value);
                      if (settings.customAspectUnit === 'px') {
                        onChange({
                          customAspectH: Math.max(1, Math.min(8192, Math.round(raw || 1))),
                        });
                      } else {
                        onChange({ customAspectH: Math.max(0.1, raw || 1) });
                      }
                    }}
                    className="w-full px-2 py-1 rounded bg-[#171a1e] border border-[#383e47] text-[11.5px] font-mono tabular-nums text-white focus:outline-none focus:border-[#00b8d4]"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Zoom inside output placeholder (per-image with apply-to-all) */}
          <div className="pt-1 space-y-2">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="zoom-range"
                  onDoubleClick={() => onChangeFraming({ zoom: 100 })}
                  className="text-[11px] text-slate-400 cursor-pointer select-none"
                  title={t.resetAdjustments}
                >
                  {t.zoomLabel}
                </label>
                <span
                  className={`text-[11px] font-mono tabular-nums ${
                    zoomValue > 100 ? 'text-[#4dd7ee]' : 'text-slate-200'
                  }`}
                >
                  {zoomValue}%
                </span>
              </div>
              <input
                id="zoom-range"
                type="range"
                min={100}
                max={300}
                step={1}
                value={zoomValue}
                onChange={(e) => onChangeFraming({ zoom: Number(e.target.value) })}
                className="w-full framelx-slider"
              />
            </div>

            {zoomValue > 100 && renderFocalGrid()}

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onChangeFraming({ zoom: 100, anchorX: 0.5, anchorY: 0.5 })}
                disabled={!isZoomModified}
                className="flex-1 inline-flex items-center justify-center gap-1 px-2 py-1 rounded text-[10.5px] font-medium bg-[#171a1e] border border-[#2d323a] text-slate-300 hover:text-white hover:border-[#3f4752] disabled:opacity-35 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                <span>{t.resetAdjustments}</span>
              </button>
              <button
                type="button"
                onClick={onApplyZoomToAll}
                disabled={queueCount < 2}
                className="flex-1 inline-flex items-center justify-center gap-1 px-2 py-1 rounded text-[10.5px] font-medium bg-[#171a1e] border border-[#2d323a] text-slate-300 hover:text-[#4dd7ee] hover:border-[#00b8d4]/45 disabled:opacity-35 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
              >
                <CopyCheck className="w-3 h-3" aria-hidden="true" />
                <span>{t.applyToAll}</span>
              </button>
            </div>
          </div>
        </AccordionSection>

        {/* 2. Fit & Background */}
        <AccordionSection
          id="fit"
          title={t.fitAndBg}
          summary={
            settings.fitMode !== 'crop' && settings.edgeFadePercent > 0
              ? `${fitShortLabels[settings.fitMode]} · ${settings.edgeFadePercent}%`
              : fitShortLabels[settings.fitMode]
          }
          isOpen={openSections.fit}
          onToggle={toggleSection}
        >
          <div className="space-y-1">
            {FIT_ORDER.map((id) => {
              const active = settings.fitMode === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onChange({ fitMode: id })}
                  className={`w-full text-left px-2.5 py-1.5 rounded text-[12px] transition-colors border ${
                    active
                      ? 'bg-[#00b8d4]/14 text-white border-[#00b8d4]/50'
                      : 'bg-[#171a1e] text-slate-300 border-[#2d323a] hover:border-[#3f4752]'
                  }`}
                >
                  {fitLabels[id]}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onAnalyzeAi}
            disabled={!canAnalyzeAi || isAnalyzingAi}
            className="w-full flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded text-[11.5px] font-semibold bg-[#00b8d4] hover:bg-[#22cbe6] text-[#0b121a] disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
          >
            {isAnalyzingAi ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                <span>{t.analyzing}</span>
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.analyzeFocusColors}</span>
              </>
            )}
          </button>

          {settings.fitMode === 'crop' &&
            settings.aspectRatio !== 'original' &&
            (settings.zoom ?? 100) <= 100 &&
            renderFocalGrid()}

          {settings.fitMode !== 'crop' && (
            <div className="pt-1 space-y-2">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="edge-fade-range"
                    onDoubleClick={() => onChangeFraming({ edgeFadePercent: 0 })}
                    className="text-[11px] text-slate-400 cursor-pointer select-none"
                    title={t.resetAdjustments}
                  >
                    {t.edgeFadeLabel}
                  </label>
                  <span
                    className={`text-[11px] font-mono tabular-nums ${
                      edgeFadeValue > 0 ? 'text-[#4dd7ee]' : 'text-slate-200'
                    }`}
                  >
                    {edgeFadeValue}%
                  </span>
                </div>
                <input
                  id="edge-fade-range"
                  type="range"
                  min={0}
                  max={50}
                  step={1}
                  value={edgeFadeValue}
                  onChange={(e) => onChangeFraming({ edgeFadePercent: Number(e.target.value) })}
                  className="w-full framelx-slider"
                />
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onChangeFraming({ edgeFadePercent: 0 })}
                  disabled={edgeFadeValue === 0}
                  className="flex-1 inline-flex items-center justify-center gap-1 px-2 py-1 rounded text-[10.5px] font-medium bg-[#171a1e] border border-[#2d323a] text-slate-300 hover:text-white hover:border-[#3f4752] disabled:opacity-35 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                >
                  <RotateCcw className="w-3 h-3" aria-hidden="true" />
                  <span>{t.resetAdjustments}</span>
                </button>
                <button
                  type="button"
                  onClick={onApplyEdgeFadeToAll}
                  disabled={queueCount < 2}
                  className="flex-1 inline-flex items-center justify-center gap-1 px-2 py-1 rounded text-[10.5px] font-medium bg-[#171a1e] border border-[#2d323a] text-slate-300 hover:text-[#4dd7ee] hover:border-[#00b8d4]/45 disabled:opacity-35 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                >
                  <CopyCheck className="w-3 h-3" aria-hidden="true" />
                  <span>{t.applyToAll}</span>
                </button>
              </div>
            </div>
          )}

          {settings.fitMode === 'blur' && (
            <div className="pt-1">
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="blur-range" className="text-[11px] text-slate-400">
                  {t.blurLabel}
                </label>
                <span className="text-[11px] font-mono tabular-nums text-slate-200">
                  {settings.blurRadius}px
                </span>
              </div>
              <input
                id="blur-range"
                type="range"
                min={10}
                max={60}
                step={1}
                value={settings.blurRadius}
                onChange={(e) => onChange({ blurRadius: Number(e.target.value) })}
                className="w-full framelx-slider"
              />
            </div>
          )}

          {settings.fitMode === 'solid' && (
            <div className="pt-1">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] text-slate-400">{t.bgColor}</span>
                <span className="text-[11px] font-mono text-slate-300">{settings.solidColor}</span>
              </div>
              <div className="flex items-center gap-1.5 flex-wrap">
                {SOLID_SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    title={hex}
                    aria-label={`Cor ${hex}`}
                    onClick={() => onChange({ solidColor: hex })}
                    className={`w-6 h-6 rounded border ${
                      settings.solidColor.toLowerCase() === hex.toLowerCase()
                        ? 'border-[#00b8d4] ring-1 ring-[#00b8d4]'
                        : 'border-[#39404a]'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
                <label
                  className="w-6 h-6 rounded border border-dashed border-[#4a525f] flex items-center justify-center cursor-pointer text-[11px] text-slate-300 hover:border-white"
                  title="Escolher outra cor"
                >
                  +
                  <input
                    type="color"
                    value={settings.solidColor}
                    onChange={(e) => onChange({ solidColor: e.target.value })}
                    className="sr-only"
                  />
                </label>
              </div>
            </div>
          )}
        </AccordionSection>

        {/* 3. Per-image Adjustments (before Format & Quality) */}
        <AccordionSection
          id="adjustments"
          title={t.imageAdjustments}
          summary={isEdited ? t.editedBadge : t.defaultBadge}
          summaryAccent={isEdited}
          isOpen={openSections.adjustments}
          onToggle={toggleSection}
        >
          {!hasSelectedImage && (
            <p className="text-[10.5px] text-slate-500 leading-snug">
              {t.selectImageToEdit}
            </p>
          )}

          <div className={`space-y-2.5 ${!hasSelectedImage ? 'opacity-45 pointer-events-none' : ''}`}>
            {adjSliders.map((item) => (
              <div key={item.key}>
                <div className="flex items-center justify-between mb-1">
                  <label
                    htmlFor={`adj-${item.key}`}
                    onDoubleClick={() => onChangeAdjustments({ [item.key]: 0 })}
                    className="text-[11px] text-slate-400 cursor-pointer select-none"
                    title={t.resetAdjustments}
                  >
                    {item.label}
                  </label>
                  <span
                    className={`text-[10.5px] font-mono tabular-nums ${
                      item.value !== 0 ? 'text-[#4dd7ee]' : 'text-slate-300'
                    }`}
                  >
                    {item.min < 0 ? signedVal(item.value) : `${item.value}%`}
                  </span>
                </div>
                <input
                  id={`adj-${item.key}`}
                  type="range"
                  min={item.min}
                  max={item.max}
                  step={1}
                  value={item.value}
                  disabled={!hasSelectedImage}
                  onChange={(e) =>
                    onChangeAdjustments({ [item.key]: Number(e.target.value) })
                  }
                  className={`w-full framelx-slider ${item.isTemp ? 'framelx-slider-temp' : ''}`}
                />
                {item.isTemp && (
                  <div className="flex items-center justify-between mt-0.5 text-[9.5px] text-slate-500">
                    <span>{t.coolTone}</span>
                    <span>{t.warmTone}</span>
                  </div>
                )}
              </div>
            ))}

            <div className="flex items-center gap-1.5 pt-1">
              <button
                type="button"
                onClick={onResetAdjustments}
                disabled={!hasSelectedImage || !isEdited}
                className="flex-1 inline-flex items-center justify-center gap-1 px-2 py-1 rounded text-[10.5px] font-medium bg-[#171a1e] border border-[#2d323a] text-slate-300 hover:text-white hover:border-[#3f4752] disabled:opacity-35 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                <span>{t.resetAdjustments}</span>
              </button>
              <button
                type="button"
                onClick={onApplyAdjustmentsToAll}
                disabled={!hasSelectedImage || queueCount < 2}
                className="flex-1 inline-flex items-center justify-center gap-1 px-2 py-1 rounded text-[10.5px] font-medium bg-[#171a1e] border border-[#2d323a] text-slate-300 hover:text-[#4dd7ee] hover:border-[#00b8d4]/45 disabled:opacity-35 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
              >
                <CopyCheck className="w-3 h-3" aria-hidden="true" />
                <span>{t.applyToAll}</span>
              </button>
            </div>
          </div>
        </AccordionSection>

        {/* 4. Format, Quality & Size */}
        <AccordionSection
          id="format"
          title={t.format}
          summary={formatSummary}
          isOpen={openSections.format}
          onToggle={toggleSection}
        >
          <div className="grid grid-cols-4 gap-1 p-0.5 rounded bg-[#171a1e] border border-[#2d323a]">
            {FORMAT_OPTIONS.map((opt) => {
              const active = settings.format === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChange({ format: opt.id })}
                  className={`py-1.5 rounded-[3px] text-[10.5px] font-mono font-medium transition-colors ${
                    active
                      ? 'bg-[#00b8d4]/18 text-[#4dd7ee] border border-[#00b8d4]/45'
                      : 'text-slate-400 border border-transparent hover:text-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {supportsTransparency(settings.format) && (
            <div className="p-2.5 rounded bg-[#171a1e] border border-[#2d323a] space-y-2.5">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={settings.transparentBg}
                  onChange={(e) => onChange({ transparentBg: e.target.checked })}
                  className="w-3.5 h-3.5 rounded accent-[#00b8d4]"
                />
                <span className="text-[11.5px] font-medium text-slate-200">
                  {t.transparentBg} ({getFormatShortLabel(settings.format)})
                </span>
              </label>

              {settings.format === 'image/svg+xml' && (
                <p className="text-[10.5px] text-slate-400 leading-snug">
                  {t.svgEmbedNote}
                </p>
              )}

              {settings.transparentBg && (
                <div className="space-y-2 pt-1.5 border-t border-[#2d323a]">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={settings.removeColorKey}
                      onChange={(e) => onChange({ removeColorKey: e.target.checked })}
                      className="w-3.5 h-3.5 rounded accent-[#00b8d4]"
                    />
                    <span className="text-[11px] text-slate-300">
                      {t.removeColorKey}
                    </span>
                  </label>

                  {settings.removeColorKey && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10.5px] text-slate-400">{t.targetColor}</span>
                        <label className="inline-flex items-center gap-1.5 cursor-pointer">
                          <span className="text-[10.5px] font-mono text-slate-300">
                            {settings.colorKeyHex}
                          </span>
                          <input
                            type="color"
                            value={settings.colorKeyHex}
                            onChange={(e) => onChange({ colorKeyHex: e.target.value })}
                            className="w-5 h-5 rounded border border-[#383e47] bg-transparent cursor-pointer"
                          />
                        </label>
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label htmlFor="chroma-tol" className="text-[10.5px] text-slate-400">
                            {t.tolerance}
                          </label>
                          <span className="text-[10px] font-mono tabular-nums text-slate-300">
                            {settings.colorKeyTolerance}%
                          </span>
                        </div>
                        <input
                          id="chroma-tol"
                          type="range"
                          min={1}
                          max={65}
                          step={1}
                          value={settings.colorKeyTolerance}
                          onChange={(e) => onChange({ colorKeyTolerance: Number(e.target.value) })}
                          className="w-full framelx-slider"
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {!supportsTransparency(settings.format) && (
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="quality-range" className="text-[11px] text-slate-400">
                  {t.quality}
                </label>
                <span className="text-[11px] font-mono tabular-nums text-slate-200">
                  {Math.round(settings.quality * 100)}%
                </span>
              </div>
              <input
                id="quality-range"
                type="range"
                min={15}
                max={100}
                step={1}
                value={Math.round(settings.quality * 100)}
                onChange={(e) => onChange({ quality: Number(e.target.value) / 100 })}
                className="w-full framelx-slider"
              />
            </div>
          )}

          {settings.aspectRatio === 'custom' && settings.customAspectUnit === 'px' ? (
            <div className="p-2 rounded bg-[#171a1e] border border-[#2d323a] text-[10.5px] text-slate-400 leading-snug">
              {t.exactPxNote}
            </div>
          ) : (
            <>
              <div>
                <div className="text-[11px] font-medium text-slate-400 mb-1.5">{t.maxSide}</div>
                <div className="grid grid-cols-3 gap-1">
                  {resizeOptions.map((opt) => {
                    const active = settings.resizePreset === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onChange({ resizePreset: opt.id })}
                        className={`px-1.5 py-1 rounded text-[11px] font-mono tabular-nums border transition-colors ${
                          active
                            ? 'bg-[#00b8d4]/18 text-[#4dd7ee] border-[#00b8d4]/45'
                            : 'bg-[#171a1e] text-slate-400 border-[#2d323a] hover:text-slate-200'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {settings.resizePreset === 'custom' && (
                <div>
                  <label htmlFor="custom-max-width" className="block text-[11px] text-slate-400 mb-1">
                    {t.customMaxLabel}
                  </label>
                  <input
                    id="custom-max-width"
                    type="number"
                    min={64}
                    max={8192}
                    value={settings.customMaxWidth}
                    onChange={(e) => onChange({ customMaxWidth: Number(e.target.value) || 1920 })}
                    className="w-full px-2.5 py-1.5 rounded bg-[#171a1e] border border-[#383e47] text-xs font-mono tabular-nums text-white focus:outline-none focus:border-[#00b8d4]"
                  />
                </div>
              )}
            </>
          )}

          <div>
            <label htmlFor="file-suffix" className="block text-[11px] text-slate-400 mb-1">
              {t.fileSuffix}
            </label>
            <input
              id="file-suffix"
              type="text"
              value={settings.suffix}
              placeholder="_export"
              onChange={(e) => onChange({ suffix: e.target.value })}
              className="w-full px-2.5 py-1.5 rounded bg-[#171a1e] border border-[#383e47] text-xs font-mono text-slate-200 focus:outline-none focus:border-[#00b8d4]"
            />
          </div>
        </AccordionSection>

        {/* 5. Active Destination */}
        <AccordionSection
          id="destination"
          title={t.activeDestination}
          summary={openSections.destination ? undefined : destinationSummary}
          isOpen={openSections.destination}
          onToggle={toggleSection}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="text-[11.5px] text-slate-200 truncate" title={destinationSummary}>
              {destinationSummary}
            </div>
            <button
              type="button"
              onClick={onOpenDestinations}
              className="text-[11px] text-[#00b8d4] hover:text-[#4dd7ee] shrink-0 transition-colors"
            >
              {t.configure}
            </button>
          </div>

          <label className="flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={settings.autoSaveOnDrop}
              onChange={(e) => onChange({ autoSaveOnDrop: e.target.checked })}
              disabled={destination === 'zip'}
              className="w-3.5 h-3.5 rounded accent-[#00b8d4] disabled:opacity-40"
            />
            <span className="text-[11px] text-slate-400">{t.autoSaveOnDrop}</span>
          </label>
        </AccordionSection>
      </div>
    </aside>
  );
};
