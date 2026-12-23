import React, { useEffect, useRef, useState } from 'react';
import {
  Upload,
  Sparkles,
} from 'lucide-react';
import type { ProcessingSettings, QueuedImage } from '../types';
import {
  computeTargetDimensions,
  drawProcessedCanvas,
  loadImageElement,
  resolveImageSettings,
} from '../lib/imageProcessor';
import { MopukuFullLogo } from './MopukuLogo';

import type { Translation } from '../lib/i18n';

interface PreviewCanvasProps {
  t: Translation;
  image: QueuedImage | null;
  settings: ProcessingSettings;
  isDraggingOver: boolean;
  compareMode: boolean;
  onAddFilesClick: () => void;
  onMetricsUpdate?: (metrics: {
    targetWidth: number;
    targetHeight: number;
    estimatedBytes: number | null;
  }) => void;
}

export const PreviewCanvas: React.FC<PreviewCanvasProps> = ({
  t,
  image,
  settings,
  isDraggingOver,
  compareMode,
  onAddFilesClick,
  onMetricsUpdate,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [splitPos, setSplitPos] = useState(50);

  useEffect(() => {
    let cancelled = false;

    if (!image) {
      return;
    }

    (async () => {
      try {
        const img = await loadImageElement(image.previewUrl);
        if (cancelled) return;
        const effectiveSettings = resolveImageSettings(settings, image.framing);
        const dims = computeTargetDimensions(img.naturalWidth, img.naturalHeight, effectiveSettings);
        onMetricsUpdate?.({
          targetWidth: dims.width,
          targetHeight: dims.height,
          estimatedBytes: null,
        });

        const canvas = canvasRef.current;
        if (!canvas) return;
        const previewMax = 1280;
        const scale = Math.min(1, previewMax / Math.max(dims.width, dims.height));
        const pw = Math.max(1, Math.round(dims.width * scale));
        const ph = Math.max(1, Math.round(dims.height * scale));
        drawProcessedCanvas(
          canvas,
          img,
          effectiveSettings,
          pw,
          ph,
          image.aiSuggestion,
          image.adjustments
        );

        const nativeEstimateFormats = new Set([
          'image/webp',
          'image/jpeg',
          'image/png',
          'image/svg+xml',
        ]);
        if (nativeEstimateFormats.has(settings.format)) {
          const isSvg = settings.format === 'image/svg+xml';
          const encodeMime = isSvg ? 'image/png' : settings.format;
          const quality = encodeMime === 'image/png' ? undefined : settings.quality;
          canvas.toBlob(
            (blob) => {
              if (!cancelled && blob) {
                const areaRatio = (dims.width * dims.height) / (pw * ph);
                const svgFactor = isSvg ? 1.34 : 1;
                onMetricsUpdate?.({
                  targetWidth: dims.width,
                  targetHeight: dims.height,
                  estimatedBytes: Math.round(blob.size * svgFactor * Math.max(1, areaRatio * 0.92)),
                });
              }
            },
            encodeMime,
            quality
          );
        }
      } catch {
        // Ignore transient unload errors
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [image, settings, onMetricsUpdate]);

  if (!image) {
    return (
      <div
        className={`flex-1 flex flex-col items-center justify-center p-6 transition-colors ${
          isDraggingOver ? 'bg-[#00b8d4]/10' : 'bg-[#22262d]'
        }`}
      >
        <div
          className={`w-full max-w-lg rounded-lg border border-dashed px-8 py-10 text-center transition-colors ${
            isDraggingOver
              ? 'border-[#00b8d4] bg-[#00b8d4]/10'
              : 'border-[#383e47] bg-[#1d2025]/70'
          }`}
        >
          <MopukuFullLogo className="w-56 h-auto mx-auto mb-4" />
          <p className="text-[13px] text-slate-400 leading-relaxed max-w-sm mx-auto mb-5">
            {t.emptyHeadline}
          </p>
          <button
            type="button"
            onClick={onAddFilesClick}
            className="inline-flex items-center gap-2 px-4 py-2 rounded text-[12.5px] font-semibold bg-[#00b8d4] hover:bg-[#22cbe6] text-[#0b121a] transition-colors whitespace-nowrap"
          >
            <Upload className="w-4 h-4" aria-hidden="true" />
            <span>{t.emptyAction}</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`flex-1 min-h-0 flex flex-col bg-[#22262d] transition-colors ${
        isDraggingOver ? 'ring-2 ring-inset ring-[#00b8d4] bg-[#00b8d4]/5' : ''
      }`}
    >
      <div className="flex-1 min-h-0 flex items-center justify-center p-4 lg:p-6 overflow-hidden relative">
        <div className="relative max-w-full max-h-full flex items-center justify-center checkerboard-dark rounded border border-[#343a44] shadow-2xl shadow-black/45 overflow-hidden">
          <canvas
            ref={canvasRef}
            className="block max-w-full max-h-[calc(100vh-270px)] w-auto h-auto object-contain"
          />

          {compareMode && (
            <>
              <div
                className="absolute inset-0 overflow-hidden pointer-events-none"
                style={{ clipPath: `inset(0 ${100 - splitPos}% 0 0)` }}
              >
                <img
                  src={image.previewUrl}
                  alt={`Original ${image.name}`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain bg-[#12151a]"
                />
              </div>
              <div
                className="absolute top-0 bottom-0 w-px bg-[#00b8d4] pointer-events-none"
                style={{ left: `${splitPos}%` }}
              />
              <input
                type="range"
                min={0}
                max={100}
                value={splitPos}
                onChange={(e) => setSplitPos(Number(e.target.value))}
                aria-label={t.compareBeforeAfter}
                className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize"
              />
            </>
          )}
        </div>
      </div>

      {image.aiSuggestion && (
        <div className="px-4 py-1.5 border-t border-[#2d323a] bg-[#1a222b] flex items-center gap-2 text-[11.5px] text-slate-300">
          <Sparkles className="w-3.5 h-3.5 text-[#00b8d4] shrink-0" aria-hidden="true" />
          <span className="truncate">{image.aiSuggestion.note}</span>
          <span aria-hidden="true" className="text-slate-500">·</span>
          <span className="font-mono text-[11px] text-slate-400 shrink-0 tabular-nums">
            {t.focalPoint} {Math.round(image.aiSuggestion.anchorX * 100)}%,{' '}
            {Math.round(image.aiSuggestion.anchorY * 100)}%
          </span>
          <span
            className="w-3.5 h-3.5 rounded-sm border border-white/20 shrink-0"
            style={{
              background: `linear-gradient(${image.aiSuggestion.gradientAngle}deg, ${image.aiSuggestion.bgColorStart}, ${image.aiSuggestion.bgColorEnd})`,
            }}
            title={`${image.aiSuggestion.bgColorStart} → ${image.aiSuggestion.bgColorEnd}`}
          />
        </div>
      )}
    </div>
  );
};
