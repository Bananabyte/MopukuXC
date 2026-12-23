import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  signInWithPopup,
  GoogleAuthProvider,
  onAuthStateChanged,
  User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import type { DriveFolder, PhotosAlbum } from '../types';

const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
const auth = getAuth(app);

const GOOGLE_SCOPES = [
  'https://www.googleapis.com/auth/drive.file',
  'https://www.googleapis.com/auth/drive.metadata.readonly',
  'https://www.googleapis.com/auth/photoslibrary.appendonly',
  'https://www.googleapis.com/auth/photoslibrary.readonly.appcreateddata',
];

const provider = new GoogleAuthProvider();
for (const scope of GOOGLE_SCOPES) {
  provider.addScope(scope);
}
provider.setCustomParameters({ prompt: 'consent' });

let isSigningIn = false;
// Access token is strictly held in memory (never localStorage or sessionStorage).
let cachedAccessToken: string | null = null;

export const initAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
) => {
  return onAuthStateChanged(auth, (user: User | null) => {
    if (user) {
      if (cachedAccessToken) {
        onAuthSuccess?.(user, cachedAccessToken);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        onAuthFailure?.();
      }
    } else {
      cachedAccessToken = null;
      onAuthFailure?.();
    }
  });
};

export const googleSignIn = async (): Promise<{ user: User; accessToken: string }> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Não foi possível obter o token de acesso do Google.');
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } finally {
    isSigningIn = false;
  }
};

export const getAccessToken = (): string | null => cachedAccessToken;

export const logoutGoogle = async (): Promise<void> => {
  await auth.signOut();
  cachedAccessToken = null;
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
