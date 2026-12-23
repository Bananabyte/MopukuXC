import React, { useMemo, useState } from 'react';
import {
  Search,
  Trash2,
  History,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import type { DestinationType, HistoryRecord, OutputFormat } from '../types';
import { formatBytes, getFormatShortLabel } from '../lib/imageProcessor';

import type { LangCode, Translation } from '../lib/i18n';

interface HistoryViewProps {
  lang: LangCode;
  t: Translation;
  records: HistoryRecord[];
  onDeleteRecord: (id: string) => void;
  onClearAll: () => void;
}

const DATE_LOCALES: Record<LangCode, string> = {
  pt: 'pt-BR',
  en: 'en-US',
  de: 'de-DE',
  es: 'es-ES',
  fr: 'fr-FR',
  it: 'it-IT',
  ru: 'ru-RU',
};

export const HistoryView: React.FC<HistoryViewProps> = ({
  lang,
  t,
  records,
  onDeleteRecord,
  onClearAll,
}) => {
  const fitLabels: Record<HistoryRecord['fitMode'], string> = {
    crop: t.fitCrop,
    mirror: t.fitMirror,
    blur: t.fitBlur,
    'ai-gradient': t.fitAiGradient,
    solid: t.fitSolid,
  };

  const destLabels: Record<DestinationType, string> = {
    'local-folder': t.folderShort,
    zip: 'ZIP',
    remote: 'FTP / SFTP',
    drive: 'Google Drive',
    photos: t.destPhotosTitle,
  };
  const [search, setSearch] = useState('');
  const [formatFilter, setFormatFilter] = useState<'all' | OutputFormat>('all');
  const [destFilter, setDestFilter] = useState<'all' | DestinationType>('all');
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((item) => {
      if (formatFilter !== 'all' && item.format !== formatFilter) return false;
      if (destFilter !== 'all' && item.destination !== destFilter) return false;
      if (q && !item.outputFilename.toLowerCase().includes(q) && !item.filename.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [records, search, formatFilter, destFilter]);

  const totalSavedBytes = useMemo(
    () =>
      records.reduce((acc, r) => {
        if (r.status === 'saved' && r.originalSize > r.outputSize) {
          return acc + (r.originalSize - r.outputSize);
        }
        return acc;
      }, 0),
    [records]
  );

  return (
    <div className="flex-1 overflow-y-auto bg-[#22262d] p-6 lg:p-8">
      <div className="max-w-6xl mx-auto">
        {/* Heading & Summary */}
        <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-white/[0.08]">
          <div>
            <h1 className="text-2xl font-semibold text-white tracking-tight">
              {t.historyTitle}
            </h1>
            <p className="text-sm text-slate-400 mt-1 tabular-nums">
              {records.length} {records.length === 1 ? t.recordSingular : t.recordPlural}
              {totalSavedBytes > 0 ? ` · ${formatBytes(totalSavedBytes)} ${t.savedTotalSuffix}` : ''}
            </p>
          </div>

          {records.length > 0 && (
            <button
              type="button"
              onClick={() => setConfirmClearOpen(true)}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium text-slate-300 hover:text-white bg-[#1b1e24] hover:bg-[#2a2f3a] border border-white/[0.1] transition-colors whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.historyClear}</span>
            </button>
          )}
        </div>

        {/* Filters */}
        {records.length > 0 && (
          <div className="flex flex-wrap items-center gap-3 py-5">
            <div className="relative flex-1 min-w-[220px] max-w-sm">
              <Search
                className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.historySearchPlaceholder}
                className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#1b1e24] border border-white/[0.1] text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#00b8d4]"
              />
            </div>

            <div className="flex items-center gap-1 p-1 rounded-lg bg-[#1b1e24] border border-white/[0.06] overflow-x-auto">
              {(
                [
                  'all',
                  'image/webp',
                  'image/jpeg',
                  'image/png',
                  'image/gif',
                  'image/avif',
                  'image/heic',
                  'image/jxl',
                  'image/svg+xml',
                ] as const
              ).map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => setFormatFilter(fmt)}
                  className={`px-2 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                    formatFilter === fmt
                      ? 'bg-[#2a303c] text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {fmt === 'all' ? t.historyAllFormats : getFormatShortLabel(fmt)}
                </button>
              ))}
            </div>

            <select
              value={destFilter}
              onChange={(e) => setDestFilter(e.target.value as 'all' | DestinationType)}
              aria-label={t.historyAllDestinations}
              className="px-3 py-2 rounded-lg bg-[#1b1e24] border border-white/[0.1] text-xs font-medium text-slate-200 focus:outline-none focus:border-[#00b8d4]"
            >
              <option value="all">{t.historyAllDestinations}</option>
              <option value="local-folder">{t.folderShort}</option>
              <option value="zip">ZIP</option>
              <option value="remote">FTP / SFTP</option>
              <option value="drive">Google Drive</option>
              <option value="photos">{t.destPhotosTitle}</option>
            </select>
          </div>
        )}

        {/* Empty State */}
        {records.length === 0 ? (
          <div className="py-20 text-center">
            <div className="w-12 h-12 rounded-xl bg-[#1b1e24] border border-white/[0.08] flex items-center justify-center mx-auto mb-4">
              <History className="w-5 h-5 text-slate-400" aria-hidden="true" />
            </div>
            <h2 className="text-base font-semibold text-white mb-1">
              {t.historyEmptyTitle}
            </h2>
            <p className="text-sm text-slate-400 max-w-md mx-auto">
              {t.historyEmptyDesc}
            </p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center text-sm text-slate-400">
            {t.historyNoMatches}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((item) => (
              <article
                key={item.id}
                className="bg-[#1b1e24] border border-white/[0.08] rounded-xl overflow-hidden flex flex-col"
              >
                <div className="aspect-video w-full bg-[#0f1115] checkerboard-dark overflow-hidden relative">
                  {item.thumbnailDataUrl ? (
                    <img
                      src={item.thumbnailDataUrl}
                      alt={item.outputFilename}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xs text-slate-500">
                      Sem miniatura
                    </div>
                  )}
                </div>

                <div className="p-4 flex-1 flex flex-col gap-2">
                  <div className="flex items-start justify-between gap-2">
                    <h3
                      className="text-sm font-medium text-white truncate"
                      title={item.outputFilename}
                    >
                      {item.outputFilename}
                    </h3>
                    <button
                      type="button"
                      onClick={() => onDeleteRecord(item.id)}
                      aria-label={`Remover ${item.outputFilename} do histórico`}
                      className="text-slate-500 hover:text-[#e01b24] transition-colors shrink-0 p-0.5"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="text-xs text-slate-400 font-mono tabular-nums">
                    {item.outputWidth}×{item.outputHeight} · {getFormatShortLabel(item.format)} ·{' '}
                    {formatBytes(item.outputSize)}
                  </div>

                  <div className="text-xs text-slate-400">
                    {item.aspectRatio === 'original' ? t.original : item.aspectRatio} ·{' '}
                    {fitLabels[item.fitMode]} · {destLabels[item.destination]}
                  </div>

                  <div className="mt-auto pt-2 border-t border-white/[0.06] flex items-center justify-between gap-2 text-[11px] text-slate-400">
                    <span className="inline-flex items-center gap-1.5">
                      {item.status === 'saved' ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#2ec27e]" aria-hidden="true" />
                          <span className="text-[#57d99b]">{t.saved}</span>
                        </>
                      ) : (
                        <>
                          <AlertCircle className="w-3.5 h-3.5 text-[#f66151]" aria-hidden="true" />
                          <span className="text-[#f66151]">{item.errorMessage || t.error}</span>
                        </>
                      )}
                    </span>
                    <span className="font-mono tabular-nums">
                      {new Date(item.timestamp).toLocaleString(DATE_LOCALES[lang], {
                        day: '2-digit',
                        month: '2-digit',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {/* Confirm Clear History Modal */}
      {confirmClearOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="clear-history-title"
        >
          <div className="w-full max-w-md rounded-xl bg-[#1b1e24] border border-white/[0.12] p-6 shadow-2xl">
            <h2 id="clear-history-title" className="text-base font-semibold text-white mb-2">
              {t.historyClearConfirmTitle}
            </h2>
            <p className="text-sm text-slate-400 leading-relaxed mb-6">
              {t.historyClearConfirmDesc}
            </p>
            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmClearOpen(false)}
                className="px-4 py-2 rounded-lg text-xs font-medium text-slate-300 bg-[#232730] hover:bg-[#2c313d] transition-colors"
              >
                {t.cancel}
              </button>
              <button
                type="button"
                onClick={() => {
                  onClearAll();
                  setConfirmClearOpen(false);
                }}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-[#c01c28] hover:bg-[#e01b24] transition-colors"
              >
                {t.confirmClear}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
