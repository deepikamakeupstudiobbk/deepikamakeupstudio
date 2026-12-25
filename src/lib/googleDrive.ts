import { STUDIO_CONFIG } from '../config';
import { extractGoogleDriveFileId } from './assetUrl';

export interface DriveFolderItem {
  id: string;
  name: string;
  parents?: string[];
  modifiedTime?: string;
}

export interface DriveMediaItem {
  id: string;
  name: string;
  mimeType: string;
  mediaType: 'image' | 'video';
  thumbnailLink?: string;
  webViewLink?: string;
  webContentLink?: string;
  size?: string;
  modifiedTime?: string;
  parents?: string[];
}

interface TokenClient {
  requestAccessToken: (options?: { prompt?: string; hint?: string }) => void;
}

interface GoogleWindow extends Window {
  google?: {
    accounts: {
      oauth2: {
        initTokenClient: (config: {
          client_id: string;
          scope: string;
          hint?: string;
          callback: (response: {
            access_token?: string;
            expires_in?: number;
            error?: string;
            error_description?: string;
          }) => void;
        }) => TokenClient;
        revoke: (token: string, done?: () => void) => void;
      };
    };
  };
  gapi?: {
    load: (api: string, callback: () => void) => void;
    client: {
      init: (config: { apiKey: string; discoveryDocs: string[] }) => Promise<void>;
      setToken: (token: { access_token: string } | null) => void;
      drive: {
        files: {
          list: (params: Record<string, unknown>) => Promise<{ result: { files?: unknown[] } }>;
          create: (params: Record<string, unknown>) => Promise<{ result: unknown }>;
          delete: (params: { fileId: string }) => Promise<unknown>;
        };
        permissions: {
          create: (params: {
            fileId: string;
            resource: { role: string; type: string };
          }) => Promise<unknown>;
        };
      };
    };
  };
}

const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive';
const SESSION_TOKEN_KEY = 'ds_gdrive_access_token';
const SESSION_EXPIRY_KEY = 'ds_gdrive_token_expiry';

let gsiLoadedPromise: Promise<void> | null = null;
let gapiLoadedPromise: Promise<void> | null = null;
let activeAccessToken: string | null = null;

function restoreTokenFromSession(): string | null {
  if (activeAccessToken) return activeAccessToken;
  try {
    const token = sessionStorage.getItem(SESSION_TOKEN_KEY);
    const expiry = Number(sessionStorage.getItem(SESSION_EXPIRY_KEY) || '0');
    if (token && expiry > Date.now() + 30_000) {
      activeAccessToken = token;
      return token;
    }
  } catch {
    // Ignore storage issues
  }
  return null;
}

function persistTokenToSession(token: string | null, expiresInSec = 3500) {
  activeAccessToken = token;
  try {
    if (token) {
      sessionStorage.setItem(SESSION_TOKEN_KEY, token);
      sessionStorage.setItem(
        SESSION_EXPIRY_KEY,
        String(Date.now() + Math.max(60, expiresInSec - 60) * 1000)
      );
    } else {
      sessionStorage.removeItem(SESSION_TOKEN_KEY);
      sessionStorage.removeItem(SESSION_EXPIRY_KEY);
    }
  } catch {
    // Ignore storage issues
  }
}

export function getStoredDriveToken(): string | null {
  return restoreTokenFromSession();
}

export function loadGsiScript(): Promise<void> {
  if (gsiLoadedPromise) return gsiLoadedPromise;
  const w = window as unknown as GoogleWindow;
  if (w.google?.accounts?.oauth2) {
    gsiLoadedPromise = Promise.resolve();
    return gsiLoadedPromise;
  }

  gsiLoadedPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://accounts.google.com/gsi/client"]'
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('Failed to load Google Identity Services')), {
        once: true,
      });
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      gsiLoadedPromise = null;
      reject(new Error('Unable to load Google Identity Services (gsi/client).'));
    };
    document.head.appendChild(script);
  });
  return gsiLoadedPromise;
}

export function loadGapiDriveClient(): Promise<void> {
  if (gapiLoadedPromise) return gapiLoadedPromise;
  const w = window as unknown as GoogleWindow;
  if (w.gapi?.client?.drive) {
    gapiLoadedPromise = Promise.resolve();
    return gapiLoadedPromise;
  }

  gapiLoadedPromise = new Promise<void>((resolve, reject) => {
    const initDrive = () => {
      const gw = window as unknown as GoogleWindow;
      if (!gw.gapi) {
        gapiLoadedPromise = null;
        reject(new Error('Google API script loaded without gapi global.'));
        return;
      }
      gw.gapi.load('client', async () => {
        try {
          await gw.gapi!.client.init({
            apiKey: STUDIO_CONFIG.VITE_GOOGLE_API_KEY,
            discoveryDocs: ['https://www.googleapis.com/discovery/v1/apis/drive/v3/rest'],
          });
          const tok = restoreTokenFromSession();
          if (tok) {
            gw.gapi!.client.setToken({ access_token: tok });
          }
          resolve();
        } catch (err) {
          gapiLoadedPromise = null;
          reject(err instanceof Error ? err : new Error('Failed to initialize gapi Drive client.'));
        }
      });
    };

    if (w.gapi?.load) {
      initDrive();
      return;
    }

    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://apis.google.com/js/api.js"]'
    );
    if (existing) {
      existing.addEventListener('load', initDrive, { once: true });
      existing.addEventListener('error', () => reject(new Error('Failed to load gapi script.')), {
        once: true,
      });
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://apis.google.com/js/api.js';
    script.async = true;
    script.defer = true;
    script.onload = initDrive;
    script.onerror = () => {
      gapiLoadedPromise = null;
      reject(new Error('Unable to load Google API script (apis.google.com/js/api.js).'));
    };
    document.head.appendChild(script);
  });

  return gapiLoadedPromise;
}

async function verifyAuthorizedDriveAccount(accessToken: string): Promise<void> {
  const authorizedEmail = STUDIO_CONFIG.ADMIN_GDRIVE_EMAIL.trim().toLowerCase();
  if (!authorizedEmail) return;

  const res = await fetch(
    'https://www.googleapis.com/drive/v3/about?fields=user(emailAddress,displayName)',
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  if (!res.ok) {
    throw new Error('Could not verify your Google account email. Please try signing in again.');
  }
  const data = (await res.json()) as {
    user?: { emailAddress?: string; displayName?: string };
  };
  const signedInEmail = (data.user?.emailAddress || '').trim().toLowerCase();
  if (!signedInEmail || signedInEmail !== authorizedEmail) {
    throw new Error(
      `Access denied. Only the authorized studio Google account (${STUDIO_CONFIG.ADMIN_GDRIVE_EMAIL}) can sign in.`
    );
  }
}

export async function signInWithGoogleDrive(forceAccountSelect = false): Promise<string> {
  await Promise.all([loadGsiScript(), loadGapiDriveClient()]);
  const w = window as unknown as GoogleWindow;
  if (!w.google?.accounts?.oauth2) {
    throw new Error('Google OAuth client failed to initialize.');
  }

  return new Promise<string>((resolve, reject) => {
    const tokenClient = w.google!.accounts.oauth2.initTokenClient({
      client_id: STUDIO_CONFIG.VITE_GOOGLE_CLIENT_ID,
      scope: DRIVE_SCOPE,
      hint: STUDIO_CONFIG.ADMIN_GDRIVE_EMAIL,
      callback: (resp) => {
        if (resp.error || !resp.access_token) {
          reject(
            new Error(resp.error_description || resp.error || 'Google Drive authorization cancelled.')
          );
          return;
        }
        const accessToken = resp.access_token;
        verifyAuthorizedDriveAccount(accessToken)
          .then(() => {
            persistTokenToSession(accessToken, resp.expires_in || 3500);
            w.gapi?.client?.setToken({ access_token: accessToken });
            resolve(accessToken);
          })
          .catch((err) => {
            try {
              w.google?.accounts?.oauth2.revoke(accessToken);
            } catch {
              // Ignore revoke error
            }
            w.gapi?.client?.setToken(null);
            persistTokenToSession(null);
            reject(err);
          });
      },
    });

    tokenClient.requestAccessToken({
      prompt: forceAccountSelect ? 'select_account consent' : 'consent',
      hint: STUDIO_CONFIG.ADMIN_GDRIVE_EMAIL,
    });
  });
}

export function signOutGoogleDrive(): void {
  const token = restoreTokenFromSession();
  const w = window as unknown as GoogleWindow;
  if (token && w.google?.accounts?.oauth2) {
    try {
      w.google.accounts.oauth2.revoke(token);
    } catch {
      // Ignore revoke error
    }
  }
  w.gapi?.client?.setToken(null);
  persistTokenToSession(null);
}

async function ensureGapiToken(): Promise<string> {
  await loadGapiDriveClient();
  const token = restoreTokenFromSession();
  if (!token) {
    throw new Error('Please connect Google Drive first.');
  }
  const w = window as unknown as GoogleWindow;
  w.gapi?.client?.setToken({ access_token: token });
  return token;
}

export async function listDriveFolders(parentId?: string): Promise<DriveFolderItem[]> {
  await ensureGapiToken();
  const w = window as unknown as GoogleWindow;
  const qParts = [
    "mimeType = 'application/vnd.google-apps.folder'",
    'trashed = false',
  ];
  if (parentId) {
    qParts.push(`'${parentId.replace(/'/g, "\\'")}' in parents`);
  }

  const res = await w.gapi!.client.drive.files.list({
    q: qParts.join(' and '),
    pageSize: 100,
    fields: 'files(id, name, parents, modifiedTime)',
    orderBy: 'name',
  });

  return ((res.result.files || []) as DriveFolderItem[]).sort((a, b) =>
    a.name.localeCompare(b.name)
  );
}

export async function createDriveFolder(
  name: string,
  parentId?: string
): Promise<DriveFolderItem> {
  await ensureGapiToken();
  const w = window as unknown as GoogleWindow;
  const resource: Record<string, unknown> = {
    name: name.trim(),
    mimeType: 'application/vnd.google-apps.folder',
  };
  if (parentId && parentId !== 'ALL' && parentId !== 'root') {
    resource.parents = [parentId];
  }
  const res = await w.gapi!.client.drive.files.create({
    resource,
    fields: 'id, name, parents, modifiedTime',
  });
  return res.result as DriveFolderItem;
}

export async function listDriveMediaFiles(folderId: string | 'ALL'): Promise<DriveMediaItem[]> {
  await ensureGapiToken();
  const w = window as unknown as GoogleWindow;

  const qParts = [
    "(mimeType contains 'image/' or mimeType contains 'video/')",
    'trashed = false',
  ];
  if (folderId && folderId !== 'ALL') {
    qParts.push(`'${folderId.replace(/'/g, "\\'")}' in parents`);
  }

  const res = await w.gapi!.client.drive.files.list({
    q: qParts.join(' and '),
    pageSize: 100,
    fields:
      'files(id, name, mimeType, thumbnailLink, webViewLink, webContentLink, size, modifiedTime, parents)',
    orderBy: 'modifiedTime desc',
  });

  const files = (res.result.files || []) as Array<{
    id: string;
    name: string;
    mimeType: string;
    thumbnailLink?: string;
    webViewLink?: string;
    webContentLink?: string;
    size?: string;
    modifiedTime?: string;
    parents?: string[];
  }>;

  return files.map((f) => ({
    ...f,
    mediaType: f.mimeType.startsWith('video/') ? 'video' : 'image',
  }));
}

export async function ensureDriveFilePublicRead(fileId: string): Promise<void> {
  const token = restoreTokenFromSession();
  if (!token || !fileId) return;

  // Prefer Drive API v3 permissions.create via gapi client when loaded
  const w = window as unknown as GoogleWindow;
  if (w.gapi?.client?.drive?.permissions?.create) {
    try {
      w.gapi.client.setToken({ access_token: token });
      await w.gapi.client.drive.permissions.create({
        fileId,
        resource: {
          role: 'reader',
          type: 'anyone',
        },
      });
      return;
    } catch {
      // Fall through to REST fetch fallback below
    }
  }

  try {
    await fetch(
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}/permissions`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          role: 'reader',
          type: 'anyone',
        }),
      }
    );
  } catch {
    // Best-effort permission sharing
  }
}

export async function uploadFileToDrive(
  file: File,
  folderId?: string
): Promise<DriveMediaItem> {
  const token = await ensureGapiToken();

  const metadata: Record<string, unknown> = {
    name: file.name,
    mimeType: file.type || 'application/octet-stream',
  };
  if (folderId && folderId !== 'ALL' && folderId !== 'root') {
    metadata.parents = [folderId];
  }

  const form = new FormData();
  form.append(
    'metadata',
    new Blob([JSON.stringify(metadata)], { type: 'application/json' })
  );
  form.append('file', file);

  const res = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,mimeType,thumbnailLink,webViewLink,webContentLink,size,modifiedTime,parents',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: form,
    }
  );

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(errText || `Google Drive upload failed (${res.status}).`);
  }

  const created = (await res.json()) as {
    id: string;
    name: string;
    mimeType: string;
    thumbnailLink?: string;
    webViewLink?: string;
    webContentLink?: string;
    size?: string;
    modifiedTime?: string;
    parents?: string[];
  };

  await ensureDriveFilePublicRead(created.id);

  return {
    ...created,
    mediaType: created.mimeType.startsWith('video/') ? 'video' : 'image',
  };
}

export async function deleteDriveFile(fileId: string): Promise<void> {
  const token = await ensureGapiToken();
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}`,
    {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );
  if (!res.ok && res.status !== 204 && res.status !== 404) {
    const errText = await res.text();
    throw new Error(errText || `Unable to delete file (${res.status}).`);
  }
}

export function extractDriveFileId(rawInput: string): string | null {
  return extractGoogleDriveFileId(rawInput);
}

export function buildDrivePreviewUrl(
  fileId: string,
  mediaType: 'image' | 'video'
): string {
  if (mediaType === 'video') {
    return `https://drive.google.com/file/d/${fileId}/preview`;
  }
  return `https://drive.google.com/thumbnail?id=${fileId}&sz=w1600`;
}

export function getDriveImageFallbackUrl(src: string, driveFileId?: string): string | null {
  const extracted = driveFileId || extractGoogleDriveFileId(src);
  if (!extracted) return null;
  if (src.includes('drive.google.com/thumbnail')) {
    return `https://lh3.googleusercontent.com/d/${extracted}=w1200`;
  }
  if (src.includes('lh3.googleusercontent.com')) {
    return `https://drive.google.com/uc?export=view&id=${extracted}`;
  }
  if (src.includes('drive.google.com/uc?')) {
    return `https://drive.google.com/thumbnail?id=${extracted}&sz=w1600`;
  }
  return `https://drive.google.com/thumbnail?id=${extracted}&sz=w1600`;
}
