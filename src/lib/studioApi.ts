import {
  AdminNotification,
  AdminProfileInfo,
  BookingWorkflowStatus,
  ChatConversationLog,
  ServerErrorLog,
  StudioBookingRecord,
  StudioCMSData,
} from '../types/studio';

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

// ---------------- PUBLIC APIs ----------------
export async function fetchPublicCms(
  previewDraft = false,
  token?: string
): Promise<{ mode: 'draft' | 'published'; cms: StudioCMSData }> {
  const url = previewDraft ? '/api/cms?preview=draft' : '/api/cms';
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(url, { headers });
  return parseJsonOrThrow(res);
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
  const res = await fetch('/api/bookings', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow(res);
}

export async function sendChatbotMessage(
  sessionId: string,
  messages: Array<{ role: 'user' | 'assistant'; text: string; timestamp: string }>
): Promise<{
  reply: string;
  unanswered: boolean;
  suggestedAction?: string;
}> {
  const res = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sessionId, messages }),
  });
  return parseJsonOrThrow(res);
}

// ---------------- ADMIN AUTH ----------------
export async function fetchAdminAuthStatus(): Promise<{
  mode: 'env' | 'claimed' | 'unclaimed';
  configured: boolean;
  hasManagerRole: boolean;
  passcodeUpdatedAt?: string | null;
}> {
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
  const res = await fetch('/api/admin/verify', {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) return { valid: false };
  return res.json();
}

// ---------------- ADMIN CMS & APPOINTMENTS ----------------
export async function fetchAdminCmsWorkspace(token: string): Promise<{
  role: AdminRole;
  draft: StudioCMSData;
  published: StudioCMSData;
  adminProfile: AdminProfileInfo;
  appointments: StudioBookingRecord[];
  notifications: AdminNotification[];
  conversations: ChatConversationLog[];
  errorLogs: ServerErrorLog[];
}> {
  const res = await fetch('/api/admin/cms', {
    headers: { Authorization: `Bearer ${token}` },
  });
  return parseJsonOrThrow(res);
}

export async function updateAdminProfile(
  token: string,
  profile: AdminProfileInfo
): Promise<{ adminProfile: AdminProfileInfo }> {
  const res = await fetch('/api/admin/profile', {
    method: 'PUT',
    headers: authHeaders(token),
    body: JSON.stringify(profile),
  });
  return parseJsonOrThrow(res);
}

export async function saveAdminDraft(
  token: string,
  cms: StudioCMSData
): Promise<{ draft: StudioCMSData }> {
  const res = await fetch('/api/admin/cms/draft', {
    method: 'PUT',
    headers: authHeaders(token),
    body: JSON.stringify({ cms }),
  });
  return parseJsonOrThrow(res);
}

export async function publishAdminCms(
  token: string,
  cms: StudioCMSData
): Promise<{ draft: StudioCMSData; published: StudioCMSData }> {
  const res = await fetch('/api/admin/cms/publish', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify({ cms }),
  });
  return parseJsonOrThrow(res);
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
  const res = await fetch('/api/admin/bookings', {
    headers: { Authorization: `Bearer ${token}` },
  });
  return parseJsonOrThrow(res);
}

export async function createAdminStudioBooking(
  token: string,
  payload: Partial<StudioBookingRecord>
): Promise<{ booking: StudioBookingRecord }> {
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
  const res = await fetch(`/api/admin/bookings/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: authHeaders(token),
    body: JSON.stringify(updates),
  });
  return parseJsonOrThrow(res);
}

export async function deleteAdminStudioBooking(token: string, id: string): Promise<void> {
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
  const res = await fetch('/api/admin/logout-all', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  });
  return parseJsonOrThrow(res);
}

export async function markAdminNotificationsRead(token: string): Promise<void> {
  await fetch('/api/admin/notifications/read', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function downloadCmsBackup(token: string): Promise<Record<string, unknown>> {
  const res = await fetch('/api/admin/backup', {
    headers: { Authorization: `Bearer ${token}` },
  });
  return parseJsonOrThrow(res);
}

export async function restoreCmsBackup(
  token: string,
  payload: Record<string, unknown>
): Promise<void> {
  const res = await fetch('/api/admin/restore', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
  await parseJsonOrThrow(res);
}
