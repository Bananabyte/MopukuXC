import type {
  AiFramingSuggestion,
  AspectRatioOption,
  ImageAdjustments,
  ImageFramingOverrides,
  OutputFormat,
  ProcessingSettings,
} from '../types';

export const DEFAULT_ADJUSTMENTS: ImageAdjustments = {
  sharpness: 0,
  contrast: 0,
  brightness: 0,
  saturation: 0,
  temperature: 0,
};

export function hasActiveAdjustments(adj?: ImageAdjustments): boolean {
  if (!adj) return false;
  return (
    adj.sharpness !== 0 ||
    adj.contrast !== 0 ||
    adj.brightness !== 0 ||
    adj.saturation !== 0 ||
    adj.temperature !== 0
  );
}

export function hasCustomFraming(framing?: ImageFramingOverrides): boolean {
  if (!framing) return false;
  return (
    (framing.zoom !== undefined && framing.zoom > 100) ||
    (framing.edgeFadePercent !== undefined && framing.edgeFadePercent > 0) ||
    (framing.anchorX !== undefined && Math.abs(framing.anchorX - 0.5) > 0.01) ||
    (framing.anchorY !== undefined && Math.abs(framing.anchorY - 0.5) > 0.01)
  );
}

export function resolveImageSettings(
  settings: ProcessingSettings,
  framing?: ImageFramingOverrides
): ProcessingSettings {
  if (!framing) return settings;
  return {
    ...settings,
    ...(framing.zoom !== undefined ? { zoom: framing.zoom } : {}),
    ...(framing.anchorX !== undefined ? { anchorX: framing.anchorX } : {}),
    ...(framing.anchorY !== undefined ? { anchorY: framing.anchorY } : {}),
    ...(framing.edgeFadePercent !== undefined
      ? { edgeFadePercent: framing.edgeFadePercent }
      : {}),
  };
}

export function getRatioValue(
  aspect: AspectRatioOption,
  origW: number,
  origH: number,
  customW = 16,
  customH = 9
): number {
  switch (aspect) {
    case '1:1':
      return 1;
    case '16:9':
      return 16 / 9;
    case '4:3':
      return 4 / 3;
    case '5:4':
      return 5 / 4;
    case '1.9:1':
      return 1.9;
    case '9:16':
      return 9 / 16;
    case '3:4':
      return 3 / 4;
    case '4:5':
      return 4 / 5;
    case 'custom': {
      const w = Math.max(0.1, Number(customW) || 16);
      const h = Math.max(0.1, Number(customH) || 9);
      return w / h;
    }
    case 'original':
    default:
      return origW > 0 && origH > 0 ? origW / origH : 16 / 9;
  }
}

export function getAspectLabel(
  settings: Pick<ProcessingSettings, 'aspectRatio' | 'customAspectUnit' | 'customAspectW' | 'customAspectH'>
): string {
  if (settings.aspectRatio === 'original') return 'Original';
  if (settings.aspectRatio === 'custom') {
    if (settings.customAspectUnit === 'px') {
      const w = Math.max(1, Math.min(8192, Math.round(Number(settings.customAspectW) || 1920)));
      const h = Math.max(1, Math.min(8192, Math.round(Number(settings.customAspectH) || 1080)));
      return `${w}×${h}px`;
    }
    const w = Number(settings.customAspectW) || 16;
    const h = Number(settings.customAspectH) || 9;
    return `${w}:${h}`;
  }
  return settings.aspectRatio;
}

export function computeTargetDimensions(
  origW: number,
  origH: number,
  settings: ProcessingSettings
): { width: number; height: number } {
  if (settings.aspectRatio === 'custom' && settings.customAspectUnit === 'px') {
    return {
      width: Math.max(1, Math.min(8192, Math.round(Number(settings.customAspectW) || 1920))),
      height: Math.max(1, Math.min(8192, Math.round(Number(settings.customAspectH) || 1080))),
    };
  }

  const ratio = getRatioValue(
    settings.aspectRatio,
    origW,
    origH,
    settings.customAspectW,
    settings.customAspectH
  );

  let baseW = origW;
  let baseH = origH;

  if (settings.aspectRatio !== 'original') {
    if (origW / origH > ratio) {
      // Source is wider than target ratio
      if (settings.fitMode === 'crop') {
        baseW = Math.round(origH * ratio);
        baseH = origH;
      } else {
        baseW = origW;
        baseH = Math.round(origW / ratio);
      }
    } else {
      // Source is taller than target ratio
      if (settings.fitMode === 'crop') {
        baseW = origW;
        baseH = Math.round(origW / ratio);
      } else {
        baseH = origH;
        baseW = Math.round(origH * ratio);
      }
    }
  }

  let maxDim = 0;
  if (settings.resizePreset === 'custom') {
    maxDim = Math.max(64, Math.min(8192, Number(settings.customMaxWidth) || 1920));
  } else if (settings.resizePreset !== 'original') {
    maxDim = Number(settings.resizePreset);
  }

  if (maxDim > 0 && Math.max(baseW, baseH) > maxDim) {
    const scale = maxDim / Math.max(baseW, baseH);
    baseW = Math.max(1, Math.round(baseW * scale));
    baseH = Math.max(1, Math.round(baseH * scale));
  }

  return { width: baseW, height: baseH };
}

export const ACCEPTED_IMAGE_EXTENSIONS = new Set([
  'jpg',
  'jpeg',
  'png',
  'webp',
  'gif',
  'avif',
  'heic',
  'heif',
  'jxl',
  'bmp',
  'svg',
  'tif',
  'tiff',
]);

export function isAcceptedImageFile(file: File): boolean {
  if (file.type && file.type.startsWith('image/')) return true;
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  return ACCEPTED_IMAGE_EXTENSIONS.has(ext);
}

export function supportsTransparency(format: OutputFormat): boolean {
  return format === 'image/png' || format === 'image/gif' || format === 'image/svg+xml';
}

export function getExtensionForFormat(format: OutputFormat): string {
  switch (format) {
    case 'image/webp':
      return 'webp';
    case 'image/jpeg':
      return 'jpg';
    case 'image/png':
      return 'png';
    case 'image/gif':
      return 'gif';
    case 'image/avif':
      return 'avif';
    case 'image/heic':
      return 'heic';
    case 'image/jxl':
      return 'jxl';
    case 'image/svg+xml':
      return 'svg';
  }
}

export function getFormatShortLabel(format: OutputFormat): string {
  switch (format) {
    case 'image/webp':
      return 'WebP';
    case 'image/jpeg':
      return 'JPEG';
    case 'image/png':
      return 'PNG';
    case 'image/gif':
      return 'GIF';
    case 'image/avif':
      return 'AVIF';
    case 'image/heic':
      return 'HEIC';
    case 'image/jxl':
      return 'JXL';
    case 'image/svg+xml':
      return 'SVG';
  }
}

export function buildOutputFilename(originalName: string, settings: ProcessingSettings): string {
  const dotIdx = originalName.lastIndexOf('.');
  const base = dotIdx > 0 ? originalName.slice(0, dotIdx) : originalName;
  const safeBase = base.replace(/[^a-zA-Z0-9._-]/g, '_').replace(/_{2,}/g, '_');
  const safeSuffix = settings.suffix.replace(/[^a-zA-Z0-9_-]/g, '');
  const ext = getExtensionForFormat(settings.format);
  return `${safeBase}${safeSuffix}.${ext}`;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(kb >= 100 ? 0 : 1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

export function sampleEdgeGradient(img: HTMLImageElement): { start: string; end: string; angle: number } {
  try {
    const c = document.createElement('canvas');
    c.width = 24;
    c.height = 24;
    const ctx = c.getContext('2d');
    if (!ctx) return { start: '#1d222c', end: '#11141a', angle: 135 };
    ctx.drawImage(img, 0, 0, 24, 24);
    const left = ctx.getImageData(0, 0, 4, 24).data;
    const right = ctx.getImageData(20, 0, 4, 24).data;
    const avg = (data: Uint8ClampedArray) => {
      let r = 0, g = 0, b = 0, count = 0;
      for (let i = 0; i < data.length; i += 4) {
        r += data[i];
        g += data[i + 1];
        b += data[i + 2];
        count++;
      }
      const hex = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
      return `#${hex(r / count)}${hex(g / count)}${hex(b / count)}`;
    };
    return { start: avg(left), end: avg(right), angle: 135 };
  } catch {
    return { start: '#1d222c', end: '#11141a', angle: 135 };
  }
}

export function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Não foi possível carregar a imagem.'));
    img.src = src;
  });
}

function applyColorKeyTransparency(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  targetHex: string,
  tolerance: number
): void {
  const cleanHex = targetHex.replace('#', '');
  if (cleanHex.length !== 6) return;
  const tr = parseInt(cleanHex.slice(0, 2), 16);
  const tg = parseInt(cleanHex.slice(2, 4), 16);
  const tb = parseInt(cleanHex.slice(4, 6), 16);
  if ([tr, tg, tb].some(Number.isNaN)) return;

  const imgData = ctx.getImageData(0, 0, width, height);
  const d = imgData.data;
  // Max RGB Euclidean distance is ~441.67
  const threshold = (Math.max(0, Math.min(100, tolerance)) / 100) * 255;
  const feather = Math.max(8, threshold * 0.25);

  for (let i = 0; i < d.length; i += 4) {
    const dr = d[i] - tr;
    const dg = d[i + 1] - tg;
    const db = d[i + 2] - tb;
    const dist = Math.sqrt(dr * dr + dg * dg + db * db);
    if (dist <= threshold) {
      d[i + 3] = 0;
    } else if (dist < threshold + feather) {
      const alphaFactor = (dist - threshold) / feather;
      d[i + 3] = Math.round(d[i + 3] * alphaFactor);
    }
  }
  ctx.putImageData(imgData, 0, 0);
}

function applyImageAdjustments(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  adjustments?: ImageAdjustments
): void {
  if (!adjustments || !hasActiveAdjustments(adjustments)) return;

  const imgData = ctx.getImageData(0, 0, width, height);
  const d = imgData.data;

  const b = Math.max(-100, Math.min(100, adjustments.brightness || 0));
  const c = Math.max(-100, Math.min(100, adjustments.contrast || 0));
  const s = Math.max(-100, Math.min(100, adjustments.saturation || 0));
  const t = Math.max(-100, Math.min(100, adjustments.temperature || 0));
  const sharp = Math.max(0, Math.min(100, adjustments.sharpness || 0));

  const hasColorPass = b !== 0 || c !== 0 || s !== 0 || t !== 0;

  if (hasColorPass) {
    const bFactor = 1 + (b / 100) * 0.85;
    const cVal = (c / 100) * 128;
    const cFactor = (259 * (cVal + 255)) / (255 * (259 - cVal));
    const sFactor = 1 + s / 100;
    const tNorm = t / 100;
    const rShift = tNorm * 36;
    const gShift = tNorm * 8;
    const bShift = -tNorm * 36;

    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] === 0) continue;

      let r = d[i];
      let g = d[i + 1];
      let bl = d[i + 2];

      if (b !== 0) {
        r *= bFactor;
        g *= bFactor;
        bl *= bFactor;
      }

      if (c !== 0) {
        r = cFactor * (r - 128) + 128;
        g = cFactor * (g - 128) + 128;
        bl = cFactor * (bl - 128) + 128;
      }

      if (t !== 0) {
        r += rShift;
        g += gShift;
        bl += bShift;
      }

      if (s !== 0) {
        const lum = 0.2126 * r + 0.7152 * g + 0.0722 * bl;
        r = lum + (r - lum) * sFactor;
        g = lum + (g - lum) * sFactor;
        bl = lum + (bl - lum) * sFactor;
      }

      d[i] = r < 0 ? 0 : r > 255 ? 255 : Math.round(r);
      d[i + 1] = g < 0 ? 0 : g > 255 ? 255 : Math.round(g);
      d[i + 2] = bl < 0 ? 0 : bl > 255 ? 255 : Math.round(bl);
    }
  }

  if (sharp > 0 && width >= 3 && height >= 3) {
    const src = new Uint8ClampedArray(d);
    const amount = (sharp / 100) * 1.1;
    const centerWeight = 1 + 4 * amount;
    const stride = width * 4;

    for (let y = 1; y < height - 1; y++) {
      const rowOffset = y * stride;
      for (let x = 1; x < width - 1; x++) {
        const idx = rowOffset + x * 4;
        if (src[idx + 3] === 0) continue;

        const up = idx - stride;
        const down = idx + stride;
        const left = idx - 4;
        const right = idx + 4;

        for (let ch = 0; ch < 3; ch++) {
          const val =
            src[idx + ch] * centerWeight -
            amount * (src[up + ch] + src[down + ch] + src[left + ch] + src[right + ch]);
          d[idx + ch] = val < 0 ? 0 : val > 255 ? 255 : Math.round(val);
        }
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
}

export function drawProcessedCanvas(
  canvas: HTMLCanvasElement,
  img: HTMLImageElement,
  settings: ProcessingSettings,
  targetW: number,
  targetH: number,
  aiSuggestion?: AiFramingSuggestion,
  adjustments?: ImageAdjustments
): void {
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const origW = img.naturalWidth;
  const origH = img.naturalHeight;
  const srcRatio = origW / origH;
  const dstRatio = targetW / targetH;
  const useTransparent =
    Boolean(settings.transparentBg) && supportsTransparency(settings.format);

  const clampAnchor = (val: unknown): number => {
    const n = Number(val);
    if (!Number.isFinite(n)) return 0.5;
    return Math.min(1, Math.max(0, n));
  };

  const anchorX = clampAnchor(settings.anchorX);
  const anchorY = clampAnchor(settings.anchorY);
  const zoomScale = Math.max(1, Math.min(3, (Number(settings.zoom) || 100) / 100));

  ctx.clearRect(0, 0, targetW, targetH);

  // If aspect ratios match within tiny tolerance, draw directly (zoomed around focal anchor)
  if (Math.abs(srcRatio - dstRatio) < 0.005) {
    if (!useTransparent) {
      ctx.fillStyle = settings.solidColor || '#171a1e';
      ctx.fillRect(0, 0, targetW, targetH);
    }
    if (zoomScale > 1.001) {
      const sw = origW / zoomScale;
      const sh = origH / zoomScale;
      const sx = (origW - sw) * anchorX;
      const sy = (origH - sh) * anchorY;
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetW, targetH);
    } else {
      ctx.drawImage(img, 0, 0, targetW, targetH);
    }
    if (useTransparent && settings.removeColorKey) {
      applyColorKeyTransparency(ctx, targetW, targetH, settings.colorKeyHex, settings.colorKeyTolerance);
    }
    applyImageAdjustments(ctx, targetW, targetH, adjustments);
    return;
  }

  if (settings.fitMode === 'crop') {
    let sw = origW;
    let sh = origH;
    if (srcRatio > dstRatio) {
      sw = origH * dstRatio;
    } else {
      sh = origW / dstRatio;
    }
    sw /= zoomScale;
    sh /= zoomScale;
    const sx = (origW - sw) * anchorX;
    const sy = (origH - sh) * anchorY;

    if (!useTransparent) {
      ctx.fillStyle = settings.solidColor || '#171a1e';
      ctx.fillRect(0, 0, targetW, targetH);
    }
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetW, targetH);
    if (useTransparent && settings.removeColorKey) {
      applyColorKeyTransparency(ctx, targetW, targetH, settings.colorKeyHex, settings.colorKeyTolerance);
    }
    applyImageAdjustments(ctx, targetW, targetH, adjustments);
    return;
  }

  // Compute contained foreground rect (then apply user zoom inside the placeholder)
  let baseFgW = targetW;
  let baseFgH = targetH;
  if (srcRatio > dstRatio) {
    baseFgH = targetW / srcRatio;
  } else {
    baseFgW = targetH * srcRatio;
  }
  const fgW = baseFgW * zoomScale;
  const fgH = baseFgH * zoomScale;
  const fgX = fgW <= targetW ? (targetW - fgW) / 2 : (targetW - fgW) * anchorX;
  const fgY = fgH <= targetH ? (targetH - fgH) / 2 : (targetH - fgH) * anchorY;

  const edgeFadePct = Math.max(0, Math.min(50, Number(settings.edgeFadePercent) || 0)) / 100;
  const fadeHoriz = fgX > 0.5 && edgeFadePct > 0;
  const fadeVert = fgY > 0.5 && edgeFadePct > 0;
  const useEdgeFade = fadeHoriz || fadeVert;

  const addSmoothFadeStops = (grad: CanvasGradient, p: number) => {
    const c = Math.min(0.5, p);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(c * 0.25, 'rgba(0,0,0,0.16)');
    grad.addColorStop(c * 0.5, 'rgba(0,0,0,0.5)');
    grad.addColorStop(c * 0.75, 'rgba(0,0,0,0.84)');
    grad.addColorStop(c, 'rgba(0,0,0,1)');
    if (c < 0.5) {
      grad.addColorStop(1 - c, 'rgba(0,0,0,1)');
    }
    grad.addColorStop(1 - c * 0.75, 'rgba(0,0,0,0.84)');
    grad.addColorStop(1 - c * 0.5, 'rgba(0,0,0,0.5)');
    grad.addColorStop(1 - c * 0.25, 'rgba(0,0,0,0.16)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
  };

  const drawForeground = (withChromaKey = false) => {
    if (!useEdgeFade && !withChromaKey) {
      ctx.drawImage(img, fgX, fgY, fgW, fgH);
      return;
    }

    const scaleCap = Math.min(1, 4096 / Math.max(fgW, fgH));
    const fw = Math.max(1, Math.round(fgW * scaleCap));
    const fh = Math.max(1, Math.round(fgH * scaleCap));
    const fgCanvas = document.createElement('canvas');
    fgCanvas.width = fw;
    fgCanvas.height = fh;
    const fctx = fgCanvas.getContext('2d');
    if (!fctx) {
      ctx.drawImage(img, fgX, fgY, fgW, fgH);
      return;
    }

    fctx.imageSmoothingEnabled = true;
    fctx.imageSmoothingQuality = 'high';
    fctx.drawImage(img, 0, 0, fw, fh);

    if (withChromaKey) {
      applyColorKeyTransparency(fctx, fw, fh, settings.colorKeyHex, settings.colorKeyTolerance);
    }

    if (fadeHoriz) {
      const gH = fctx.createLinearGradient(0, 0, fw, 0);
      addSmoothFadeStops(gH, edgeFadePct);
      fctx.globalCompositeOperation = 'destination-in';
      fctx.fillStyle = gH;
      fctx.fillRect(0, 0, fw, fh);
      fctx.globalCompositeOperation = 'source-over';
    }

    if (fadeVert) {
      const gV = fctx.createLinearGradient(0, 0, 0, fh);
      addSmoothFadeStops(gV, edgeFadePct);
      fctx.globalCompositeOperation = 'destination-in';
      fctx.fillStyle = gV;
      fctx.fillRect(0, 0, fw, fh);
      fctx.globalCompositeOperation = 'source-over';
    }

    ctx.drawImage(fgCanvas, fgX, fgY, fgW, fgH);
  };

  // Transparent background padding for PNG / GIF / SVG
  if (useTransparent) {
    drawForeground(Boolean(settings.removeColorKey));
    applyImageAdjustments(ctx, targetW, targetH, adjustments);
    return;
  }

  if (settings.fitMode === 'solid') {
    ctx.fillStyle = settings.solidColor || '#171a1e';
    ctx.fillRect(0, 0, targetW, targetH);
    drawForeground(false);
    applyImageAdjustments(ctx, targetW, targetH, adjustments);
    return;
  }

  if (settings.fitMode === 'ai-gradient') {
    const fallback = sampleEdgeGradient(img);
    const c1 = aiSuggestion?.bgColorStart ?? fallback.start;
    const c2 = aiSuggestion?.bgColorEnd ?? fallback.end;
    const angleDeg = aiSuggestion?.gradientAngle ?? fallback.angle;
    const rad = ((angleDeg - 90) * Math.PI) / 180;
    const halfDiag = Math.sqrt(targetW * targetW + targetH * targetH) / 2;
    const cx = targetW / 2;
    const cy = targetH / 2;
    const grad = ctx.createLinearGradient(
      cx - Math.cos(rad) * halfDiag,
      cy - Math.sin(rad) * halfDiag,
      cx + Math.cos(rad) * halfDiag,
      cy + Math.sin(rad) * halfDiag
    );
    grad.addColorStop(0, c1);
    grad.addColorStop(1, c2);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, targetW, targetH);

    // Subtle soft ambient halo only when image has crisp edges (skip with edge fade)
    if (!useEdgeFade) {
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.42)';
      ctx.shadowBlur = Math.max(14, Math.min(48, targetW * 0.025));
      drawForeground(false);
      ctx.restore();
    } else {
      drawForeground(false);
    }
    applyImageAdjustments(ctx, targetW, targetH, adjustments);
    return;
  }

  if (settings.fitMode === 'blur') {
    const blurPx = aiSuggestion?.blurRadius ?? settings.blurRadius;
    const scaledBlur = Math.max(8, Math.round((blurPx / 1000) * Math.max(targetW, targetH)));

    ctx.save();
    ctx.filter = `blur(${scaledBlur}px) saturate(1.12) brightness(0.82)`;
    // Draw cover-fitted background with slight overscan so blurred edges don't bleed transparent
    const pad = scaledBlur * 2.2;
    let bgW = targetW + pad * 2;
    let bgH = targetH + pad * 2;
    if (srcRatio > bgW / bgH) {
      bgW = bgH * srcRatio;
    } else {
      bgH = bgW / srcRatio;
    }
    ctx.drawImage(img, (targetW - bgW) / 2, (targetH - bgH) / 2, bgW, bgH);
    ctx.restore();

    // Very subtle vignette for visual separation
    const vig = ctx.createRadialGradient(
      targetW / 2,
      targetH / 2,
      Math.min(fgW, fgH) * 0.35,
      targetW / 2,
      targetH / 2,
      Math.max(targetW, targetH) * 0.72
    );
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(0,0,0,0.28)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, targetW, targetH);

    drawForeground(false);
    applyImageAdjustments(ctx, targetW, targetH, adjustments);
    return;
  }

  // Default: 'mirror' — seamless mirrored edge-extension outpaint fill
  const edgeBlur = Math.max(10, Math.round(Math.max(targetW, targetH) * 0.018));
  ctx.save();
  ctx.filter = `blur(${edgeBlur}px) saturate(1.06)`;
  // Horizontal extension (left & right mirror strips)
  if (fgX > 0.5) {
    const stripW = Math.min(origW, Math.max(16, Math.round(origW * 0.32)));
    // Left mirror
    ctx.save();
    ctx.translate(fgX, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(img, 0, 0, stripW, origH, -8, -edgeBlur, fgX + 16, targetH + edgeBlur * 2);
    ctx.restore();
    // Right mirror
    ctx.save();
    ctx.translate(fgX + fgW, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(img, origW - stripW, 0, stripW, origH, -fgX - 8, -edgeBlur, fgX + 16, targetH + edgeBlur * 2);
    ctx.restore();
  }
  // Vertical extension (top & bottom mirror strips)
  if (fgY > 0.5) {
    const stripH = Math.min(origH, Math.max(16, Math.round(origH * 0.32)));
    // Top mirror
    ctx.save();
    ctx.translate(0, fgY);
    ctx.scale(1, -1);
    ctx.drawImage(img, 0, 0, origW, stripH, -edgeBlur, -8, targetW + edgeBlur * 2, fgY + 16);
    ctx.restore();
    // Bottom mirror
    ctx.save();
    ctx.translate(0, fgY + fgH);
    ctx.scale(1, -1);
    ctx.drawImage(img, 0, origH - stripH, origW, stripH, -edgeBlur, -fgY - 8, targetW + edgeBlur * 2, fgY + 16);
    ctx.restore();
  }
  ctx.restore();

  // Sharp original image layered cleanly in center (or feathered seamlessly into edges)
  drawForeground(false);
  applyImageAdjustments(ctx, targetW, targetH, adjustments);
}

export async function decodeFileForPreview(file: File): Promise<{
  previewUrl: string;
  width: number;
  height: number;
  revokeOnCleanup: boolean;
}> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImageElement(objectUrl);
    return {
      previewUrl: objectUrl,
      width: img.naturalWidth,
      height: img.naturalHeight,
      revokeOnCleanup: true,
    };
  } catch {
    URL.revokeObjectURL(objectUrl);
    // Fallback to server-side ImageMagick decode for HEIC/HEIF/AVIF/JXL
    const base64 = await blobToBase64(file);
    const res = await fetch('/api/image/decode', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ imageBase64: base64, filename: file.name }),
    });
    const data = await res.json();
    if (!res.ok || !data.dataUrl) {
      throw new Error(data.error || `Formato ${file.name} não suportado neste navegador.`);
    }
    const img = await loadImageElement(data.dataUrl);
    return {
      previewUrl: data.dataUrl,
      width: img.naturalWidth,
      height: img.naturalHeight,
      revokeOnCleanup: false,
    };
  }
}

export async function processImageToBlob(
  srcUrl: string,
  settings: ProcessingSettings,
  aiSuggestion?: AiFramingSuggestion,
  adjustments?: ImageAdjustments
): Promise<{
  blob: Blob;
  width: number;
  height: number;
  thumbnailDataUrl: string;
}> {
  const img = await loadImageElement(srcUrl);
  const { width, height } = computeTargetDimensions(img.naturalWidth, img.naturalHeight, settings);

  const canvas = document.createElement('canvas');
  drawProcessedCanvas(canvas, img, settings, width, height, aiSuggestion, adjustments);

  const serverFormats: OutputFormat[] = ['image/gif', 'image/avif', 'image/heic', 'image/jxl'];
  let blob: Blob;

  if (settings.format === 'image/svg+xml') {
    const pngDataUrl = canvas.toDataURL('image/png');
    const svg = [
      `<?xml version="1.0" encoding="UTF-8"?>`,
      `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`,
      `  <image width="${width}" height="${height}" href="${pngDataUrl}" />`,
      `</svg>`,
    ].join('\n');
    blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  } else if (serverFormats.includes(settings.format)) {
    // Export lossless RGBA PNG from canvas and encode via server ImageMagick (preserves transparency for GIF)
    const pngDataUrl = canvas.toDataURL('image/png');
    const res = await fetch('/api/image/encode', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        imageBase64: pngDataUrl,
        targetMime: settings.format,
        quality: settings.quality,
        transparent: Boolean(settings.transparentBg) && supportsTransparency(settings.format),
      }),
    });
    const data = await res.json();
    if (!res.ok || !data.dataBase64) {
      throw new Error(data.error || 'Falha ao converter imagem no servidor.');
    }
    const binary = atob(data.dataBase64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    blob = new Blob([bytes], { type: settings.format });
  } else {
    const quality = settings.format === 'image/png' ? undefined : settings.quality;
    blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => {
          if (b) resolve(b);
          else reject(new Error('Falha ao codificar imagem.'));
        },
        settings.format,
        quality
      );
    });
  }

  // Compact thumbnail for IndexedDB history
  const thumbCanvas = document.createElement('canvas');
  const maxThumb = 240;
  const scale = Math.min(1, maxThumb / Math.max(width, height));
  thumbCanvas.width = Math.max(1, Math.round(width * scale));
  thumbCanvas.height = Math.max(1, Math.round(height * scale));
  const tctx = thumbCanvas.getContext('2d');
  if (tctx) {
    tctx.drawImage(canvas, 0, 0, thumbCanvas.width, thumbCanvas.height);
  }
  const thumbnailDataUrl = thumbCanvas.toDataURL('image/webp', 0.72);

  return { blob, width, height, thumbnailDataUrl };
}

export async function createThumbFromFile(url: string, maxSide = 160): Promise<string> {
  const img = await loadImageElement(url);
  const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(img.naturalWidth * scale));
  c.height = Math.max(1, Math.round(img.naturalHeight * scale));
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.drawImage(img, 0, 0, c.width, c.height);
  }
  return c.toDataURL('image/webp', 0.72);
}

export async function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Falha ao converter arquivo para base64.'));
      }
    };
    reader.onerror = () => reject(new Error('Falha na leitura do arquivo.'));
    reader.readAsDataURL(blob);
  });
}

export async function createAnalysisPayload(srcUrl: string): Promise<{ base64: string; mimeType: string }> {
  const img = await loadImageElement(srcUrl);
  const maxSide = 768;
  const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(img.naturalWidth * scale));
  c.height = Math.max(1, Math.round(img.naturalHeight * scale));
  const ctx = c.getContext('2d');
  if (ctx) ctx.drawImage(img, 0, 0, c.width, c.height);
  return {
    base64: c.toDataURL('image/jpeg', 0.8),
    mimeType: 'image/jpeg',
  };
}
