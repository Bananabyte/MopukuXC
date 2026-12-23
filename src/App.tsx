import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import JSZip from 'jszip';
import {
  FilePlus2,
  FolderOpen,
  Download,
  X,
  Sparkles,
  SplitSquareHorizontal,
  SlidersHorizontal,
  Server,
  History,
  Terminal,
  PanelLeft,
  LayoutList,
  Globe,
  Plus,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import type {
  AiFramingSuggestion,
  AppView,
  AspectRatioOption,
  DestinationType,
  DriveFolder,
  GoogleAccountInfo,
  HistoryRecord,
  ImageAdjustments,
  ImageFramingOverrides,
  PhotosAlbum,
  ProcessingSettings,
  QueuedImage,
  RemoteProfile,
} from './types';
import {
  DEFAULT_ADJUSTMENTS,
  blobToBase64,
  buildOutputFilename,
  computeTargetDimensions,
  createAnalysisPayload,
  createThumbFromFile,
  decodeFileForPreview,
  formatBytes,
  getAspectLabel,
  getFormatShortLabel,
  hasActiveAdjustments,
  hasCustomFraming,
  isAcceptedImageFile,
  processImageToBlob,
  resolveImageSettings,
  supportsTransparency,
} from './lib/imageProcessor';
import {
  addHistoryRecord,
  clearAllHistory,
  deleteHistoryRecord,
  getAllHistory,
} from './lib/historyDb';
import {
  clearCustomGoogleClientId,
  createDriveFolder,
  createPhotosAlbum,
  customGoogleSignIn,
  getAccessToken,
  getCustomGoogleClientId,
  googleSignIn,
  initAuth,
  isPhotosFormatSupported,
  listDriveFolders,
  listPhotosAlbums,
  logoutGoogle,
  saveCustomGoogleClientId,
  uploadBlobToDrive,
  uploadBlobToPhotos,
} from './lib/firebaseAuth';
import { MopukuIcon } from './components/MopukuLogo';
import { InspectorSidebar } from './components/InspectorSidebar';
import { RemoteDrawer } from './components/RemoteDrawer';
import { PreviewCanvas } from './components/PreviewCanvas';
import { HistoryView } from './components/HistoryView';
import { DestinationsView } from './components/DestinationsView';
import { LinuxCliView } from './components/LinuxCliView';
import {
  LANGUAGES,
  type LangCode,
  TRANSLATIONS,
  loadSavedLang,
  saveLang,
} from './lib/i18n';

const SETTINGS_STORAGE_KEY = 'framelx_settings_v1';
const REMOTE_STORAGE_KEY = 'framelx_remote_profile_v1';
const GOOGLE_AUTH_MODE_KEY = 'mopukuxc_google_auth_mode_v1';

function loadInitialGoogleAuthMode(hasCustomClientId: boolean): boolean {
  try {
    const saved = localStorage.getItem(GOOGLE_AUTH_MODE_KEY);
    if (saved === 'custom') return true;
    if (saved === 'default') return false;
  } catch {
    // ignore storage errors
  }
  return hasCustomClientId || true;
}

const DEFAULT_SETTINGS: ProcessingSettings = {
  aspectRatio: 'original',
  customAspectUnit: 'ratio',
  customAspectW: 16,
  customAspectH: 9,
  fitMode: 'mirror',
  anchorX: 0.5,
  anchorY: 0.5,
  blurRadius: 28,
  edgeFadePercent: 0,
  zoom: 100,
  solidColor: '#171a1e',
  transparentBg: true,
  removeColorKey: false,
  colorKeyHex: '#ffffff',
  colorKeyTolerance: 18,
  format: 'image/webp',
  quality: 0.86,
  resizePreset: '1920',
  customMaxWidth: 1920,
  suffix: '_export',
  autoSaveOnDrop: false,
};

const DEFAULT_REMOTE: RemoteProfile = {
  protocol: 'sftp',
  host: '',
  port: '22',
  username: '',
  remoteDir: '/public_html/imagens',
};

interface DirPickerWindow extends Window {
  showDirectoryPicker?: (opts?: { mode?: 'read' | 'readwrite' }) => Promise<FileSystemDirectoryHandle>;
}

function loadSavedSettings(): ProcessingSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const merged = { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
    const safeAnchor = (v: unknown) => {
      const n = Number(v);
      return Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 0.5;
    };
    const safeZoom = Number(merged.zoom);
    return {
      ...merged,
      anchorX: safeAnchor(merged.anchorX),
      anchorY: safeAnchor(merged.anchorY),
      zoom: Number.isFinite(safeZoom) ? Math.min(300, Math.max(100, safeZoom)) : 100,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function loadSavedRemoteProfile(): RemoteProfile {
  try {
    const raw = localStorage.getItem(REMOTE_STORAGE_KEY);
    if (!raw) return DEFAULT_REMOTE;
    const parsed = JSON.parse(raw);
    return {
      protocol: parsed.protocol || 'sftp',
      host: String(parsed.host ?? ''),
      port: String(parsed.port ?? '22'),
      username: String(parsed.username ?? ''),
      remoteDir: String(parsed.remoteDir ?? '/public_html/imagens'),
    };
  } catch {
    return DEFAULT_REMOTE;
  }
}

type DrawerPanel = 'inspector' | 'remote' | null;

export default function App() {
  const [lang, setLang] = useState<LangCode>(loadSavedLang);
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const langMenuRef = useRef<HTMLDivElement | null>(null);
  const t = TRANSLATIONS[lang];

  const [view, setView] = useState<AppView>('batch');
  const [drawer, setDrawer] = useState<DrawerPanel>('inspector');
  const [showFilmstrip, setShowFilmstrip] = useState(true);
  const [compareMode, setCompareMode] = useState(false);

  const [settings, setSettings] = useState<ProcessingSettings>(loadSavedSettings);
  const [queue, setQueue] = useState<QueuedImage[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isAnalyzingAi, setIsAnalyzingAi] = useState(false);
  const [history, setHistory] = useState<HistoryRecord[]>([]);
  const [notice, setNotice] = useState<{ type: 'ok' | 'error' | 'info'; text: string } | null>(null);

  const [previewMetrics, setPreviewMetrics] = useState<{
    targetWidth: number;
    targetHeight: number;
    estimatedBytes: number | null;
  } | null>(null);

  // Destination state
  const [destination, setDestination] = useState<DestinationType>('zip');
  const [localDirHandle, setLocalDirHandle] = useState<FileSystemDirectoryHandle | null>(null);
  const [localFolderName, setLocalFolderName] = useState<string | null>(null);
  const [remoteProfile, setRemoteProfile] = useState<RemoteProfile>(loadSavedRemoteProfile);
  // Password strictly held in React memory only
  const [remotePassword, setRemotePassword] = useState('');

  // Google Account / Drive state
  const [customGoogleClientId, setCustomGoogleClientId] = useState<string>(() =>
    getCustomGoogleClientId()
  );
  const [useCustomGoogleAuth, setUseCustomGoogleAuth] = useState<boolean>(() =>
    loadInitialGoogleAuthMode(Boolean(getCustomGoogleClientId()))
  );
  const [driveUser, setDriveUser] = useState<GoogleAccountInfo | null>(null);
  const [driveFolders, setDriveFolders] = useState<DriveFolder[]>([]);
  const [selectedDriveFolderId, setSelectedDriveFolderId] = useState<string | null>(null);
  const [isDriveLoading, setIsDriveLoading] = useState(false);
  const [isLoggingInDrive, setIsLoggingInDrive] = useState(false);
  const [driveError, setDriveError] = useState<string | null>(null);

  // Google Photos state (shares Google auth session with Drive)
  const [photosAlbums, setPhotosAlbums] = useState<PhotosAlbum[]>([]);
  const [selectedPhotosAlbumId, setSelectedPhotosAlbumId] = useState<string | null>(null);
  const [isPhotosLoading, setIsPhotosLoading] = useState(false);
  const [photosError, setPhotosError] = useState<string | null>(null);
  const [photosForbidden, setPhotosForbidden] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const dragCounterRef = useRef(0);
  const noticeTimerRef = useRef<number | null>(null);

  const folderApiSupported = useMemo(
    () => typeof window !== 'undefined' && typeof (window as DirPickerWindow).showDirectoryPicker === 'function',
    []
  );

  const showNotice = useCallback((type: 'ok' | 'error' | 'info', text: string) => {
    setNotice({ type, text });
    if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = window.setTimeout(() => setNotice(null), 5000);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage quota errors
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(REMOTE_STORAGE_KEY, JSON.stringify(remoteProfile));
    } catch {
      // Ignore storage quota errors
    }
  }, [remoteProfile]);

  useEffect(() => {
    saveLang(lang);
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    if (!langMenuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (langMenuRef.current && !langMenuRef.current.contains(e.target as Node)) {
        setLangMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLangMenuOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [langMenuOpen]);

  useEffect(() => {
    getAllHistory().then(setHistory);
  }, []);

  const loadFolders = useCallback(async (accessToken: string) => {
    setIsDriveLoading(true);
    setDriveError(null);
    try {
      const folders = await listDriveFolders(accessToken);
      setDriveFolders(folders);
    } catch (err: unknown) {
      if (err instanceof Error && err.message === 'UNAUTHORIZED') {
        setDriveUser(null);
        setDriveFolders([]);
        setDriveError('Sessão do Google Drive expirada. Conecte novamente.');
      } else {
        setDriveError('Não foi possível carregar as pastas do Google Drive.');
      }
    } finally {
      setIsDriveLoading(false);
    }
  }, []);

  const loadPhotosAlbums = useCallback(
    async (accessToken: string) => {
      setIsPhotosLoading(true);
      setPhotosError(null);
      setPhotosForbidden(false);
      try {
        const albums = await listPhotosAlbums(accessToken);
        setPhotosAlbums(albums);
      } catch (err: unknown) {
        if (err instanceof Error && err.message === 'UNAUTHORIZED') {
          setDriveUser(null);
          setDriveFolders([]);
          setPhotosAlbums([]);
          setPhotosError('Sessão do Google expirada. Conecte novamente.');
        } else if (err instanceof Error && err.message.startsWith('PHOTOS_FORBIDDEN')) {
          const detail = err.message.replace(/^PHOTOS_FORBIDDEN:?\s*/, '').trim();
          setPhotosForbidden(true);
          setPhotosError(detail ? `${t.photosForbiddenError} (${detail})` : t.photosForbiddenError);
        } else {
          setPhotosError(
            err instanceof Error && err.message
              ? err.message
              : 'Não foi possível carregar os álbuns do Google Fotos.'
          );
        }
      } finally {
        setIsPhotosLoading(false);
      }
    },
    [t.photosForbiddenError]
  );

  useEffect(() => {
    return initAuth(
      (user, token) => {
        setDriveUser(user);
        loadFolders(token);
        loadPhotosAlbums(token);
      },
      () => {
        setDriveUser(null);
        setDriveFolders([]);
        setPhotosAlbums([]);
        setPhotosForbidden(false);
      }
    );
  }, [loadFolders, loadPhotosAlbums]);

  const performGoogleSignIn = async (forceCustom?: boolean, clientIdOverride?: string) => {
    const useCustom = forceCustom ?? useCustomGoogleAuth;
    const effectiveClientId = (clientIdOverride ?? customGoogleClientId).trim();

    if (useCustom && !effectiveClientId) {
      setView('destinations');
      showNotice('info', t.byoNeedSetupNotice);
      return;
    }

    setIsLoggingInDrive(true);
    setDriveError(null);
    setPhotosError(null);
    setPhotosForbidden(false);
    try {
      const result = useCustom
        ? await customGoogleSignIn(effectiveClientId)
        : await googleSignIn();
      setDriveUser(result.user);
      await Promise.allSettled([
        loadFolders(result.accessToken),
        loadPhotosAlbums(result.accessToken),
      ]);
      if (destination !== 'photos') setDestination('drive');
      showNotice('ok', 'Conta Google conectada com sucesso.');
    } catch (err: unknown) {
      const authErr = err as { code?: string; message?: string };
      const code = authErr?.code || '';
      const host = typeof window !== 'undefined' ? window.location.hostname : '';
      let msg = 'Conexão cancelada ou bloqueada. Permita pop-ups para entrar com o Google.';
      if (code === 'auth/unauthorized-domain') {
        const portSuffix =
          typeof window !== 'undefined' && window.location.port
            ? `:${window.location.port}`
            : '';
        msg =
          `Domínio não autorizado pelo Firebase (${host}). ` +
          `Abra o app em http://localhost${portSuffix} ou adicione "${host}" em Firebase Console → Authentication → Settings → Authorized domains.`;
      } else if (code === 'auth/popup-blocked') {
        msg = 'Pop-up bloqueado pelo navegador. Permita pop-ups para esta janela e tente novamente.';
      } else if (code === 'auth/popup-closed-by-user') {
        msg = 'A janela de login do Google foi fechada antes de concluir a autorização.';
      } else if (code === 'auth/network-request-failed') {
        msg = 'Falha de rede ao conectar com o Google. Verifique sua conexão com a internet.';
      } else if (code === 'custom/invalid-client-id') {
        msg = t.byoClientIdInvalid;
      } else if (code || authErr?.message) {
        msg = `Erro ao conectar com o Google (${code || authErr.message}).`;
      }
      setDriveError(msg);
      showNotice('error', msg);
    } finally {
      setIsLoggingInDrive(false);
    }
  };

  const handleDriveSignIn = () => {
    void performGoogleSignIn();
  };

  const handleSelectGoogleAuthMode = (useCustom: boolean) => {
    setUseCustomGoogleAuth(useCustom);
    try {
      localStorage.setItem(GOOGLE_AUTH_MODE_KEY, useCustom ? 'custom' : 'default');
    } catch {
      // ignore storage errors
    }
    setDriveError(null);
    setPhotosError(null);
  };

  const handleSaveAndConnectCustomGoogle = (clientId: string) => {
    const clean = clientId.trim();
    saveCustomGoogleClientId(clean);
    setCustomGoogleClientId(clean);
    handleSelectGoogleAuthMode(true);
    void performGoogleSignIn(true, clean);
  };

  const handleRemoveCustomGoogleClientId = () => {
    clearCustomGoogleClientId();
    setCustomGoogleClientId('');
    if (driveUser?.mode === 'custom') {
      void handleDriveSignOut();
    }
  };

  const handleDriveSignOut = async () => {
    await logoutGoogle();
    setDriveUser(null);
    setDriveFolders([]);
    setSelectedDriveFolderId(null);
    setPhotosAlbums([]);
    setSelectedPhotosAlbumId(null);
    setPhotosError(null);
    setPhotosForbidden(false);
    if (destination === 'drive' || destination === 'photos') setDestination('zip');
    showNotice('info', 'Conta Google desconectada.');
  };

  const handleRefreshDriveFolders = async () => {
    const token = getAccessToken();
    if (!token) {
      setDriveUser(null);
      setDriveError('Sessão expirada. Entre novamente com o Google.');
      return;
    }
    await loadFolders(token);
  };

  const handleCreateDriveFolder = async (name: string) => {
    const token = getAccessToken();
    if (!token) {
      setDriveError('Sessão expirada. Entre novamente com o Google.');
      return;
    }
    setDriveError(null);
    try {
      const folder = await createDriveFolder(token, name);
      setDriveFolders((prev) => [...prev, folder].sort((a, b) => a.name.localeCompare(b.name)));
      setSelectedDriveFolderId(folder.id);
      setDestination('drive');
      showNotice('ok', `Pasta "${folder.name}" criada no Google Drive.`);
    } catch {
      setDriveError('Não foi possível criar a pasta no Google Drive.');
    }
  };

  const handleRefreshPhotosAlbums = async () => {
    const token = getAccessToken();
    if (!token) {
      setDriveUser(null);
      setPhotosError('Sessão expirada. Entre novamente com o Google.');
      return;
    }
    await loadPhotosAlbums(token);
  };

  const handleCreatePhotosAlbum = async (title: string) => {
    const token = getAccessToken();
    if (!token) {
      setPhotosError('Sessão expirada. Entre novamente com o Google.');
      return;
    }
    setPhotosError(null);
    setPhotosForbidden(false);
    try {
      const album = await createPhotosAlbum(token, title);
      setPhotosAlbums((prev) =>
        [...prev, album].sort((a, b) => a.title.localeCompare(b.title))
      );
      setSelectedPhotosAlbumId(album.id);
      setDestination('photos');
      showNotice('ok', `Álbum "${album.title}" criado no Google Fotos.`);
    } catch (err: unknown) {
      if (err instanceof Error && err.message.startsWith('PHOTOS_FORBIDDEN')) {
        const detail = err.message.replace(/^PHOTOS_FORBIDDEN:?\s*/, '').trim();
        setPhotosForbidden(true);
        setPhotosError(detail ? `${t.photosForbiddenError} (${detail})` : t.photosForbiddenError);
      } else {
        setPhotosError(
          err instanceof Error && err.message
            ? err.message
            : 'Não foi possível criar o álbum no Google Fotos.'
        );
      }
    }
  };

  const handlePickLocalFolder = async () => {
    const picker = (window as DirPickerWindow).showDirectoryPicker;
    if (!picker) {
      showNotice('error', 'Este navegador não suporta seleção direta de pasta. Use o modo ZIP.');
      return;
    }
    try {
      const handle = await picker({ mode: 'readwrite' });
      setLocalDirHandle(handle);
      setLocalFolderName(handle.name);
      setDestination('local-folder');
      showNotice('ok', `Pasta de destino definida: ${handle.name}`);
    } catch {
      // User cancelled picker
    }
  };

  const updateSettings = useCallback((patch: Partial<ProcessingSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const updateRemoteProfile = useCallback((patch: Partial<RemoteProfile>) => {
    setRemoteProfile((prev) => ({ ...prev, ...patch }));
  }, []);

  const selectedImage = useMemo(
    () => queue.find((item) => item.id === selectedId) ?? queue[0] ?? null,
    [queue, selectedId]
  );

  const activeAdjustments = useMemo<ImageAdjustments>(
    () => selectedImage?.adjustments ?? DEFAULT_ADJUSTMENTS,
    [selectedImage]
  );

  const handleChangeAdjustments = useCallback(
    (patch: Partial<ImageAdjustments>) => {
      if (!selectedImage) return;
      setQueue((prev) =>
        prev.map((q) =>
          q.id === selectedImage.id
            ? {
                ...q,
                adjustments: {
                  ...(q.adjustments ?? DEFAULT_ADJUSTMENTS),
                  ...patch,
                },
              }
            : q
        )
      );
    },
    [selectedImage]
  );

  const handleResetAdjustments = useCallback(() => {
    if (!selectedImage) return;
    setQueue((prev) =>
      prev.map((q) =>
        q.id === selectedImage.id ? { ...q, adjustments: undefined } : q
      )
    );
  }, [selectedImage]);

  const activeSettings = useMemo(
    () => resolveImageSettings(settings, selectedImage?.framing),
    [settings, selectedImage]
  );

  const handleChangeFraming = useCallback(
    (patch: ImageFramingOverrides) => {
      if (!selectedImage) {
        setSettings((prev) => ({ ...prev, ...patch }));
        return;
      }
      setQueue((prev) =>
        prev.map((q) =>
          q.id === selectedImage.id
            ? {
                ...q,
                framing: {
                  ...(q.framing ?? {}),
                  ...patch,
                },
              }
            : q
        )
      );
    },
    [selectedImage]
  );

  const handleApplyZoomToAll = useCallback(() => {
    const zoomVal = activeSettings.zoom ?? 100;
    const ax = activeSettings.anchorX ?? 0.5;
    const ay = activeSettings.anchorY ?? 0.5;
    setSettings((prev) => ({ ...prev, zoom: zoomVal, anchorX: ax, anchorY: ay }));
    setQueue((prev) =>
      prev.map((q) => ({
        ...q,
        framing: {
          ...(q.framing ?? {}),
          zoom: zoomVal,
          anchorX: ax,
          anchorY: ay,
        },
      }))
    );
    showNotice('info', t.appliedToAllNotice);
  }, [activeSettings, showNotice, t.appliedToAllNotice]);

  const handleApplyEdgeFadeToAll = useCallback(() => {
    const fadeVal = activeSettings.edgeFadePercent ?? 0;
    setSettings((prev) => ({ ...prev, edgeFadePercent: fadeVal }));
    setQueue((prev) =>
      prev.map((q) => ({
        ...q,
        framing: {
          ...(q.framing ?? {}),
          edgeFadePercent: fadeVal,
        },
      }))
    );
    showNotice('info', t.appliedToAllNotice);
  }, [activeSettings, showNotice, t.appliedToAllNotice]);

  const handleApplyAdjustmentsToAll = useCallback(() => {
    if (!selectedImage || queue.length < 2) return;
    const snapshot = selectedImage.adjustments
      ? { ...selectedImage.adjustments }
      : undefined;
    setQueue((prev) =>
      prev.map((q) => ({
        ...q,
        adjustments: snapshot ? { ...snapshot } : undefined,
      }))
    );
    showNotice('info', t.appliedToAllNotice);
  }, [selectedImage, queue.length, showNotice, t.appliedToAllNotice]);

  const destinationSummary = useMemo(() => {
    switch (destination) {
      case 'local-folder':
        return localFolderName ? `${t.destFolderPrefix}: ${localFolderName}` : t.destFolderPick;
      case 'remote':
        return remoteProfile.host.trim()
          ? `${remoteProfile.protocol.toUpperCase()} · ${remoteProfile.host}`
          : t.destRemoteSetup;
      case 'drive': {
        if (!driveUser) return 'Google Drive';
        const folder = driveFolders.find((f) => f.id === selectedDriveFolderId);
        return folder ? `Drive · ${folder.name}` : `Drive · ${t.driveRoot}`;
      }
      case 'photos': {
        if (!driveUser) return t.destPhotosTitle;
        const album = photosAlbums.find((a) => a.id === selectedPhotosAlbumId);
        return album ? `Fotos · ${album.title}` : `Fotos · ${t.photosLibraryRoot}`;
      }
      case 'zip':
      default:
        return t.destZip;
    }
  }, [
    destination,
    localFolderName,
    remoteProfile,
    driveUser,
    driveFolders,
    selectedDriveFolderId,
    photosAlbums,
    selectedPhotosAlbumId,
    t,
  ]);

  const exportSingleItem = useCallback(
    async (
      item: QueuedImage,
      zipCollector?: JSZip
    ): Promise<{ ok: boolean; error?: string; outputSize?: number }> => {
      const outputFilename = buildOutputFilename(item.name, settings);
      setQueue((prev) =>
        prev.map((q) => (q.id === item.id ? { ...q, status: 'processing', statusMessage: undefined } : q))
      );

      let width = item.originalWidth;
      let height = item.originalHeight;
      let thumbnailDataUrl = item.thumbUrl;
      let outputSize = 0;

      try {
        const effectiveSettings = resolveImageSettings(settings, item.framing);
        const result = await processImageToBlob(
          item.previewUrl,
          effectiveSettings,
          item.aiSuggestion,
          item.adjustments
        );
        width = result.width;
        height = result.height;
        thumbnailDataUrl = result.thumbnailDataUrl;
        outputSize = result.blob.size;

        if (destination === 'local-folder' && localDirHandle) {
          const fh = await localDirHandle.getFileHandle(outputFilename, { create: true });
          const writable = await fh.createWritable();
          await writable.write(result.blob);
          await writable.close();
        } else if (destination === 'remote') {
          if (!remoteProfile.host.trim() || !remoteProfile.username.trim()) {
            throw new Error('Configure host e usuário FTP/SFTP.');
          }
          const imageBase64 = await blobToBase64(result.blob);
          const res = await fetch('/api/remote/upload', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              ...remoteProfile,
              password: remotePassword,
              filename: outputFilename,
              imageBase64,
              mimeType: settings.format,
            }),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Falha no envio remoto.');
        } else if (destination === 'drive') {
          const token = getAccessToken();
          if (!token) throw new Error('Conecte o Google Drive primeiro.');
          await uploadBlobToDrive(token, result.blob, outputFilename, selectedDriveFolderId);
        } else if (destination === 'photos') {
          if (!isPhotosFormatSupported(settings.format)) {
            throw new Error(t.photosNoticeUnsupportedExport);
          }
          const token = getAccessToken();
          if (!token) throw new Error(t.photosNoticeNeedReconnect);
          try {
            await uploadBlobToPhotos(
              token,
              result.blob,
              outputFilename,
              selectedPhotosAlbumId
            );
          } catch (err: unknown) {
            if (err instanceof Error && err.message.startsWith('PHOTOS_FORBIDDEN')) {
              const detail = err.message.replace(/^PHOTOS_FORBIDDEN:?\s*/, '').trim();
              const fullMsg = detail ? `${t.photosForbiddenError} (${detail})` : t.photosForbiddenError;
              setPhotosForbidden(true);
              setPhotosError(fullMsg);
              throw new Error(fullMsg);
            }
            if (err instanceof Error && err.message === 'PHOTOS_UNSUPPORTED_FORMAT') {
              throw new Error(t.photosNoticeUnsupportedExport);
            }
            throw err;
          }
        } else if (zipCollector) {
          zipCollector.file(outputFilename, result.blob);
        }

        const record: HistoryRecord = {
          id: `${Date.now()}_${Math.random().toString(16).slice(2)}`,
          filename: item.name,
          outputFilename,
          thumbnailDataUrl,
          originalWidth: item.originalWidth,
          originalHeight: item.originalHeight,
          outputWidth: width,
          outputHeight: height,
          originalSize: item.originalSize,
          outputSize,
          aspectRatio: settings.aspectRatio,
          fitMode: settings.fitMode,
          format: settings.format,
          destination,
          destinationLabel: destinationSummary,
          timestamp: Date.now(),
          status: 'saved',
        };
        await addHistoryRecord(record);
        setHistory((prev) => [record, ...prev]);
        setQueue((prev) =>
          prev.map((q) =>
            q.id === item.id ? { ...q, status: 'saved', outputSize, statusMessage: undefined } : q
          )
        );
        return { ok: true, outputSize };
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Erro ao exportar imagem.';
        const failRecord: HistoryRecord = {
          id: `${Date.now()}_${Math.random().toString(16).slice(2)}`,
          filename: item.name,
          outputFilename,
          thumbnailDataUrl,
          originalWidth: item.originalWidth,
          originalHeight: item.originalHeight,
          outputWidth: width,
          outputHeight: height,
          originalSize: item.originalSize,
          outputSize,
          aspectRatio: settings.aspectRatio,
          fitMode: settings.fitMode,
          format: settings.format,
          destination,
          destinationLabel: destinationSummary,
          timestamp: Date.now(),
          status: 'error',
          errorMessage: msg,
        };
        await addHistoryRecord(failRecord);
        setHistory((prev) => [failRecord, ...prev]);
        setQueue((prev) =>
          prev.map((q) => (q.id === item.id ? { ...q, status: 'error', statusMessage: msg } : q))
        );
        return { ok: false, error: msg };
      }
    },
    [
      settings,
      destination,
      localDirHandle,
      remoteProfile,
      remotePassword,
      selectedDriveFolderId,
      selectedPhotosAlbumId,
      destinationSummary,
      t.photosForbiddenError,
      t.photosNoticeNeedReconnect,
      t.photosNoticeUnsupportedExport,
    ]
  );

  const ingestFiles = useCallback(
    async (fileList: FileList | File[]) => {
      const files = Array.from(fileList).filter(isAcceptedImageFile);
      if (!files.length) {
        showNotice('info', t.noticeUnsupported);
        return;
      }

      const added: QueuedImage[] = [];
      let lastError: string | null = null;
      for (const file of files) {
        try {
          const decoded = await decodeFileForPreview(file);
          const thumbUrl = await createThumbFromFile(decoded.previewUrl, 140);
          added.push({
            id: `${Date.now()}_${Math.random().toString(16).slice(2)}`,
            file,
            name: file.name,
            originalWidth: decoded.width,
            originalHeight: decoded.height,
            originalSize: file.size,
            originalMime: file.type || 'image/png',
            previewUrl: decoded.previewUrl,
            thumbUrl,
            status: 'ready',
          });
        } catch (err: unknown) {
          lastError =
            err instanceof Error
              ? err.message
              : `Não foi possível abrir ${file.name}.`;
        }
      }

      if (!added.length) {
        if (lastError) showNotice('error', lastError);
        return;
      }
      if (lastError) {
        showNotice('info', `${added.length} carregada(s). Aviso: ${lastError}`);
      }
      setQueue((prev) => [...prev, ...added]);
      setSelectedId((prev) => prev ?? added[0].id);
      setView('batch');

      if (settings.autoSaveOnDrop && destination !== 'zip') {
        for (const item of added) {
          await exportSingleItem(item);
        }
      }
    },
    [settings.autoSaveOnDrop, destination, exportSingleItem, showNotice, t.noticeUnsupported]
  );

  useEffect(() => {
    const onDragEnter = (e: DragEvent) => {
      if (!e.dataTransfer?.types.includes('Files')) return;
      e.preventDefault();
      dragCounterRef.current += 1;
      setIsDraggingOver(true);
    };
    const onDragOver = (e: DragEvent) => {
      if (!e.dataTransfer?.types.includes('Files')) return;
      e.preventDefault();
    };
    const onDragLeave = (e: DragEvent) => {
      e.preventDefault();
      dragCounterRef.current = Math.max(0, dragCounterRef.current - 1);
      if (dragCounterRef.current === 0) setIsDraggingOver(false);
    };
    const onDrop = (e: DragEvent) => {
      e.preventDefault();
      dragCounterRef.current = 0;
      setIsDraggingOver(false);
      if (e.dataTransfer?.files?.length) {
        ingestFiles(e.dataTransfer.files);
      }
    };

    window.addEventListener('dragenter', onDragEnter);
    window.addEventListener('dragover', onDragOver);
    window.addEventListener('dragleave', onDragLeave);
    window.addEventListener('drop', onDrop);
    return () => {
      window.removeEventListener('dragenter', onDragEnter);
      window.removeEventListener('dragover', onDragOver);
      window.removeEventListener('dragleave', onDragLeave);
      window.removeEventListener('drop', onDrop);
    };
  }, [ingestFiles]);

  const handleExportBatch = async () => {
    if (!queue.length || isExporting) return;

    if (destination === 'local-folder' && !localDirHandle) {
      setDrawer('remote');
      showNotice('info', 'Escolha uma pasta local de destino ou altere para ZIP.');
      return;
    }
    if (destination === 'remote' && (!remoteProfile.host.trim() || !remoteProfile.username.trim())) {
      setDrawer('remote');
      showNotice('info', 'Preencha host e usuário FTP/SFTP antes de exportar.');
      return;
    }
    if (destination === 'drive' && !getAccessToken()) {
      setView('destinations');
      showNotice('info', 'Conecte sua conta Google Drive antes de exportar.');
      return;
    }
    if (destination === 'photos') {
      if (!isPhotosFormatSupported(settings.format)) {
        showNotice('error', t.photosNoticeUnsupportedExport);
        return;
      }
      if (!getAccessToken()) {
        setView('destinations');
        showNotice('info', t.photosNoticeNeedReconnect);
        return;
      }
    }

    setIsExporting(true);
    const useZip = destination === 'zip';
    const zip = useZip ? new JSZip() : undefined;
    let okCount = 0;
    let errCount = 0;
    let firstError: string | undefined;

    for (const item of queue) {
      const res = await exportSingleItem(item, zip);
      if (res.ok) okCount++;
      else {
        errCount++;
        if (!firstError && res.error) firstError = res.error;
      }
    }

    if (zip && okCount > 0) {
      const zipBlob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(zipBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `mopukuxc-lote-${new Date().toISOString().slice(0, 10)}.zip`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    }

    setIsExporting(false);

    if (errCount === 0) {
      showNotice(
        'ok',
        `${okCount} ${okCount === 1 ? t.noticeExportedOne : t.noticeExportedMany}`
      );
    } else {
      showNotice(
        'error',
        firstError
          ? `${okCount} / ${errCount} (${t.error}): ${firstError}`
          : `${okCount} / ${errCount} (${t.error})`
      );
    }
  };

  const handleAnalyzeSelectedAi = async () => {
    if (!selectedImage || isAnalyzingAi) return;
    setIsAnalyzingAi(true);
    setQueue((prev) =>
      prev.map((q) => (q.id === selectedImage.id ? { ...q, status: 'analyzing' } : q))
    );

    try {
      const payload = await createAnalysisPayload(selectedImage.previewUrl);
      const res = await fetch('/api/ai/analyze-background', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: payload.base64,
          mimeType: payload.mimeType,
          targetAspect: getAspectLabel(settings),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Falha ao analisar imagem.');

      const suggestion: AiFramingSuggestion = {
        anchorX: data.anchorX,
        anchorY: data.anchorY,
        bgColorStart: data.bgColorStart,
        bgColorEnd: data.bgColorEnd,
        gradientAngle: data.gradientAngle,
        blurRadius: data.blurRadius,
        note: data.note,
      };

      setQueue((prev) =>
        prev.map((q) =>
          q.id === selectedImage.id
            ? {
                ...q,
                status: 'ready',
                aiSuggestion: suggestion,
                framing: {
                  ...(q.framing ?? {}),
                  anchorX: suggestion.anchorX,
                  anchorY: suggestion.anchorY,
                },
              }
            : q
        )
      );
      setSettings((prev) => ({
        ...prev,
        anchorX: suggestion.anchorX,
        anchorY: suggestion.anchorY,
        blurRadius: suggestion.blurRadius,
        fitMode: prev.fitMode === 'crop' ? 'crop' : 'ai-gradient',
      }));
      showNotice('ok', suggestion.note);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro na análise de IA.';
      setQueue((prev) =>
        prev.map((q) => (q.id === selectedImage.id ? { ...q, status: 'ready' } : q))
      );
      showNotice('error', msg);
    } finally {
      setIsAnalyzingAi(false);
    }
  };

  const handleRemoveQueueItem = (id: string) => {
    setQueue((prev) => {
      const target = prev.find((q) => q.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      const next = prev.filter((q) => q.id !== id);
      if (selectedId === id) {
        setSelectedId(next[0]?.id ?? null);
      }
      return next;
    });
  };

  const handleClearQueue = () => {
    for (const item of queue) URL.revokeObjectURL(item.previewUrl);
    setQueue([]);
    setSelectedId(null);
    setPreviewMetrics(null);
  };

  const handleDeleteHistory = async (id: string) => {
    await deleteHistoryRecord(id);
    setHistory((prev) => prev.filter((h) => h.id !== id));
  };

  const handleClearHistory = async () => {
    await clearAllHistory();
    setHistory([]);
    showNotice('info', 'Histórico local limpo.');
  };

  const handleToggleDrawer = (target: 'inspector' | 'remote') => {
    setDrawer((prev) => (prev === target ? null : target));
  };

  const activeFormatTag = getFormatShortLabel(settings.format).toUpperCase();
  const quickRatios: AspectRatioOption[] = [
    'original',
    '1:1',
    '16:9',
    '9:16',
    '4:3',
    '3:4',
    '4:5',
    '5:4',
    '1.9:1',
  ];

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-[#1f2226] text-[#dfe3e8] select-none">
      {/* Hidden multi-file picker */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="image/*,.jpg,.jpeg,.png,.webp,.gif,.avif,.heic,.heif,.jxl,.bmp,.tif,.tiff"
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.length) ingestFiles(e.target.files);
          e.target.value = '';
        }}
      />

      {/* Row 1: Brand + Menu Bar (30px, compact NotepadLX proportion) */}
      <header className="h-[30px] shrink-0 px-3 bg-[#1f2226] border-b border-[#2d323a] flex items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0 overflow-x-auto">
          <button
            type="button"
            onClick={() => setView('batch')}
            className="flex items-center gap-1.5 whitespace-nowrap shrink-0 focus-visible:outline-none"
          >
            <MopukuIcon className="w-[18px] h-[18px] shrink-0" />
            <span className="font-display text-[13px] font-bold tracking-tight leading-none">
              <span className="text-white">Mopuku</span>
              <span className="text-[#00b8d4]">XC</span>
            </span>
          </button>

          <nav className="flex items-center gap-3.5 text-[12px] text-slate-300" aria-label="Main menu">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="hover:text-white whitespace-nowrap shrink-0 transition-colors"
            >
              {t.menuFile}
            </button>
            <button
              type="button"
              onClick={() => {
                setView('batch');
                setDrawer('inspector');
              }}
              className={`hover:text-white whitespace-nowrap shrink-0 transition-colors ${
                view === 'batch' && drawer === 'inspector' ? 'text-white' : ''
              }`}
            >
              {t.menuSettings}
            </button>
            <button
              type="button"
              onClick={() => setView('destinations')}
              className={`hover:text-white whitespace-nowrap shrink-0 transition-colors ${
                view === 'destinations' ? 'text-[#4dd7ee]' : ''
              }`}
            >
              {t.menuDestinations}
            </button>
            <button
              type="button"
              onClick={() => setView('history')}
              className={`hover:text-white whitespace-nowrap shrink-0 transition-colors ${
                view === 'history' ? 'text-[#4dd7ee]' : ''
              }`}
            >
              {t.menuHistory}
            </button>
            <button
              type="button"
              onClick={() => setView('linux')}
              className={`hover:text-white whitespace-nowrap shrink-0 transition-colors ${
                view === 'linux' ? 'text-[#4dd7ee]' : ''
              }`}
            >
              {t.menuLinuxCli}
            </button>
          </nav>
        </div>

        <div className="relative shrink-0" ref={langMenuRef}>
          <button
            type="button"
            onClick={() => setLangMenuOpen((open) => !open)}
            aria-haspopup="listbox"
            aria-expanded={langMenuOpen}
            aria-label="Language"
            className="flex items-center gap-1 px-1.5 h-[22px] rounded text-[11.5px] text-slate-300 hover:text-white hover:bg-white/[0.06] transition-colors"
          >
            <Globe className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="font-mono font-medium">
              {LANGUAGES.find((l) => l.code === lang)?.short ?? 'PT'}
            </span>
          </button>

          {langMenuOpen && (
            <ul
              role="listbox"
              aria-label="Select language"
              className="absolute right-0 top-[26px] z-50 w-40 rounded border border-[#343a44] bg-[#1a1d21] py-1 shadow-xl shadow-black/60"
            >
              {LANGUAGES.map((item) => {
                const active = item.code === lang;
                return (
                  <li key={item.code}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={active}
                      onClick={() => {
                        setLang(item.code);
                        setLangMenuOpen(false);
                      }}
                      className={`w-full px-2.5 py-1.5 flex items-center justify-between text-[12px] transition-colors ${
                        active
                          ? 'bg-[#00b8d4]/15 text-[#4dd7ee] font-medium'
                          : 'text-slate-300 hover:bg-white/[0.06] hover:text-white'
                      }`}
                    >
                      <span>{item.label}</span>
                      <span className="font-mono text-[10px] opacity-75">{item.short}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </header>

      {/* Row 3: Icon Toolbar (34px, compact NotepadLX density & dividers) */}
      <div className="h-[34px] shrink-0 px-2.5 bg-[#1f2226] border-b border-[#2d323a] flex items-center justify-between gap-2 overflow-x-auto">
        <div className="flex items-center gap-1">
          {/* File actions */}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            title={t.addImages}
            aria-label={t.addImages}
            className="w-[26px] h-[26px] rounded flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/[0.06] transition-colors"
          >
            <FilePlus2 className="w-4 h-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={handlePickLocalFolder}
            disabled={!folderApiSupported}
            title={t.pickLocalFolder}
            aria-label={t.pickLocalFolder}
            className="w-[26px] h-[26px] rounded flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/[0.06] disabled:opacity-35 transition-colors"
          >
            <FolderOpen className="w-4 h-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={handleExportBatch}
            disabled={isExporting || queue.length === 0}
            title={t.exportBatch}
            aria-label={t.exportBatch}
            className="relative w-[26px] h-[26px] rounded flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/[0.06] disabled:opacity-35 transition-colors"
          >
            {isExporting ? (
              <Loader2 className="w-4 h-4 animate-spin text-[#00b8d4]" aria-hidden="true" />
            ) : (
              <Download className="w-4 h-4" aria-hidden="true" />
            )}
            {queue.length > 0 && !isExporting && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[14px] h-[14px] px-1 rounded-full bg-[#e05252] text-[9.5px] font-bold text-white flex items-center justify-center tabular-nums leading-none">
                {queue.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={handleClearQueue}
            disabled={queue.length === 0}
            title={t.clearQueue}
            aria-label={t.clearQueue}
            className="w-[26px] h-[26px] rounded flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/[0.06] disabled:opacity-30 transition-colors"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>

          <div className="w-px h-4 bg-[#343a44] mx-1.5" aria-hidden="true" />

          {/* Quick aspect ratio toggle */}
          {quickRatios.map((ratio) => {
            const active = settings.aspectRatio === ratio;
            return (
              <button
                key={ratio}
                type="button"
                onClick={() => updateSettings({ aspectRatio: ratio })}
                className={`h-[24px] px-2 rounded text-[11px] font-mono transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#00b8d4]/18 text-[#4dd7ee] border border-[#00b8d4]/50'
                    : 'text-slate-400 border border-transparent hover:text-white hover:bg-white/[0.05]'
                }`}
              >
                {ratio === 'original' ? t.origShort : ratio}
              </button>
            );
          })}

          <div className="w-px h-4 bg-[#343a44] mx-1.5" aria-hidden="true" />

          {/* View & AI actions */}
          <button
            type="button"
            onClick={() => setCompareMode((prev) => !prev)}
            disabled={!selectedImage}
            title={t.compareBeforeAfter}
            aria-label={t.compareBeforeAfter}
            className={`w-[26px] h-[26px] rounded flex items-center justify-center transition-colors disabled:opacity-35 ${
              compareMode
                ? 'bg-[#00b8d4]/18 text-[#4dd7ee] border border-[#00b8d4]/50'
                : 'text-slate-300 hover:text-white hover:bg-white/[0.06]'
            }`}
          >
            <SplitSquareHorizontal className="w-4 h-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={handleAnalyzeSelectedAi}
            disabled={!selectedImage || isAnalyzingAi}
            title={t.analyzeAiTitle}
            aria-label={t.analyzeAiTitle}
            className="w-[26px] h-[26px] rounded flex items-center justify-center text-slate-300 hover:text-[#4dd7ee] hover:bg-white/[0.06] disabled:opacity-35 transition-colors"
          >
            {isAnalyzingAi ? (
              <Loader2 className="w-4 h-4 animate-spin text-[#00b8d4]" aria-hidden="true" />
            ) : (
              <Sparkles className="w-4 h-4" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setShowFilmstrip((prev) => !prev)}
            title={t.toggleFilmstrip}
            aria-label={t.toggleFilmstrip}
            className={`w-[26px] h-[26px] rounded flex items-center justify-center transition-colors ${
              showFilmstrip
                ? 'bg-[#00b8d4]/18 text-[#4dd7ee] border border-[#00b8d4]/50'
                : 'text-slate-300 hover:text-white hover:bg-white/[0.06]'
            }`}
          >
            <LayoutList className="w-4 h-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => setDrawer((prev) => (prev ? null : 'inspector'))}
            title={t.toggleSidebar}
            aria-label={t.toggleSidebar}
            className="w-[26px] h-[26px] rounded flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/[0.06] transition-colors"
          >
            <PanelLeft className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <button
          type="button"
          onClick={handleExportBatch}
          disabled={isExporting || queue.length === 0}
          className="h-[24px] px-3 rounded text-[11.5px] font-semibold bg-[#00b8d4] hover:bg-[#22cbe6] text-[#0b121a] disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
        >
          {isExporting
            ? t.exporting
            : queue.length > 0
            ? `${t.exportBatch} (${queue.length})`
            : t.exportBatch}
        </button>
      </div>

      {/* Inline notification strip */}
      {notice && (
        <div
          className={`px-3 py-1.5 text-[11.5px] flex items-center justify-between gap-2 border-b ${
            notice.type === 'ok'
              ? 'bg-[#172721] border-[#2ec27e]/30 text-[#8ff0b9]'
              : notice.type === 'error'
              ? 'bg-[#2c1a1c] border-[#e01b24]/35 text-[#ff9f9b]'
              : 'bg-[#17242c] border-[#00b8d4]/30 text-[#9de8f5]'
          }`}
          role="status"
        >
          <div className="flex items-center gap-2 min-w-0">
            {notice.type === 'ok' ? (
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            )}
            <span className="truncate">{notice.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="Fechar aviso"
            className="opacity-70 hover:opacity-100 shrink-0"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Main Body: Activity Rail + Side Drawer + Tabbed Canvas */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* Far-Left Activity Bar (44px, exact NotepadLX proportion) */}
        <nav
          className="w-[44px] shrink-0 bg-[#1a1d21] border-r border-[#2d323a] flex flex-col items-center py-2 gap-1.5"
          aria-label="Painéis laterais"
        >
          <button
            type="button"
            onClick={() => {
              setView('batch');
              handleToggleDrawer('inspector');
            }}
            title={t.batchSettings}
            aria-label={t.batchSettings}
            className={`w-[32px] h-[32px] rounded flex items-center justify-center transition-colors border ${
              drawer === 'inspector'
                ? 'bg-[#00b8d4]/15 border-[#00b8d4]/50 text-[#4dd7ee]'
                : 'border-transparent text-slate-400 hover:text-white hover:bg-white/[0.05]'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => handleToggleDrawer('remote')}
            title={t.menuDestinations}
            aria-label={t.menuDestinations}
            className={`w-[32px] h-[32px] rounded flex items-center justify-center transition-colors border ${
              drawer === 'remote'
                ? 'bg-[#00b8d4]/15 border-[#00b8d4]/50 text-[#4dd7ee]'
                : 'border-transparent text-slate-400 hover:text-white hover:bg-white/[0.05]'
            }`}
          >
            <Server className="w-4 h-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => setView('history')}
            title={t.historyTitle}
            aria-label={t.historyTitle}
            className={`w-[32px] h-[32px] rounded flex items-center justify-center transition-colors border ${
              view === 'history'
                ? 'bg-[#00b8d4]/15 border-[#00b8d4]/50 text-[#4dd7ee]'
                : 'border-transparent text-slate-400 hover:text-white hover:bg-white/[0.05]'
            }`}
          >
            <History className="w-4 h-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => setView('linux')}
            title={t.menuLinuxCli}
            aria-label={t.menuLinuxCli}
            className={`w-[32px] h-[32px] rounded flex items-center justify-center transition-colors border ${
              view === 'linux'
                ? 'bg-[#00b8d4]/15 border-[#00b8d4]/50 text-[#4dd7ee]'
                : 'border-transparent text-slate-400 hover:text-white hover:bg-white/[0.05]'
            }`}
          >
            <Terminal className="w-4 h-4" aria-hidden="true" />
          </button>
        </nav>

        {/* Collapsible Side Drawer (248px, matching NotepadLX screenshot) */}
        {drawer === 'inspector' && (
          <InspectorSidebar
            t={t}
            settings={activeSettings}
            onChange={updateSettings}
            onChangeFraming={handleChangeFraming}
            onApplyZoomToAll={handleApplyZoomToAll}
            onApplyEdgeFadeToAll={handleApplyEdgeFadeToAll}
            adjustments={activeAdjustments}
            hasSelectedImage={Boolean(selectedImage)}
            queueCount={queue.length}
            onChangeAdjustments={handleChangeAdjustments}
            onResetAdjustments={handleResetAdjustments}
            onApplyAdjustmentsToAll={handleApplyAdjustmentsToAll}
            destination={destination}
            destinationSummary={destinationSummary}
            onOpenDestinations={() => setDrawer('remote')}
            canAnalyzeAi={Boolean(selectedImage)}
            isAnalyzingAi={isAnalyzingAi}
            onAnalyzeAi={handleAnalyzeSelectedAi}
            onCloseDrawer={() => setDrawer(null)}
          />
        )}

        {drawer === 'remote' && (
          <RemoteDrawer
            t={t}
            destination={destination}
            onSelectDestination={setDestination}
            localFolderName={localFolderName}
            folderApiSupported={folderApiSupported}
            onPickLocalFolder={handlePickLocalFolder}
            remoteProfile={remoteProfile}
            remotePassword={remotePassword}
            onChangeRemoteProfile={updateRemoteProfile}
            onChangeRemotePassword={setRemotePassword}
            driveUser={driveUser}
            driveFolders={driveFolders}
            selectedDriveFolderId={selectedDriveFolderId}
            onSelectDriveFolder={setSelectedDriveFolderId}
            onDriveSignIn={handleDriveSignIn}
            photosAlbums={photosAlbums}
            selectedPhotosAlbumId={selectedPhotosAlbumId}
            onSelectPhotosAlbum={setSelectedPhotosAlbumId}
            outputFormat={settings.format}
            onOpenFullDestinations={() => setView('destinations')}
            onCloseDrawer={() => setDrawer(null)}
          />
        )}

        {/* Center Document Area */}
        <div className="flex-1 min-w-0 min-h-0 flex flex-col overflow-hidden bg-[#22262d]">
          {/* Document Tab Bar (34px, exact NotepadLX tab styling) */}
          <div className="h-[34px] shrink-0 bg-[#1a1d21] border-b border-[#2d323a] flex items-center overflow-x-auto">
            {queue.map((item) => {
              const active = view === 'batch' && selectedImage?.id === item.id;
              return (
                <div
                  key={item.id}
                  role="tab"
                  aria-selected={active}
                  tabIndex={0}
                  onClick={() => {
                    setSelectedId(item.id);
                    setView('batch');
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedId(item.id);
                      setView('batch');
                    }
                  }}
                  className={`group h-full px-3 flex items-center gap-2 border-r border-[#2d323a] cursor-pointer text-[12px] whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'bg-[#22262d] text-white border-t-2 border-t-[#00b8d4]'
                      : 'bg-[#1a1d21] text-slate-400 border-t-2 border-t-transparent hover:text-slate-200 hover:bg-[#1e2228]'
                  }`}
                >
                  <span className="font-mono text-[10px] font-semibold text-[#e06c75]">
                    {activeFormatTag}
                  </span>
                  <span className="max-w-[140px] truncate">{item.name}</span>
                  {item.status === 'ready' && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#e06c75]/80" title="Pronta" />
                  )}
                  {item.status === 'saved' && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#2ec27e]" title="Salva" />
                  )}
                  {item.status === 'error' && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#e01b24]" title="Erro" />
                  )}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRemoveQueueItem(item.id);
                    }}
                    aria-label={`Fechar ${item.name}`}
                    className="text-slate-500 hover:text-white ml-0.5 rounded"
                  >
                    <X className="w-3 h-3" aria-hidden="true" />
                  </button>
                </div>
              );
            })}

            {queue.length === 0 && view === 'batch' && (
              <div className="h-full px-3 flex items-center gap-2 border-r border-[#2d323a] bg-[#22262d] text-white border-t-2 border-t-[#00b8d4] text-[12px] whitespace-nowrap shrink-0">
                <span className="font-mono text-[10px] font-semibold text-[#00b8d4]">IMG</span>
                <span>{t.newBatchTab}</span>
              </div>
            )}

            {view === 'history' && (
              <div className="h-full px-3 flex items-center gap-2 border-r border-[#2d323a] bg-[#22262d] text-white border-t-2 border-t-[#00b8d4] text-[12px] whitespace-nowrap shrink-0">
                <span className="font-mono text-[10px] font-semibold text-[#00b8d4]">LOG</span>
                <span>{t.historyTab}</span>
                <button
                  type="button"
                  onClick={() => setView('batch')}
                  aria-label="Close"
                  className="text-slate-500 hover:text-white"
                >
                  <X className="w-3 h-3" aria-hidden="true" />
                </button>
              </div>
            )}

            {view === 'destinations' && (
              <div className="h-full px-3 flex items-center gap-2 border-r border-[#2d323a] bg-[#22262d] text-white border-t-2 border-t-[#00b8d4] text-[12px] whitespace-nowrap shrink-0">
                <span className="font-mono text-[10px] font-semibold text-[#00b8d4]">NET</span>
                <span>{t.destinationsTab}</span>
                <button
                  type="button"
                  onClick={() => setView('batch')}
                  aria-label="Fechar destinos"
                  className="text-slate-500 hover:text-white"
                >
                  <X className="w-3 h-3" aria-hidden="true" />
                </button>
              </div>
            )}

            {view === 'linux' && (
              <div className="h-full px-3 flex items-center gap-2 border-r border-[#2d323a] bg-[#22262d] text-white border-t-2 border-t-[#00b8d4] text-[12px] whitespace-nowrap shrink-0">
                <span className="font-mono text-[10px] font-semibold text-[#00b8d4]">SH</span>
                <span>framelx-batch.sh</span>
                <button
                  type="button"
                  onClick={() => setView('batch')}
                  aria-label="Fechar script Linux"
                  className="text-slate-500 hover:text-white"
                >
                  <X className="w-3 h-3" aria-hidden="true" />
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Adicionar imagens ao lote"
              aria-label="Adicionar imagens ao lote"
              className="h-full px-2.5 flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/[0.04] shrink-0"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          {/* Active Workspace Pane */}
          <main className="flex-1 min-h-0 flex flex-col overflow-hidden">
            {view === 'batch' && (
              <>
                <PreviewCanvas
                  t={t}
                  image={selectedImage}
                  settings={settings}
                  isDraggingOver={isDraggingOver}
                  compareMode={compareMode}
                  onAddFilesClick={() => fileInputRef.current?.click()}
                  onMetricsUpdate={setPreviewMetrics}
                />

                {showFilmstrip && queue.length > 0 && (
                  <div className="h-[88px] shrink-0 px-3 py-2 bg-[#1a1d21] border-t border-[#2d323a] flex items-center gap-2 overflow-x-auto">
                    {queue.map((item) => {
                      const active = selectedImage?.id === item.id;
                      const dims = computeTargetDimensions(
                        item.originalWidth,
                        item.originalHeight,
                        settings
                      );
                      return (
                        <div
                          key={item.id}
                          role="button"
                          tabIndex={0}
                          onClick={() => setSelectedId(item.id)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              setSelectedId(item.id);
                            }
                          }}
                          className={`h-[70px] w-[170px] shrink-0 rounded border p-1.5 flex items-center gap-2 cursor-pointer transition-colors ${
                            active
                              ? 'bg-[#252a33] border-[#00b8d4]'
                              : 'bg-[#1f2227] border-[#2d323a] hover:border-[#414854]'
                          }`}
                        >
                          <img
                            src={item.thumbUrl}
                            alt={item.name}
                            referrerPolicy="no-referrer"
                            className="w-14 h-14 rounded-sm object-cover bg-[#111317] shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="text-[11px] font-medium text-white truncate">
                              {item.name}
                            </div>
                            <div className="text-[10px] font-mono tabular-nums text-slate-400">
                              {dims.width}×{dims.height}
                            </div>
                            <div className="text-[10px] mt-0.5 flex items-center gap-1.5">
                              {item.status === 'saved' && (
                                <span className="text-[#57d99b]">{t.saved}</span>
                              )}
                              {item.status === 'processing' && (
                                <span className="text-[#4dd7ee]">{t.saving}</span>
                              )}
                              {item.status === 'analyzing' && (
                                <span className="text-[#4dd7ee]">IA…</span>
                              )}
                              {item.status === 'error' && (
                                <span className="text-[#f66151]">{t.error}</span>
                              )}
                              {item.status === 'ready' && (
                                <span className="text-slate-400">{t.ready}</span>
                              )}
                              {(hasActiveAdjustments(item.adjustments) ||
                                hasCustomFraming(item.framing)) && (
                                <span
                                  className="w-1.5 h-1.5 rounded-full bg-[#00b8d4] shrink-0"
                                  title={t.editedBadge}
                                />
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            )}

            {view === 'history' && (
              <HistoryView
                lang={lang}
                t={t}
                records={history}
                onDeleteRecord={handleDeleteHistory}
                onClearAll={handleClearHistory}
              />
            )}

            {view === 'destinations' && (
              <DestinationsView
                t={t}
                destination={destination}
                onSelectDestination={setDestination}
                localFolderName={localFolderName}
                folderApiSupported={folderApiSupported}
                onPickLocalFolder={handlePickLocalFolder}
                remoteProfile={remoteProfile}
                remotePassword={remotePassword}
                onChangeRemoteProfile={updateRemoteProfile}
                onChangeRemotePassword={setRemotePassword}
                customGoogleClientId={customGoogleClientId}
                useCustomGoogleAuth={useCustomGoogleAuth}
                onSaveAndConnectCustomGoogle={handleSaveAndConnectCustomGoogle}
                onRemoveCustomGoogleClientId={handleRemoveCustomGoogleClientId}
                onSelectGoogleAuthMode={handleSelectGoogleAuthMode}
                driveUser={driveUser}
                driveFolders={driveFolders}
                selectedDriveFolderId={selectedDriveFolderId}
                isDriveLoading={isDriveLoading}
                isLoggingInDrive={isLoggingInDrive}
                driveError={driveError}
                onDriveSignIn={handleDriveSignIn}
                onDriveSignOut={handleDriveSignOut}
                onRefreshDriveFolders={handleRefreshDriveFolders}
                onSelectDriveFolder={setSelectedDriveFolderId}
                onCreateDriveFolder={handleCreateDriveFolder}
                outputFormat={settings.format}
                photosAlbums={photosAlbums}
                selectedPhotosAlbumId={selectedPhotosAlbumId}
                isPhotosLoading={isPhotosLoading}
                photosError={photosError}
                photosForbidden={photosForbidden}
                onRefreshPhotosAlbums={handleRefreshPhotosAlbums}
                onSelectPhotosAlbum={setSelectedPhotosAlbumId}
                onCreatePhotosAlbum={handleCreatePhotosAlbum}
              />
            )}

            {view === 'linux' && (
              <LinuxCliView
                t={t}
                settings={settings}
                remoteProfile={remoteProfile}
                adjustments={selectedImage?.adjustments}
              />
            )}
          </main>
        </div>
      </div>

      {/* Row 4: Bottom Status Bar (24px, exact NotepadLX height & layout) */}
      <footer className="h-[24px] shrink-0 px-3 bg-[#1a1d21] border-t border-[#2d323a] flex items-center justify-between gap-4 text-[11px] font-mono tabular-nums text-slate-400">
        <div className="flex items-center gap-2.5 min-w-0 truncate">
          <span className="text-slate-200 font-semibold">{activeFormatTag}</span>
          {selectedImage ? (
            <>
              <span>
                {selectedImage.originalWidth}×{selectedImage.originalHeight}
                {previewMetrics
                  ? ` → ${previewMetrics.targetWidth}×${previewMetrics.targetHeight}`
                  : ''}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {formatBytes(selectedImage.originalSize)}
                {previewMetrics?.estimatedBytes
                  ? ` → ~${formatBytes(previewMetrics.estimatedBytes)}`
                  : ''}
              </span>
            </>
          ) : (
            <span>0 {t.filesWord}</span>
          )}
          {queue.length > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span>
                {queue.length} {queue.length === 1 ? t.imageSingular : t.imagePlural}
              </span>
            </>
          )}
        </div>

        <div className="hidden sm:flex items-center gap-3 shrink-0">
          <span>{getAspectLabel(settings)}</span>
          <span>
            {settings.fitMode === 'crop'
              ? t.fitCropShort
              : settings.fitMode === 'mirror'
              ? t.fitMirrorShort
              : settings.fitMode === 'blur'
              ? t.fitBlurShort
              : settings.fitMode === 'ai-gradient'
              ? t.fitAiGradientShort
              : t.fitSolidShort}
          </span>
          <span>{destinationSummary}</span>
          {!supportsTransparency(settings.format) ? (
            <span>{Math.round(settings.quality * 100)}%</span>
          ) : (
            <span>{settings.transparentBg ? t.alphaOn : t.opaque}</span>
          )}
        </div>
      </footer>
    </div>
  );
}
