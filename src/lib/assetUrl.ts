import type React from 'react';

const AISTUDIO_WEBP_BASENAMES = new Set<string>([
  'IMG_20260603_111953_510_e6375be0',
  'IMG_20260603_112018_148_179e323d',
  'IMG-20260718-WA0004_a3226b19',
  'IMG_20260814_233049_065_e6375be0',
  'IMG_20260814_233104_702_b14f5e84',
  'IMG_20260814_233118_270_287c9197',
  'IMG_20260814_233147_100_6f910689',
  'IMG_20260814_233249_061_c0ff8cde',
  'IMG_20260814_233333_135_6d1771b1',
  'IMG_20260814_233345_446_c45dc076',
  'IMG_20260814_233418_360_1eb4b8eb',
  'IMG_20260814_233428_655_f2d68beb',
  'IMG_20260814_233440_568_0e240ce4',
  'IMG_20260814_235759_879_4ddecfda',
  'IMG_20261214_103453_482555a7',
  'IMG-20261216-WA0006_0770924d',
  'IMG-20261218-WA0000_001f6d2a',
]);

export function assetUrl(path: string): string {
  if (!path) return '';
  if (/^(https?:|data:|blob:)/i.test(path)) return path;
  const base = (import.meta.env.BASE_URL || '/').replace(/\/+$/, '');
  const clean = path.startsWith('/') ? path : `/${path}`;
  return base ? `${base}${clean}` : clean;
}

/**
 * Extracts a Google Drive File ID from common Drive share/view/thumbnail URLs or raw IDs.
 */
export function extractGoogleDriveFileId(rawInput?: string): string | null {
  const raw = String(rawInput || '').trim();
  if (!raw) return null;
  if (raw.startsWith('data:') || raw.startsWith('blob:')) return null;

  const isDriveUrl = /(?:drive\.google\.com|lh3\.googleusercontent\.com)/i.test(raw);
  if (isDriveUrl) {
    const match =
      raw.match(/\/file\/d\/([a-zA-Z0-9_-]+)/) ||
      raw.match(/\/d\/([a-zA-Z0-9_-]+)/) ||
      raw.match(/[?&]id=([a-zA-Z0-9_-]+)/);
    return match && match[1] ? match[1] : null;
  }

  // Raw Drive File ID (no slashes, spaces, or file extensions)
  if (/^[a-zA-Z0-9_-]{15,}$/.test(raw) && !/\.(?:png|jpe?g|webp|gif|svg)$/i.test(raw)) {
    return raw;
  }

  return null;
}

function remapLegacyLocalExtensionToWebp(url: string): string {
  // Match src/assets/original/<basename>.(png|jpg|jpeg|webp)
  const origMatch = url.match(/^(?:\/?src\/)?assets\/original\/([^/?#]+?)\.(?:png|jpe?g|webp)([?#].*)?$/i);
  if (origMatch) {
    return assetUrl(`/src/assets/original/${origMatch[1]}.webp${origMatch[2] || ''}`);
  }

  // Match /assets/aistudio/<basename>.(png|jpg|jpeg|webp) converted studio photos
  const aiMatch = url.match(/^\/?assets\/aistudio\/([^/?#]+?)\.(?:png|jpe?g|webp)([?#].*)?$/i);
  if (aiMatch && AISTUDIO_WEBP_BASENAMES.has(aiMatch[1])) {
    return assetUrl(`/assets/aistudio/${aiMatch[1]}.webp${aiMatch[2] || ''}`);
  }

  // Match /assets/certificate-template-base.(png|jpg|jpeg|webp)
  const certMatch = url.match(/^\/?assets\/certificate-template-base\.(?:png|jpe?g|webp)([?#].*)?$/i);
  if (certMatch) {
    return assetUrl(`/assets/certificate-template-base.webp${certMatch[1] || ''}`);
  }

  return url;
}

/**
 * Resolves any studio image source (Google Drive URL/ID, legacy .jpg/.png path, or bundled Vite asset)
 * into a reliable URL safe for Cloudflare Pages SPA routing.
 */
export function resolveStudioImageUrl(url?: string, fallback = ''): string {
  const raw = String(url || '').trim();
  if (!raw) return fallback ? resolveStudioImageUrl(fallback) : '';

  // Keep inline data/blob URLs untouched
  if (/^(data:|blob:)/i.test(raw)) return raw;

  // Keep Google Drive video preview embeds untouched
  if (/drive\.google\.com\/file\/d\/[a-zA-Z0-9_-]+\/preview/i.test(raw)) {
    return raw;
  }

  // 1. Google Drive URLs / File IDs -> reliable high-res thumbnail endpoint
  const driveId = extractGoogleDriveFileId(raw);
  if (driveId) {
    return `https://drive.google.com/thumbnail?id=${driveId}&sz=w1600`;
  }

  // 2. Non-Drive absolute HTTP(S) URLs stay untouched
  if (/^https?:\/\//i.test(raw)) {
    return raw;
  }

  // 3. Legacy .jpg/.png studio paths -> remap to .webp where converted
  const remapped = remapLegacyLocalExtensionToWebp(raw);
  if (remapped !== raw) {
    return remapped;
  }

  // 4. Relative / bundled Vite assets resolved against BASE_URL for SPA routes
  return assetUrl(raw);
}

/**
 * Multi-step <img> onError handler:
 *   Step 1: Google Drive -> try https://lh3.googleusercontent.com/d/${fileId}=w1200
 *   Step 2: Local/legacy URL -> try swapping .jpg/.jpeg/.png to .webp
 *   Step 3: Fall back to a valid bundled WebP studio portrait
 */
export function handleStudioImageError(
  event: React.SyntheticEvent<HTMLImageElement>,
  rawUrl?: string,
  fallbackUrl?: string,
  explicitDriveFileId?: string
): void {
  const img = event.currentTarget;
  const step = Number(img.dataset.imgFallbackStep || '0');
  const currentSrc = img.currentSrc || img.src || '';
  const sourceRef = rawUrl || currentSrc;
  const driveId = explicitDriveFileId || extractGoogleDriveFileId(sourceRef) || extractGoogleDriveFileId(currentSrc);

  // Step 1: Google Drive alternate lh3 endpoint
  if (step < 1 && driveId) {
    const lh3Url = `https://lh3.googleusercontent.com/d/${driveId}=w1200`;
    if (currentSrc !== lh3Url) {
      img.dataset.imgFallbackStep = '1';
      img.src = lh3Url;
      return;
    }
  }

  // Step 2: Swap .jpg/.jpeg/.png to .webp for local paths
  if (step < 2 && !/^https?:\/\//i.test(sourceRef) && /\.(?:png|jpe?g)(?:[?#].*)?$/i.test(sourceRef)) {
    const webpUrl = assetUrl(sourceRef.replace(/\.(?:png|jpe?g)(?=[?#]|$)/i, '.webp'));
    if (currentSrc !== webpUrl) {
      img.dataset.imgFallbackStep = '2';
      img.src = webpUrl;
      return;
    }
  }

  // Step 3: Safe bundled WebP studio portrait fallback
  if (step < 3 && fallbackUrl) {
    const safeFallback = resolveStudioImageUrl(fallbackUrl);
    if (safeFallback && currentSrc !== safeFallback) {
      img.dataset.imgFallbackStep = '3';
      img.src = safeFallback;
    }
  }
}

