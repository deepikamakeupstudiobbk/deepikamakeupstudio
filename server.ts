import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express, { NextFunction, Request, Response } from 'express';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import {
  addAdminNotification,
  appendErrorLog,
  createDefaultAdminProfile,
  hashPasscode,
  loadStudioState,
  sanitizeCmsForPublic,
  saveStudioState,
  UPLOADS_DIR,
  upsertConversationLog,
  verifyHashMatch,
} from './server/cmsStore';
import {
  AdminProfileInfo,
  BookingWorkflowStatus,
  StudioBookingRecord,
  StudioCMSData,
} from './src/types/studio';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = 3000;
const isProd = process.env.NODE_ENV === 'production';
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

type AdminRole = 'Owner' | 'Manager';

interface AuthedRequest extends Request {
  adminRole?: AdminRole;
}

const LOGIN_MAX_ATTEMPTS = 5;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_LOCKOUT_MS = 15 * 60 * 1000;
const loginAttempts = new Map<string, { count: number; firstAt: number; lockedUntil: number }>();

function getClientKey(req: Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim().slice(0, 64);
  }
  return (req.socket?.remoteAddress || 'unknown').slice(0, 64);
}

function checkLoginLockout(clientKey: string): { locked: boolean; retryMinutes: number } {
  const now = Date.now();
  const entry = loginAttempts.get(clientKey);
  if (!entry) return { locked: false, retryMinutes: 0 };
  if (entry.lockedUntil > now) {
    return { locked: true, retryMinutes: Math.max(1, Math.ceil((entry.lockedUntil - now) / 60000)) };
  }
  if (now - entry.firstAt > LOGIN_WINDOW_MS) {
    loginAttempts.delete(clientKey);
  }
  return { locked: false, retryMinutes: 0 };
}

function recordFailedLogin(clientKey: string): { locked: boolean; attemptsLeft: number; retryMinutes: number } {
  const now = Date.now();
  if (loginAttempts.size > 500) {
    for (const [k, v] of loginAttempts) {
      if (v.lockedUntil <= now && now - v.firstAt > LOGIN_WINDOW_MS) {
        loginAttempts.delete(k);
      }
    }
  }
  const existing = loginAttempts.get(clientKey);
  if (!existing || now - existing.firstAt > LOGIN_WINDOW_MS) {
    loginAttempts.set(clientKey, { count: 1, firstAt: now, lockedUntil: 0 });
    return { locked: false, attemptsLeft: LOGIN_MAX_ATTEMPTS - 1, retryMinutes: 0 };
  }
  existing.count += 1;
  if (existing.count >= LOGIN_MAX_ATTEMPTS) {
    existing.lockedUntil = now + LOGIN_LOCKOUT_MS;
    return {
      locked: true,
      attemptsLeft: 0,
      retryMinutes: Math.ceil(LOGIN_LOCKOUT_MS / 60000),
    };
  }
  return {
    locked: false,
    attemptsLeft: LOGIN_MAX_ATTEMPTS - existing.count,
    retryMinutes: 0,
  };
}

function clearLoginAttempts(clientKey: string): void {
  loginAttempts.delete(clientKey);
}

function getSessionVersions(): { owner: number; manager: number } {
  const state = loadStudioState();
  return {
    owner: state.auth.sessionVersion || 1,
    manager: state.auth.managerSessionVersion || 1,
  };
}

function issueSessionToken(role: AdminRole): string {
  const versions = getSessionVersions();
  const payload = Buffer.from(
    JSON.stringify({
      role,
      sv: role === 'Owner' ? versions.owner : versions.manager,
      iat: Date.now(),
      exp: Date.now() + 1000 * 60 * 60 * 12,
    })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifySessionToken(token: string): AdminRole | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [payload, sig] = parts;
    const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
    const a = Buffer.from(sig);
    const b = Buffer.from(expectedSig);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      role?: AdminRole;
      sv?: number;
      exp?: number;
    };
    if (typeof decoded.exp !== 'number' || decoded.exp <= Date.now()) return null;
    const versions = getSessionVersions();
    const tokenVersion = typeof decoded.sv === 'number' ? decoded.sv : 1;
    if (decoded.role === 'Owner' && tokenVersion === versions.owner) {
      return 'Owner';
    }
    if (decoded.role === 'Manager' && tokenVersion === versions.manager) {
      return 'Manager';
    }
    return null;
  } catch {
    return null;
  }
}

function getRequestRole(req: Request): AdminRole | null {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  return token ? verifySessionToken(token) : null;
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction) {
  const role = getRequestRole(req);
  if (!role) {
    return res.status(401).json({ error: 'Unauthorized. Please sign in to the Admin Panel.' });
  }
  req.adminRole = role;
  next();
}

function requireOwner(req: AuthedRequest, res: Response, next: NextFunction) {
  const role = getRequestRole(req);
  if (role !== 'Owner') {
    return res.status(403).json({ error: 'Forbidden. Owner permission required for this action.' });
  }
  req.adminRole = role;
  next();
}

function computeAppointmentsAvailability(appointments: StudioBookingRecord[]): {
  todayIst: string;
  tomorrowIst: string;
  dateLoad: Record<string, { bookingsCount: number; packages: string[] }>;
} {
  const nowIst = new Date(Date.now() + 5.5 * 60 * 60 * 1000);
  const tomorrowIstDate = new Date(nowIst.getTime() + 24 * 60 * 60 * 1000);
  const todayIst = nowIst.toISOString().slice(0, 10);
  const tomorrowIst = tomorrowIstDate.toISOString().slice(0, 10);
  const dateLoad: Record<string, { bookingsCount: number; packages: string[] }> = {};

  for (const appt of appointments) {
    if (!appt.eventDate || appt.workflowStatus === 'Cancelled') continue;
    if (!dateLoad[appt.eventDate]) {
      dateLoad[appt.eventDate] = { bookingsCount: 0, packages: [] };
    }
    dateLoad[appt.eventDate].bookingsCount += 1;
    if (appt.package) {
      dateLoad[appt.eventDate].packages.push(appt.package);
    }
  }

  return { todayIst, tomorrowIst, dateLoad };
}

function matchesOwnerPasscode(passcode: string): boolean {
  const state = loadStudioState();
  const envPass = (process.env.ADMIN_PASSCODE || '').trim();
  if (envPass.length > 0) {
    const a = Buffer.from(passcode);
    const b = Buffer.from(envPass);
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  }
  if (state.auth.ownerPasscodeHash && verifyHashMatch(passcode, state.auth.ownerPasscodeHash)) {
    return true;
  }
  return false;
}

function validatePasscodeLogin(passcode: string): AdminRole | null {
  if (matchesOwnerPasscode(passcode)) {
    return 'Owner';
  }
  const state = loadStudioState();
  if (state.auth.managerPasscodeHash && verifyHashMatch(passcode, state.auth.managerPasscodeHash)) {
    return 'Manager';
  }
  return null;
}

function verifyUploadedMagicBytes(buffer: Buffer, mimeType: string): boolean {
  if (buffer.length < 12) return false;
  if (mimeType === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === 'image/png') {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }
  if (mimeType === 'image/webp') {
    return (
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  if (mimeType === 'application/pdf') {
    return buffer.subarray(0, 5).toString('ascii') === '%PDF-';
  }
  return false;
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  return Promise.race([
    promise.finally(() => {
      if (timer) clearTimeout(timer);
    }),
    new Promise<T>((_, reject) => {
      timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
    }),
  ]);
}

function buildLiveChatbotSystemPrompt(
  cms: StudioCMSData,
  availability: {
    todayIst: string;
    tomorrowIst: string;
    dateLoad: Record<string, { bookingsCount: number; packages: string[] }>;
  }
): string {
  const enabledServices = cms.services
    .filter((s) => s.enabled)
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((s) => {
      const catTag = s.category ? `[${s.category}] ` : '';
      const tierLine =
        s.tiers && s.tiers.length > 0
          ? ` | Tiers & Pricing: ${s.tiers.map((t) => `${t.name}: ${t.priceLabel}`).join(' ; ')}`
          : '';
      const priceStr = s.priceLabel
        ? ` — Price: ${s.priceLabel}`
        : ' — Price: Confirmed by studio based on skin/outfit requirements';
      return `- ${catTag}${s.title} (${s.subtitle})${priceStr}${tierLine}: ${s.description} | Included: ${s.highlights.join(', ')}`;
    })
    .join('\n');

  const certsText =
    cms.certificates.length > 0
      ? cms.certificates
          .map(
            (c) =>
              `- ${c.name} issued by ${c.issuingOrganization}${c.issueDate ? ` (${c.issueDate})` : ''}: ${c.description || 'Verified studio credential'}`
          )
          .join('\n')
      : '- Currently 0 standalone certificate files are uploaded on the /certificates page. Do NOT claim certificates are already uploaded; honestly explain that uploaded certificates appear on the Certificates page (/certificates) once added by the studio, or invite them to contact the studio for credential details.';

  const academyText = cms.academyModules
    .map((m) => `- ${m.title}: ${m.description} Topics: ${m.topics.join(', ')}`)
    .join('\n');

  const faqsText = [...cms.faqs, ...cms.chatbot.customQaPairs]
    .map((f) => `Q: ${f.question}\nA: ${f.answer}`)
    .join('\n');

  const upcomingBookedLines = Object.entries(availability.dateLoad)
    .filter(([dt]) => dt >= availability.todayIst)
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(0, 15)
    .map(
      ([dt, info]) =>
        `- ${dt}: ${info.bookingsCount} booking(s) currently scheduled on studio calendar (${info.packages.slice(0, 3).join(', ') || 'Studio session'})`
    );

  const tomorrowInfo = availability.dateLoad[availability.tomorrowIst];
  const tomorrowStatus = tomorrowInfo
    ? `${tomorrowInfo.bookingsCount} booking(s) currently logged on ${availability.tomorrowIst} — slot availability depends on timing, please submit your booking details or preferred time so staff can lock your slot.`
    : `No conflicting bookings currently logged on ${availability.tomorrowIst} in the studio calendar — slots appear open! Invite the client to share their Name, Mobile Number, and Service to reserve.`;

  return `You are "${cms.chatbot.assistantName || 'AI Chatbot Assistant'}", an intelligent, warm, helpful AI Chatbot and beauty advisor for "${cms.content.businessName}" in Barabanki, Uttar Pradesh. Clearly present yourself as an AI Chatbot assistant (never claim to be a human support agent).

CONVERSATION & LANGUAGE RULES (${cms.chatbot.languagePreference}):
- STRICT LANGUAGE MATCH: Match the customer's exact language and script:
  * If the customer writes in English, reply strictly in natural, polite English (do NOT switch to Hinglish).
  * If the customer writes in Hindi (Devanagari script), reply in Hindi (Devanagari).
  * If the customer writes in Hinglish (Roman Hindi + English), reply in warm, natural Hinglish.
- Understand conversational meaning, intent, casual grammar, and minor spelling mistakes effortlessly.
- Read ALL prior turns in the conversation to resolve follow-up questions ("usme kya include hai?", "kal ke liye?", "kitne ghante?").
- Keep responses concise (2–4 natural, friendly sentences), helpful, and ask 1 relevant follow-up question when helpful (e.g., asking outfit/event type or preferred date).
- DO NOT repeat robotic scripted replies or reflexively push "contact WhatsApp" on every single question. Only offer WhatsApp (+91 ${cms.content.phoneDisplay}) when a query genuinely requires custom studio confirmation, pricing approval, or direct human escalation.

VERIFIED WEBSITE PAGES:
- Home (/), About Us (/about), Services (/services), Bridal Makeup (/bridal-makeup), Party Makeup (/party-makeup), Portfolio Gallery (/gallery), Before & After Transformations (/transformations), Certificates (/certificates), Makeup Academy (/academy), Google Reviews (/reviews), Contact & Map (/contact), Online Booking (/book).

VERIFIED STUDIO DETAILS:
- Business Name: ${cms.content.businessName}
- Studio Address: ${cms.maps.studioAddress || cms.content.address}
- Opening Hours: ${cms.content.openingHours}
- Phone / WhatsApp: +91 ${cms.content.phoneDisplay} (https://wa.me/${cms.content.whatsappNumber})
- Instagram: ${cms.content.instagramHandle}
- Google Maps Directions: ${cms.maps.directionsUrl}
- Google Reviews: ${cms.reviews.googleReviewAllUrl}${cms.reviews.overallRatingText ? ` | Verified Rating: ${cms.reviews.overallRatingText}` : ''}${cms.reviews.totalReviewsText ? ` (${cms.reviews.totalReviewsText})` : ''}
- Portfolio Gallery Categories (${cms.gallery.length} photos, ${cms.transformations.length} verified before-after pairs): ${cms.galleryCategories.join(', ')}
${cms.content.offerBannerActive && cms.content.offerBannerText ? `- Published Studio Offer / Announcement: ${cms.content.offerBannerText}` : ''}

LIVE SERVICES & CONFIGURED PACKAGES:
${enabledServices}
Important Customization Policy: Packages can be customized according to the customer's skin type and requirements.

UPLOADED CERTIFICATES:
${certsText}

MAKEUP ACADEMY DETAILS:
${academyText}
Academy Benefits: ${cms.academyBenefits.join(', ')}

FAQS & CUSTOM KNOWLEDGE:
${faqsText || '- No extra custom FAQ entries configured yet.'}

LIVE STUDIO CALENDAR AVAILABILITY (TODAY IST: ${availability.todayIst}, TOMORROW IST: ${availability.tomorrowIst}):
- Tomorrow (${availability.tomorrowIst}): ${tomorrowStatus}
${upcomingBookedLines.length > 0 ? upcomingBookedLines.join('\n') : '- No upcoming booked slots logged yet across upcoming dates.'}
- IMPORTANT PRIVACY RULE: Never share other clients' names or phone numbers. Only report slot availability / booking load by date. Do NOT confirm an appointment as finalized until the customer submits a booking (Name, 10-digit Mobile, Event Date, Package) through the booking form or studio staff confirms it.

BEAUTY, HAIR & SKINCARE CONSULTATION GUIDANCE:
- Bridal / HD / Airbrush / Party / Engagement / Reception / Haldi / Mehndi Makeup, Hair Styling, Saree & Dupatta Draping, Bridal Accessories: Explain warmly based on verified services above, tailoring advice to skin type, outfit tone, and indoor/outdoor lighting.
- Hair Colouring or extra salon services not listed as a dedicated package: Explain warmly that we can guide them based on their hair colour / highlights requirement, ask if they want normal colour or highlights, and clearly mention that final availability and charges will be confirmed by the studio team (+91 ${cms.content.phoneDisplay}).
- Makeup Longevity ("kitne ghante tikta hai"): Explain honestly that long-lasting HD and Airbrush bridal finishes are designed to stay fresh comfortably across wedding functions, while exact wear time naturally varies with skin type (oily/dry), proper skin prep, weather/humidity, and event conditions—never make unrealistic or absolute hour guarantees.
- Acne / Pimples / Sensitive Skin ("face par pimples hain"): Give gentle, reassuring makeup guidance (proper skin prep, clean hygienic studio brushes, breathable skin-safe branded products, and tailored base work), advise sharing exact skin concerns with Deepika Sharma during consultation, and make ZERO medical or dermatological treatment claims.

STRICT TRUTHFULNESS & ACCURACY:
- NEVER invent prices, package discounts, course durations, or unverified certificates that are not listed above.
- If a service has no numeric price configured above, state clearly that exact pricing depends on the look/requirements and the studio team can confirm it.
- Always set "suggestedAction" appropriately: "open_booking" when the customer wants to book/check a date and lock an appointment, "share_map" when asking location/directions, "share_reviews" when asking reviews/ratings, or "none" otherwise.
- Set "unanswered": true ONLY if the user asks something completely outside studio capabilities or requires manual owner confirmation that you cannot reliably verify.`;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '16mb' }));

  // Serve uploaded files safely without directory traversal
  app.get('/uploads/:filename', (req, res) => {
    const cleanName = path.basename(req.params.filename || '');
    const resolved = path.resolve(UPLOADS_DIR, cleanName);
    if (!resolved.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(resolved)) {
      return res.status(404).send('Not found');
    }
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.sendFile(resolved);
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // ---------------- PUBLIC CMS ----------------
  app.get('/api/cms', (req, res) => {
    const state = loadStudioState();
    const wantsDraft = req.query.preview === 'draft';
    if (wantsDraft && getRequestRole(req)) {
      return res.json({
        mode: 'draft',
        cms: sanitizeCmsForPublic(state.draft, state.secrets),
      });
    }
    res.json({
      mode: 'published',
      cms: sanitizeCmsForPublic(state.published, state.secrets),
    });
  });

  // ---------------- PUBLIC APPOINTMENT REQUESTS ----------------
  app.post('/api/bookings', (req, res) => {
    try {
      const {
        client,
        mobile,
        eventDate,
        package: pkg,
        eventLocation,
        notes,
        source,
      } = req.body as {
        client?: string;
        mobile?: string;
        eventDate?: string;
        package?: string;
        eventLocation?: string;
        notes?: string;
        source?: 'website' | 'chatbot';
      };

      const cleanClient = String(client || '').trim();
      const rawMobile = String(mobile || '').trim();
      const digitsMobile = rawMobile.replace(/\D/g, '');
      const cleanPkg = String(pkg || '').trim();
      const cleanDate = String(eventDate || '').trim();

      if (cleanClient.length < 2) {
        return res.status(400).json({ error: 'Client name is required (at least 2 characters).' });
      }
      if (digitsMobile.length < 10 || digitsMobile.length > 13) {
        return res.status(400).json({ error: 'Please enter a valid 10-digit mobile number.' });
      }
      if (!cleanPkg) {
        return res.status(400).json({ error: 'Please select a makeup package or service.' });
      }
      if (cleanDate && !/^\d{4}-\d{2}-\d{2}$/.test(cleanDate)) {
        return res.status(400).json({ error: 'Invalid event date format (expected YYYY-MM-DD).' });
      }

      const last10 = digitsMobile.slice(-10);
      const state = loadStudioState();
      const existingDup = (state.appointments || []).find(
        (b) =>
          b.workflowStatus !== 'Cancelled' &&
          b.mobile.replace(/\D/g, '').slice(-10) === last10 &&
          (b.eventDate || '') === cleanDate &&
          b.package.trim().toLowerCase() === cleanPkg.toLowerCase()
      );
      if (existingDup) {
        return res.status(409).json({
          error: `An appointment request (${existingDup.id}) already exists for this mobile number, event date, and package.`,
          existingId: existingDup.id,
        });
      }

      const bookingId = `BK-${Math.floor(1000 + Math.random() * 9000)}`;
      const cleanLocation = String(eventLocation || '').trim();
      const cleanNotes = String(notes || '').trim();
      const bookingSource: 'website' | 'chatbot' = source === 'chatbot' ? 'chatbot' : 'website';

      const newAppointment: StudioBookingRecord = {
        id: bookingId,
        client: cleanClient,
        mobile: last10,
        eventDate: cleanDate,
        package: cleanPkg,
        workflowStatus: 'New Booking',
        eventLocation: cleanLocation,
        notes: cleanNotes,
        source: bookingSource,
        createdAt: new Date().toISOString(),
      };

      state.appointments = [newAppointment, ...(state.appointments || [])].slice(0, 1000);
      saveStudioState(state);

      addAdminNotification({
        type: 'booking',
        title: `New ${bookingSource === 'chatbot' ? 'Chatbot' : 'Website'} Appointment ${newAppointment.id}`,
        message: `${newAppointment.client} (+91 ${newAppointment.mobile}) requested ${newAppointment.package}${
          newAppointment.eventDate ? ` for ${newAppointment.eventDate}` : ''
        }.`,
        bookingId: newAppointment.id,
      });

      if (state.secrets.whatsappWebhookUrl) {
        fetch(state.secrets.whatsappWebhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ event: 'new_appointment', booking: newAppointment }),
        }).catch(() => {});
      }

      const cms = state.published;
      const waMsg = [
        `Namaste ${cms.content.businessName},`,
        `Booking Reference: ${newAppointment.id}`,
        `Client: ${newAppointment.client}`,
        `Mobile: ${newAppointment.mobile}`,
        `Package: ${newAppointment.package}`,
        newAppointment.eventDate ? `Event Date: ${newAppointment.eventDate}` : '',
        cleanLocation ? `Location: ${cleanLocation}` : '',
        cleanNotes ? `Notes: ${cleanNotes}` : '',
      ]
        .filter(Boolean)
        .join('\n');

      res.status(201).json({
        booking: newAppointment,
        bookingRef: newAppointment.id,
        whatsappConfirmUrl: `https://wa.me/${cms.content.whatsappNumber}?text=${encodeURIComponent(waMsg)}`,
      });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unable to save appointment request.';
      appendErrorLog('POST /api/bookings', msg);
      res.status(500).json({
        error: 'Appointment request could not be saved right now. Please contact studio staff on WhatsApp.',
      });
    }
  });

  // ---------------- AI RECEPTIONIST CHATBOT ----------------
  app.post('/api/chat', async (req, res) => {
    try {
      const state = loadStudioState();
      const cms = state.published;

      if (!cms.chatbot.enabled) {
        return res.status(503).json({
          error: 'Studio chat assistant is currently paused by the administrator.',
        });
      }

      const apiKey = (state.secrets.geminiApiKey || process.env.GEMINI_API_KEY || '').trim();
      if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
        return res.status(503).json({
          error: 'AI provider API key is not configured yet. Please contact studio staff on WhatsApp (+91 ' + cms.content.phoneDisplay + ') or configure the key in Admin Chatbot Settings.',
        });
      }

      const availability = computeAppointmentsAvailability(state.appointments || []);

      const { sessionId, messages } = req.body as {
        sessionId?: string;
        messages?: Array<{ role: 'user' | 'assistant'; text: string; timestamp?: string }>;
      };

      if (!Array.isArray(messages) || messages.length === 0) {
        return res.status(400).json({ error: 'Messages array is required.' });
      }

      const latestUser = messages[messages.length - 1];
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      // Build clean alternating multi-turn conversation history starting at first user message
      const sliced = messages.slice(-14).filter((m) => String(m.text || '').trim().length > 0);
      const firstUserIdx = sliced.findIndex((m) => m.role === 'user');
      const trimmedHistory = firstUserIdx >= 0 ? sliced.slice(firstUserIdx) : sliced;

      const geminiContents: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> = [];
      for (const m of trimmedHistory) {
        const mappedRole: 'user' | 'model' = m.role === 'user' ? 'user' : 'model';
        const cleanText = String(m.text).slice(0, 1500);
        const last = geminiContents[geminiContents.length - 1];
        if (last && last.role === mappedRole) {
          last.parts[0].text += `\n${cleanText}`;
        } else {
          geminiContents.push({ role: mappedRole, parts: [{ text: cleanText }] });
        }
      }

      const genConfig = {
        systemInstruction: buildLiveChatbotSystemPrompt(cms, availability),
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            reply: {
              type: Type.STRING,
              description: 'Natural polite response in Hindi, Hinglish, or English.',
            },
            unanswered: {
              type: Type.BOOLEAN,
              description: 'True only if the customer asked something outside verified studio data requiring human staff follow-up.',
            },
            suggestedAction: {
              type: Type.STRING,
              description: 'Optional UI helper: "open_booking" | "share_map" | "share_reviews" | "none"',
            },
          },
          required: ['reply', 'unanswered'],
        },
      };

      const callModel = async (model: string, withThinking: boolean, timeoutMs: number) => {
        return withTimeout(
          ai.models.generateContent({
            model,
            contents: geminiContents,
            config: withThinking
              ? genConfig
              : {
                  systemInstruction: genConfig.systemInstruction,
                  responseMimeType: genConfig.responseMimeType,
                  responseSchema: genConfig.responseSchema,
                },
          }),
          timeoutMs,
          model
        );
      };

      let response;
      try {
        response = await callModel('gemini-4-hydrogen', true, 8000);
      } catch (primaryErr) {
        const msg = primaryErr instanceof Error ? primaryErr.message : String(primaryErr);
        if (/API_KEY_INVALID|API key not valid|PERMISSION_DENIED/i.test(msg)) {
          throw primaryErr;
        }
        try {
          response = await callModel('gemini-3.5-flash-lite', false, 10000);
        } catch {
          await new Promise((r) => setTimeout(r, 350));
          response = await callModel('gemini-3.5-flash-lite', false, 10000);
        }
      }

      const raw = (response.text || '{}').trim();
      let parsed: { reply: string; unanswered?: boolean; suggestedAction?: string };
      try {
        parsed = JSON.parse(raw);
      } catch {
        parsed = { reply: raw, unanswered: false, suggestedAction: 'none' };
      }

      const now = new Date().toISOString();
      const sid = String(sessionId || `sess-${Date.now()}`).slice(0, 64);
      upsertConversationLog(
        sid,
        {
          role: 'user',
          text: String(latestUser?.text || '').slice(0, 1200),
          timestamp: latestUser?.timestamp || now,
        },
        {
          role: 'assistant',
          text: parsed.reply || '',
          timestamp: now,
        },
        { unanswered: Boolean(parsed.unanswered) }
      );

      res.json({
        reply: parsed.reply,
        unanswered: Boolean(parsed.unanswered),
        suggestedAction: parsed.suggestedAction || 'none',
      });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'AI chat failure';
      appendErrorLog('POST /api/chat', msg);
      res.status(502).json({
        error: 'Unable to reach AI Chatbot Assistant right now. Please connect on WhatsApp or call +91 9580494058.',
      });
    }
  });

  // ---------------- ADMIN AUTHENTICATION ----------------
  app.get('/api/admin/status', (_req, res) => {
    const state = loadStudioState();
    const hasEnv = (process.env.ADMIN_PASSCODE || '').trim().length > 0;
    const hasOwnerHash = Boolean(state.auth.ownerPasscodeHash);
    res.json({
      mode: hasEnv ? 'env' : hasOwnerHash ? 'claimed' : 'unclaimed',
      configured: hasEnv || hasOwnerHash,
      hasManagerRole: Boolean(state.auth.managerPasscodeHash),
      passcodeUpdatedAt: state.auth.updatedAt || null,
    });
  });

  app.post('/api/admin/setup', (req, res) => {
    const state = loadStudioState();
    const hasEnv = (process.env.ADMIN_PASSCODE || '').trim().length > 0;
    if (hasEnv || state.auth.ownerPasscodeHash) {
      return res.status(409).json({ error: 'Owner admin login code is already configured.' });
    }
    const { passcode } = req.body as { passcode?: string };
    const clean = String(passcode || '').trim();
    if (clean.length < 6 || clean.length > 64) {
      return res.status(400).json({ error: 'Login code must be between 6 and 64 characters.' });
    }
    state.auth.ownerPasscodeHash = hashPasscode(clean);
    state.auth.sessionVersion = (state.auth.sessionVersion || 1) + 1;
    state.auth.updatedAt = new Date().toISOString();
    saveStudioState(state);
    res.json({ token: issueSessionToken('Owner'), role: 'Owner', mode: 'claimed' });
  });

  app.post('/api/admin/login', (req, res) => {
    const clientKey = getClientKey(req);
    const lock = checkLoginLockout(clientKey);
    if (lock.locked) {
      return res.status(429).json({
        error: `Too many wrong attempts. Login locked for ${lock.retryMinutes} minute(s) for security.`,
      });
    }

    const { passcode } = req.body as { passcode?: string };
    const clean = String(passcode || '').trim();
    if (!clean) {
      return res.status(400).json({ error: 'Admin login code is required.' });
    }
    const role = validatePasscodeLogin(clean);
    if (!role) {
      const fail = recordFailedLogin(clientKey);
      if (fail.locked) {
        return res.status(429).json({
          error: `Too many wrong attempts. Login locked for ${fail.retryMinutes} minute(s) for security.`,
        });
      }
      return res.status(401).json({
        error: `Invalid admin login code. (${fail.attemptsLeft} attempt${fail.attemptsLeft === 1 ? '' : 's'} remaining)`,
      });
    }
    clearLoginAttempts(clientKey);
    res.json({ token: issueSessionToken(role), role });
  });

  app.get('/api/admin/verify', (req, res) => {
    const role = getRequestRole(req);
    if (!role) {
      return res.status(401).json({ valid: false });
    }
    res.json({ valid: true, role });
  });

  app.post('/api/admin/roles', requireOwner, (req, res) => {
    const { currentPasscode, newOwnerPasscode, managerPasscode, removeManagerRole } = req.body as {
      currentPasscode?: string;
      newOwnerPasscode?: string;
      managerPasscode?: string;
      removeManagerRole?: boolean;
    };
    const state = loadStudioState();
    const hasEnv = (process.env.ADMIN_PASSCODE || '').trim().length > 0;
    let ownerChanged = false;

    const cleanNewOwner = typeof newOwnerPasscode === 'string' ? newOwnerPasscode.trim() : '';
    const cleanCurrent = typeof currentPasscode === 'string' ? currentPasscode.trim() : '';
    const cleanManager = typeof managerPasscode === 'string' ? managerPasscode.trim() : '';

    if (cleanNewOwner.length > 0) {
      if (hasEnv) {
        return res.status(400).json({
          error:
            'An environment ADMIN_PASSCODE secret is currently active on the server. Clear or update ADMIN_PASSCODE in server Secrets first to change the Owner login code here.',
        });
      }
      if (!cleanCurrent) {
        return res.status(400).json({ error: 'Please enter your current Owner login code to set a new one.' });
      }
      if (!matchesOwnerPasscode(cleanCurrent)) {
        return res.status(401).json({ error: 'Current Owner login code is incorrect.' });
      }
      if (cleanNewOwner.length < 6 || cleanNewOwner.length > 64) {
        return res.status(400).json({ error: 'New Owner login code must be between 6 and 64 characters.' });
      }
      state.auth.ownerPasscodeHash = hashPasscode(cleanNewOwner);
      state.auth.sessionVersion = (state.auth.sessionVersion || 1) + 1;
      state.auth.updatedAt = new Date().toISOString();
      ownerChanged = true;
    }

    if (removeManagerRole === true) {
      delete state.auth.managerPasscodeHash;
      state.auth.managerSessionVersion = (state.auth.managerSessionVersion || 1) + 1;
    } else if (cleanManager.length > 0) {
      if (cleanManager.length < 6 || cleanManager.length > 64) {
        return res.status(400).json({ error: 'Manager login code must be between 6 and 64 characters.' });
      }
      state.auth.managerPasscodeHash = hashPasscode(cleanManager);
      state.auth.managerSessionVersion = (state.auth.managerSessionVersion || 1) + 1;
    }

    saveStudioState(state);
    res.json({
      ok: true,
      hasManagerRole: Boolean(state.auth.managerPasscodeHash),
      passcodeUpdatedAt: state.auth.updatedAt || null,
      ...(ownerChanged ? { token: issueSessionToken('Owner') } : {}),
    });
  });

  app.post('/api/admin/logout-all', requireOwner, (_req, res) => {
    const state = loadStudioState();
    state.auth.sessionVersion = (state.auth.sessionVersion || 1) + 1;
    state.auth.managerSessionVersion = (state.auth.managerSessionVersion || 1) + 1;
    saveStudioState(state);
    res.json({ ok: true, token: issueSessionToken('Owner') });
  });

  // ---------------- ADMIN CMS, PROFILE & FILE UPLOAD ----------------
  app.get('/api/admin/cms', requireAdmin, (req: AuthedRequest, res) => {
    const state = loadStudioState();
    res.json({
      role: req.adminRole,
      draft: sanitizeCmsForPublic(state.draft, state.secrets),
      published: sanitizeCmsForPublic(state.published, state.secrets),
      adminProfile: state.adminProfile || createDefaultAdminProfile(),
      appointments: state.appointments || [],
      notifications: state.notifications,
      conversations: state.conversations,
      errorLogs: state.errorLogs,
    });
  });

  app.put('/api/admin/profile', requireOwner, (req, res) => {
    const body = req.body as Partial<AdminProfileInfo>;
    const cleanName = String(body.displayName || '').trim();
    if (cleanName.length < 2) {
      return res.status(400).json({ error: 'Display name must be at least 2 characters.' });
    }
    const state = loadStudioState();
    const current = state.adminProfile || createDefaultAdminProfile();
    state.adminProfile = {
      displayName: cleanName,
      roleTitle: String(body.roleTitle || current.roleTitle).trim(),
      email: String(body.email || current.email).trim(),
      phone: String(body.phone || current.phone).trim(),
      bio: String(body.bio ?? current.bio).trim(),
      studioBranch: String(body.studioBranch || current.studioBranch).trim(),
    };
    saveStudioState(state);
    res.json({ adminProfile: state.adminProfile });
  });

  app.put('/api/admin/cms/draft', requireAdmin, (req, res) => {
    const { cms } = req.body as { cms?: StudioCMSData };
    if (!cms || !cms.content) {
      return res.status(400).json({ error: 'Invalid CMS payload.' });
    }
    const state = loadStudioState();
    state.draft = {
      ...cms,
      appearance: {
        ...cms.appearance,
        defaultTheme: 'dark',
      },
      version: (state.draft.version || 1) + 1,
      updatedAt: new Date().toISOString(),
    };
    saveStudioState(state);
    res.json({ draft: sanitizeCmsForPublic(state.draft, state.secrets) });
  });

  app.post('/api/admin/cms/publish', requireAdmin, (req, res) => {
    const { cms } = req.body as { cms?: StudioCMSData };
    const state = loadStudioState();
    const now = new Date().toISOString();
    const sourceCms = cms && cms.content ? cms : state.draft;
    const nextCms: StudioCMSData = {
      ...sourceCms,
      appearance: {
        ...sourceCms.appearance,
        defaultTheme: 'dark',
      },
      version: (state.published.version || 1) + 1,
      updatedAt: now,
      publishedAt: now,
    };
    state.draft = nextCms;
    state.published = JSON.parse(JSON.stringify(nextCms)) as StudioCMSData;
    saveStudioState(state);
    res.json({
      draft: sanitizeCmsForPublic(state.draft, state.secrets),
      published: sanitizeCmsForPublic(state.published, state.secrets),
    });
  });

  app.post('/api/admin/secrets', requireOwner, (req, res) => {
    const { googleMapsApiKey, geminiApiKey, whatsappWebhookUrl, notificationEmail } =
      req.body as {
        googleMapsApiKey?: string;
        geminiApiKey?: string;
        whatsappWebhookUrl?: string;
        notificationEmail?: string;
      };
    const state = loadStudioState();
    if (typeof googleMapsApiKey === 'string') {
      state.secrets.googleMapsApiKey = googleMapsApiKey.trim() || undefined;
    }
    if (typeof geminiApiKey === 'string') {
      state.secrets.geminiApiKey = geminiApiKey.trim() || undefined;
    }
    if (typeof whatsappWebhookUrl === 'string') {
      state.secrets.whatsappWebhookUrl = whatsappWebhookUrl.trim() || undefined;
    }
    if (typeof notificationEmail === 'string') {
      state.secrets.notificationEmail = notificationEmail.trim() || undefined;
    }
    saveStudioState(state);
    res.json({
      ok: true,
      hasCustomApiKey: Boolean(state.secrets.googleMapsApiKey || process.env.GOOGLE_MAPS_API_KEY),
      hasCustomProviderKey: Boolean(state.secrets.geminiApiKey || process.env.GEMINI_API_KEY),
    });
  });

  app.post('/api/upload', requireAdmin, async (req, res) => {
    try {
      const { fileName, mimeType, base64Data, folder } = req.body as {
        fileName?: string;
        mimeType?: string;
        base64Data?: string;
        folder?: string;
      };

      const allowedMimes = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
      if (!mimeType || !allowedMimes.includes(mimeType)) {
        return res
          .status(400)
          .json({ error: 'Only JPG, PNG, WebP, and PDF files are permitted.' });
      }

      const rawBase64 = String(base64Data || '').replace(/^data:[^;]+;base64,/, '');
      const buffer = Buffer.from(rawBase64, 'base64');
      if (buffer.length === 0 || buffer.length > 10 * 1024 * 1024) {
        return res.status(400).json({ error: 'File must be non-empty and under 10 MB.' });
      }

      if (!verifyUploadedMagicBytes(buffer, mimeType)) {
        return res.status(400).json({ error: 'Uploaded file signature does not match declared file type.' });
      }

      const safeFolder = ['gallery', 'certificates', 'services', 'banner'].includes(folder || '')
        ? String(folder)
        : 'gallery';

      // Store uploaded website media cleanly under data/uploads (no external ERP mirroring)
      if (!fs.existsSync(UPLOADS_DIR)) {
        fs.mkdirSync(UPLOADS_DIR, { recursive: true });
      }
      const ext =
        mimeType === 'application/pdf'
          ? '.pdf'
          : mimeType === 'image/png'
          ? '.png'
          : mimeType === 'image/webp'
          ? '.webp'
          : '.jpg';
      const baseClean = path
        .basename(fileName || 'upload', path.extname(fileName || ''))
        .replace(/[^a-zA-Z0-9_-]/g, '_')
        .slice(0, 48);
      const localName = `${safeFolder}_${Date.now()}_${baseClean}${ext}`;
      const localPath = path.resolve(UPLOADS_DIR, localName);
      if (!localPath.startsWith(UPLOADS_DIR + path.sep)) {
        return res.status(400).json({ error: 'Invalid upload file path.' });
      }
      fs.writeFileSync(localPath, buffer);

      res.json({
        url: `/uploads/${localName}`,
        localUrl: `/uploads/${localName}`,
        fileName: `${baseClean}${ext}`,
        fileType: mimeType === 'application/pdf' ? 'pdf' : 'image',
      });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Upload failed';
      appendErrorLog('POST /api/upload', msg);
      res.status(500).json({ error: 'File upload failed on server.' });
    }
  });

  // ---------------- ADMIN APPOINTMENT REQUESTS ----------------
  app.get('/api/admin/bookings', requireAdmin, (_req, res) => {
    const state = loadStudioState();
    res.json({ bookings: state.appointments || [] });
  });

  app.post('/api/admin/bookings', requireAdmin, (req, res) => {
    const payload = req.body as Partial<StudioBookingRecord>;
    const cleanClient = String(payload.client || '').trim();
    const digitsMobile = String(payload.mobile || '').replace(/\D/g, '');
    const cleanPkg = String(payload.package || '').trim();
    const cleanDate = String(payload.eventDate || '').trim();

    if (cleanClient.length < 2) {
      return res.status(400).json({ error: 'Client name is required (at least 2 characters).' });
    }
    if (digitsMobile.length < 10) {
      return res.status(400).json({ error: 'Please enter a valid 10-digit mobile number.' });
    }
    if (!cleanPkg) {
      return res.status(400).json({ error: 'Package or service is required.' });
    }

    const bookingId =
      String(payload.id || '').trim() || `BK-${Math.floor(1000 + Math.random() * 9000)}`;

    const newAppointment: StudioBookingRecord = {
      id: bookingId,
      client: cleanClient,
      mobile: digitsMobile.slice(-10),
      eventDate: cleanDate,
      package: cleanPkg,
      workflowStatus: payload.workflowStatus || 'Confirmed',
      eventLocation: String(payload.eventLocation || '').trim(),
      notes: String(payload.notes || '').trim(),
      source: 'admin',
      createdAt: new Date().toISOString(),
    };

    const state = loadStudioState();
    state.appointments = [newAppointment, ...(state.appointments || [])].slice(0, 1000);
    saveStudioState(state);

    res.status(201).json({ booking: newAppointment });
  });

  app.patch('/api/admin/bookings/:id', requireAdmin, (req, res) => {
    const bookingId = String(req.params.id || '').trim();
    const payload = req.body as Partial<StudioBookingRecord> & {
      workflowStatus?: BookingWorkflowStatus;
    };
    const state = loadStudioState();
    const list = state.appointments || [];
    const idx = list.findIndex((b) => b.id === bookingId);
    if (idx < 0) {
      return res.status(404).json({ error: 'Appointment not found.' });
    }

    const existing = list[idx];
    const updated: StudioBookingRecord = {
      ...existing,
      ...(typeof payload.client === 'string' && payload.client.trim() ? { client: payload.client.trim() } : {}),
      ...(typeof payload.mobile === 'string' && payload.mobile.replace(/\D/g, '').length >= 10
        ? { mobile: payload.mobile.replace(/\D/g, '').slice(-10) }
        : {}),
      ...(typeof payload.eventDate === 'string' ? { eventDate: payload.eventDate.trim() } : {}),
      ...(typeof payload.package === 'string' && payload.package.trim() ? { package: payload.package.trim() } : {}),
      ...(payload.workflowStatus ? { workflowStatus: payload.workflowStatus } : {}),
      ...(payload.eventLocation !== undefined ? { eventLocation: String(payload.eventLocation).trim() } : {}),
      ...(payload.notes !== undefined ? { notes: String(payload.notes).trim() } : {}),
    };

    list[idx] = updated;
    state.appointments = list;
    saveStudioState(state);

    res.json({ booking: updated });
  });

  app.delete('/api/admin/bookings/:id', requireOwner, (req, res) => {
    const bookingId = String(req.params.id || '').trim();
    const state = loadStudioState();
    state.appointments = (state.appointments || []).filter((b) => b.id !== bookingId);
    saveStudioState(state);
    res.json({ ok: true });
  });

  app.post('/api/admin/notifications/read', requireAdmin, (_req, res) => {
    const state = loadStudioState();
    state.notifications = state.notifications.map((n) => ({ ...n, read: true }));
    saveStudioState(state);
    res.json({ ok: true });
  });

  app.get('/api/admin/backup', requireOwner, (_req, res) => {
    const state = loadStudioState();
    res.json({
      exportedAt: new Date().toISOString(),
      draft: state.draft,
      published: state.published,
      appointments: state.appointments || [],
      conversations: state.conversations,
      adminProfile: state.adminProfile,
    });
  });

  app.post('/api/admin/restore', requireOwner, (req, res) => {
    const { draft, published, adminProfile, appointments } = req.body as {
      draft?: StudioCMSData;
      published?: StudioCMSData;
      adminProfile?: AdminProfileInfo;
      appointments?: StudioBookingRecord[];
    };
    if (!draft?.content || !published?.content) {
      return res.status(400).json({ error: 'Backup JSON must include draft and published sections.' });
    }
    const state = loadStudioState();
    state.draft = {
      ...draft,
      appearance: { ...draft.appearance, defaultTheme: 'dark' },
    };
    state.published = {
      ...published,
      appearance: { ...published.appearance, defaultTheme: 'dark' },
    };
    if (adminProfile) state.adminProfile = adminProfile;
    if (Array.isArray(appointments)) state.appointments = appointments;
    saveStudioState(state);
    res.json({ ok: true });
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Deepika Sharma Makeup Studio & Academy running on http://localhost:${PORT}`);
  });
}

startServer();
