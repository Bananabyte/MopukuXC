import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  signInWithPopup,
  GoogleAuthProvider,
  onAuthStateChanged,
  User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import type { DriveFolder, GoogleAccountInfo, PhotosAlbum } from '../types';

const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
const auth = getAuth(app);

export const GOOGLE_CUSTOM_CLIENT_ID_KEY = 'mopukuxc_google_client_id_v1';

export const GOOGLE_SCOPES = [
  'https://www.googleapis.com/auth/drive.file',
  'https://www.googleapis.com/auth/drive.metadata.readonly',
  'https://www.googleapis.com/auth/photoslibrary.appendonly',
  'https://www.googleapis.com/auth/photoslibrary.readonly.appcreateddata',
];

const GIS_SCOPES = ['openid', 'email', 'profile', ...GOOGLE_SCOPES];
const GIS_SCRIPT_SRC = 'https://accounts.google.com/gsi/client';

interface GisTokenResponse {
  access_token?: string;
  error?: string;
  error_description?: string;
}

interface GisError {
  type?: string;
  message?: string;
}

interface GisTokenClient {
  requestAccessToken: (overrideConfig?: { prompt?: string }) => void;
}

interface GoogleIdentityGlobal {
  accounts?: {
    oauth2?: {
      initTokenClient: (config: {
        client_id: string;
        scope: string;
        prompt?: string;
        callback: (response: GisTokenResponse) => void;
        error_callback?: (error: GisError) => void;
      }) => GisTokenClient;
      revoke?: (token: string, done?: () => void) => void;
    };
  };
}

declare global {
  interface Window {
    google?: GoogleIdentityGlobal;
  }
}

const provider = new GoogleAuthProvider();
for (const scope of GOOGLE_SCOPES) {
  provider.addScope(scope);
}
provider.setCustomParameters({ prompt: 'consent' });

let isSigningIn = false;
// Access token is strictly held in memory (never localStorage or sessionStorage).
let cachedAccessToken: string | null = null;
let activeAuthMode: 'firebase' | 'custom' | null = null;
let gisScriptPromise: Promise<void> | null = null;

function createCodedError(code: string, message: string): Error & { code: string } {
  const err = new Error(message) as Error & { code: string };
  err.code = code;
  return err;
}

export function isValidGoogleClientId(raw: string): boolean {
  const clean = raw.trim();
  return /^[0-9]+-[a-zA-Z0-9_-]+\.apps\.googleusercontent\.com$/.test(clean);
}

export function getCustomGoogleClientId(): string {
  try {
    return window.localStorage.getItem(GOOGLE_CUSTOM_CLIENT_ID_KEY)?.trim() ?? '';
  } catch {
    return '';
  }
}

export function saveCustomGoogleClientId(clientId: string): void {
  const clean = clientId.trim();
  try {
    if (clean) {
      window.localStorage.setItem(GOOGLE_CUSTOM_CLIENT_ID_KEY, clean);
    } else {
      window.localStorage.removeItem(GOOGLE_CUSTOM_CLIENT_ID_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export function clearCustomGoogleClientId(): void {
  try {
    window.localStorage.removeItem(GOOGLE_CUSTOM_CLIENT_ID_KEY);
  } catch {
    // ignore storage errors
  }
}

function loadGoogleIdentityScript(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.reject(createCodedError('auth/network-request-failed', 'Browser unavailable.'));
  }
  if (window.google?.accounts?.oauth2) {
    return Promise.resolve();
  }
  if (gisScriptPromise) {
    return gisScriptPromise;
  }
  gisScriptPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector(`script[src="${GIS_SCRIPT_SRC}"]`);
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener(
        'error',
        () => {
          gisScriptPromise = null;
          reject(
            createCodedError(
              'auth/network-request-failed',
              'Não foi possível carregar o login do Google (accounts.google.com).'
            )
          );
        },
        { once: true }
      );
      return;
    }

    const script = document.createElement('script');
    script.src = GIS_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => {
      if (window.google?.accounts?.oauth2) {
        resolve();
      } else {
        gisScriptPromise = null;
        reject(
          createCodedError(
            'auth/network-request-failed',
            'Serviço OAuth do Google indisponível neste navegador.'
          )
        );
      }
    };
    script.onerror = () => {
      gisScriptPromise = null;
      reject(
        createCodedError(
          'auth/network-request-failed',
          'Não foi possível carregar o script do Google Identity Services.'
        )
      );
    };
    document.head.appendChild(script);
  });
  return gisScriptPromise;
}

function toFirebaseAccountInfo(user: User): GoogleAccountInfo {
  return {
    email: user.email,
    displayName: user.displayName,
    mode: 'firebase',
  };
}

async function fetchGoogleUserInfo(accessToken: string): Promise<GoogleAccountInfo> {
  try {
    const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok) {
      return { email: null, displayName: null, mode: 'custom' };
    }
    const data = (await res.json()) as { email?: unknown; name?: unknown };
    return {
      email: typeof data.email === 'string' ? data.email : null,
      displayName: typeof data.name === 'string' ? data.name : null,
      mode: 'custom',
    };
  } catch {
    return { email: null, displayName: null, mode: 'custom' };
  }
}

export const initAuth = (
  onAuthSuccess?: (user: GoogleAccountInfo, token: string) => void,
  onAuthFailure?: () => void
) => {
  return onAuthStateChanged(auth, (user: User | null) => {
    if (activeAuthMode === 'custom' && cachedAccessToken) {
      return;
    }
    if (user) {
      if (cachedAccessToken && activeAuthMode === 'firebase') {
        onAuthSuccess?.(toFirebaseAccountInfo(user), cachedAccessToken);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        activeAuthMode = null;
        onAuthFailure?.();
      }
    } else {
      cachedAccessToken = null;
      activeAuthMode = null;
      onAuthFailure?.();
    }
  });
};

export const customGoogleSignIn = async (
  clientIdOverride?: string
): Promise<{ user: GoogleAccountInfo; accessToken: string }> => {
  const clientId = (clientIdOverride ?? getCustomGoogleClientId()).trim();
  if (!isValidGoogleClientId(clientId)) {
    throw createCodedError(
      'custom/invalid-client-id',
      'Client ID inválido. Ele deve terminar com .apps.googleusercontent.com.'
    );
  }

  try {
    isSigningIn = true;
    await loadGoogleIdentityScript();
    const oauth2 = window.google?.accounts?.oauth2;
    if (!oauth2) {
      throw createCodedError(
        'auth/network-request-failed',
        'Google Identity Services não foi carregado.'
      );
    }

    const accessToken = await new Promise<string>((resolve, reject) => {
      const client = oauth2.initTokenClient({
        client_id: clientId,
        scope: GIS_SCOPES.join(' '),
        prompt: 'consent',
        callback: (response: GisTokenResponse) => {
          if (response.error) {
            if (response.error === 'access_denied') {
              reject(
                createCodedError(
                  'auth/popup-closed-by-user',
                  response.error_description || 'Permissão negada na janela do Google.'
                )
              );
              return;
            }
            reject(
              createCodedError(
                response.error,
                response.error_description || `Falha OAuth: ${response.error}`
              )
            );
            return;
          }
          if (!response.access_token) {
            reject(
              createCodedError(
                'auth/no-token',
                'Não foi possível obter o token de acesso do Google.'
              )
            );
            return;
          }
          resolve(response.access_token);
        },
        error_callback: (error: GisError) => {
          if (error.type === 'popup_closed') {
            reject(
              createCodedError(
                'auth/popup-closed-by-user',
                'Janela de login fechada antes da conclusão.'
              )
            );
            return;
          }
          if (error.type === 'popup_failed_to_open') {
            reject(
              createCodedError(
                'auth/popup-blocked',
                'O navegador bloqueou a janela de login do Google.'
              )
            );
            return;
          }
          reject(
            createCodedError(
              error.type || 'auth/popup-error',
              error.message || 'Erro ao abrir a janela de login do Google.'
            )
          );
        },
      });
      client.requestAccessToken({ prompt: 'consent' });
    });

    const user = await fetchGoogleUserInfo(accessToken);
    cachedAccessToken = accessToken;
    activeAuthMode = 'custom';
    return { user, accessToken };
  } finally {
    isSigningIn = false;
  }
};

export const googleSignIn = async (): Promise<{
  user: GoogleAccountInfo;
  accessToken: string;
}> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Não foi possível obter o token de acesso do Google.');
    }
    cachedAccessToken = credential.accessToken;
    activeAuthMode = 'firebase';
    return { user: toFirebaseAccountInfo(result.user), accessToken: cachedAccessToken };
  } finally {
    isSigningIn = false;
  }
};

export const getAccessToken = (): string | null => cachedAccessToken;

export const logoutGoogle = async (): Promise<void> => {
  const token = cachedAccessToken;
  const mode = activeAuthMode;
  cachedAccessToken = null;
  activeAuthMode = null;

  if (mode === 'custom') {
    if (token && window.google?.accounts?.oauth2?.revoke) {
      await new Promise<void>((resolve) => {
        window.google?.accounts?.oauth2?.revoke?.(token, () => resolve());
      });
    }
    return;
  }

  await auth.signOut();
};

export async function listDriveFolders(accessToken: string): Promise<DriveFolder[]> {
  const params = new URLSearchParams({
    q: "mimeType = 'application/vnd.google-apps.folder' and trashed = false",
    fields: 'files(id, name)',
    orderBy: 'name',
    pageSize: '50',
  });
  const res = await fetch(`https://www.googleapis.com/drive/v3/files?${params.toString()}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (res.status === 401) {
    cachedAccessToken = null;
    throw new Error('UNAUTHORIZED');
  }
  if (!res.ok) {
    throw new Error('Não foi possível listar pastas do Google Drive.');
  }
  const data = await res.json();
  return Array.isArray(data.files) ? data.files : [];
}

export async function createDriveFolder(accessToken: string, name: string): Promise<DriveFolder> {
  const cleanName = name.trim().slice(0, 80) || 'FrameLX Exports';
  const res = await fetch('https://www.googleapis.com/drive/v3/files?fields=id,name', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: cleanName,
      mimeType: 'application/vnd.google-apps.folder',
    }),
  });
  if (res.status === 401) {
    cachedAccessToken = null;
    throw new Error('UNAUTHORIZED');
  }
  if (!res.ok) {
    throw new Error('Falha ao criar pasta no Google Drive.');
  }
  return (await res.json()) as DriveFolder;
}

export async function uploadBlobToDrive(
  accessToken: string,
  blob: Blob,
  filename: string,
  folderId?: string | null
): Promise<{ id: string; name: string }> {
  const metadata: Record<string, unknown> = {
    name: filename,
    mimeType: blob.type || 'image/webp',
  };
  if (folderId) {
    metadata.parents = [folderId];
  }

  const boundary = `framelx_${Date.now()}_${Math.random().toString(16).slice(2)}`;
  const metadataPart = JSON.stringify(metadata);

  const body = new Blob([
    `--${boundary}\r\n`,
    'Content-Type: application/json; charset=UTF-8\r\n\r\n',
    metadataPart,
    `\r\n--${boundary}\r\n`,
    `Content-Type: ${blob.type || 'application/octet-stream'}\r\n\r\n`,
    blob,
    `\r\n--${boundary}--`,
  ]);

  const res = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body,
    }
  );
  if (res.status === 401) {
    cachedAccessToken = null;
    throw new Error('UNAUTHORIZED');
  }
  if (!res.ok) {
    throw new Error('Falha ao enviar imagem para o Google Drive.');
  }
  return (await res.json()) as { id: string; name: string };
}

export function isPhotosFormatSupported(mime: string): boolean {
  const normalized = mime.toLowerCase();
  return normalized !== 'image/svg+xml' && normalized !== 'image/jxl';
}

async function blobToBase64Local(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      resolve(base64);
    };
    reader.onerror = () => reject(new Error('Falha ao ler os dados da imagem.'));
    reader.readAsDataURL(blob);
  });
}

async function readProxyError(res: Response, fallback: string): Promise<string> {
  try {
    const data = await res.json();
    if (typeof data?.error === 'string' && data.error.trim()) {
      return data.error.trim();
    }
  } catch {
    // ignore JSON parse error
  }
  return fallback;
}

export async function listPhotosAlbums(accessToken: string): Promise<PhotosAlbum[]> {
  const res = await fetch('/api/photos/albums', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (res.status === 401) {
    cachedAccessToken = null;
    throw new Error('UNAUTHORIZED');
  }
  if (res.status === 403) {
    const detail = await readProxyError(res, '');
    throw new Error(detail ? `PHOTOS_FORBIDDEN: ${detail}` : 'PHOTOS_FORBIDDEN');
  }
  if (!res.ok) {
    const detail = await readProxyError(res, 'Não foi possível listar álbuns do Google Fotos.');
    throw new Error(detail);
  }
  const data = await res.json();
  return Array.isArray(data.albums) ? (data.albums as PhotosAlbum[]) : [];
}

export async function createPhotosAlbum(
  accessToken: string,
  title: string
): Promise<PhotosAlbum> {
  const cleanTitle = title.trim().slice(0, 120) || 'MopukuXC Exports';
  const res = await fetch('/api/photos/albums', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ title: cleanTitle }),
  });
  if (res.status === 401) {
    cachedAccessToken = null;
    throw new Error('UNAUTHORIZED');
  }
  if (res.status === 403) {
    const detail = await readProxyError(res, '');
    throw new Error(detail ? `PHOTOS_FORBIDDEN: ${detail}` : 'PHOTOS_FORBIDDEN');
  }
  if (!res.ok) {
    const detail = await readProxyError(res, 'Falha ao criar álbum no Google Fotos.');
    throw new Error(detail);
  }
  return (await res.json()) as PhotosAlbum;
}

export async function uploadBlobToPhotos(
  accessToken: string,
  blob: Blob,
  filename: string,
  albumId?: string | null
): Promise<{ id: string; filename: string }> {
  const mimeType = blob.type || 'image/webp';
  if (!isPhotosFormatSupported(mimeType)) {
    throw new Error('PHOTOS_UNSUPPORTED_FORMAT');
  }

  const imageBase64 = await blobToBase64Local(blob);
  const res = await fetch('/api/photos/upload', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      imageBase64,
      mimeType,
      filename,
      albumId: albumId || undefined,
    }),
  });

  if (res.status === 401) {
    cachedAccessToken = null;
    throw new Error('UNAUTHORIZED');
  }
  if (res.status === 403) {
    const detail = await readProxyError(res, '');
    throw new Error(detail ? `PHOTOS_FORBIDDEN: ${detail}` : 'PHOTOS_FORBIDDEN');
  }
  if (!res.ok) {
    const detail = await readProxyError(res, 'Falha ao enviar imagem para o Google Fotos.');
    throw new Error(detail);
  }
  return (await res.json()) as { id: string; filename: string };
}
