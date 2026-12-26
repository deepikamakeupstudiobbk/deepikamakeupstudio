import { createClient } from '@supabase/supabase-js';
import { STUDIO_CONFIG } from '../config';
import { DEFAULT_ACADEMY_COURSES } from '../data/academyCoursesData';
import {
  AcademyCourseRecord,
  GeneratedCertificateRecord,
  SupabaseGalleryMediaRecord,
} from '../types/studio';

export const supabase = createClient(
  STUDIO_CONFIG.VITE_SUPABASE_URL,
  STUDIO_CONFIG.VITE_SUPABASE_ANON_KEY
);

export const CMS_PUBLISHED_DRIVE_ID = '__STUDIO_CMS_SNAPSHOT_V1__';
export const CMS_DRAFT_DRIVE_ID = '__STUDIO_CMS_DRAFT_V1__';
export const ADMIN_PIN_DRIVE_ID = '__STUDIO_ADMIN_PIN_V1__';
export const CMS_SYSTEM_CATEGORY = '__system_cms__';
export const CMS_PUBLISHED_CACHE_KEY = 'ds_studio_published_cms_v1';
export const CMS_DRAFT_CACHE_KEY = 'ds_studio_draft_cms_v1';
export const STUDIO_BOOKINGS_CACHE_KEY = 'ds_studio_bookings_v1';
export const TEAM_OVERRIDE_CACHE_KEY = 'ds_studio_team_override_v1';
export const ADMIN_PIN_CACHE_KEY = 'ds_admin_pin_record_v1';
export const ADMIN_SESSION_CACHE_KEY = 'ds_admin_pin_session_v1';
export const ADMIN_PIN_LOCK_KEY = 'ds_admin_pin_lock_v1';

// ---------------- GALLERY MEDIA (Supabase: gallery_media) ----------------

export async function fetchSupabaseGalleryMedia(): Promise<SupabaseGalleryMediaRecord[]> {
  const { data, error } = await supabase
    .from('gallery_media')
    .select('id, drive_file_id, preview_url, category, title, media_type, folder_name, created_at')
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(error.message);
  }
  return ((data || []) as SupabaseGalleryMediaRecord[]).filter(
    (row) =>
      row.drive_file_id !== CMS_PUBLISHED_DRIVE_ID &&
      row.drive_file_id !== CMS_DRAFT_DRIVE_ID &&
      row.drive_file_id !== ADMIN_PIN_DRIVE_ID &&
      row.category !== CMS_SYSTEM_CATEGORY
  );
}

export async function saveSupabaseGalleryMedia(payload: {
  drive_file_id: string;
  preview_url: string;
  category: string;
  title: string;
  media_type: 'image' | 'video';
  folder_name?: string | null;
}): Promise<SupabaseGalleryMediaRecord> {
  // Check if record with this drive_file_id already exists to avoid duplicate clutter
  const { data: existing } = await supabase
    .from('gallery_media')
    .select('id')
    .eq('drive_file_id', payload.drive_file_id)
    .maybeSingle();

  if (existing?.id) {
    const { data, error } = await supabase
      .from('gallery_media')
      .update({
        preview_url: payload.preview_url,
        category: payload.category,
        title: payload.title,
        media_type: payload.media_type,
        folder_name: payload.folder_name || null,
      })
      .eq('id', existing.id)
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data as SupabaseGalleryMediaRecord;
  }

  const { data, error } = await supabase
    .from('gallery_media')
    .insert({
      drive_file_id: payload.drive_file_id,
      preview_url: payload.preview_url,
      category: payload.category,
      title: payload.title,
      media_type: payload.media_type,
      folder_name: payload.folder_name || null,
    })
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }
  return data as SupabaseGalleryMediaRecord;
}

export async function deleteSupabaseGalleryMediaByDriveId(driveFileId: string): Promise<void> {
  const { error } = await supabase
    .from('gallery_media')
    .delete()
    .eq('drive_file_id', driveFileId);
  if (error) throw new Error(error.message);
}

export async function deleteSupabaseGalleryMediaById(id: string): Promise<void> {
  const { error } = await supabase.from('gallery_media').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

/**
 * Deletes a gallery_media row by any known identifier (Supabase row id, drive_file_id, or preview_url).
 */
export async function deleteSupabaseGalleryMediaItem(target: {
  id?: string;
  driveFileId?: string;
  previewUrl?: string;
}): Promise<void> {
  const tasks: Array<Promise<unknown>> = [];
  if (target.driveFileId) {
    tasks.push(deleteSupabaseGalleryMediaByDriveId(target.driveFileId).catch(() => {}));
  }
  if (target.id && target.id.startsWith('sb-')) {
    const rawRowId = target.id.slice(3);
    if (rawRowId) {
      tasks.push(deleteSupabaseGalleryMediaById(rawRowId).catch(() => {}));
    }
  }
  if (target.previewUrl && !target.previewUrl.startsWith('data:') && target.previewUrl.length < 500) {
    tasks.push(
      Promise.resolve(
        supabase.from('gallery_media').delete().eq('preview_url', target.previewUrl)
      ).catch(() => {})
    );
  }
  await Promise.allSettled(tasks);
}

// ---------------- FULL CMS SNAPSHOT SYNC (Supabase + localStorage cache) ----------------

function readCmsFromLocalStorage<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as T;
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

function writeCmsToLocalStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota issues
  }
}

async function fetchCmsSnapshotRow<T>(driveFileId: string, cacheKey: string): Promise<T | null> {
  try {
    const { data, error } = await supabase
      .from('gallery_media')
      .select('folder_name')
      .eq('drive_file_id', driveFileId)
      .maybeSingle();

    if (!error && data?.folder_name) {
      const parsed = JSON.parse(String(data.folder_name)) as T;
      if (parsed && typeof parsed === 'object') {
        writeCmsToLocalStorage(cacheKey, parsed);
        return parsed;
      }
    }
  } catch {
    // Fall back to localStorage cache
  }
  return readCmsFromLocalStorage<T>(cacheKey);
}

async function saveCmsSnapshotRow<T>(
  driveFileId: string,
  title: string,
  cacheKey: string,
  payload: T
): Promise<boolean> {
  writeCmsToLocalStorage(cacheKey, payload);
  try {
    const serialized = JSON.stringify(payload);
    await saveSupabaseGalleryMedia({
      drive_file_id: driveFileId,
      preview_url: `cms://${driveFileId}`,
      category: CMS_SYSTEM_CATEGORY,
      title,
      media_type: 'image',
      folder_name: serialized,
    });
    return true;
  } catch {
    return false;
  }
}

export async function fetchPublishedCmsFromSupabase<T extends object>(): Promise<T | null> {
  return fetchCmsSnapshotRow<T>(CMS_PUBLISHED_DRIVE_ID, CMS_PUBLISHED_CACHE_KEY);
}

export async function fetchDraftCmsFromSupabase<T extends object>(): Promise<T | null> {
  const draft = await fetchCmsSnapshotRow<T>(CMS_DRAFT_DRIVE_ID, CMS_DRAFT_CACHE_KEY);
  if (draft) return draft;
  return fetchPublishedCmsFromSupabase<T>();
}

export async function saveDraftCmsToSupabase<T extends { version?: number; updatedAt?: string }>(
  cms: T
): Promise<{ draft: T; syncedToCloud: boolean }> {
  const nextDraft: T = {
    ...cms,
    version: (cms.version || 1) + 1,
    updatedAt: new Date().toISOString(),
  };
  const syncedToCloud = await saveCmsSnapshotRow(
    CMS_DRAFT_DRIVE_ID,
    'Draft Studio CMS',
    CMS_DRAFT_CACHE_KEY,
    nextDraft
  );
  return { draft: nextDraft, syncedToCloud };
}

export async function publishCmsToSupabase<
  T extends {
    version?: number;
    updatedAt?: string;
    publishedAt?: string;
    team?: unknown;
    deletedGalleryIds?: string[];
    gallery?: Array<{
      id?: string;
      driveFileId?: string;
      src: string;
      category: string;
      title: string;
      mediaType?: 'image' | 'video';
    }>;
  },
>(cms: T): Promise<{ draft: T; published: T; syncedToCloud: boolean }> {
  const now = new Date().toISOString();
  const dedupedDeleted = Array.isArray(cms.deletedGalleryIds)
    ? Array.from(new Set(cms.deletedGalleryIds.filter((v) => typeof v === 'string' && v.trim())))
    : [];
  const deletedSet = new Set(dedupedDeleted);

  const filteredGallery = Array.isArray(cms.gallery)
    ? cms.gallery.filter((item) => {
        if (item.id && deletedSet.has(item.id)) return false;
        if (item.driveFileId && deletedSet.has(item.driveFileId)) return false;
        if (item.src && !item.src.startsWith('data:') && deletedSet.has(item.src)) return false;
        return true;
      })
    : cms.gallery;

  const nextCms: T = {
    ...cms,
    deletedGalleryIds: dedupedDeleted,
    gallery: filteredGallery,
    version: (cms.version || 1) + 1,
    updatedAt: now,
    publishedAt: now,
  };

  if (nextCms.team) {
    writeCmsToLocalStorage(TEAM_OVERRIDE_CACHE_KEY, nextCms.team);
  }

  const [pubOk, draftOk] = await Promise.all([
    saveCmsSnapshotRow(
      CMS_PUBLISHED_DRIVE_ID,
      'Published Studio CMS',
      CMS_PUBLISHED_CACHE_KEY,
      nextCms
    ),
    saveCmsSnapshotRow(CMS_DRAFT_DRIVE_ID, 'Draft Studio CMS', CMS_DRAFT_CACHE_KEY, nextCms),
  ]);

  // Ensure Drive/local-backed non-deleted gallery items are synced cleanly as gallery_media rows
  if (Array.isArray(nextCms.gallery)) {
    const driveItems = nextCms.gallery.filter((item) => item.driveFileId && item.src).slice(0, 50);
    await Promise.allSettled(
      driveItems.map((item) =>
        saveSupabaseGalleryMedia({
          drive_file_id: item.driveFileId as string,
          preview_url: item.src,
          category: item.category || 'Bridal Makeup',
          title: item.title || '',
          media_type: item.mediaType === 'video' ? 'video' : 'image',
          folder_name: item.category || 'Gallery',
        })
      )
    );
  }

  return {
    draft: nextCms,
    published: nextCms,
    syncedToCloud: pubOk || draftOk,
  };
}

// ---------------- CERTIFICATES (Supabase: certificates) ----------------

export async function fetchSupabaseCertificates(): Promise<GeneratedCertificateRecord[]> {
  const { data, error } = await supabase
    .from('certificates')
    .select(
      'id, certificate_no, student_name, course_name, duration, training_hours, completion_date, lead_trainer, issued_by, created_at'
    )
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(error.message);
  }
  return (data || []) as GeneratedCertificateRecord[];
}

export async function getNextCertificateNumber(year = 2026): Promise<string> {
  const prefix = `DSA-${year}-`;
  const { data, error } = await supabase
    .from('certificates')
    .select('certificate_no')
    .ilike('certificate_no', `${prefix}%`);

  if (error || !data || data.length === 0) {
    return `${prefix}001`;
  }

  let maxNum = 0;
  for (const row of data) {
    const raw = String((row as { certificate_no?: string }).certificate_no || '');
    const match = raw.match(/DSA-\d{4}-(\d+)/i);
    if (match && match[1]) {
      const parsed = parseInt(match[1], 10);
      if (Number.isFinite(parsed) && parsed > maxNum) {
        maxNum = parsed;
      }
    }
  }
  const nextNum = String(maxNum + 1).padStart(3, '0');
  return `${prefix}${nextNum}`;
}

export async function saveSupabaseCertificate(payload: {
  certificate_no: string;
  student_name: string;
  course_name: string;
  duration: string;
  training_hours: number;
  completion_date: string;
  lead_trainer: string;
  issued_by: string;
}): Promise<GeneratedCertificateRecord> {
  const cleanNo = payload.certificate_no.trim().toUpperCase();

  const { data: existing } = await supabase
    .from('certificates')
    .select('id')
    .eq('certificate_no', cleanNo)
    .maybeSingle();

  if (existing?.id) {
    const { data, error } = await supabase
      .from('certificates')
      .update({
        ...payload,
        certificate_no: cleanNo,
      })
      .eq('id', existing.id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as GeneratedCertificateRecord;
  }

  const { data, error } = await supabase
    .from('certificates')
    .insert({
      ...payload,
      certificate_no: cleanNo,
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as GeneratedCertificateRecord;
}

export async function fetchCertificateByNumber(
  certNo: string
): Promise<GeneratedCertificateRecord | null> {
  const cleanNo = decodeURIComponent(certNo).trim();
  if (!cleanNo) return null;

  const { data, error } = await supabase
    .from('certificates')
    .select(
      'id, certificate_no, student_name, course_name, duration, training_hours, completion_date, lead_trainer, issued_by, created_at'
    )
    .ilike('certificate_no', cleanNo)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return (data as GeneratedCertificateRecord | null) || null;
}

export async function deleteSupabaseCertificate(id: string): Promise<void> {
  const { error } = await supabase.from('certificates').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

// ---------------- ACADEMY COURSES (Supabase: academy_courses) ----------------

export async function fetchAcademyCoursesFromSupabase(): Promise<AcademyCourseRecord[]> {
  const { data, error } = await supabase
    .from('academy_courses')
    .select('id, title, duration_weeks, training_hours, fee_inr, modules, updated_at')
    .order('duration_weeks', { ascending: true });

  if (error) {
    throw new Error(error.message);
  }

  if (!data || data.length === 0) {
    // Seed default Barabanki courses if empty (best-effort)
    try {
      const seeded = await seedDefaultAcademyCoursesInSupabase();
      return seeded;
    } catch {
      return DEFAULT_ACADEMY_COURSES;
    }
  }

  return data.map((row) => ({
    id: String(row.id),
    title: String(row.title),
    duration_weeks: Number(row.duration_weeks) || 4,
    training_hours: Number(row.training_hours) || 60,
    fee_inr: Number(row.fee_inr) || 15000,
    modules: Array.isArray(row.modules) ? row.modules : [],
    updated_at: row.updated_at ? String(row.updated_at) : undefined,
  }));
}

export async function seedDefaultAcademyCoursesInSupabase(): Promise<AcademyCourseRecord[]> {
  const now = new Date().toISOString();
  const rows = DEFAULT_ACADEMY_COURSES.map((c) => ({
    id: c.id,
    title: c.title,
    duration_weeks: c.duration_weeks,
    training_hours: c.training_hours,
    fee_inr: c.fee_inr,
    modules: c.modules,
    updated_at: now,
  }));

  const { data, error } = await supabase
    .from('academy_courses')
    .upsert(rows, { onConflict: 'id' })
    .select();

  if (error) throw new Error(error.message);
  return (data || rows) as AcademyCourseRecord[];
}

export async function saveAcademyCourseToSupabase(
  course: AcademyCourseRecord
): Promise<AcademyCourseRecord> {
  const payload = {
    id: course.id,
    title: course.title,
    duration_weeks: Number(course.duration_weeks) || 1,
    training_hours: Number(course.training_hours) || 10,
    fee_inr: Number(course.fee_inr) || 0,
    modules: course.modules,
    updated_at: new Date().toISOString(),
  };

  const { data, error } = await supabase
    .from('academy_courses')
    .upsert(payload, { onConflict: 'id' })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as AcademyCourseRecord;
}

export async function saveAllAcademyCoursesToSupabase(
  courses: AcademyCourseRecord[]
): Promise<AcademyCourseRecord[]> {
  const now = new Date().toISOString();
  const rows = courses.map((c) => ({
    id: c.id,
    title: c.title,
    duration_weeks: Number(c.duration_weeks) || 1,
    training_hours: Number(courseHoursSafe(c.training_hours)),
    fee_inr: Number(c.fee_inr) || 0,
    modules: c.modules,
    updated_at: now,
  }));

  const { data, error } = await supabase
    .from('academy_courses')
    .upsert(rows, { onConflict: 'id' })
    .select();

  if (error) throw new Error(error.message);
  return ((data || rows) as AcademyCourseRecord[]).sort(
    (a, b) => a.duration_weeks - b.duration_weeks
  );
}

function courseHoursSafe(val: unknown): number {
  const n = Number(val);
  return Number.isFinite(n) && n > 0 ? n : 60;
}

export async function deleteAcademyCourseFromSupabase(id: string): Promise<void> {
  const { error } = await supabase.from('academy_courses').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

// ---------------- 6-DIGIT ADMIN PIN & PERMANENT SESSION (Supabase + localStorage) ----------------

export interface AdminPinRecord {
  hash: string;
  salt: string;
  iterations: number;
  updatedAt: string;
  isDefault?: boolean;
}

export interface AdminPersistentSession {
  token: 'CLOUD_STATIC_PIN' | 'CLOUD_STATIC_GDRIVE';
  role: 'Owner';
  unlockedAt: string;
  pinUpdatedAt?: string | null;
}

interface PinLockState {
  failedAttempts: number;
  lockedUntil: number;
}

const DEFAULT_INITIAL_PIN = '225001';
const PIN_HASH_ITERATIONS = 12000;
const MAX_PIN_ATTEMPTS = 5;
const PIN_LOCK_MS = 15 * 60 * 1000;

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function hexToBytes(hex: string): Uint8Array {
  const clean = hex.replace(/[^0-9a-f]/gi, '');
  const out = new Uint8Array(Math.floor(clean.length / 2));
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function randomSaltHex(byteLen = 16): string {
  const arr = new Uint8Array(byteLen);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(arr);
  } else {
    for (let i = 0; i < byteLen; i++) arr[i] = Math.floor(Math.random() * 256);
  }
  return bytesToHex(arr);
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function hashAdminPin(
  pin: string,
  saltHex?: string,
  iterations = PIN_HASH_ITERATIONS
): Promise<{ hash: string; salt: string; iterations: number }> {
  const salt = saltHex || randomSaltHex(16);
  const normalizedPin = pin.trim();

  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const enc = new TextEncoder();
    const keyMaterial = await crypto.subtle.importKey(
      'raw',
      enc.encode(normalizedPin),
      { name: 'PBKDF2' },
      false,
      ['deriveBits']
    );
    const bits = await crypto.subtle.deriveBits(
      {
        name: 'PBKDF2',
        salt: hexToBytes(salt) as BufferSource,
        iterations,
        hash: 'SHA-256',
      },
      keyMaterial,
      256
    );
    return {
      hash: bytesToHex(new Uint8Array(bits)),
      salt,
      iterations,
    };
  }

  // Deterministic fallback if Web Crypto subtle is unavailable (e.g., non-HTTPS local preview)
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  const input = `${salt}:${normalizedPin}:ds-studio-pin`;
  for (let round = 0; round < 2048; round++) {
    for (let i = 0; i < input.length; i++) {
      const ch = input.charCodeAt(i);
      h1 = Math.imul(h1 ^ (ch + round), 0x01000193) >>> 0;
      h2 = Math.imul(h2 ^ (ch ^ (h1 & 0xff)), 0x85ebca6b) >>> 0;
    }
  }
  return {
    hash: `${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}`.repeat(4),
    salt,
    iterations: 2048,
  };
}

function readPinLockState(): PinLockState {
  try {
    const raw = localStorage.getItem(ADMIN_PIN_LOCK_KEY);
    if (!raw) return { failedAttempts: 0, lockedUntil: 0 };
    const parsed = JSON.parse(raw) as Partial<PinLockState>;
    return {
      failedAttempts: Number(parsed.failedAttempts) || 0,
      lockedUntil: Number(parsed.lockedUntil) || 0,
    };
  } catch {
    return { failedAttempts: 0, lockedUntil: 0 };
  }
}

function writePinLockState(state: PinLockState): void {
  try {
    localStorage.setItem(ADMIN_PIN_LOCK_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage issues
  }
}

export async function fetchAdminPinRecord(): Promise<AdminPinRecord | null> {
  const fromCloud = await fetchCmsSnapshotRow<AdminPinRecord>(
    ADMIN_PIN_DRIVE_ID,
    ADMIN_PIN_CACHE_KEY
  );
  if (fromCloud && typeof fromCloud.hash === 'string' && typeof fromCloud.salt === 'string') {
    return fromCloud;
  }
  return null;
}

export async function saveAdminPinRecord(record: AdminPinRecord): Promise<boolean> {
  return saveCmsSnapshotRow<AdminPinRecord>(
    ADMIN_PIN_DRIVE_ID,
    'Admin PIN Hash Record',
    ADMIN_PIN_CACHE_KEY,
    record
  );
}

export async function ensureAdminPinRecord(): Promise<AdminPinRecord> {
  const existing = await fetchAdminPinRecord();
  if (existing) return existing;

  const hashed = await hashAdminPin(DEFAULT_INITIAL_PIN);
  const initialRecord: AdminPinRecord = {
    hash: hashed.hash,
    salt: hashed.salt,
    iterations: hashed.iterations,
    updatedAt: new Date().toISOString(),
    isDefault: true,
  };
  await saveAdminPinRecord(initialRecord);
  return initialRecord;
}

export async function verifyAdminPinInput(pin: string): Promise<{
  ok: boolean;
  record: AdminPinRecord | null;
  isDefault: boolean;
  error?: string;
  lockedUntil?: number;
  remainingAttempts?: number;
}> {
  const clean = pin.replace(/\D/g, '');
  if (clean.length !== 6) {
    return {
      ok: false,
      record: null,
      isDefault: false,
      error: 'Please enter a valid 6-digit PIN.',
    };
  }

  const lock = readPinLockState();
  if (lock.lockedUntil > Date.now()) {
    const mins = Math.max(1, Math.ceil((lock.lockedUntil - Date.now()) / 60000));
    return {
      ok: false,
      record: null,
      isDefault: false,
      lockedUntil: lock.lockedUntil,
      error: `Too many wrong attempts. Try again in ${mins} minute(s) or unlock with Google.`,
    };
  }

  const record = await ensureAdminPinRecord();
  const attempt = await hashAdminPin(clean, record.salt, record.iterations || PIN_HASH_ITERATIONS);

  if (constantTimeEqual(attempt.hash, record.hash)) {
    writePinLockState({ failedAttempts: 0, lockedUntil: 0 });
    return {
      ok: true,
      record,
      isDefault: Boolean(record.isDefault),
    };
  }

  const failedAttempts = (lock.lockedUntil > 0 ? 0 : lock.failedAttempts) + 1;
  if (failedAttempts >= MAX_PIN_ATTEMPTS) {
    const lockedUntil = Date.now() + PIN_LOCK_MS;
    writePinLockState({ failedAttempts, lockedUntil });
    return {
      ok: false,
      record: null,
      isDefault: Boolean(record.isDefault),
      lockedUntil,
      remainingAttempts: 0,
      error: 'Locked for 15 minutes after 5 wrong attempts. Use "Forgot PIN? Unlock with Google".',
    };
  }

  writePinLockState({ failedAttempts, lockedUntil: 0 });
  const remainingAttempts = MAX_PIN_ATTEMPTS - failedAttempts;
  return {
    ok: false,
    record: null,
    isDefault: Boolean(record.isDefault),
    remainingAttempts,
    error: `Incorrect 6-digit PIN. ${remainingAttempts} attempt(s) remaining.`,
  };
}

export async function updateAdminPinWithAuth(
  newPin: string,
  options: { currentPin?: string; verifiedByGoogle?: boolean }
): Promise<{ record: AdminPinRecord; syncedToCloud: boolean }> {
  const cleanNew = newPin.replace(/\D/g, '');
  if (cleanNew.length !== 6) {
    throw new Error('New PIN must be exactly 6 digits (0-9).');
  }

  if (!options.verifiedByGoogle) {
    const cleanCurrent = (options.currentPin || '').replace(/\D/g, '');
    if (cleanCurrent.length !== 6) {
      throw new Error('Enter your current 6-digit PIN or verify with Google.');
    }
    const check = await verifyAdminPinInput(cleanCurrent);
    if (!check.ok) {
      throw new Error(check.error || 'Current 6-digit PIN is incorrect.');
    }
  }

  const hashed = await hashAdminPin(cleanNew);
  const nextRecord: AdminPinRecord = {
    hash: hashed.hash,
    salt: hashed.salt,
    iterations: hashed.iterations,
    updatedAt: new Date().toISOString(),
    isDefault: false,
  };
  writePinLockState({ failedAttempts: 0, lockedUntil: 0 });
  const syncedToCloud = await saveAdminPinRecord(nextRecord);
  return { record: nextRecord, syncedToCloud };
}

export function readPersistentAdminSession(): AdminPersistentSession | null {
  try {
    const raw = localStorage.getItem(ADMIN_SESSION_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AdminPersistentSession>;
    if (
      parsed &&
      (parsed.token === 'CLOUD_STATIC_PIN' || parsed.token === 'CLOUD_STATIC_GDRIVE') &&
      parsed.role === 'Owner'
    ) {
      return {
        token: parsed.token,
        role: 'Owner',
        unlockedAt: parsed.unlockedAt || new Date().toISOString(),
        pinUpdatedAt: parsed.pinUpdatedAt || null,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function writePersistentAdminSession(session: AdminPersistentSession): void {
  try {
    // Persistent session with NO expiration timer — stays logged in until explicit Sign Out
    localStorage.setItem(ADMIN_SESSION_CACHE_KEY, JSON.stringify(session));
  } catch {
    // Ignore storage issues
  }
}

export function clearPersistentAdminSession(): void {
  try {
    localStorage.removeItem(ADMIN_SESSION_CACHE_KEY);
  } catch {
    // Ignore storage issues
  }
}
