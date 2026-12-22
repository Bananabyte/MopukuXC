import type { ProcessingSettings, RemoteProfile } from '../types';
import { getExtensionForFormat } from './imageProcessor';

export function generateLinuxBatchScript(
  settings: ProcessingSettings,
  remote: RemoteProfile,
  includeRemoteSync: boolean
): string {
  const ext = getExtensionForFormat(settings.format);
  const quality = Math.round(settings.quality * 100);
  const maxWidth =
    settings.resizePreset === 'custom'
      ? Math.max(64, settings.customMaxWidth || 1920)
      : settings.resizePreset === 'original'
      ? 0
      : Number(settings.resizePreset);

  let resizeFlag = '';
  if (maxWidth > 0) {
    resizeFlag = `-resize '${maxWidth}x${maxWidth}>'`;
  }

  let geometryStep = '';
  if (settings.aspectRatio !== 'original') {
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
      const hex = settings.solidColor || '#14161b';
      geometryStep = `\\( +clone -background "${hex}" -flatten \\) -gravity center -extent ${ratio}`;
    } else {
      // Adaptive blurred backdrop approximation via ImageMagick
      geometryStep = `\\( +clone -resize 1200x1200^ -gravity center -extent ${ratio} -blur 0x18 -modulate 92,110 \\) +swap -gravity center -compose over -composite`;
    }
  }

  const alphaFlag =
    settings.transparentBg && (settings.format === 'image/png' || settings.format === 'image/gif')
      ? settings.format === 'image/gif'
        ? '-alpha on -dispose background'
        : '-alpha on'
      : '';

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
    `  convert "$img" -auto-orient ${resizeFlag} ${geometryStep} ${alphaFlag} -quality ${quality} "$dest"`,
    'done',
    '',
    'echo "Concluído! Imagens salvas em $OUTPUT_DIR"',
  ];

  if (includeRemoteSync && remote.host.trim()) {
    const safeHost = remote.host.trim().replace(/[^a-zA-Z0-9.-]/g, '');
    const safeUser = remote.username.trim().replace(/[^a-zA-Z0-9._-]/g, '');
    const safeDir = remote.remoteDir.trim() || '/';
    const port = remote.port || (remote.protocol === 'sftp' ? '22' : '21');

    lines.push('');
    lines.push('# Sincronização remota (informe sua senha no prompt seguro)');
    if (remote.protocol === 'sftp') {
      lines.push(`lftp -u "${safeUser}" "sftp://${safeHost}:${port}" -e "mirror -R \\"$OUTPUT_DIR\\" \\"${safeDir}\\"; bye"`);
    } else {
      lines.push(`lftp -u "${safeUser}" "${remote.protocol}://${safeHost}:${port}" -e "mirror -R \\"$OUTPUT_DIR\\" \\"${safeDir}\\"; bye"`);
    }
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
