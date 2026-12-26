import {
  AdminNotification,
  AdminProfileInfo,
  BookingWorkflowStatus,
  ChatConversationLog,
  ServerErrorLog,
  StudioBookingRecord,
  StudioCMSData,
} from '../types/studio';
import {
  STUDIO_BOOKINGS_CACHE_KEY,
  clearPersistentAdminSession,
  ensureAdminPinRecord,
  fetchAdminPinRecord,
  fetchBothCmsSnapshotsFromSupabase,
  fetchDraftCmsFromSupabase,
  fetchPublishedCmsFromSupabase,
  publishCmsToSupabase,
  readPersistentAdminSession,
  saveDraftCmsToSupabase,
  updateAdminPinWithAuth,
  verifyAdminPinInput,
} from './supabaseClient';

export type AdminRole = 'Owner' | 'Manager';

const ADMIN_PROFILE_CACHE_KEY = 'ds_studio_admin_profile_v1';
const ADMIN_SECRETS_STATUS_KEY = 'ds_studio_secrets_meta_v1';

const DEFAULT_ADMIN_PROFILE: AdminProfileInfo = {
  displayName: 'Deepika Sharma',
  roleTitle: 'Founder & Lead Makeup Artist',
  email: 'deepikamakeupstudiobbk@gmail.com',
  phone: '9580494058',
  bio: 'Lead Bridal Makeup Artist & Academy Director at Deepika Sharma Makeup Studio & Academy, Lakhpedabagh, Barabanki.',
  studioBranch: 'Lakhpedabagh, Barabanki (Main Studio)',
};

function readLocalBookings(): StudioBookingRecord[] {
  try {
    const raw = localStorage.getItem(STUDIO_BOOKINGS_CACHE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StudioBookingRecord[]) : [];
  } catch {
    return [];
  }
}

function writeLocalBookings(list: StudioBookingRecord[]): void {
  try {
    localStorage.setItem(STUDIO_BOOKINGS_CACHE_KEY, JSON.stringify(list.slice(0, 500)));
  } catch {
    // Ignore storage quota issues
  }
}

function readLocalAdminProfile(): AdminProfileInfo {
  try {
    const raw = localStorage.getItem(ADMIN_PROFILE_CACHE_KEY);
    if (!raw) return DEFAULT_ADMIN_PROFILE;
    const parsed = JSON.parse(raw) as Partial<AdminProfileInfo>;
    return { ...DEFAULT_ADMIN_PROFILE, ...parsed };
  } catch {
    return DEFAULT_ADMIN_PROFILE;
  }
}

function writeLocalAdminProfile(profile: AdminProfileInfo): void {
  try {
    localStorage.setItem(ADMIN_PROFILE_CACHE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota issues
  }
}

// ---------------- PUBLIC CMS & BOOKINGS (100% Supabase + localStorage) ----------------

export async function fetchPublicCms(
  previewDraft = false,
  _token?: string
): Promise<{ mode: 'draft' | 'published'; cms: StudioCMSData | null }> {
  const loaded = previewDraft
    ? await fetchDraftCmsFromSupabase<StudioCMSData>()
    : await fetchPublishedCmsFromSupabase<StudioCMSData>();
  return {
    mode: previewDraft ? 'draft' : 'published',
    cms: loaded,
  };
}

export async function submitStudioBooking(payload: {
  client: string;
  mobile: string;
  eventDate: string;
  package: string;
  eventLocation?: string;
  notes?: string;
  source?: 'website' | 'chatbot';
}): Promise<{
  booking: StudioBookingRecord;
  bookingRef: string;
  whatsappConfirmUrl: string;
}> {
  const cleanClient = String(payload.client || '').trim();
  const digits = String(payload.mobile || '').replace(/\D/g, '');
  const cleanPkg = String(payload.package || '').trim();
  if (cleanClient.length < 2) {
    throw new Error('Client name is required (at least 2 characters).');
  }
  if (digits.length < 10) {
    throw new Error('Please enter a valid 10-digit mobile number.');
  }
  if (!cleanPkg) {
    throw new Error('Please select a makeup package or service.');
  }

  const bookingRef = `BK-${Math.floor(1000 + Math.random() * 9000)}`;
  const booking: StudioBookingRecord = {
    id: bookingRef,
    client: cleanClient,
    mobile: digits.slice(-10),
    eventDate: String(payload.eventDate || '').trim(),
    package: cleanPkg,
    workflowStatus: 'New Booking',
    eventLocation: String(payload.eventLocation || '').trim(),
    notes: String(payload.notes || '').trim(),
    source: payload.source === 'chatbot' ? 'chatbot' : 'website',
    createdAt: new Date().toISOString(),
  };

  const existing = readLocalBookings();
  writeLocalBookings([booking, ...existing]);

  const waMsg = [
    'Namaste Deepika Sharma Makeup Studio & Academy,',
    `Booking Reference: ${bookingRef}`,
    `Client: ${booking.client}`,
    `Mobile: ${booking.mobile}`,
    `Package: ${booking.package}`,
    booking.eventDate ? `Event Date: ${booking.eventDate}` : '',
    booking.eventLocation ? `Location: ${booking.eventLocation}` : '',
    booking.notes ? `Notes: ${booking.notes}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  return {
    booking,
    bookingRef,
    whatsappConfirmUrl: `https://wa.me/919580494058?text=${encodeURIComponent(waMsg)}`,
  };
}

export async function sendChatbotMessage(
  _sessionId: string,
  _messages: Array<{ role: 'user' | 'assistant'; text: string; timestamp: string }>
): Promise<{
  reply: string;
  unanswered: boolean;
  suggestedAction?: string;
}> {
  return {
    reply:
      'Namaste! Please contact Deepika Sharma Makeup Studio & Academy directly on WhatsApp (+91 9580494058) for instant assistance.',
    unanswered: false,
    suggestedAction: 'none',
  };
}

// ---------------- ADMIN 6-DIGIT PIN AUTH (Supabase + localStorage, no expiry) ----------------

export async function fetchAdminAuthStatus(): Promise<{
  mode: 'cloud-pin' | 'cloud-static';
  configured: boolean;
  hasManagerRole: boolean;
  passcodeUpdatedAt?: string | null;
  isDefaultPin?: boolean;
}> {
  const existing = await fetchAdminPinRecord();
  const record = existing || (await ensureAdminPinRecord());
  return {
    mode: 'cloud-pin',
    configured: true,
    hasManagerRole: false,
    passcodeUpdatedAt: record.updatedAt || null,
    isDefaultPin: Boolean(record.isDefault),
  };
}

export async function setupAdminPasscode(
  passcode: string
): Promise<{ token: string; role: AdminRole; passcodeUpdatedAt: string }> {
  const { record } = await updateAdminPinWithAuth(passcode, { verifiedByGoogle: true });
  return {
    token: 'CLOUD_STATIC_PIN',
    role: 'Owner',
    passcodeUpdatedAt: record.updatedAt,
  };
}

export async function loginAdmin(
  pin: string
): Promise<{
  token: string;
  role: AdminRole;
  isDefaultPin: boolean;
  passcodeUpdatedAt: string | null;
}> {
  const check = await verifyAdminPinInput(pin);
  if (!check.ok || !check.record) {
    throw new Error(check.error || 'Incorrect 6-digit PIN.');
  }
  return {
    token: 'CLOUD_STATIC_PIN',
    role: 'Owner',
    isDefaultPin: Boolean(check.isDefault),
    passcodeUpdatedAt: check.record.updatedAt || null,
  };
}

export async function verifyAdminToken(
  token: string
): Promise<{ valid: boolean; role?: AdminRole }> {
  if (token === 'CLOUD_STATIC_GDRIVE' || token === 'CLOUD_STATIC_PIN') {
    return { valid: true, role: 'Owner' };
  }
  const saved = readPersistentAdminSession();
  if (saved) {
    return { valid: true, role: saved.role };
  }
  return { valid: false };
}

export async function changeAdminPin(payload: {
  currentPin?: string;
  newPin: string;
  verifiedByGoogle?: boolean;
}): Promise<{ ok: boolean; passcodeUpdatedAt: string; syncedToCloud: boolean }> {
  const { record, syncedToCloud } = await updateAdminPinWithAuth(payload.newPin, {
    currentPin: payload.currentPin,
    verifiedByGoogle: payload.verifiedByGoogle,
  });
  return {
    ok: true,
    passcodeUpdatedAt: record.updatedAt,
    syncedToCloud,
  };
}

// ---------------- ADMIN CMS & APPOINTMENTS (100% Supabase + localStorage) ----------------

export async function fetchAdminCmsWorkspace(
  _token: string,
  fallbackCms?: StudioCMSData,
  options?: { force?: boolean }
): Promise<{
  role: AdminRole;
  draft: StudioCMSData;
  published: StudioCMSData;
  adminProfile: AdminProfileInfo;
  appointments: StudioBookingRecord[];
  notifications: AdminNotification[];
  conversations: ChatConversationLog[];
  errorLogs: ServerErrorLog[];
}> {
  const { draft, published } = await fetchBothCmsSnapshotsFromSupabase<StudioCMSData>({
    force: options?.force,
  });
  const resolvedPublished = (published || fallbackCms) as StudioCMSData;
  const resolvedDraft = (draft || resolvedPublished) as StudioCMSData;

  return {
    role: 'Owner',
    draft: resolvedDraft,
    published: resolvedPublished,
    adminProfile: readLocalAdminProfile(),
    appointments: readLocalBookings(),
    notifications: [],
    conversations: [],
    errorLogs: [],
  };
}

export async function updateAdminProfile(
  _token: string,
  profile: AdminProfileInfo
): Promise<{ adminProfile: AdminProfileInfo }> {
  writeLocalAdminProfile(profile);
  return { adminProfile: profile };
}

export async function saveAdminDraft(
  _token: string,
  cms: StudioCMSData
): Promise<{
  draft: StudioCMSData;
  syncedToCloud: boolean;
  syncError?: string;
  syncStatus?: number;
  skippedBase64Count?: number;
}> {
  return saveDraftCmsToSupabase(cms);
}

export async function publishAdminCms(
  _token: string,
  cms: StudioCMSData
): Promise<{
  draft: StudioCMSData;
  published: StudioCMSData;
  syncedToCloud: boolean;
  syncError?: string;
  syncStatus?: number;
  skippedBase64Count?: number;
}> {
  return publishCmsToSupabase(cms);
}

export async function uploadStudioFile(
  _token: string,
  file: File,
  _folder: 'gallery' | 'certificates' | 'services' | 'banner'
): Promise<{
  url: string;
  localUrl: string;
  fileName: string;
  fileType: 'image' | 'pdf';
}> {
  const base64Data = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });

  return {
    url: base64Data,
    localUrl: base64Data,
    fileName: file.name,
    fileType: file.type === 'application/pdf' ? 'pdf' : 'image',
  };
}

export async function fetchAdminStudioBookings(
  _token: string
): Promise<{ bookings: StudioBookingRecord[] }> {
  return { bookings: readLocalBookings() };
}

export async function createAdminStudioBooking(
  _token: string,
  payload: Partial<StudioBookingRecord>
): Promise<{ booking: StudioBookingRecord }> {
  const booking: StudioBookingRecord = {
    id: payload.id || `BK-${Math.floor(1000 + Math.random() * 9000)}`,
    client: String(payload.client || '').trim(),
    mobile: String(payload.mobile || '').replace(/\D/g, '').slice(-10),
    eventDate: String(payload.eventDate || ''),
    package: String(payload.package || 'HD Bridal Makeup'),
    workflowStatus: (payload.workflowStatus || 'New Booking') as BookingWorkflowStatus,
    eventLocation: String(payload.eventLocation || ''),
    notes: String(payload.notes || ''),
    source: payload.source === 'chatbot' ? 'chatbot' : 'website',
    createdAt: payload.createdAt || new Date().toISOString(),
  };
  const next = [booking, ...readLocalBookings()];
  writeLocalBookings(next);
  return { booking };
}

export async function updateAdminStudioBooking(
  _token: string,
  id: string,
  updates: Partial<StudioBookingRecord> & { workflowStatus?: BookingWorkflowStatus }
): Promise<{ booking: StudioBookingRecord }> {
  const list = readLocalBookings();
  const idx = list.findIndex((b) => b.id === id);
  if (idx === -1) {
    throw new Error('Booking not found in studio records.');
  }
  const updated: StudioBookingRecord = { ...list[idx], ...updates, id };
  list[idx] = updated;
  writeLocalBookings(list);
  return { booking: updated };
}

export async function deleteAdminStudioBooking(_token: string, id: string): Promise<void> {
  const next = readLocalBookings().filter((b) => b.id !== id);
  writeLocalBookings(next);
}

export async function saveAdminSecrets(
  _token: string,
  secrets: {
    googleMapsApiKey?: string;
    geminiApiKey?: string;
    whatsappWebhookUrl?: string;
    notificationEmail?: string;
  }
): Promise<{ ok: boolean; hasCustomApiKey: boolean; hasCustomProviderKey: boolean }> {
  try {
    localStorage.setItem(
      ADMIN_SECRETS_STATUS_KEY,
      JSON.stringify({
        hasCustomApiKey: Boolean(secrets.googleMapsApiKey),
        hasCustomProviderKey: Boolean(secrets.geminiApiKey),
        notificationEmail: secrets.notificationEmail || '',
        updatedAt: new Date().toISOString(),
      })
    );
  } catch {
    // Ignore storage issues
  }
  return {
    ok: true,
    hasCustomApiKey: Boolean(secrets.googleMapsApiKey),
    hasCustomProviderKey: Boolean(secrets.geminiApiKey),
  };
}

export async function updateAdminRoles(
  token: string,
  payload: {
    currentPasscode?: string;
    newOwnerPasscode?: string;
    managerPasscode?: string;
    removeManagerRole?: boolean;
  }
): Promise<{
  ok: boolean;
  hasManagerRole: boolean;
  passcodeUpdatedAt?: string | null;
  token?: string;
}> {
  if (payload.newOwnerPasscode) {
    const res = await changeAdminPin({
      currentPin: payload.currentPasscode,
      newPin: payload.newOwnerPasscode,
      verifiedByGoogle: token === 'CLOUD_STATIC_GDRIVE',
    });
    return {
      ok: true,
      hasManagerRole: false,
      passcodeUpdatedAt: res.passcodeUpdatedAt,
      token,
    };
  }
  return {
    ok: true,
    hasManagerRole: false,
    passcodeUpdatedAt: new Date().toISOString(),
    token,
  };
}

export async function revokeOtherAdminSessions(
  token: string
): Promise<{ ok: boolean; token: string }> {
  clearPersistentAdminSession();
  return { ok: true, token };
}

export async function markAdminNotificationsRead(_token: string): Promise<void> {
  // No-op on static hosting (notifications are purely client-side)
}

export async function downloadCmsBackup(_token: string): Promise<Record<string, unknown>> {
  const { draft, published } = await fetchBothCmsSnapshotsFromSupabase<StudioCMSData>();
  return {
    exportedAt: new Date().toISOString(),
    draft,
    published,
    bookings: readLocalBookings(),
  };
}

export async function restoreCmsBackup(
  _token: string,
  payload: Record<string, unknown>
): Promise<void> {
  if (payload.published && typeof payload.published === 'object') {
    await publishCmsToSupabase(payload.published as StudioCMSData);
  } else if (payload.draft && typeof payload.draft === 'object') {
    await saveDraftCmsToSupabase(payload.draft as StudioCMSData);
  }
  if (Array.isArray(payload.bookings)) {
    writeLocalBookings(payload.bookings as StudioBookingRecord[]);
  }
}

// ---------------- GALLERY DISPLAY SANITIZERS ----------------

const AUTO_GENERATED_TITLE_RE = /^(\d{6,}|img[-_ ]?\d+|vid[-_ ]?\d+|dsc[-_ ]?\d+|screenshot)/i;
const GENERIC_DRIVE_TITLES = new Set([
  'studio look',
  'google drive studio look',
  'studio video showcase',
  'studio makeup portrait',
  'deepika sharma makeup studio look',
]);

export function isAutoGeneratedDriveTitle(title?: string | null): boolean {
  const raw = String(title || '').trim();
  if (!raw) return true;
  const withoutExt = raw.replace(/\.(jpe?g|png|webp|gif|avif|heic|mp4|mov|m4v|webm)$/i, '').trim();
  if (!withoutExt) return true;
  if (AUTO_GENERATED_TITLE_RE.test(withoutExt)) return true;
  if (GENERIC_DRIVE_TITLES.has(withoutExt.toLowerCase())) return true;
  return false;
}

export function isAutoSyncCaption(caption?: string | null): boolean {
  const raw = String(caption || '').trim().toLowerCase();
  if (!raw) return true;
  return (
    raw.startsWith('synced from studio google drive') ||
    raw.startsWith('uploaded to studio google drive') ||
    raw.startsWith('hosted on studio google drive')
  );
}

export function getDisplayGalleryTitle(title?: string | null): string {
  const raw = String(title || '').trim();
  return isAutoGeneratedDriveTitle(raw) ? '' : raw;
}

export function getDisplayGalleryCaption(caption?: string | null): string {
  const raw = String(caption || '').trim();
  return isAutoSyncCaption(raw) ? '' : raw;
}

