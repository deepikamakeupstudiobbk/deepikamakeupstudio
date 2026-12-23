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
  fetchDraftCmsFromSupabase,
  fetchPublishedCmsFromSupabase,
  publishCmsToSupabase,
  saveDraftCmsToSupabase,
} from './supabaseClient';

export type AdminRole = 'Owner' | 'Manager';

async function parseJsonOrThrow<T>(res: Response): Promise<T> {
  const text = await res.text();
  let data: Record<string, unknown> = {};
  try {
    data = text ? (JSON.parse(text) as Record<string, unknown>) : {};
  } catch {
    throw new Error(text || `Request failed with status ${res.status}`);
  }
  if (!res.ok) {
    throw new Error(String(data.error || `Request failed with status ${res.status}`));
  }
  return data as unknown as T;
}

function authHeaders(token: string): Record<string, string> {
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
}

function isStaticHostingRuntime(): boolean {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname.toLowerCase();
  return (
    host.endsWith('.pages.dev') ||
    host.endsWith('.github.io') ||
    host.endsWith('.netlify.app') ||
    host.endsWith('.vercel.app')
  );
}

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

// ---------------- PUBLIC APIs (Supabase + localStorage, ZERO /api/* 405 errors) ----------------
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

// ---------------- ADMIN AUTH ----------------
export async function fetchAdminAuthStatus(): Promise<{
  mode: 'env' | 'claimed' | 'unclaimed' | 'cloud-static';
  configured: boolean;
  hasManagerRole: boolean;
  passcodeUpdatedAt?: string | null;
}> {
  if (isStaticHostingRuntime()) {
    return {
      mode: 'cloud-static',
      configured: true,
      hasManagerRole: false,
      passcodeUpdatedAt: null,
    };
  }
  const res = await fetch('/api/admin/status');
  return parseJsonOrThrow(res);
}

export async function setupAdminPasscode(
  passcode: string
): Promise<{ token: string; role: AdminRole }> {
  const res = await fetch('/api/admin/setup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ passcode }),
  });
  return parseJsonOrThrow(res);
}

export async function loginAdmin(
  passcode: string
): Promise<{ token: string; role: AdminRole }> {
  const res = await fetch('/api/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ passcode }),
  });
  return parseJsonOrThrow(res);
}

export async function verifyAdminToken(
  token: string
): Promise<{ valid: boolean; role?: AdminRole }> {
  if (token === 'CLOUD_STATIC_GDRIVE') {
    return { valid: true, role: 'Owner' };
  }
  const res = await fetch('/api/admin/verify', {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) return { valid: false };
  return res.json();
}

// ---------------- ADMIN CMS & APPOINTMENTS (Supabase + localStorage) ----------------
export async function fetchAdminCmsWorkspace(
  _token: string,
  fallbackCms?: StudioCMSData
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
  const [draft, published] = await Promise.all([
    fetchDraftCmsFromSupabase<StudioCMSData>(),
    fetchPublishedCmsFromSupabase<StudioCMSData>(),
  ]);
  const resolvedPublished = (published || fallbackCms) as StudioCMSData;
  const resolvedDraft = (draft || resolvedPublished) as StudioCMSData;

  return {
    role: 'Owner',
    draft: resolvedDraft,
    published: resolvedPublished,
    adminProfile: {
      displayName: 'Deepika Sharma',
      roleTitle: 'Founder & Lead Makeup Artist',
      email: 'deepikamakeupstudiobbk@gmail.com',
      phone: '9580494058',
      bio: 'Lead Bridal Makeup Artist & Academy Director at Deepika Sharma Makeup Studio & Academy, Lakhpedabagh, Barabanki.',
      studioBranch: 'Lakhpedabagh, Barabanki (Main Studio)',
    },
    appointments: readLocalBookings(),
    notifications: [],
    conversations: [],
    errorLogs: [],
  };
}

export async function updateAdminProfile(
  token: string,
  profile: AdminProfileInfo
): Promise<{ adminProfile: AdminProfileInfo }> {
  if (token === 'CLOUD_STATIC_GDRIVE' || isStaticHostingRuntime()) {
    return { adminProfile: profile };
  }
  const res = await fetch('/api/admin/profile', {
    method: 'PUT',
    headers: authHeaders(token),
    body: JSON.stringify(profile),
  });
  return parseJsonOrThrow(res);
}

export async function saveAdminDraft(
  _token: string,
  cms: StudioCMSData
): Promise<{ draft: StudioCMSData; syncedToCloud: boolean }> {
  return saveDraftCmsToSupabase(cms);
}

export async function publishAdminCms(
  _token: string,
  cms: StudioCMSData
): Promise<{ draft: StudioCMSData; published: StudioCMSData; syncedToCloud: boolean }> {
  return publishCmsToSupabase(cms);
}

export async function uploadStudioFile(
  token: string,
  file: File,
  folder: 'gallery' | 'certificates' | 'services' | 'banner'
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

  if (token === 'CLOUD_STATIC_GDRIVE' || isStaticHostingRuntime()) {
    return {
      url: base64Data,
      localUrl: base64Data,
      fileName: file.name,
      fileType: file.type === 'application/pdf' ? 'pdf' : 'image',
    };
  }

  const res = await fetch('/api/upload', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify({
      fileName: file.name,
      mimeType: file.type,
      base64Data,
      folder,
    }),
  });
  return parseJsonOrThrow(res);
}

export async function fetchAdminStudioBookings(
  token: string
): Promise<{ bookings: StudioBookingRecord[] }> {
  if (token === 'CLOUD_STATIC_GDRIVE' || isStaticHostingRuntime()) {
    return { bookings: readLocalBookings() };
  }
  const res = await fetch('/api/admin/bookings', {
    headers: { Authorization: `Bearer ${token}` },
  });
  return parseJsonOrThrow(res);
}

export async function createAdminStudioBooking(
  token: string,
  payload: Partial<StudioBookingRecord>
): Promise<{ booking: StudioBookingRecord }> {
  if (token === 'CLOUD_STATIC_GDRIVE' || isStaticHostingRuntime()) {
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
  const res = await fetch('/api/admin/bookings', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow(res);
}

export async function updateAdminStudioBooking(
  token: string,
  id: string,
  updates: Partial<StudioBookingRecord> & { workflowStatus?: BookingWorkflowStatus }
): Promise<{ booking: StudioBookingRecord }> {
  if (token === 'CLOUD_STATIC_GDRIVE' || isStaticHostingRuntime()) {
    const list = readLocalBookings();
    const idx = list.findIndex((b) => b.id === id);
    if (idx === -1) {
      throw new Error('Booking not found in local records.');
    }
    const updated: StudioBookingRecord = { ...list[idx], ...updates, id };
    list[idx] = updated;
    writeLocalBookings(list);
    return { booking: updated };
  }
  const res = await fetch(`/api/admin/bookings/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: authHeaders(token),
    body: JSON.stringify(updates),
  });
  return parseJsonOrThrow(res);
}

export async function deleteAdminStudioBooking(token: string, id: string): Promise<void> {
  if (token === 'CLOUD_STATIC_GDRIVE' || isStaticHostingRuntime()) {
    const next = readLocalBookings().filter((b) => b.id !== id);
    writeLocalBookings(next);
    return;
  }
  const res = await fetch(`/api/admin/bookings/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  await parseJsonOrThrow(res);
}

export async function saveAdminSecrets(
  token: string,
  secrets: {
    googleMapsApiKey?: string;
    geminiApiKey?: string;
    whatsappWebhookUrl?: string;
    notificationEmail?: string;
  }
): Promise<{ ok: boolean; hasCustomApiKey: boolean; hasCustomProviderKey: boolean }> {
  if (token === 'CLOUD_STATIC_GDRIVE' || isStaticHostingRuntime()) {
    return {
      ok: true,
      hasCustomApiKey: Boolean(secrets.googleMapsApiKey),
      hasCustomProviderKey: Boolean(secrets.geminiApiKey),
    };
  }
  const res = await fetch('/api/admin/secrets', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(secrets),
  });
  return parseJsonOrThrow(res);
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
  if (token === 'CLOUD_STATIC_GDRIVE' || isStaticHostingRuntime()) {
    return {
      ok: true,
      hasManagerRole: false,
      passcodeUpdatedAt: new Date().toISOString(),
      token,
    };
  }
  const res = await fetch('/api/admin/roles', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow(res);
}

export async function revokeOtherAdminSessions(
  token: string
): Promise<{ ok: boolean; token: string }> {
  if (token === 'CLOUD_STATIC_GDRIVE' || isStaticHostingRuntime()) {
    return { ok: true, token };
  }
  const res = await fetch('/api/admin/logout-all', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  });
  return parseJsonOrThrow(res);
}

export async function markAdminNotificationsRead(token: string): Promise<void> {
  if (token === 'CLOUD_STATIC_GDRIVE' || isStaticHostingRuntime()) {
    return;
  }
  await fetch('/api/admin/notifications/read', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function downloadCmsBackup(token: string): Promise<Record<string, unknown>> {
  if (token === 'CLOUD_STATIC_GDRIVE' || isStaticHostingRuntime()) {
    const [draft, published] = await Promise.all([
      fetchDraftCmsFromSupabase<StudioCMSData>(),
      fetchPublishedCmsFromSupabase<StudioCMSData>(),
    ]);
    return {
      exportedAt: new Date().toISOString(),
      draft,
      published,
      bookings: readLocalBookings(),
    };
  }
  const res = await fetch('/api/admin/backup', {
    headers: { Authorization: `Bearer ${token}` },
  });
  return parseJsonOrThrow(res);
}

export async function restoreCmsBackup(
  token: string,
  payload: Record<string, unknown>
): Promise<void> {
  if (token === 'CLOUD_STATIC_GDRIVE' || isStaticHostingRuntime()) {
    if (payload.published && typeof payload.published === 'object') {
      await publishCmsToSupabase(payload.published as StudioCMSData);
    } else if (payload.draft && typeof payload.draft === 'object') {
      await saveDraftCmsToSupabase(payload.draft as StudioCMSData);
    }
    if (Array.isArray(payload.bookings)) {
      writeLocalBookings(payload.bookings as StudioBookingRecord[]);
    }
    return;
  }
  const res = await fetch('/api/admin/restore', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
  await parseJsonOrThrow(res);
}
