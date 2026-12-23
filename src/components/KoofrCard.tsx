import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  Cloud,
  ExternalLink,
  Images,
  Loader2,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import type { KoofrPhotoItem, KoofrProfile } from '../types';
import type { Translation } from '../lib/i18n';
import { formatBytes } from '../lib/imageProcessor';

interface KoofrCardProps {
  t: Translation;
  isActive: boolean;
  onUseKoofr: () => void;
  profile: KoofrProfile;
  appPassword: string;
  onChangeProfile: (patch: Partial<KoofrProfile>) => void;
  onChangeAppPassword: (val: string) => void;
}

export const KoofrCard: React.FC<KoofrCardProps> = ({
  t,
  isActive,
  onUseKoofr,
  profile,
  appPassword,
  onChangeProfile,
  onChangeAppPassword,
}) => {
  const [testing, setTesting] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [guideOpen, setGuideOpen] = useState(true);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [loadingGallery, setLoadingGallery] = useState(false);
  const [photos, setPhotos] = useState<KoofrPhotoItem[]>([]);
  const [previews, setPreviews] = useState<Record<string, string>>({});
  const [deletingName, setDeletingName] = useState<string | null>(null);
  const [confirmDeleteName, setConfirmDeleteName] = useState<string | null>(null);

  const hasCreds = Boolean(profile.email.trim() && appPassword.trim());

  const handleTest = async () => {
    setTesting(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/koofr/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: profile.email.trim(),
          appPassword,
          folder: profile.folder,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ ok: false, message: data.error || 'Falha ao conectar ao Koofr.' });
      } else {
        setFeedback({ ok: true, message: data.message || 'Conectado ao Koofr!' });
        setGuideOpen(false);
      }
    } catch {
      setFeedback({ ok: false, message: 'Não foi possível contactar o servidor local.' });
    } finally {
      setTesting(false);
    }
  };

  const loadPreview = useCallback(
    async (filename: string) => {
      try {
        const res = await fetch('/api/koofr/preview', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: profile.email.trim(),
            appPassword,
            folder: profile.folder,
            filename,
          }),
        });
        if (!res.ok) return;
        const data = await res.json();
        if (typeof data.dataUrl === 'string') {
          setPreviews((prev) => ({ ...prev, [filename]: data.dataUrl }));
        }
      } catch {
        // ignore individual thumbnail failure
      }
    },
    [profile.email, profile.folder, appPassword]
  );

  const handleLoadGallery = useCallback(async () => {
    if (!hasCreds) return;
    setLoadingGallery(true);
    setGalleryOpen(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/koofr/list', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: profile.email.trim(),
          appPassword,
          folder: profile.folder,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ ok: false, message: data.error || 'Falha ao listar galeria no Koofr.' });
        return;
      }
      const list = Array.isArray(data.photos) ? (data.photos as KoofrPhotoItem[]) : [];
      setPhotos(list);
      setPreviews({});
      setGuideOpen(false);
    } catch {
      setFeedback({ ok: false, message: 'Erro ao carregar a galeria do Koofr.' });
    } finally {
      setLoadingGallery(false);
    }
  }, [hasCreds, profile.email, profile.folder, appPassword]);

  // Lazy-fetch thumbnails in small sequential batches for smooth performance (cached server-side in ~/.cache/mopukuxc/koofr)
  useEffect(() => {
    if (!galleryOpen || !photos.length || !hasCreds) return;
    let cancelled = false;
    const toLoad = photos.slice(0, 24).filter((p) => !previews[p.name]);
    if (!toLoad.length) return;

    (async () => {
      for (const item of toLoad) {
        if (cancelled) break;
        await loadPreview(item.name);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [galleryOpen, photos, hasCreds, previews, loadPreview]);

  const handleDeletePhoto = async (filename: string) => {
    setDeletingName(filename);
    try {
      const res = await fetch('/api/koofr/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: profile.email.trim(),
          appPassword,
          folder: profile.folder,
          filename,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ ok: false, message: data.error || 'Falha ao excluir imagem no Koofr.' });
      } else {
        setPhotos((prev) => prev.filter((p) => p.name !== filename));
        setPreviews((prev) => {
          const next = { ...prev };
          delete next[filename];
          return next;
        });
      }
    } catch {
      setFeedback({ ok: false, message: 'Erro de comunicação ao excluir imagem.' });
    } finally {
      setDeletingName(null);
      setConfirmDeleteName(null);
    }
  };

  return (
    <section
      className={`rounded-xl border p-6 transition-colors ${
        isActive
          ? 'bg-[#1b1e24] border-[#00b8d4]/60'
          : 'bg-[#1b1e24] border-white/[0.08]'
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-4 mb-5">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-lg bg-[#232730] border border-white/[0.08] flex items-center justify-center shrink-0">
            <Cloud className="w-5 h-5 text-[#00b8d4]" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-white">{t.koofrTitle}</h2>
            <p className="text-xs text-slate-400 mt-0.5 leading-relaxed max-w-2xl">
              {t.koofrDesc}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onUseKoofr}
          className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
            isActive
              ? 'bg-[#00b8d4] text-[#0b121a]'
              : 'bg-[#232730] hover:bg-[#2c313d] text-slate-200 border border-white/[0.1]'
          }`}
        >
          {isActive ? t.destActiveBadge : t.koofrUseThis}
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-6 gap-3">
        <div className="sm:col-span-2">
          <label htmlFor="koofr-email" className="block text-xs text-slate-400 mb-1">
            {t.koofrEmailLabel}
          </label>
          <input
            id="koofr-email"
            type="email"
            value={profile.email}
            autoComplete="username"
            placeholder="voce@exemplo.com"
            onChange={(e) => onChangeProfile({ email: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-[#14161b] border border-white/[0.1] text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-[#00b8d4]"
          />
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="koofr-pass" className="block text-xs text-slate-400 mb-1">
            {t.koofrAppPassLabel}
          </label>
          <input
            id="koofr-pass"
            type="password"
            value={appPassword}
            autoComplete="current-password"
            placeholder={t.koofrAppPassPlaceholder}
            onChange={(e) => onChangeAppPassword(e.target.value)}
            className="w-full px-3 py-2 rounded-lg bg-[#14161b] border border-white/[0.1] text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-[#00b8d4]"
          />
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="koofr-folder" className="block text-xs text-slate-400 mb-1">
            {t.koofrFolderLabel}
          </label>
          <input
            id="koofr-folder"
            type="text"
            value={profile.folder}
            placeholder="/Fotos"
            onChange={(e) => onChangeProfile({ folder: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-[#14161b] border border-white/[0.1] text-sm font-mono text-white placeholder:text-slate-600 focus:outline-none focus:border-[#00b8d4]"
          />
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={handleTest}
          disabled={testing || !hasCreds}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-[#00b8d4] hover:bg-[#22cbe6] text-[#0b121a] disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
        >
          {testing ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              <span>{t.testing}</span>
            </>
          ) : (
            <span>{t.koofrTestAndConnect}</span>
          )}
        </button>

        <button
          type="button"
          onClick={handleLoadGallery}
          disabled={loadingGallery || !hasCreds}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-[#232730] hover:bg-[#2c313d] text-slate-100 border border-white/[0.1] disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
        >
          {loadingGallery ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <Images className="w-3.5 h-3.5 text-[#00b8d4]" aria-hidden="true" />
          )}
          <span>{galleryOpen ? t.koofrGalleryRefresh : t.koofrGalleryLoad}</span>
        </button>

        {feedback && (
          <span
            className={`text-xs inline-flex items-center gap-1.5 ${
              feedback.ok ? 'text-[#57d99b]' : 'text-[#f66151]'
            }`}
          >
            {feedback.ok ? (
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            )}
            <span>{feedback.message}</span>
          </span>
        )}
      </div>

      {/* Built-in cached gallery viewer */}
      {galleryOpen && (
        <div className="mt-5 rounded-lg border border-white/[0.08] bg-[#14161b] p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-semibold text-slate-100">
              {t.koofrGalleryTitle} ({profile.folder || '/Fotos'}) ·{' '}
              <span className="text-slate-400 font-normal tabular-nums">
                {photos.length} {photos.length === 1 ? t.koofrGalleryCountOne : t.koofrGalleryCountMany}
              </span>
            </h3>
            <button
              type="button"
              onClick={handleLoadGallery}
              disabled={loadingGallery}
              className="inline-flex items-center gap-1 text-[11px] text-[#4dd7ee] hover:text-white disabled:opacity-40"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${loadingGallery ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>{t.koofrGalleryRefresh}</span>
            </button>
          </div>

          {loadingGallery && photos.length === 0 ? (
            <div className="py-8 flex items-center justify-center text-xs text-slate-400 gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-[#00b8d4]" aria-hidden="true" />
              <span>{t.testing}</span>
            </div>
          ) : photos.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-400">{t.koofrGalleryEmpty}</p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2.5">
              {photos.map((item) => {
                const src = previews[item.name];
                const isConfirming = confirmDeleteName === item.name;
                return (
                  <div
                    key={item.name}
                    className="rounded-lg border border-white/[0.08] bg-[#1b1e24] overflow-hidden flex flex-col"
                  >
                    <div className="aspect-square bg-[#0f1115] checkerboard-dark flex items-center justify-center overflow-hidden">
                      {src ? (
                        <img
                          src={src}
                          alt={item.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Images className="w-5 h-5 text-slate-600" aria-hidden="true" />
                      )}
                    </div>
                    <div className="p-2 flex flex-col gap-1">
                      <span
                        className="text-[10.5px] text-slate-200 truncate"
                        title={item.name}
                      >
                        {item.name}
                      </span>
                      <div className="flex items-center justify-between gap-1 text-[10px] text-slate-500">
                        <span className="font-mono tabular-nums">{formatBytes(item.size)}</span>
                        {isConfirming ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleDeletePhoto(item.name)}
                              disabled={deletingName === item.name}
                              className="text-[#f66151] hover:text-white font-semibold"
                            >
                              {deletingName === item.name ? '…' : t.koofrGalleryConfirmDelete}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteName(null)}
                              className="text-slate-400 hover:text-white"
                            >
                              ×
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteName(item.name)}
                            aria-label={`${t.koofrGalleryDelete} ${item.name}`}
                            className="text-slate-500 hover:text-[#f66151] transition-colors"
                          >
                            <Trash2 className="w-3 h-3" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 1-minute setup guide */}
      <div className="mt-5 rounded-lg border border-white/[0.08] bg-[#14161b] overflow-hidden">
        <button
          type="button"
          onClick={() => setGuideOpen((prev) => !prev)}
          aria-expanded={guideOpen}
          className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-white/[0.03] transition-colors"
        >
          <span className="text-xs font-semibold text-slate-100">{t.koofrGuideTitle}</span>
          <ChevronDown
            className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${
              guideOpen ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </button>

        {guideOpen && (
          <div className="px-4 pb-4 pt-1 border-t border-white/[0.06] space-y-3 text-xs text-slate-300 leading-relaxed">
            <ol className="list-decimal list-inside space-y-1.5 text-slate-200">
              <li>{t.koofrGuideStep1}</li>
              <li>{t.koofrGuideStep2}</li>
              <li>{t.koofrGuideStep3}</li>
              <li>{t.koofrGuideStep4}</li>
            </ol>

            <p className="text-[11px] text-slate-400 border-l-2 border-[#00b8d4]/60 pl-3">
              {t.koofrGuideNote}
            </p>

            <div>
              <a
                href="https://app.koofr.net"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-[#232730] hover:bg-[#2c313d] text-[#4dd7ee] border border-white/[0.1] transition-colors"
              >
                <span>{t.koofrOpenApp}</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
