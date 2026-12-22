import React from 'react';
import {
  Sparkles,
  Loader2,
  X,
  ArrowLeftRight,
} from 'lucide-react';
import type {
  AspectRatioOption,
  DestinationType,
  FitMode,
  OutputFormat,
  ProcessingSettings,
  ResizePreset,
} from '../types';

import type { Translation } from '../lib/i18n';
import { getFormatShortLabel, supportsTransparency } from '../lib/imageProcessor';

interface InspectorSidebarProps {
  t: Translation;
  settings: ProcessingSettings;
  onChange: (patch: Partial<ProcessingSettings>) => void;
  destination: DestinationType;
  destinationSummary: string;
  onOpenDestinations: () => void;
  canAnalyzeAi: boolean;
  isAnalyzingAi: boolean;
  onAnalyzeAi: () => void;
  onCloseDrawer: () => void;
}

const BASE_ASPECT_OPTIONS: { id: AspectRatioOption; label: string }[] = [
  { id: 'original', label: 'Original' },
  { id: '1:1', label: '1:1' },
  { id: 'custom', label: 'Custom' },
];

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

const RESIZE_OPTIONS: { id: ResizePreset; label: string }[] = [
  { id: 'original', label: 'Orig.' },
  { id: '3840', label: '4K' },
  { id: '1920', label: '1920' },
  { id: '1280', label: '1280' },
  { id: '1080', label: '1080' },
  { id: 'custom', label: 'Custom' },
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

export const InspectorSidebar: React.FC<InspectorSidebarProps> = ({
  t,
  settings,
  onChange,
  destination,
  destinationSummary,
  onOpenDestinations,
  canAnalyzeAi,
  isAnalyzingAi,
  onAnalyzeAi,
  onCloseDrawer,
}) => {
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

      <div className="flex-1 overflow-y-auto p-3 space-y-4">
        {/* Aspect Ratio */}
        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-slate-400">{t.aspectRatio}</span>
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
        </section>

        {/* Fit & Fill */}
        <section className="pt-3 border-t border-[#2d323a]">
          <div className="text-[11px] font-medium text-slate-400 mb-1.5">
            {t.fitAndBg}
          </div>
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
            className="mt-2.5 w-full flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded text-[11.5px] font-semibold bg-[#00b8d4] hover:bg-[#22cbe6] text-[#0b121a] disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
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

          {settings.fitMode === 'crop' && settings.aspectRatio !== 'original' && (
            <div className="mt-3">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] text-slate-400">{t.focalPoint}</span>
                <span className="text-[10.5px] font-mono tabular-nums text-slate-400">
                  {Math.round(settings.anchorX * 100)}%, {Math.round(settings.anchorY * 100)}%
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1 w-24">
                {ANCHOR_POINTS.map((pt) => {
                  const isSelected =
                    Math.abs(settings.anchorX - pt.x) < 0.1 &&
                    Math.abs(settings.anchorY - pt.y) < 0.1;
                  return (
                    <button
                      key={pt.label}
                      type="button"
                      title={pt.label}
                      aria-label={pt.label}
                      onClick={() => onChange({ anchorX: pt.x, anchorY: pt.y })}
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
          )}

          {settings.fitMode === 'blur' && (
            <div className="mt-3">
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
            <div className="mt-3">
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
        </section>

        {/* Format & Size */}
        <section className="pt-3 border-t border-[#2d323a] space-y-3">
          <div>
            <div className="text-[11px] font-medium text-slate-400 mb-1.5">{t.format}</div>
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
                          <span className="text-[10.5px] font-mono tabular-nums text-slate-300">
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
        </section>

        {/* Active Destination */}
        <section className="pt-3 border-t border-[#2d323a]">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[11px] font-medium text-slate-400">{t.activeDestination}</span>
            <button
              type="button"
              onClick={onOpenDestinations}
              className="text-[11px] text-[#00b8d4] hover:text-[#4dd7ee] transition-colors"
            >
              {t.configure}
            </button>
          </div>
          <div className="text-[11.5px] text-slate-200 truncate" title={destinationSummary}>
            {destinationSummary}
          </div>

          <label className="mt-2.5 flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={settings.autoSaveOnDrop}
              onChange={(e) => onChange({ autoSaveOnDrop: e.target.checked })}
              disabled={destination === 'zip'}
              className="w-3.5 h-3.5 rounded accent-[#00b8d4] disabled:opacity-40"
            />
            <span className="text-[11px] text-slate-400">{t.autoSaveOnDrop}</span>
          </label>
        </section>
      </div>
    </aside>
  );
};
