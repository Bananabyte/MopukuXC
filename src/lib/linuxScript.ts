import type { ImageAdjustments, ProcessingSettings, RemoteProfile } from '../types';
import { getExtensionForFormat } from './imageProcessor';

export function generateLinuxBatchScript(
  settings: ProcessingSettings,
  remote: RemoteProfile,
  includeRemoteSync: boolean,
  adjustments?: ImageAdjustments
): string {
  const ext = getExtensionForFormat(settings.format);
  const quality = Math.max(1, Math.min(100, Math.round((Number(settings.quality) || 0.86) * 100)));
  const maxWidth =
    settings.resizePreset === 'custom'
      ? Math.max(64, Math.min(16384, Math.round(Number(settings.customMaxWidth) || 1920)))
      : settings.resizePreset === 'original'
      ? 0
      : Math.max(64, Math.min(16384, Math.round(Number(settings.resizePreset) || 1920)));
  const safeHex = /^#[0-9a-fA-F]{6}$/.test(settings.solidColor || '')
    ? settings.solidColor
    : '#14161b';

  const isCustomPx = settings.aspectRatio === 'custom' && settings.customAspectUnit === 'px';
  let resizeFlag = '';
  if (!isCustomPx && maxWidth > 0) {
    resizeFlag = `-resize '${maxWidth}x${maxWidth}>'`;
  }

  let geometryStep = '';
  if (isCustomPx) {
    const pw = Math.max(1, Math.min(8192, Math.round(Number(settings.customAspectW) || 1920)));
    const ph = Math.max(1, Math.min(8192, Math.round(Number(settings.customAspectH) || 1080)));
    if (settings.fitMode === 'crop') {
      geometryStep = `-gravity center -resize ${pw}x${ph}^ -extent ${pw}x${ph}`;
    } else if (settings.fitMode === 'solid') {
      geometryStep = `-resize ${pw}x${ph} -background "${safeHex}" -gravity center -extent ${pw}x${ph}`;
    } else {
      geometryStep = `\\( +clone -resize ${pw}x${ph}^ -gravity center -extent ${pw}x${ph} -blur 0x18 -modulate 92,110 \\) +swap -gravity center -resize ${pw}x${ph} -compose over -composite`;
    }
  } else if (settings.aspectRatio !== 'original') {
    let ratio = settings.aspectRatio as string;
    if (settings.aspectRatio === 'custom') {
      const cw = Math.max(0.1, Number(settings.customAspectW) || 16);
      const ch = Math.max(0.1, Number(settings.customAspectH) || 9);
      ratio = `${Math.round(cw * 100)}:${Math.round(ch * 100)}`;
    } else if (settings.aspectRatio === '1.9:1') {
      ratio = '19:10';
    }
    if (settings.fitMode === 'crop') {
      geometryStep = `-gravity center -crop ${ratio} +repage`;
    } else if (settings.fitMode === 'solid') {
      geometryStep = `\\( +clone -background "${safeHex}" -flatten \\) -gravity center -extent ${ratio}`;
    } else {
      // Adaptive blurred backdrop approximation via ImageMagick
      geometryStep = `\\( +clone -resize 1200x1200^ -gravity center -extent ${ratio} -blur 0x18 -modulate 92,110 \\) +swap -gravity center -compose over -composite`;
    }
  }

  const adjFlags: string[] = [];
  if (adjustments) {
    const b = Math.round(Math.max(-100, Math.min(100, adjustments.brightness || 0)) * 0.6);
    const c = Math.round(Math.max(-100, Math.min(100, adjustments.contrast || 0)) * 0.6);
    if (b !== 0 || c !== 0) {
      adjFlags.push(`-brightness-contrast ${b}x${c}`);
    }
    if (adjustments.saturation) {
      const satVal = Math.max(0, Math.min(200, Math.round(100 + adjustments.saturation)));
      adjFlags.push(`-modulate 100,${satVal},100`);
    }
    if (adjustments.temperature) {
      const tNorm = Math.max(-1, Math.min(1, adjustments.temperature / 100));
      const rGain = (1 + tNorm * 0.14).toFixed(2);
      const bGain = (1 - tNorm * 0.14).toFixed(2);
      adjFlags.push(`-color-matrix "${rGain} 0 0 0 1 0 0 0 ${bGain}"`);
    }
    if (adjustments.sharpness && adjustments.sharpness > 0) {
      const sigma = (0.5 + (adjustments.sharpness / 100) * 1.5).toFixed(2);
      adjFlags.push(`-sharpen 0x${sigma}`);
    }
  }
  const adjFlagStr = adjFlags.join(' ');

  const alphaFlag =
    settings.transparentBg &&
    (settings.format === 'image/png' ||
      settings.format === 'image/gif' ||
      settings.format === 'image/svg+xml')
      ? settings.format === 'image/gif'
        ? '-alpha on -dispose background'
        : '-alpha on'
      : '';

  const convertCmd =
    settings.format === 'image/svg+xml'
      ? `  tmp_png="$(mktemp --suffix=.png)"\n  convert "$img" -auto-orient ${resizeFlag} ${geometryStep} ${adjFlagStr} ${alphaFlag} "$tmp_png"\n  dims="$(identify -format '%w %h' "$tmp_png")"\n  w="\${dims%% *}"\n  h="\${dims##* }"\n  b64="$(base64 -w 0 "$tmp_png")"\n  printf '<?xml version="1.0" encoding="UTF-8"?>\\n<svg xmlns="http://www.w3.org/2000/svg" width="%s" height="%s" viewBox="0 0 %s %s">\\n  <image width="%s" height="%s" href="data:image/png;base64,%s" />\\n</svg>\\n' "$w" "$h" "$w" "$h" "$w" "$h" "$b64" > "$dest"\n  rm -f "$tmp_png"`
      : `  convert "$img" -auto-orient ${resizeFlag} ${geometryStep} ${adjFlagStr} ${alphaFlag} -quality ${quality} "$dest"`;

  const lines = [
    '#!/usr/bin/env bash',
    '# Script gerado pelo MopukuXC para Ubuntu / Debian',
    '# Dependências: sudo apt install imagemagick libheif-examples libjxl-tools lftp',
    '',
    'set -euo pipefail',
    '',
    'INPUT_DIR="${1:-./entrada}"',
    'OUTPUT_DIR="${2:-./exportados}"',
    `SUFFIX="${settings.suffix.replace(/[^a-zA-Z0-9_-]/g, '')}"`,
    'mkdir -p "$OUTPUT_DIR"',
    '',
    'shopt -s nullglob nocaseglob',
    'for img in "$INPUT_DIR"/*.{jpg,jpeg,png,webp,gif,avif,heic,heif,jxl,bmp}; do',
    '  base="$(basename "$img")"',
    '  name="${base%.*}"',
    `  dest="$OUTPUT_DIR/\${name}\${SUFFIX}.${ext}"`,
    '  echo "Processando: $base -> $(basename "$dest")"',
    convertCmd,
    'done',
    '',
    'echo "Concluído! Imagens salvas em $OUTPUT_DIR"',
  ];

  if (includeRemoteSync && remote.host.trim()) {
    const safeProto =
      remote.protocol === 'ftp' || remote.protocol === 'ftps' || remote.protocol === 'sftp'
        ? remote.protocol
        : 'sftp';
    const safeHost = remote.host.trim().replace(/[^a-zA-Z0-9.-]/g, '');
    const safeUser = remote.username.trim().replace(/[^a-zA-Z0-9._-]/g, '');
    const rawDir = remote.remoteDir.trim().replace(/\\/g, '/');
    const dirSegments = rawDir
      .split('/')
      .map((s) => s.replace(/[^a-zA-Z0-9._-]/g, ''))
      .filter((s) => s.length > 0 && s !== '.' && s !== '..');
    const safeDir = '/' + dirSegments.join('/');
    const parsedPort = Number(remote.port);
    const port =
      Number.isInteger(parsedPort) && parsedPort >= 1 && parsedPort <= 65535
        ? String(parsedPort)
        : safeProto === 'sftp'
        ? '22'
        : '21';

    lines.push('');
    lines.push('# Sincronização remota (informe sua senha no prompt seguro)');
    lines.push(
      `lftp -u "${safeUser}" "${safeProto}://${safeHost}:${port}" -e "mirror -R \\"$OUTPUT_DIR\\" \\"${safeDir}\\"; bye"`
    );
  }

  return lines.filter((l, i, arr) => !(l === '' && arr[i - 1] === '')).join('\n');
}

export function generateDesktopEntry(): string {
  return `[Desktop Entry]
Name=MopukuXC Batch Processor
Comment=Tratamento e exportação de imagens em lote para Ubuntu e Debian
Exec=bash -c "$HOME/.local/bin/framelx-batch.sh %F"
Icon=applications-graphics
Terminal=true
Type=Application
Categories=Graphics;Photography;Utility;
MimeType=image/jpeg;image/png;image/webp;
`;
}
