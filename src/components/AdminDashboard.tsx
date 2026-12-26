import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Award,
  Bell,
  Bot,
  CalendarCheck,
  Check,
  Cloud,
  Download,
  Eye,
  EyeOff,
  FolderPlus,
  Globe,
  GraduationCap,
  HelpCircle,
  Image as ImageIcon,
  KeyRound,
  LayoutDashboard,
  Link2,
  Lock,
  LogOut,
  MapPin,
  MessageSquare,
  Palette,
  Phone,
  Plus,
  RefreshCw,
  Save,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  Upload,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import { STUDIO_CONFIG } from '../config';
import { DEFAULT_ACADEMY_COURSES } from '../data/academyCoursesData';
import { DEFAULT_STUDIO_TEAM, ORIGINAL_BRAND_ASSETS } from '../data/originalStudioData';
import { assetUrl, handleStudioImageError, resolveStudioImageUrl } from '../lib/assetUrl';
import {
  buildDrivePreviewUrl,
  extractDriveFileId,
  getStoredDriveToken,
  signInWithGoogleDrive,
} from '../lib/googleDrive';
import {
  CMS_DRAFT_CACHE_KEY,
  CMS_PUBLISHED_CACHE_KEY,
  deleteSupabaseGalleryMediaItem,
  fetchSupabaseGalleryMedia,
  isDataUrl,
  readCmsFromLocalStorage,
  saveSupabaseGalleryMedia,
} from '../lib/supabaseClient';
import {
  AdminRole,
  changeAdminPin,
  createAdminStudioBooking,
  deleteAdminStudioBooking,
  downloadCmsBackup,
  fetchAdminAuthStatus,
  fetchAdminCmsWorkspace,
  getDisplayGalleryTitle,
  loginAdmin,
  markAdminNotificationsRead,
  publishAdminCms,
  restoreCmsBackup,
  revokeOtherAdminSessions,
  saveAdminDraft,
  saveAdminSecrets,
  setupAdminPasscode,
  updateAdminProfile,
  updateAdminRoles,
  updateAdminStudioBooking,
  uploadStudioFile,
} from '../lib/studioApi';
import {
  AcademyCourseRecord,
  AdminNotification,
  AdminProfileInfo,
  BookingWorkflowStatus,
  ChatConversationLog,
  OriginalGalleryItem,
  PageRoute,
  ServerErrorLog,
  StudioBookingRecord,
  StudioCertificate,
  StudioCMSData,
  StudioTeamCMS,
  TransformationPair,
  VerifiedServiceItem,
} from '../types/studio';
import { AcademyAdminTab } from './AcademyAdminTab';
import { CertificateGeneratorTab } from './CertificateGeneratorTab';
import {
  GoogleDriveMediaModal,
  SelectedDriveMediaResult,
  SelectedDrivePairResult,
} from './GoogleDriveMediaModal';
import { OurTeamAdminTab } from './OurTeamAdminTab';

// Client-side HTML5 Canvas compressor for local Phone / Camera uploads (no Google Drive login required)
async function compressImageFileToDataUrl(
  file: File,
  maxDim = 1280,
  quality = 0.8
): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error(`Unable to read image file "${file.name}".`));
      el.src = objectUrl;
    });

    const naturalW = img.naturalWidth || img.width;
    const naturalH = img.naturalHeight || img.height;
    const scale = Math.min(1, maxDim / Math.max(naturalW, naturalH, 1));
    const targetW = Math.max(1, Math.round(naturalW * scale));
    const targetH = Math.max(1, Math.round(naturalH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Browser canvas context is unavailable for image compression.');
    }
    ctx.drawImage(img, 0, 0, targetW, targetH);

    const webp = canvas.toDataURL('image/webp', quality);
    if (webp && webp.startsWith('data:image/webp')) {
      return webp;
    }
    return canvas.toDataURL('image/jpeg', quality);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

type AdminTab =
  | 'overview'
  | 'bookings'
  | 'services'
  | 'gallery'
  | 'certificates'
  | 'academy'
  | 'our-team'
  | 'website'
  | 'maps'
  | 'reviews'
  | 'chatbot'
  | 'conversations'
  | 'faqs'
  | 'contact'
  | 'profile'
  | 'appearance'
  | 'settings';

const ADMIN_TABS: Array<{ id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'overview', label: 'Dashboard Overview', icon: LayoutDashboard },
  { id: 'bookings', label: 'Appointments', icon: CalendarCheck },
  { id: 'services', label: 'Services', icon: Sparkles },
  { id: 'gallery', label: 'Image Gallery', icon: ImageIcon },
  { id: 'certificates', label: 'Certificates', icon: Award },
  { id: 'academy', label: 'Academy Courses', icon: GraduationCap },
  { id: 'our-team', label: 'Our Team', icon: Users },
  { id: 'website', label: 'Website Management', icon: Globe },
  { id: 'maps', label: 'Google Maps', icon: MapPin },
  { id: 'reviews', label: 'Google Reviews', icon: Star },
  { id: 'chatbot', label: 'Chatbot Settings', icon: Bot },
  { id: 'conversations', label: 'Chat Conversations', icon: MessageSquare },
  { id: 'faqs', label: 'FAQs & Highlights', icon: HelpCircle },
  { id: 'contact', label: 'Contact Settings', icon: Phone },
  { id: 'profile', label: 'Admin Profile', icon: UserCog },
  { id: 'appearance', label: 'Appearance', icon: Palette },
  { id: 'settings', label: 'General & Security', icon: Settings },
];

const WORKFLOW_OPTIONS: BookingWorkflowStatus[] = [
  'New Booking',
  'Pending Confirmation',
  'Confirmed',
  'Completed',
  'Cancelled',
];

interface AdminDashboardProps {
  token: string | null;
  role: AdminRole | null;
  previewDraft: boolean;
  initialTab?: 'overview' | 'bookings';
  fallbackCms?: StudioCMSData;
  academyCourses?: AcademyCourseRecord[];
  onAcademyCoursesUpdated?: (courses: AcademyCourseRecord[]) => void;
  onTeamUpdated?: (team: StudioTeamCMS) => void;
  onOpenVerify?: (certNo: string) => void;
  onSupabaseMediaChanged?: () => void;
  onAuthenticated: (token: string, role: AdminRole) => void;
  onLogout: () => void;
  onTogglePreviewDraft: () => void;
  onLiveCmsPublished: () => void;
  onNavigate: (route: PageRoute) => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  token,
  role,
  previewDraft,
  initialTab = 'overview',
  fallbackCms,
  academyCourses = DEFAULT_ACADEMY_COURSES,
  onAcademyCoursesUpdated,
  onTeamUpdated,
  onOpenVerify,
  onSupabaseMediaChanged,
  onAuthenticated,
  onLogout,
  onTogglePreviewDraft,
  onLiveCmsPublished,
  onNavigate,
}) => {
  // ---------------- AUTH GATE STATE ----------------
  const [authMode, setAuthMode] = useState<'loading' | 'unclaimed' | 'claimed' | 'env' | 'cloud-static' | 'cloud-pin'>('loading');
  const [hasManagerRole, setHasManagerRole] = useState(false);
  const [passcodeUpdatedAt, setPasscodeUpdatedAt] = useState<string | null>(null);
  const [isDefaultPin, setIsDefaultPin] = useState(false);
  const [dismissDefaultPinNotice, setDismissDefaultPinNotice] = useState(false);
  const [pinDigits, setPinDigits] = useState<string[]>(['', '', '', '', '', '']);
  const pinInputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const [passcodeInput, setPasscodeInput] = useState('');
  const [confirmPasscodeInput, setConfirmPasscodeInput] = useState('');
  const [showAuthPasscode, setShowAuthPasscode] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);

  // ---------------- CHANGE / CREATE 6-DIGIT PIN MODAL STATE ----------------
  const [showPinModal, setShowPinModal] = useState(false);
  const [pinModalMode, setPinModalMode] = useState<'create' | 'change'>('change');
  const [pinModalVerifiedByGoogle, setPinModalVerifiedByGoogle] = useState(false);
  const [modalCurrentPin, setModalCurrentPin] = useState('');
  const [modalNewPin, setModalNewPin] = useState('');
  const [modalConfirmPin, setModalConfirmPin] = useState('');
  const [showModalPin, setShowModalPin] = useState(false);
  const [modalPinError, setModalPinError] = useState('');
  const [modalPinSaving, setModalPinSaving] = useState(false);
  const [modalPinVerifyingGoogle, setModalPinVerifyingGoogle] = useState(false);

  // ---------------- WORKSPACE STATE ----------------
  const [activeTab, setActiveTab] = useState<AdminTab>(initialTab);
  const [draft, setDraft] = useState<StudioCMSData | null>(() => {
    const cachedDraft = readCmsFromLocalStorage<StudioCMSData>(CMS_DRAFT_CACHE_KEY);
    if (cachedDraft && cachedDraft.content) return cachedDraft;
    const cachedPub = readCmsFromLocalStorage<StudioCMSData>(CMS_PUBLISHED_CACHE_KEY);
    if (cachedPub && cachedPub.content) return cachedPub;
    return fallbackCms || null;
  });
  const [dirty, setDirty] = useState(false);
  const [bookings, setBookings] = useState<StudioBookingRecord[]>([]);
  const [adminProfile, setAdminProfile] = useState<AdminProfileInfo>({
    displayName: 'Deepika Sharma',
    roleTitle: 'Founder & Lead Makeup Artist',
    email: '',
    phone: '9580494058',
    bio: '',
    studioBranch: 'Lakhpedabagh, Barabanki',
  });
  const [profileSaving, setProfileSaving] = useState(false);
  const [notifications, setNotifications] = useState<AdminNotification[]>([]);
  const [conversations, setConversations] = useState<ChatConversationLog[]>([]);
  const [errorLogs, setErrorLogs] = useState<ServerErrorLog[]>([]);

  const [loadingWorkspace, setLoadingWorkspace] = useState(false);
  const [savingAction, setSavingAction] = useState<'idle' | 'draft' | 'publish' | 'upload'>('idle');
  const [bannerNotice, setBannerNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<{
    label: string;
    onConfirm: () => void;
  } | null>(null);

  // ---------------- GOOGLE DRIVE MEDIA MANAGER MODAL STATE ----------------
  const [driveModalContext, setDriveModalContext] = useState<{
    targetLabel: string;
    defaultCategory: string;
    allowVideo?: boolean;
    onSelect: (media: SelectedDriveMediaResult) => void;
    onSelectPair?: (pair: SelectedDrivePairResult) => void;
  } | null>(null);

  // ---------------- TAB-SPECIFIC FORM STATE ----------------
  const [newCategoryName, setNewCategoryName] = useState('');
  const [uploadTargetCategory, setUploadTargetCategory] = useState('Bridal Makeup');
  const [adminGalleryFilter, setAdminGalleryFilter] = useState<string>('All');
  const [galleryPreviewIds, setGalleryPreviewIds] = useState<Record<string, boolean>>({});
  const [driveUrlInput, setDriveUrlInput] = useState('');
  const [driveTitleInput, setDriveTitleInput] = useState('');
  const [driveMediaType, setDriveMediaType] = useState<'image' | 'video'>('image');

  // Dedicated Before & After 2-Slot Pair Uploader state
  const [baBeforeSrc, setBaBeforeSrc] = useState('');
  const [baBeforeDriveId, setBaBeforeDriveId] = useState('');
  const [baAfterSrc, setBaAfterSrc] = useState('');
  const [baAfterDriveId, setBaAfterDriveId] = useState('');
  const [baTitle, setBaTitle] = useState('');
  const [baLookType, setBaLookType] = useState('HD Bridal Transformation');
  const [baBusySlot, setBaBusySlot] = useState<'none' | 'before' | 'after' | 'save'>('none');

  // Certificate upload staging
  const [certName, setCertName] = useState('');
  const [certOrg, setCertOrg] = useState('');
  const [certDate, setCertDate] = useState('');
  const [certDesc, setCertDesc] = useState('');
  const [certUploading, setCertUploading] = useState(false);

  // Appointments filter + create/edit modal
  const [bookingSearch, setBookingSearch] = useState('');
  const [bookingStatusFilter, setBookingStatusFilter] = useState('ALL');
  const [bookingModalMode, setBookingModalMode] = useState<'create' | 'edit'>('edit');
  const [editingBooking, setEditingBooking] = useState<StudioBookingRecord | null>(null);
  const [bookingSaving, setBookingSaving] = useState(false);

  const [onlyUnansweredChats, setOnlyUnansweredChats] = useState(false);

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  // Secrets & Roles inputs (write-only)
  const [mapsKeyInput, setMapsKeyInput] = useState('');
  const [geminiKeyInput, setGeminiKeyInput] = useState('');
  const [webhookInput, setWebhookInput] = useState('');
  const [notifyEmailInput, setNotifyEmailInput] = useState('');
  const [currentOwnerPassInput, setCurrentOwnerPassInput] = useState('');
  const [newOwnerPassInput, setNewOwnerPassInput] = useState('');
  const [confirmNewOwnerPassInput, setConfirmNewOwnerPassInput] = useState('');
  const [managerPassInput, setManagerPassInput] = useState('');
  const [showSecurityCodes, setShowSecurityCodes] = useState(false);
  const [securitySaving, setSecuritySaving] = useState<'idle' | 'owner' | 'manager' | 'revoke'>('idle');

  // Load initial auth status
  useEffect(() => {
    fetchAdminAuthStatus()
      .then((res) => {
        setAuthMode(res.mode);
        setHasManagerRole(res.hasManagerRole);
        setPasscodeUpdatedAt(res.passcodeUpdatedAt || null);
        setIsDefaultPin(Boolean(res.isDefaultPin));
      })
      .catch(() => setAuthMode('cloud-pin'));
  }, []);

  // Refs prevent re-fetch loops when parent props update after gallery/media edits
  const fallbackCmsRef = useRef<StudioCMSData | undefined>(fallbackCms);
  fallbackCmsRef.current = fallbackCms;
  const onMediaChangedRef = useRef<(() => void) | undefined>(onSupabaseMediaChanged);
  onMediaChangedRef.current = onSupabaseMediaChanged;
  const draftRef = useRef<StudioCMSData | null>(draft);
  draftRef.current = draft;
  const dirtyRef = useRef<boolean>(dirty);
  dirtyRef.current = dirty;

  const loadWorkspace = useCallback(async (force = false) => {
    if (!token) return;
    setLoadingWorkspace(true);
    try {
      const [ws, sbRows] = await Promise.all([
        fetchAdminCmsWorkspace(token, fallbackCmsRef.current, { force }),
        fetchSupabaseGalleryMedia({ force }).catch(() => []),
      ]);
      // Avoid overwriting active edits made while background sync was in flight
      if (!force && dirtyRef.current && draftRef.current) {
        if (ws.adminProfile) setAdminProfile(ws.adminProfile);
        setBookings(ws.appointments || []);
        return;
      }
      const baseCms = (ws.draft && ws.draft.content ? ws.draft : fallbackCmsRef.current) || null;
      if (baseCms) {
        const deletedIds = Array.isArray(baseCms.deletedGalleryIds)
          ? baseCms.deletedGalleryIds.filter((v): v is string => typeof v === 'string' && v.length > 0)
          : [];
        const deletedSet = new Set(deletedIds);
        const isDeleted = (item: { id?: string; driveFileId?: string; src?: string }) => {
          if (item.id && deletedSet.has(item.id)) return true;
          if (item.driveFileId && deletedSet.has(item.driveFileId)) return true;
          if (item.src && !item.src.startsWith('data:') && deletedSet.has(item.src)) return true;
          return false;
        };

        // Start with draft gallery minus deleted tombstones
        const baseGallery: OriginalGalleryItem[] = (Array.isArray(baseCms.gallery) ? baseCms.gallery : []).filter(
          (g) => !isDeleted(g)
        );
        const seenIds = new Set(baseGallery.map((g) => g.id));
        const seenDriveIds = new Set(
          baseGallery.map((g) => g.driveFileId).filter(Boolean) as string[]
        );

        // Merge Supabase gallery_media items so EVERY photo shown on /gallery is manageable & deletable here
        const cloudAdditions: OriginalGalleryItem[] = sbRows
          .filter((m) => {
            if (seenDriveIds.has(m.drive_file_id)) return false;
            if (seenIds.has(`sb-${m.id}`)) return false;
            if (isDeleted({ id: `sb-${m.id}`, driveFileId: m.drive_file_id, src: m.preview_url })) {
              return false;
            }
            return true;
          })
          .map((m, idx) => {
            const cleanTitle = getDisplayGalleryTitle(m.title);
            return {
              id: `sb-${m.id}`,
              src: m.preview_url,
              title: cleanTitle,
              caption: '',
              category: m.category || 'Bridal Makeup',
              alt: cleanTitle || m.category || 'Studio Look',
              framing: 'top',
              sortOrder: idx + 1,
              mediaType: m.media_type === 'video' ? 'video' : 'image',
              driveFileId: m.drive_file_id,
            };
          });

        // Also ensure any non-deleted bundled gallery photo from fallbackCms appears if missing
        const fallbackGallery = fallbackCmsRef.current?.gallery || [];
        const missingBundled = fallbackGallery.filter((g) => {
          if (seenIds.has(g.id)) return false;
          if (g.driveFileId && seenDriveIds.has(g.driveFileId)) return false;
          if (isDeleted(g)) return false;
          return true;
        });

        const mergedDraft: StudioCMSData = {
          ...baseCms,
          deletedGalleryIds: deletedIds,
          gallery: [...cloudAdditions, ...baseGallery, ...missingBundled],
        };

        setDraft(mergedDraft);
        draftRef.current = mergedDraft;
        if (mergedDraft.galleryCategories?.length > 0) {
          setUploadTargetCategory((prev) =>
            mergedDraft.galleryCategories.includes(prev) ? prev : mergedDraft.galleryCategories[0]
          );
        }
      }
      setDirty(false);
      if (ws.adminProfile) setAdminProfile(ws.adminProfile);
      setBookings(ws.appointments || []);
      setNotifications(ws.notifications || []);
      setConversations(ws.conversations || []);
      setErrorLogs(ws.errorLogs || []);
    } catch (err) {
      if (fallbackCmsRef.current) {
        setDraft(fallbackCmsRef.current);
        draftRef.current = fallbackCmsRef.current;
      } else {
        setBannerNotice({
          type: 'err',
          text: err instanceof Error ? err.message : 'Unable to load admin workspace.',
        });
      }
    } finally {
      setLoadingWorkspace(false);
    }
  }, [token]);

  useEffect(() => {
    if (token) {
      void loadWorkspace(false);
    }
  }, [token, loadWorkspace]);

  const showSuccess = (text: string) => setBannerNotice({ type: 'ok', text });
  const showError = (text: string) => setBannerNotice({ type: 'err', text });

  const mutateDraft = (updater: (prev: StudioCMSData) => StudioCMSData) => {
    setDraft((prev) => {
      if (!prev) return prev;
      const next = updater(prev);
      draftRef.current = next;
      setDirty(true);
      try {
        localStorage.setItem(CMS_DRAFT_CACHE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota issues
      }
      return next;
    });
  };

  // ---------------- AUTH HANDLERS ----------------
  const handleSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (passcodeInput.trim().length < 6) {
      setAuthError('Passcode must be at least 6 characters.');
      return;
    }
    if (passcodeInput !== confirmPasscodeInput) {
      setAuthError('Passcodes do not match.');
      return;
    }
    setAuthSubmitting(true);
    try {
      const res = await setupAdminPasscode(passcodeInput.trim());
      setAuthMode('claimed');
      setPasscodeInput('');
      setConfirmPasscodeInput('');
      onAuthenticated(res.token, res.role);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Setup failed');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const verifyPinCode = async (rawPin: string) => {
    const clean = rawPin.replace(/\D/g, '');
    setAuthError('');
    if (clean.length !== 6) {
      setAuthError('Please enter your complete 6-digit PIN.');
      return;
    }
    setAuthSubmitting(true);
    try {
      const res = await loginAdmin(clean);
      setPinDigits(['', '', '', '', '', '']);
      setPasscodeInput('');
      setIsDefaultPin(Boolean(res.isDefaultPin));
      setPasscodeUpdatedAt(res.passcodeUpdatedAt || null);
      onAuthenticated(res.token, res.role);
      if (res.isDefaultPin) {
        // First login with default PIN: immediately prompt owner to set their own private 6-digit PIN
        setPinModalMode('create');
        setPinModalVerifiedByGoogle(true);
        setModalCurrentPin('');
        setModalNewPin('');
        setModalConfirmPin('');
        setModalPinError('');
        setShowPinModal(true);
      }
    } catch (err) {
      setPinDigits(['', '', '', '', '', '']);
      setAuthError(err instanceof Error ? err.message : 'Incorrect 6-digit PIN.');
      setTimeout(() => pinInputRefs.current[0]?.focus(), 40);
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handlePinDigitChange = (index: number, rawValue: string) => {
    const digitsOnly = rawValue.replace(/\D/g, '');
    if (!digitsOnly) {
      const next = [...pinDigits];
      next[index] = '';
      setPinDigits(next);
      return;
    }
    const next = [...pinDigits];
    if (digitsOnly.length > 1) {
      for (let i = 0; i < 6 && index + i < 6; i++) {
        next[index + i] = digitsOnly[i] || '';
      }
      setPinDigits(next);
      const focusIdx = Math.min(5, index + digitsOnly.length - 1);
      pinInputRefs.current[focusIdx]?.focus();
      const joined = next.join('');
      if (joined.length === 6) {
        verifyPinCode(joined);
      }
      return;
    }
    next[index] = digitsOnly.slice(-1);
    setPinDigits(next);
    if (index < 5) {
      pinInputRefs.current[index + 1]?.focus();
    }
    const joined = next.join('');
    if (joined.length === 6) {
      verifyPinCode(joined);
    }
  };

  const handlePinKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !pinDigits[index] && index > 0) {
      pinInputRefs.current[index - 1]?.focus();
    }
    if (e.key === 'ArrowLeft' && index > 0) {
      pinInputRefs.current[index - 1]?.focus();
    }
    if (e.key === 'ArrowRight' && index < 5) {
      pinInputRefs.current[index + 1]?.focus();
    }
  };

  const handleGoogleUnlock = async (openResetPinModal: boolean) => {
    setAuthSubmitting(true);
    setAuthError('');
    try {
      await signInWithGoogleDrive(true);
      onAuthenticated('CLOUD_STATIC_GDRIVE', 'Owner');
      if (openResetPinModal || isDefaultPin) {
        setPinModalMode(isDefaultPin ? 'create' : 'change');
        setPinModalVerifiedByGoogle(true);
        setModalCurrentPin('');
        setModalNewPin('');
        setModalConfirmPin('');
        setModalPinError('');
        setShowPinModal(true);
      }
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Google OAuth sign-in failed.'
      );
    } finally {
      setAuthSubmitting(false);
    }
  };

  const openChangePinModal = (verifiedByGoogle = false, mode: 'create' | 'change' = 'change') => {
    setPinModalMode(mode);
    setPinModalVerifiedByGoogle(
      mode === 'create' ||
        verifiedByGoogle ||
        token === 'CLOUD_STATIC_GDRIVE' ||
        Boolean(getStoredDriveToken())
    );
    setModalCurrentPin('');
    setModalNewPin('');
    setModalConfirmPin('');
    setModalPinError('');
    setShowPinModal(true);
  };

  const handleSaveNewPinModal = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalPinError('');
    const cleanNew = modalNewPin.replace(/\D/g, '');
    const cleanConfirm = modalConfirmPin.replace(/\D/g, '');
    if (cleanNew.length !== 6) {
      setModalPinError('New PIN must be exactly 6 digits (0-9).');
      return;
    }
    if (cleanNew !== cleanConfirm) {
      setModalPinError('New 6-digit PIN and Confirm PIN do not match.');
      return;
    }
    if (!pinModalVerifiedByGoogle && modalCurrentPin.replace(/\D/g, '').length !== 6) {
      setModalPinError('Enter your current 6-digit PIN or verify with Google.');
      return;
    }

    setModalPinSaving(true);
    try {
      const res = await changeAdminPin({
        currentPin: modalCurrentPin.replace(/\D/g, ''),
        newPin: cleanNew,
        verifiedByGoogle: pinModalVerifiedByGoogle,
      });
      setPasscodeUpdatedAt(res.passcodeUpdatedAt);
      setIsDefaultPin(false);
      setDismissDefaultPinNotice(true);
      setShowPinModal(false);
      setModalCurrentPin('');
      setModalNewPin('');
      setModalConfirmPin('');
      showSuccess(
        res.syncedToCloud
          ? '6-Digit Admin PIN updated & synced across all devices via Supabase!'
          : '6-Digit Admin PIN updated locally (cloud sync will update when online).'
      );
    } catch (err) {
      setModalPinError(
        err instanceof Error ? err.message : 'Unable to update 6-digit PIN.'
      );
    } finally {
      setModalPinSaving(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    await verifyPinCode(pinDigits.join(''));
  };

  // ---------------- DRAFT / PUBLISH (Supabase + localStorage, zero 405 errors) ----------------
  const handleSaveDraft = async () => {
    if (!token || !draft) return;
    setSavingAction('draft');
    try {
      const res = await saveAdminDraft(token, draft);
      setDraft(res.draft);
      setDirty(false);
      if (res.syncedToCloud) {
        const skippedNote =
          res.skippedBase64Count && res.skippedBase64Count > 0
            ? ` (${res.skippedBase64Count} local base64 image(s) kept locally only — use Google Drive for cross-device sync.)`
            : '';
        showSuccess(
          `Draft saved safely to Supabase cloud!${skippedNote} Tap "Publish & Update Website" to push changes live.`
        );
      } else {
        showError(
          `Draft saved locally, but Supabase sync failed: ${res.syncError || 'Unknown error'}`
        );
      }
    } catch (err) {
      showError(err instanceof Error ? err.message : 'Failed to save draft.');
    } finally {
      setSavingAction('idle');
    }
  };

  const handlePublish = async () => {
    if (!token || !draft) return;
    setSavingAction('publish');
    try {
      const res = await publishAdminCms(token, draft);
      setDraft(res.draft);
      setDirty(false);
      onLiveCmsPublished();
      if (res.syncedToCloud) {
        const skippedNote =
          res.skippedBase64Count && res.skippedBase64Count > 0
            ? ` (${res.skippedBase64Count} local base64 image(s) kept in this browser only — use Google Drive for fast cross-device photos.)`
            : '';
        showSuccess(
          `Published! All updates are now live across all devices via Supabase.${skippedNote}`
        );
      } else {
        showError(
          `Published locally, but Supabase cloud sync failed: ${res.syncError || 'Unknown error'}${
            res.syncStatus ? ` (HTTP ${res.syncStatus})` : ''
          }`
        );
      }
    } catch (err) {
      showError(err instanceof Error ? err.message : 'Failed to publish updates.');
    } finally {
      setSavingAction('idle');
    }
  };

  // ---------------- UPLOAD HANDLERS ----------------
  const handleSingleAssetUpload = async (
    file: File,
    folder: 'gallery' | 'services' | 'banner',
    onUrlReady: (url: string) => void
  ) => {
    if (!token) return;
    setSavingAction('upload');
    try {
      if (token === 'CLOUD_STATIC_GDRIVE') {
        if (file.size > 2.5 * 1024 * 1024) {
          showError('For files over 2.5 MB on static hosting, please pick or upload via Google Drive.');
          return;
        }
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ''));
          reader.onerror = () => reject(new Error('Failed reading image file.'));
          reader.readAsDataURL(file);
        });
        onUrlReady(dataUrl);
        showSuccess(`Selected ${file.name}. Save & Publish to update live site.`);
        return;
      }
      const uploaded = await uploadStudioFile(token, file, folder);
      onUrlReady(uploaded.url);
      showSuccess(`Uploaded ${uploaded.fileName}. Save Draft or Publish to update live site.`);
    } catch (err) {
      showError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setSavingAction('idle');
    }
  };

  // 100% Local Phone / Camera Upload — NEVER opens Google Drive modal or requires Drive OAuth
  const handleMultiGalleryUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setSavingAction('upload');
    const addedItems: OriginalGalleryItem[] = [];
    const chosenCategory = uploadTargetCategory || 'Bridal Makeup';
    try {
      const baseSort = draft?.gallery.length || 0;
      for (let i = 0; i < files.length; i++) {
        const f = files[i];
        if (!f.type.startsWith('image/')) continue;
        const compressedDataUrl = await compressImageFileToDataUrl(f, 1280, 0.8);
        const localId = `local-${Date.now()}-${i}`;
        const cleanTitle = getDisplayGalleryTitle(
          f.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim()
        );

        // Do NOT store heavy base64 blobs in Supabase gallery_media (keeps DB fast).
        // Local Phone/Camera images stay cached on this browser; use Google Drive for fast cloud sync.
        addedItems.push({
          id: localId,
          src: compressedDataUrl,
          title: cleanTitle,
          caption: '',
          category: chosenCategory,
          alt: cleanTitle || chosenCategory,
          framing: 'top',
          sortOrder: baseSort + i + 1,
          mediaType: 'image',
          driveFileId: localId,
        });
      }

      if (addedItems.length === 0) {
        showError('Please choose image files (JPG, PNG, or WebP) from your phone or camera.');
        return;
      }

      mutateDraft((prev) => ({
        ...prev,
        gallery: [...addedItems, ...prev.gallery],
      }));
      onSupabaseMediaChanged?.();
      showSuccess(
        `Added directly from Phone/Camera to Gallery! (${addedItems.length} photo(s) in "${chosenCategory}" — stored locally to keep Supabase fast; use Google Drive for cross-device photos.)`
      );
    } catch (err) {
      showError(
        err instanceof Error
          ? err.message
          : 'Unable to process selected phone/camera image(s).'
      );
    } finally {
      setSavingAction('idle');
    }
  };

  const handleBeforeAfterLocalSlot = async (slot: 'before' | 'after', file: File | null) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showError('Please choose an image file (JPG, PNG, or WebP) for the Before & After slot.');
      return;
    }
    setBaBusySlot(slot);
    try {
      const compressed = await compressImageFileToDataUrl(file, 1280, 0.82);
      if (slot === 'before') {
        setBaBeforeSrc(compressed);
        setBaBeforeDriveId(`local-ba-before-${Date.now()}`);
      } else {
        setBaAfterSrc(compressed);
        setBaAfterDriveId(`local-ba-after-${Date.now()}`);
      }
      showSuccess(
        `${slot === 'before' ? 'BEFORE' : 'AFTER'} photo loaded from Phone/Camera! Click "Save Before & After Pair" when both are ready.`
      );
    } catch (err) {
      showError(err instanceof Error ? err.message : 'Unable to compress selected photo.');
    } finally {
      setBaBusySlot('none');
    }
  };

  const addTransformationPairRecord = async (input: {
    beforeSrc: string;
    afterSrc: string;
    afterDriveId?: string;
    title: string;
    lookType?: string;
  }) => {
    const cleanTitle = input.title.trim() || 'HD Bridal Transformation';
    const cleanLook = input.lookType?.trim() || 'Bridal & Party Transformation';
    const pairId = `pair-custom-${Date.now()}`;
    const newPair: TransformationPair = {
      id: pairId,
      title: cleanTitle,
      lookType: cleanLook,
      description: 'Real client transformation created at Deepika Sharma Makeup Studio & Academy.',
      beforeSrc: input.beforeSrc,
      beforeAlt: `${cleanTitle} - Before makeup`,
      afterSrc: input.afterSrc,
      afterAlt: `${cleanTitle} - After studio glam`,
    };

    const galId = input.afterDriveId || `ba-${Date.now()}`;
    if (!isDataUrl(input.afterSrc)) {
      try {
        await saveSupabaseGalleryMedia({
          drive_file_id: galId,
          preview_url: input.afterSrc,
          category: 'Before & After',
          title: cleanTitle,
          media_type: 'image',
          folder_name: 'Before & After',
        });
      } catch (err) {
        console.error('[Before & After Supabase sync skipped]', err);
      }
    }

    mutateDraft((p) => ({
      ...p,
      transformations: [newPair, ...p.transformations],
      gallery: [
        {
          id: `ba-gal-${Date.now()}`,
          src: input.afterSrc,
          title: cleanTitle,
          caption: '',
          category: 'Before & After',
          alt: `${cleanTitle} - After studio glam`,
          framing: 'top',
          sortOrder: 1,
          mediaType: 'image',
          driveFileId: input.afterDriveId,
        },
        ...p.gallery,
      ],
    }));
    onSupabaseMediaChanged?.();
  };

  const handleSaveBeforeAfterPair = async () => {
    if (!baBeforeSrc || !baAfterSrc) {
      showError('Please add both a BEFORE photo and an AFTER photo before saving the pair.');
      return;
    }
    setBaBusySlot('save');
    try {
      await addTransformationPairRecord({
        beforeSrc: baBeforeSrc,
        afterSrc: baAfterSrc,
        afterDriveId: baAfterDriveId || undefined,
        title: baTitle,
        lookType: baLookType,
      });
      setBaBeforeSrc('');
      setBaBeforeDriveId('');
      setBaAfterSrc('');
      setBaAfterDriveId('');
      setBaTitle('');
      showSuccess(
        'Before & After pair saved! Tap "Publish & Update Website" to show it live on Home & Portfolio.'
      );
    } catch (err) {
      showError(err instanceof Error ? err.message : 'Unable to save Before & After pair.');
    } finally {
      setBaBusySlot('none');
    }
  };

  const handleCertificateUpload = async (files: FileList | null) => {
    if (!token || !files || files.length === 0) return;
    const file = files[0];
    setCertUploading(true);
    try {
      const uploaded = await uploadStudioFile(token, file, 'certificates');
      const item: StudioCertificate = {
        id: `cert-${Date.now()}`,
        name: certName.trim() || file.name.replace(/\.[^.]+$/, ''),
        issuingOrganization: certOrg.trim() || 'Certified Beauty Academy',
        issueDate: certDate.trim(),
        description: certDesc.trim(),
        fileUrl: uploaded.url,
        fileType: uploaded.fileType,
        fileName: uploaded.fileName,
        createdAt: new Date().toISOString(),
      };
      mutateDraft((prev) => ({
        ...prev,
        certificates: [item, ...prev.certificates],
      }));
      setCertName('');
      setCertOrg('');
      setCertDate('');
      setCertDesc('');
      showSuccess(`Certificate "${item.name}" uploaded. Click Publish to show on Certificates page.`);
    } catch (err) {
      showError(err instanceof Error ? err.message : 'Certificate upload failed.');
    } finally {
      setCertUploading(false);
    }
  };

  // ---------------- APPOINTMENT HANDLERS ----------------
  const openNewAppointmentEntry = () => {
    setBookingModalMode('create');
    setEditingBooking({
      id: '',
      client: '',
      mobile: '',
      eventDate: new Date().toISOString().slice(0, 10),
      package: draft?.services[0]?.title || 'Bridal Makeup',
      workflowStatus: 'Confirmed',
      eventLocation: 'Studio (Barabanki)',
      notes: '',
      source: 'admin',
    });
  };

  const handleSaveBookingEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !editingBooking) return;
    setBookingSaving(true);
    try {
      if (bookingModalMode === 'create') {
        const res = await createAdminStudioBooking(token, editingBooking);
        setBookings((prev) => [res.booking, ...prev.filter((b) => b.id !== res.booking.id)]);
        setEditingBooking(null);
        showSuccess(`Appointment ${res.booking.id} saved.`);
      } else {
        const res = await updateAdminStudioBooking(token, editingBooking.id, editingBooking);
        setBookings((prev) => prev.map((b) => (b.id === res.booking.id ? res.booking : b)));
        setEditingBooking(null);
        showSuccess(`Appointment ${res.booking.id} updated.`);
      }
    } catch (err) {
      showError(err instanceof Error ? err.message : 'Failed saving appointment.');
    } finally {
      setBookingSaving(false);
    }
  };

  const handleQuickWorkflowChange = async (id: string, workflowStatus: BookingWorkflowStatus) => {
    if (!token) return;
    try {
      const res = await updateAdminStudioBooking(token, id, { workflowStatus });
      setBookings((prev) => prev.map((b) => (b.id === res.booking.id ? res.booking : b)));
      showSuccess(`Status for ${id} updated to "${workflowStatus}".`);
    } catch (err) {
      showError(err instanceof Error ? err.message : 'Status update failed.');
    }
  };

  const handleAddDriveMediaReference = async () => {
    const raw = driveUrlInput.trim();
    if (!raw) {
      showError('Please paste a Google Drive share link or File ID.');
      return;
    }
    const fileId = extractDriveFileId(raw);
    if (!fileId) {
      showError('Could not extract a valid Google Drive File ID from that link.');
      return;
    }

    const resolvedSrc = buildDrivePreviewUrl(fileId, driveMediaType);
    const cleanTitle = getDisplayGalleryTitle(driveTitleInput.trim());
    const chosenCategory = uploadTargetCategory || 'Bridal Makeup';

    try {
      await saveSupabaseGalleryMedia({
        drive_file_id: fileId,
        preview_url: resolvedSrc,
        category: chosenCategory,
        title: cleanTitle,
        media_type: driveMediaType,
        folder_name: 'Manual Link',
      });
      onSupabaseMediaChanged?.();
    } catch {
      // Also saved into CMS draft below
    }

    mutateDraft((prev) => ({
      ...prev,
      gallery: [
        {
          id: `drv-${Date.now()}`,
          src: resolvedSrc,
          title: cleanTitle,
          caption: '',
          category: chosenCategory,
          alt: cleanTitle || chosenCategory,
          framing: 'top',
          sortOrder: 1,
          mediaType: driveMediaType,
          driveFileId: fileId,
        },
        ...prev.gallery,
      ],
    }));

    setDriveUrlInput('');
    setDriveTitleInput('');
    showSuccess(
      `Google Drive ${driveMediaType} saved to Supabase gallery_media & CMS draft.`
    );
  };

  // ---------------- DERIVED METRICS ----------------
  const unreadNotifications = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );
  const unansweredConversations = useMemo(
    () => conversations.filter((c) => c.unanswered).length,
    [conversations]
  );
  const pendingAppointmentsCount = useMemo(
    () =>
      bookings.filter(
        (b) => b.workflowStatus === 'New Booking' || b.workflowStatus === 'Pending Confirmation'
      ).length,
    [bookings]
  );

  const filteredBookings = useMemo(() => {
    const q = bookingSearch.trim().toLowerCase();
    return bookings.filter((b) => {
      const matchesQuery =
        !q ||
        b.id.toLowerCase().includes(q) ||
        b.client.toLowerCase().includes(q) ||
        b.mobile.toLowerCase().includes(q) ||
        b.package.toLowerCase().includes(q);
      const matchesStatus =
        bookingStatusFilter === 'ALL' || b.workflowStatus === bookingStatusFilter;
      return matchesQuery && matchesStatus;
    });
  }, [bookings, bookingSearch, bookingStatusFilter]);

  // ---------------- RENDER AUTH GATE IF NOT AUTHENTICATED ----------------
  if (!token) {
    return (
      <section className="min-h-[75vh] bg-[#0A0A0A] py-16 px-4 flex items-center justify-center">
        <div className="w-full max-w-md rounded-3xl border border-[#D4AF37]/35 bg-[#141210] p-8 shadow-xl">
          <div className="flex items-center gap-3 mb-6">
            <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#D4AF37]/15 text-[#E6C86E]">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-semibold text-[#FAF7F2]">
                {authMode === 'unclaimed' ? 'First-Run Studio Setup' : 'Studio Admin Portal'}
              </h1>
              <p className="text-xs text-[#FAF7F2]/65">
                Protected Website CMS &amp; Appointments
              </p>
            </div>
          </div>

          {authMode === 'loading' ? (
            <p className="text-sm text-[#FAF7F2]/70">
              Checking studio admin security status...
            </p>
          ) : authMode === 'cloud-pin' || authMode === 'cloud-static' ? (
            <div className="space-y-5">
              {/* Prominent 6-Digit PIN Unlock */}
              <form onSubmit={handleLogin} className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="pin-box-0"
                    className="text-xs font-semibold uppercase tracking-wider text-[#E6C86E]"
                  >
                    Enter 6-Digit Admin PIN
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowAuthPasscode((v) => !v)}
                    className="inline-flex items-center gap-1 text-[11px] text-[#FAF7F2]/65 hover:text-[#E6C86E] cursor-pointer"
                  >
                    {showAuthPasscode ? (
                      <>
                        <EyeOff className="h-3.5 w-3.5" />
                        <span>Hide</span>
                      </>
                    ) : (
                      <>
                        <Eye className="h-3.5 w-3.5" />
                        <span>Show</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="grid grid-cols-6 gap-2 sm:gap-2.5">
                  {pinDigits.map((digit, idx) => (
                    <input
                      key={idx}
                      id={`pin-box-${idx}`}
                      ref={(el) => {
                        pinInputRefs.current[idx] = el;
                      }}
                      type={showAuthPasscode ? 'text' : 'password'}
                      inputMode="numeric"
                      pattern="[0-9]*"
                      autoComplete={idx === 0 ? 'one-time-code' : 'off'}
                      maxLength={6}
                      value={digit}
                      disabled={authSubmitting}
                      onChange={(e) => handlePinDigitChange(idx, e.target.value)}
                      onKeyDown={(e) => handlePinKeyDown(idx, e)}
                      aria-label={`PIN digit ${idx + 1}`}
                      className="h-12 sm:h-14 w-full rounded-xl border border-[#D4AF37]/40 bg-[#0A0A0A] text-center text-lg sm:text-xl font-bold text-[#FAF7F2] tabular-nums focus:border-[#E6C86E] focus:ring-2 focus:ring-[#D4AF37]/40 focus:outline-none disabled:opacity-50"
                    />
                  ))}
                </div>

                <p className="text-[11px] leading-relaxed text-[#FAF7F2]/60">
                  Stay logged in permanently until you tap <span className="font-semibold text-[#FAF7F2]/85">Sign Out</span>.
                </p>

                {authError && (
                  <p role="alert" className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-300">
                    {authError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={authSubmitting || pinDigits.join('').length !== 6}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-full py-3 text-xs font-semibold uppercase tracking-wider btn-champagne cursor-pointer disabled:opacity-50"
                >
                  <Lock className="h-4 w-4" />
                  <span>{authSubmitting ? 'Verifying PIN...' : 'Unlock Studio Admin'}</span>
                </button>

                <div className="text-center">
                  <button
                    type="button"
                    disabled={authSubmitting}
                    onClick={() => handleGoogleUnlock(true)}
                    className="text-xs font-medium text-[#E6C86E] hover:underline cursor-pointer disabled:opacity-50"
                  >
                    Forgot PIN? Unlock with Google ({STUDIO_CONFIG.ADMIN_GDRIVE_EMAIL})
                  </button>
                </div>
              </form>

              <div className="relative flex items-center py-1">
                <div className="flex-grow border-t border-[#D4AF37]/20" />
                <span className="mx-3 shrink-0 text-[10px] font-semibold uppercase tracking-widest text-[#FAF7F2]/45">
                  OR GOOGLE DRIVE LOGIN
                </span>
                <div className="flex-grow border-t border-[#D4AF37]/20" />
              </div>

              <button
                type="button"
                disabled={authSubmitting}
                onClick={() => handleGoogleUnlock(false)}
                className="w-full inline-flex items-center justify-center gap-2 rounded-full border border-[#D4AF37]/45 bg-[#1C1916] py-3 px-4 text-xs font-semibold tracking-wide text-[#E6C86E] hover:border-[#E6C86E] hover:bg-[#24201B] cursor-pointer disabled:opacity-60"
              >
                <Cloud className="h-4 w-4 shrink-0" />
                <span className="truncate">
                  {authSubmitting ? 'Verifying Account...' : `Sign in as ${STUDIO_CONFIG.ADMIN_GDRIVE_EMAIL}`}
                </span>
              </button>
              <p className="text-center text-[11px] text-[#FAF7F2]/50">
                Use Google sign-in whenever uploading photos/videos directly to Studio Google Drive.
              </p>
            </div>
          ) : authMode === 'unclaimed' ? (
            <form onSubmit={handleSetup} className="space-y-4">
              <p className="text-sm leading-relaxed text-[#FAF7F2]/75">
                Set your private Admin Login Code (minimum 6 characters). Once saved, nobody else
                can access the Admin Portal without this code. You can change it anytime from
                Settings.
              </p>
              <div>
                <label
                  htmlFor="setup-passcode"
                  className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#FAF7F2]/75"
                >
                  Create Admin Login Code
                </label>
                <div className="relative">
                  <input
                    id="setup-passcode"
                    type={showAuthPasscode ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={passcodeInput}
                    onChange={(e) => setPasscodeInput(e.target.value)}
                    placeholder="Enter your new login code"
                    className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] pl-3.5 pr-10 py-2.5 text-sm focus:border-[#D4AF37] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowAuthPasscode((v) => !v)}
                    aria-label={showAuthPasscode ? 'Hide login code' : 'Show login code'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#FAF7F2]/55 hover:text-[#E6C86E] cursor-pointer"
                  >
                    {showAuthPasscode ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              <div>
                <label
                  htmlFor="setup-confirm"
                  className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#FAF7F2]/75"
                >
                  Confirm Login Code
                </label>
                <input
                  id="setup-confirm"
                  type={showAuthPasscode ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={confirmPasscodeInput}
                  onChange={(e) => setConfirmPasscodeInput(e.target.value)}
                  placeholder="Re-enter login code"
                  className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3.5 py-2.5 text-sm focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
              {authError && (
                <p role="alert" className="text-xs font-medium text-rose-400">
                  {authError}
                </p>
              )}
              <button
                type="submit"
                disabled={authSubmitting}
                className="w-full rounded-full py-3 text-xs font-semibold uppercase tracking-wider btn-champagne cursor-pointer disabled:opacity-60"
              >
                {authSubmitting ? 'Securing Studio...' : 'Set Login Code & Enter'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleLogin} className="space-y-4">
              <p className="text-sm text-[#FAF7F2]/75">
                Enter your private Owner or Manager login code. Protected with automatic lockout
                after 5 wrong attempts.
              </p>
              <div>
                <label
                  htmlFor="login-passcode"
                  className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#FAF7F2]/75"
                >
                  Admin Login Code
                </label>
                <div className="relative">
                  <input
                    id="login-passcode"
                    type={showAuthPasscode ? 'text' : 'password'}
                    required
                    value={passcodeInput}
                    onChange={(e) => setPasscodeInput(e.target.value)}
                    placeholder="Enter studio login code"
                    className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] pl-3.5 pr-10 py-2.5 text-sm focus:border-[#D4AF37] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowAuthPasscode((v) => !v)}
                    aria-label={showAuthPasscode ? 'Hide login code' : 'Show login code'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#FAF7F2]/55 hover:text-[#E6C86E] cursor-pointer"
                  >
                    {showAuthPasscode ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              {authError && (
                <p role="alert" className="text-xs font-medium text-rose-400">
                  {authError}
                </p>
              )}
              <button
                type="submit"
                disabled={authSubmitting}
                className="w-full rounded-full py-3 text-xs font-semibold uppercase tracking-wider btn-champagne cursor-pointer disabled:opacity-60"
              >
                {authSubmitting ? 'Verifying...' : 'Sign In to Admin Dashboard'}
              </button>
            </form>
          )}

          <div className="mt-6 border-t border-[#D4AF37]/20 pt-4 flex items-center justify-end text-xs">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="text-[#FAF7F2]/65 hover:text-[#FAF7F2] cursor-pointer"
            >
              Back to Website
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="min-h-screen bg-[#0A0A0A] text-[#FAF7F2]">
      {/* Sticky Top Control Bar */}
      <div className="sticky top-[72px] z-30 border-b border-[#D4AF37]/25 bg-[#121110]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/40 bg-[#D4AF37]/12 px-3 py-1.5 text-xs font-semibold text-[#E6C86E]">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>{role || 'Owner'} Role</span>
            </span>
            <span
              className={`text-xs font-medium ${
                dirty ? 'text-amber-400 ' : 'text-emerald-400 '
              }`}
            >
              {dirty ? 'Unsaved Draft Changes' : 'Draft Synced'}
            </span>
          </div>

          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <button
              type="button"
              onClick={() => void loadWorkspace(true)}
              disabled={loadingWorkspace}
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-[#D4AF37]/30 px-3 py-2 text-xs font-medium hover:border-[#D4AF37] cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingWorkspace ? 'animate-spin' : ''}`} />
              <span>{loadingWorkspace ? 'Syncing...' : 'Refresh'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onTogglePreviewDraft();
                onNavigate('/');
              }}
              className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium cursor-pointer ${
                previewDraft
                  ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#E6C86E] '
                  : 'border-[#D4AF37]/30 hover:border-[#D4AF37]'
              }`}
            >
              <Eye className="h-3.5 w-3.5" />
              <span>{previewDraft ? 'Previewing Draft' : 'Preview Draft'}</span>
            </button>

            <button
              type="button"
              onClick={handleSaveDraft}
              disabled={savingAction !== 'idle' || !draft}
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-[#D4AF37]/45 px-3.5 py-2 text-xs font-semibold hover:bg-[#D4AF37]/10 cursor-pointer disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{savingAction === 'draft' ? 'Saving...' : 'Save Draft'}</span>
            </button>

            <button
              type="button"
              onClick={handlePublish}
              disabled={savingAction !== 'idle' || !draft}
              className="inline-flex min-h-[44px] w-full sm:w-auto items-center justify-center gap-1.5 rounded-xl px-5 py-2.5 text-xs sm:text-sm font-bold btn-champagne cursor-pointer disabled:opacity-50 shadow-md"
            >
              <Check className="h-4 w-4 shrink-0" />
              <span>{savingAction === 'publish' ? 'Publishing...' : 'Publish & Update Website'}</span>
            </button>

            <button
              type="button"
              onClick={() => openChangePinModal(false)}
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-[#D4AF37]/40 bg-[#D4AF37]/10 px-3 py-2 text-xs font-semibold text-[#E6C86E] hover:border-[#E6C86E] hover:bg-[#D4AF37]/20 cursor-pointer"
            >
              <KeyRound className="h-3.5 w-3.5" />
              <span>Change 6-Digit PIN</span>
            </button>

            <button
              type="button"
              onClick={onLogout}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-rose-500/35 px-3 py-2 text-xs font-medium text-rose-400 hover:bg-rose-500/10 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </div>

      {isDefaultPin && !dismissDefaultPinNotice && (
        <div className="mx-auto max-w-[1440px] px-4 pt-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-400/40 bg-amber-500/10 px-4 py-3 text-xs text-amber-100">
            <span>
              You are currently using the default 6-digit PIN. For better privacy, set your own custom PIN now.
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => openChangePinModal(true, 'create')}
                className="rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-semibold text-[#141210] hover:bg-amber-300 cursor-pointer"
              >
                Create Custom PIN
              </button>
              <button
                type="button"
                onClick={() => setDismissDefaultPinNotice(true)}
                aria-label="Dismiss PIN reminder"
                className="text-amber-200/75 hover:text-amber-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {bannerNotice && (
        <div className="mx-auto max-w-[1440px] px-4 pt-4 sm:px-6">
          <div
            role="status"
            className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs sm:text-sm ${
              bannerNotice.type === 'ok'
                ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300 '
                : 'border-rose-500/35 bg-rose-500/10 text-rose-300 '
            }`}
          >
            <span>{bannerNotice.text}</span>
            <button
              type="button"
              onClick={() => setBannerNotice(null)}
              className="cursor-pointer opacity-75 hover:opacity-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Main Layout: 15-Tab Sidebar + Content Workspace */}
      <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-12">
        {/* Sidebar */}
        <aside className="lg:col-span-3 xl:col-span-2">
          <nav
            aria-label="Admin sections"
            className="flex gap-1.5 overflow-x-auto pb-2 lg:flex-col lg:overflow-visible rounded-2xl border border-[#D4AF37]/25 bg-[#141210] p-2.5"
          >
            {ADMIN_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#D4AF37]/18 font-semibold text-[#E6C86E] '
                      : 'text-[#FAF7F2]/75 hover:bg-[#1B1916]  '
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{tab.label}</span>
                  </span>
                  {tab.id === 'overview' && unreadNotifications > 0 && (
                    <span className="rounded bg-[#D4AF37] px-1.5 py-0.5 text-[10px] font-bold text-[#141210] tabular-nums">
                      {unreadNotifications}
                    </span>
                  )}
                  {tab.id === 'conversations' && unansweredConversations > 0 && (
                    <span className="rounded bg-amber-500 px-1.5 py-0.5 text-[10px] font-bold text-[#141210] tabular-nums">
                      {unansweredConversations}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Active Tab Workspace */}
        <div className="lg:col-span-9 xl:col-span-10 space-y-6">
          {!draft ? (
            <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#141210] p-8 text-center">
              <p className="text-sm text-[#FAF7F2]/70">
                Loading studio workspace and database status...
              </p>
            </div>
          ) : (
            <>
              {/* TAB 1: DASHBOARD OVERVIEW */}
              {activeTab === 'overview' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#141210] p-5">
                      <p className="text-xs uppercase tracking-wider text-[#FAF7F2]/60">
                        Appointment Requests
                      </p>
                      <p className="mt-2 font-display text-3xl font-semibold tabular-nums">
                        {bookings.length}
                      </p>
                    </div>
                    <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#141210] p-5">
                      <p className="text-xs uppercase tracking-wider text-[#FAF7F2]/60">
                        Pending Confirmations
                      </p>
                      <p className="mt-2 font-display text-3xl font-semibold text-[#E6C86E] tabular-nums">
                        {pendingAppointmentsCount}
                      </p>
                    </div>
                    <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#141210] p-5">
                      <p className="text-xs uppercase tracking-wider text-[#FAF7F2]/60">
                        Gallery &amp; Certificates
                      </p>
                      <p className="mt-2 font-display text-3xl font-semibold tabular-nums">
                        {draft.gallery.length} / {draft.certificates.length}
                      </p>
                    </div>
                    <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#141210] p-5">
                      <p className="text-xs uppercase tracking-wider text-[#FAF7F2]/60">
                        Unanswered Chat Queries
                      </p>
                      <p className="mt-2 font-display text-3xl font-semibold tabular-nums">
                        {unansweredConversations}
                      </p>
                    </div>
                  </div>

                  {/* Quick Management Shortcuts */}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                    <button
                      type="button"
                      onClick={() => setActiveTab('certificates')}
                      className="flex items-center gap-3 rounded-2xl border border-[#D4AF37]/30 bg-[#141210] p-4 text-left transition hover:border-[#D4AF37] cursor-pointer"
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#D4AF37]/15 text-[#E6C86E]">
                        <Award className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-[#FAF7F2]">Certificate Generator</p>
                        <p className="text-[11px] text-[#FAF7F2]/60">Issue exact format + QR code</p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveTab('our-team')}
                      className="flex items-center gap-3 rounded-2xl border border-[#D4AF37]/30 bg-[#141210] p-4 text-left transition hover:border-[#D4AF37] cursor-pointer"
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#D4AF37]/15 text-[#E6C86E]">
                        <Users className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-[#FAF7F2]">Manage Our Team</p>
                        <p className="text-[11px] text-[#FAF7F2]/60">Add / Remove profiles &amp; photos</p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveTab('academy')}
                      className="flex items-center gap-3 rounded-2xl border border-[#D4AF37]/30 bg-[#141210] p-4 text-left transition hover:border-[#D4AF37] cursor-pointer"
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#D4AF37]/15 text-[#E6C86E]">
                        <GraduationCap className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-[#FAF7F2]">Academy Courses</p>
                        <p className="text-[11px] text-[#FAF7F2]/60">Syllabus, fees &amp; hours</p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveTab('gallery')}
                      className="flex items-center gap-3 rounded-2xl border border-[#D4AF37]/30 bg-[#141210] p-4 text-left transition hover:border-[#D4AF37] cursor-pointer"
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#D4AF37]/15 text-[#E6C86E]">
                        <ImageIcon className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-[#FAF7F2]">Image Gallery</p>
                        <p className="text-[11px] text-[#FAF7F2]/60">Upload or pick from Drive</p>
                      </div>
                    </button>

                    {role === 'Owner' && (
                      <button
                        type="button"
                        onClick={() => setActiveTab('settings')}
                        className="flex items-center gap-3 rounded-2xl border border-[#D4AF37]/30 bg-[#141210] p-4 text-left transition hover:border-[#D4AF37] cursor-pointer"
                      >
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#D4AF37]/15 text-[#E6C86E]">
                          <Lock className="h-5 w-5" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-[#FAF7F2]">Login Code &amp; Security</p>
                          <p className="text-[11px] text-[#FAF7F2]/60">Change admin access code</p>
                        </div>
                      </button>
                    )}
                  </div>

                  {/* AI Provider Readiness Notice */}
                  {!draft.chatbot.aiProviderConfigured && (
                    <div className="flex flex-col gap-3 rounded-2xl border border-amber-500/45 bg-amber-500/10 p-5 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex items-start gap-3">
                        <AlertTriangle className="h-5 w-5 shrink-0 text-amber-400 mt-0.5" />
                        <div>
                          <p className="text-sm font-semibold text-amber-200">
                            AI Chatbot Setup Required: Provider API Key Missing
                          </p>
                          <p className="mt-1 text-xs leading-relaxed text-amber-300/85">
                            Configure <code className="font-mono">GEMINI_API_KEY</code> in server environment secrets or add an override key under Chatbot Settings so the AI Studio Receptionist can respond live in Hindi, Hinglish, and English.
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab('chatbot')}
                        className="shrink-0 rounded-xl border border-amber-600/40 bg-[#141210] px-4 py-2 text-xs font-semibold text-amber-200 hover:bg-[#1E1A14] cursor-pointer"
                      >
                        Configure Chatbot
                      </button>
                    </div>
                  )}

                  {/* Notifications */}
                  <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#141210] p-6">
                    <div className="flex items-center justify-between gap-4 border-b border-[#D4AF37]/15 pb-4">
                      <h2 className="flex items-center gap-2 font-display text-2xl font-semibold">
                        <Bell className="h-5 w-5 text-[#E6C86E]" />
                        <span>Studio Alerts &amp; Appointment Notifications</span>
                      </h2>
                      {unreadNotifications > 0 && (
                        <button
                          type="button"
                          onClick={async () => {
                            await markAdminNotificationsRead(token);
                            setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
                          }}
                          className="rounded-lg border border-[#D4AF37]/35 px-3 py-1.5 text-xs font-medium hover:border-[#D4AF37] cursor-pointer"
                        >
                          Mark All Read
                        </button>
                      )}
                    </div>
                    {notifications.length === 0 ? (
                      <p className="pt-4 text-sm text-[#FAF7F2]/65">
                        No appointment or chatbot alerts yet.
                      </p>
                    ) : (
                      <div className="mt-4 space-y-2.5">
                        {notifications.slice(0, 8).map((n) => (
                          <div
                            key={n.id}
                            className={`flex items-start justify-between gap-4 rounded-xl border p-3.5 text-sm ${
                              n.read
                                ? 'border-[#D4AF37]/15 bg-[#0A0A0A]/50 '
                                : 'border-[#D4AF37]/50 bg-[#D4AF37]/10'
                            }`}
                          >
                            <div>
                              <p className="font-semibold">{n.title}</p>
                              <p className="text-xs text-[#FAF7F2]/75">
                                {n.message}
                              </p>
                            </div>
                            <span className="shrink-0 text-[11px] text-[#FAF7F2]/55 tabular-nums">
                              {new Date(n.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 2: WEBSITE MANAGEMENT */}
              {activeTab === 'website' && (
                <div className="space-y-6 rounded-2xl border border-[#D4AF37]/25 bg-[#141210] p-6">
                  <h2 className="font-display text-2xl font-semibold border-b border-[#D4AF37]/15 pb-3">
                    Homepage Banner, About Us &amp; Offers Management
                  </h2>

                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                    <div className="md:col-span-2">
                      <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider">
                        Homepage Main Headline
                      </label>
                      <input
                        type="text"
                        value={draft.content.heroHeadline}
                        onChange={(e) =>
                          mutateDraft((p) => ({
                            ...p,
                            content: { ...p.content, heroHeadline: e.target.value },
                          }))
                        }
                        className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3.5 py-2.5 text-sm"
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider">
                        Homepage Subheading
                      </label>
                      <textarea
                        rows={2}
                        value={draft.content.heroSubheading}
                        onChange={(e) =>
                          mutateDraft((p) => ({
                            ...p,
                            content: { ...p.content, heroSubheading: e.target.value },
                          }))
                        }
                        className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3.5 py-2.5 text-sm"
                      />
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider">
                        Hero Banner Image
                      </label>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <img
                          key={draft.content.heroImage || 'hero-default'}
                          src={resolveStudioImageUrl(
                            draft.content.heroImage,
                            ORIGINAL_BRAND_ASSETS.heroBridal
                          )}
                          alt="Hero Preview"
                          referrerPolicy="no-referrer"
                          onError={(e) =>
                            handleStudioImageError(
                              e,
                              draft.content.heroImage,
                              ORIGINAL_BRAND_ASSETS.heroBridal
                            )
                          }
                          className="w-24 h-16 rounded-lg object-cover border border-[#D4AF37]/30"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setDriveModalContext({
                              targetLabel: 'Homepage Hero Banner Image',
                              defaultCategory: 'Bridal Makeup',
                              allowVideo: false,
                              onSelect: (media) => {
                                mutateDraft((p) => ({
                                  ...p,
                                  content: { ...p.content, heroImage: media.previewUrl },
                                }));
                                showSuccess(
                                  `Hero Banner updated from Google Drive (${media.title}). Tap "Publish & Update Website" to go live.`
                                );
                              },
                            })
                          }
                          className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold btn-champagne cursor-pointer"
                        >
                          <Cloud className="h-3.5 w-3.5" />
                          <span>Google Drive</span>
                        </button>
                        <label className="inline-flex items-center gap-2 rounded-lg border border-[#D4AF37]/40 px-3.5 py-2 text-xs font-semibold cursor-pointer hover:border-[#D4AF37]">
                          <Upload className="h-3.5 w-3.5" />
                          <span>Local File</span>
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                handleSingleAssetUpload(file, 'banner', (url) =>
                                  mutateDraft((p) => ({
                                    ...p,
                                    content: { ...p.content, heroImage: url },
                                  }))
                                );
                              }
                            }}
                          />
                        </label>
                      </div>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider">
                        About Studio Portrait Image
                      </label>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <img
                          key={draft.content.aboutImage || 'about-default'}
                          src={resolveStudioImageUrl(
                            draft.content.aboutImage,
                            ORIGINAL_BRAND_ASSETS.artistWithBride
                          )}
                          alt="About Preview"
                          referrerPolicy="no-referrer"
                          onError={(e) =>
                            handleStudioImageError(
                              e,
                              draft.content.aboutImage,
                              ORIGINAL_BRAND_ASSETS.artistWithBride
                            )
                          }
                          className="w-24 h-16 rounded-lg object-cover object-top border border-[#D4AF37]/30"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setDriveModalContext({
                              targetLabel: 'About Studio Portrait Image',
                              defaultCategory: 'Bridal Makeup',
                              allowVideo: false,
                              onSelect: (media) => {
                                mutateDraft((p) => ({
                                  ...p,
                                  content: { ...p.content, aboutImage: media.previewUrl },
                                }));
                                showSuccess(
                                  `About Portrait updated from Google Drive (${media.title}). Tap "Publish & Update Website" to go live.`
                                );
                              },
                            })
                          }
                          className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold btn-champagne cursor-pointer"
                        >
                          <Cloud className="h-3.5 w-3.5" />
                          <span>Google Drive</span>
                        </button>
                        <label className="inline-flex items-center gap-2 rounded-lg border border-[#D4AF37]/40 px-3.5 py-2 text-xs font-semibold cursor-pointer hover:border-[#D4AF37]">
                          <Upload className="h-3.5 w-3.5" />
                          <span>Local File</span>
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                handleSingleAssetUpload(file, 'banner', (url) =>
                                  mutateDraft((p) => ({
                                    ...p,
                                    content: { ...p.content, aboutImage: url },
                                  }))
                                );
                              }
                            }}
                          />
                        </label>
                      </div>
                    </div>

                    <div className="md:col-span-2">
                      <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider">
                        About Section Heading
                      </label>
                      <input
                        type="text"
                        value={draft.content.aboutHeading}
                        onChange={(e) =>
                          mutateDraft((p) => ({
                            ...p,
                            content: { ...p.content, aboutHeading: e.target.value },
                          }))
                        }
                        className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3.5 py-2.5 text-sm"
                      />
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider">
                        About Paragraph 1
                      </label>
                      <textarea
                        rows={4}
                        value={draft.content.aboutParagraph1}
                        onChange={(e) =>
                          mutateDraft((p) => ({
                            ...p,
                            content: { ...p.content, aboutParagraph1: e.target.value },
                          }))
                        }
                        className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3.5 py-2.5 text-sm"
                      />
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider">
                        About Paragraph 2
                      </label>
                      <textarea
                        rows={4}
                        value={draft.content.aboutParagraph2}
                        onChange={(e) =>
                          mutateDraft((p) => ({
                            ...p,
                            content: { ...p.content, aboutParagraph2: e.target.value },
                          }))
                        }
                        className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3.5 py-2.5 text-sm"
                      />
                    </div>

                    {/* Offers & Announcements */}
                    <div className="md:col-span-2 rounded-xl border border-[#D4AF37]/25 bg-[#1B1814] p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold uppercase tracking-wider">
                          Offers &amp; Seasonal Announcement Banner
                        </span>
                        <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                          <input
                            type="checkbox"
                            checked={draft.content.offerBannerActive}
                            onChange={(e) =>
                              mutateDraft((p) => ({
                                ...p,
                                content: { ...p.content, offerBannerActive: e.target.checked },
                              }))
                            }
                          />
                          <span>Active on Website</span>
                        </label>
                      </div>
                      <input
                        type="text"
                        value={draft.content.offerBannerText}
                        onChange={(e) =>
                          mutateDraft((p) => ({
                            ...p,
                            content: { ...p.content, offerBannerText: e.target.value },
                          }))
                        }
                        placeholder="Example: Bridal Season Slots Open for November & December — Lock Your Date Early!"
                        className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#141210] px-3.5 py-2.5 text-sm"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: IMAGE GALLERY MANAGEMENT */}
              {activeTab === 'gallery' && (
                <div className="space-y-6">
                  {/* Category Manager */}
                  <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#141210] p-6 space-y-4">
                    <h2 className="font-display text-2xl font-semibold">
                      Gallery Categories &amp; Multi-Photo Upload
                    </h2>
                    <div className="flex flex-wrap items-center gap-2">
                      {draft.galleryCategories.map((cat) => (
                        <span
                          key={cat}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/35 bg-[#0A0A0A] px-3 py-1.5 text-xs font-medium"
                        >
                          <span>{cat}</span>
                          {draft.galleryCategories.length > 1 && (
                            <button
                              type="button"
                              aria-label={`Remove ${cat}`}
                              onClick={() =>
                                mutateDraft((p) => ({
                                  ...p,
                                  galleryCategories: p.galleryCategories.filter((c) => c !== cat),
                                }))
                              }
                              className="text-rose-400 hover:text-rose-500 cursor-pointer"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          )}
                        </span>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 pt-2">
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={newCategoryName}
                          onChange={(e) => setNewCategoryName(e.target.value)}
                          placeholder="New category name (e.g. Haldi Looks)"
                          className="flex-1 rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3.5 py-2 text-sm"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const clean = newCategoryName.trim();
                            if (!clean || draft.galleryCategories.includes(clean)) return;
                            mutateDraft((p) => ({
                              ...p,
                              galleryCategories: [...p.galleryCategories, clean],
                            }));
                            setNewCategoryName('');
                          }}
                          className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold btn-champagne cursor-pointer"
                        >
                          <FolderPlus className="h-4 w-4" />
                          <span>Add Category</span>
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          value={uploadTargetCategory}
                          onChange={(e) => setUploadTargetCategory(e.target.value)}
                          className="rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3 py-2 text-sm"
                        >
                          {draft.galleryCategories.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() =>
                            setDriveModalContext({
                              targetLabel: `Image Gallery (${uploadTargetCategory || 'Bridal Makeup'})`,
                              defaultCategory: uploadTargetCategory || 'Bridal Makeup',
                              allowVideo: true,
                              onSelect: (media) => {
                                const cleanTitle = getDisplayGalleryTitle(media.title);
                                mutateDraft((p) => ({
                                  ...p,
                                  gallery: [
                                    {
                                      id: `drv-${Date.now()}`,
                                      src: media.previewUrl,
                                      title: cleanTitle,
                                      caption: '',
                                      category: media.category,
                                      alt: cleanTitle || media.category,
                                      framing: 'top',
                                      sortOrder: 1,
                                      mediaType: media.mediaType,
                                      driveFileId: media.driveFileId,
                                    },
                                    ...p.gallery,
                                  ],
                                }));
                                showSuccess(
                                  `${cleanTitle ? `"${cleanTitle}"` : 'Drive media'} added from Google Drive. Tap "Publish & Update Website" to go live.`
                                );
                              },
                              onSelectPair: (pair) => {
                                void addTransformationPairRecord({
                                  beforeSrc: pair.before.previewUrl,
                                  afterSrc: pair.after.previewUrl,
                                  afterDriveId: pair.after.driveFileId,
                                  title: pair.title,
                                  lookType: 'HD Bridal Transformation',
                                }).then(() => {
                                  showSuccess(
                                    `Before & After pair "${pair.title}" added from Google Drive! Tap "Publish & Update Website" to go live.`
                                  );
                                });
                              },
                            })
                          }
                          className="inline-flex min-h-[44px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold btn-champagne cursor-pointer"
                        >
                          <Cloud className="h-4 w-4 shrink-0" />
                          <span>Google Drive Folders</span>
                        </button>
                        <label className="inline-flex min-h-[44px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl border border-[#D4AF37]/50 bg-[#D4AF37]/10 px-4 py-2.5 text-xs font-semibold text-[#E6C86E] hover:bg-[#D4AF37]/20 cursor-pointer">
                          <Upload className="h-4 w-4 shrink-0" />
                          <span>
                            {savingAction === 'upload'
                              ? 'Saving Photo(s)...'
                              : 'Upload from Phone / Camera'}
                          </span>
                          <input
                            type="file"
                            multiple
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              handleMultiGalleryUpload(e.target.files);
                              e.target.value = '';
                            }}
                          />
                        </label>
                      </div>
                    </div>

                    {/* Dedicated 2-Slot Before & After Pair Picker (Local + Google Drive) */}
                    <div
                      className={`mt-5 rounded-2xl border p-4 sm:p-5 space-y-4 transition-colors ${
                        uploadTargetCategory.trim().toLowerCase() === 'before & after'
                          ? 'border-[#E6C86E] bg-[#1C170F] ring-1 ring-[#D4AF37]/40'
                          : 'border-[#D4AF37]/30 bg-[#0E0C0A]'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h3 className="font-display text-xl font-semibold text-[#E6C86E]">
                            Add Before &amp; After Pair
                          </h3>
                          <p className="text-xs text-[#FAF7F2]/65">
                            Pick BEFORE and AFTER photos separately from your Phone/Camera or Google Drive. Saved pairs appear automatically in the Home &amp; Portfolio slider.
                          </p>
                        </div>
                        {uploadTargetCategory.trim().toLowerCase() === 'before & after' && (
                          <span className="rounded-md bg-[#D4AF37]/20 border border-[#D4AF37]/40 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#E6C86E]">
                            Active Category
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        {/* Slot 1: BEFORE Photo */}
                        <div className="rounded-xl border border-[#D4AF37]/25 bg-[#141210] p-3.5 space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold uppercase tracking-wider text-[#FAF7F2]">
                              Slot 1: BEFORE Photo
                            </span>
                            {baBeforeSrc && (
                              <button
                                type="button"
                                onClick={() => {
                                  setBaBeforeSrc('');
                                  setBaBeforeDriveId('');
                                }}
                                className="text-[11px] text-rose-400 hover:underline cursor-pointer"
                              >
                                Clear
                              </button>
                            )}
                          </div>
                          <div className="flex items-center gap-3">
                            {baBeforeSrc ? (
                              <img
                                key={baBeforeSrc}
                                src={resolveStudioImageUrl(
                                  baBeforeSrc,
                                  ORIGINAL_BRAND_ASSETS.artistWithBride
                                )}
                                alt="Before preview"
                                referrerPolicy="no-referrer"
                                onError={(e) =>
                                  handleStudioImageError(
                                    e,
                                    baBeforeSrc,
                                    ORIGINAL_BRAND_ASSETS.artistWithBride,
                                    baBeforeDriveId || undefined
                                  )
                                }
                                className="h-20 w-16 shrink-0 rounded-lg object-cover object-top border border-[#D4AF37]/40"
                              />
                            ) : (
                              <div className="flex h-20 w-16 shrink-0 items-center justify-center rounded-lg border border-dashed border-[#D4AF37]/35 bg-[#0A0A0A] text-[10px] text-[#FAF7F2]/45 text-center px-1">
                                Bare Face
                              </div>
                            )}
                            <div className="flex flex-1 flex-wrap gap-2">
                              <label className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#D4AF37]/45 bg-[#D4AF37]/10 px-3 py-1.5 text-xs font-semibold text-[#E6C86E] hover:bg-[#D4AF37]/20 cursor-pointer">
                                <Upload className="h-3.5 w-3.5" />
                                <span>{baBusySlot === 'before' ? 'Loading...' : 'Local File'}</span>
                                <input
                                  type="file"
                                  accept="image/*"
                                  className="hidden"
                                  onChange={(e) => {
                                    void handleBeforeAfterLocalSlot(
                                      'before',
                                      e.target.files?.[0] || null
                                    );
                                    e.target.value = '';
                                  }}
                                />
                              </label>
                              <button
                                type="button"
                                onClick={() =>
                                  setDriveModalContext({
                                    targetLabel: 'Before & After — Slot 1: BEFORE Photo',
                                    defaultCategory: 'Bridal Makeup',
                                    allowVideo: false,
                                    onSelect: (media) => {
                                      setBaBeforeSrc(media.previewUrl);
                                      setBaBeforeDriveId(media.driveFileId);
                                      showSuccess('BEFORE photo selected from Google Drive!');
                                    },
                                  })
                                }
                                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold btn-champagne cursor-pointer"
                              >
                                <Cloud className="h-3.5 w-3.5" />
                                <span>Pick from Drive</span>
                              </button>
                            </div>
                          </div>
                        </div>

                        {/* Slot 2: AFTER Photo */}
                        <div className="rounded-xl border border-[#D4AF37]/25 bg-[#141210] p-3.5 space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold uppercase tracking-wider text-[#E6C86E]">
                              Slot 2: AFTER Photo
                            </span>
                            {baAfterSrc && (
                              <button
                                type="button"
                                onClick={() => {
                                  setBaAfterSrc('');
                                  setBaAfterDriveId('');
                                }}
                                className="text-[11px] text-rose-400 hover:underline cursor-pointer"
                              >
                                Clear
                              </button>
                            )}
                          </div>
                          <div className="flex items-center gap-3">
                            {baAfterSrc ? (
                              <img
                                key={baAfterSrc}
                                src={resolveStudioImageUrl(
                                  baAfterSrc,
                                  ORIGINAL_BRAND_ASSETS.artistWithBride
                                )}
                                alt="After preview"
                                referrerPolicy="no-referrer"
                                onError={(e) =>
                                  handleStudioImageError(
                                    e,
                                    baAfterSrc,
                                    ORIGINAL_BRAND_ASSETS.artistWithBride,
                                    baAfterDriveId || undefined
                                  )
                                }
                                className="h-20 w-16 shrink-0 rounded-lg object-cover object-top border border-[#E6C86E]"
                              />
                            ) : (
                              <div className="flex h-20 w-16 shrink-0 items-center justify-center rounded-lg border border-dashed border-[#D4AF37]/35 bg-[#0A0A0A] text-[10px] text-[#FAF7F2]/45 text-center px-1">
                                After Glam
                              </div>
                            )}
                            <div className="flex flex-1 flex-wrap gap-2">
                              <label className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#D4AF37]/45 bg-[#D4AF37]/10 px-3 py-1.5 text-xs font-semibold text-[#E6C86E] hover:bg-[#D4AF37]/20 cursor-pointer">
                                <Upload className="h-3.5 w-3.5" />
                                <span>{baBusySlot === 'after' ? 'Loading...' : 'Local File'}</span>
                                <input
                                  type="file"
                                  accept="image/*"
                                  className="hidden"
                                  onChange={(e) => {
                                    void handleBeforeAfterLocalSlot(
                                      'after',
                                      e.target.files?.[0] || null
                                    );
                                    e.target.value = '';
                                  }}
                                />
                              </label>
                              <button
                                type="button"
                                onClick={() =>
                                  setDriveModalContext({
                                    targetLabel: 'Before & After — Slot 2: AFTER Photo',
                                    defaultCategory: 'Bridal Makeup',
                                    allowVideo: false,
                                    onSelect: (media) => {
                                      setBaAfterSrc(media.previewUrl);
                                      setBaAfterDriveId(media.driveFileId);
                                      showSuccess('AFTER photo selected from Google Drive!');
                                    },
                                  })
                                }
                                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold btn-champagne cursor-pointer"
                              >
                                <Cloud className="h-3.5 w-3.5" />
                                <span>Pick from Drive</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-12 sm:items-end">
                        <div className="sm:col-span-5">
                          <label className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-[#FAF7F2]/70">
                            Title / Bride Look Name
                          </label>
                          <input
                            type="text"
                            value={baTitle}
                            onChange={(e) => setBaTitle(e.target.value)}
                            placeholder="HD Bridal Transformation"
                            className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3 py-2 text-xs"
                          />
                        </div>
                        <div className="sm:col-span-4">
                          <label className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-[#FAF7F2]/70">
                            Look Subtitle
                          </label>
                          <input
                            type="text"
                            value={baLookType}
                            onChange={(e) => setBaLookType(e.target.value)}
                            placeholder="HD Bridal Finish & Draping"
                            className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3 py-2 text-xs"
                          />
                        </div>
                        <div className="sm:col-span-3">
                          <button
                            type="button"
                            disabled={!baBeforeSrc || !baAfterSrc || baBusySlot === 'save'}
                            onClick={handleSaveBeforeAfterPair}
                            className="w-full inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold btn-champagne cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                          >
                            <Check className="h-3.5 w-3.5" />
                            <span>
                              {baBusySlot === 'save' ? 'Saving Pair...' : 'Save Before & After Pair'}
                            </span>
                          </button>
                        </div>
                      </div>

                      {draft.transformations.length > 0 && (
                        <div className="pt-2 border-t border-[#D4AF37]/15 space-y-2">
                          <p className="text-[11px] font-medium uppercase tracking-wider text-[#FAF7F2]/60">
                            Saved Before &amp; After Pairs ({draft.transformations.length})
                          </p>
                          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                            {draft.transformations.map((pair) => (
                              <div
                                key={pair.id}
                                className="flex items-center gap-2.5 rounded-xl border border-[#D4AF37]/20 bg-[#141210] p-2"
                              >
                                <div className="flex shrink-0 items-center gap-1">
                                  <img
                                    src={resolveStudioImageUrl(
                                      pair.beforeSrc,
                                      ORIGINAL_BRAND_ASSETS.artistWithBride
                                    )}
                                    alt={pair.beforeAlt}
                                    referrerPolicy="no-referrer"
                                    onError={(e) =>
                                      handleStudioImageError(
                                        e,
                                        pair.beforeSrc,
                                        ORIGINAL_BRAND_ASSETS.artistWithBride
                                      )
                                    }
                                    className="h-11 w-9 rounded object-cover object-top"
                                  />
                                  <img
                                    src={resolveStudioImageUrl(
                                      pair.afterSrc,
                                      ORIGINAL_BRAND_ASSETS.artistWithBride
                                    )}
                                    alt={pair.afterAlt}
                                    referrerPolicy="no-referrer"
                                    onError={(e) =>
                                      handleStudioImageError(
                                        e,
                                        pair.afterSrc,
                                        ORIGINAL_BRAND_ASSETS.artistWithBride
                                      )
                                    }
                                    className="h-11 w-9 rounded object-cover object-top border border-[#D4AF37]/50"
                                  />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className="truncate text-xs font-medium text-[#FAF7F2]">
                                    {pair.title}
                                  </p>
                                  <p className="truncate text-[10px] text-[#D4AF37]/80">
                                    {pair.lookType}
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  title="Delete pair"
                                  onClick={() =>
                                    setConfirmDelete({
                                      label: `Before & After pair "${pair.title}"`,
                                      onConfirm: () => {
                                        mutateDraft((p) => ({
                                          ...p,
                                          transformations: p.transformations.filter(
                                            (t) => t.id !== pair.id
                                          ),
                                        }));
                                        setConfirmDelete(null);
                                        showSuccess(
                                          `Removed "${pair.title}". Tap "Publish & Update Website" to update live site.`
                                        );
                                      },
                                    })
                                  }
                                  className="shrink-0 rounded-lg p-1.5 text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Google Drive Reference Input */}
                    <div className="mt-4 border-t border-[#D4AF37]/15 pt-4">
                      <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#E6C86E]">
                        Quick Paste Google Drive Link / File ID ({STUDIO_CONFIG.ADMIN_GDRIVE_EMAIL})
                      </p>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                        <input
                          type="text"
                          value={driveTitleInput}
                          onChange={(e) => setDriveTitleInput(e.target.value)}
                          placeholder="Look / Video Title"
                          className="sm:col-span-3 rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3 py-2 text-xs"
                        />
                        <input
                          type="text"
                          value={driveUrlInput}
                          onChange={(e) => setDriveUrlInput(e.target.value)}
                          placeholder="Paste Google Drive share link or File ID"
                          className="sm:col-span-5 rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3 py-2 text-xs"
                        />
                        <select
                          value={driveMediaType}
                          onChange={(e) => setDriveMediaType(e.target.value as 'image' | 'video')}
                          className="sm:col-span-2 rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-2.5 py-2 text-xs"
                        >
                          <option value="image">Image</option>
                          <option value="video">Video</option>
                        </select>
                        <button
                          type="button"
                          onClick={handleAddDriveMediaReference}
                          className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#D4AF37]/45 px-3 py-2 text-xs font-semibold hover:bg-[#D4AF37]/15 cursor-pointer"
                        >
                          <Link2 className="h-3.5 w-3.5" />
                          <span>Add &amp; Sync</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Category Filter Tabs for Easy Management */}
                  <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#141210] p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#E6C86E]">
                        Filter Gallery Photos ({draft.gallery.length} total)
                      </p>
                      <span className="text-[11px] text-[#FAF7F2]/55">
                        Every photo shown on /gallery (Bundled, Drive &amp; Local) appears below
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {['All', ...draft.galleryCategories].map((cat) => {
                        const count =
                          cat === 'All'
                            ? draft.gallery.length
                            : draft.gallery.filter(
                                (g) =>
                                  g.category === cat || g.secondaryCategories?.includes(cat)
                              ).length;
                        const active = adminGalleryFilter === cat;
                        return (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => setAdminGalleryFilter(cat)}
                            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                              active
                                ? 'btn-champagne font-semibold'
                                : 'border border-[#D4AF37]/30 bg-[#0A0A0A] text-[#FAF7F2]/80 hover:border-[#D4AF37]'
                            }`}
                          >
                            {cat} ({count})
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Gallery Items Grid */}
                  {(() => {
                    const visibleGallery =
                      adminGalleryFilter === 'All'
                        ? draft.gallery
                        : draft.gallery.filter(
                            (g) =>
                              g.category === adminGalleryFilter ||
                              g.secondaryCategories?.includes(adminGalleryFilter)
                          );

                    if (visibleGallery.length === 0) {
                      return (
                        <div className="rounded-2xl border border-dashed border-[#D4AF37]/30 bg-[#141210] p-10 text-center text-sm text-[#FAF7F2]/65">
                          No photos in &ldquo;{adminGalleryFilter}&rdquo;. Use Upload from Phone / Camera or Google Drive Folders above to add photos.
                        </div>
                      );
                    }

                    return (
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {visibleGallery.map((item) => {
                      const fullIndex = draft.gallery.findIndex((g) => g.id === item.id);
                      const isBundled = item.id.startsWith('gal-');
                      const isCloud = item.id.startsWith('sb-') || item.id.startsWith('drv-');
                      const displayLabel = item.title || item.category || 'Studio Photo';
                      return (
                      <div
                        key={item.id}
                        className="rounded-2xl border border-[#D4AF37]/25 bg-[#141210] p-4 space-y-3"
                      >
                        <div className="relative overflow-hidden rounded-xl border border-[#D4AF37]/20">
                          {item.mediaType === 'video' ? (
                            <iframe
                              src={item.src}
                              title={displayLabel}
                              allow="autoplay"
                              className="aspect-[4/3] w-full border-0 bg-black"
                            />
                          ) : (
                            <img
                              src={resolveStudioImageUrl(
                                item.src,
                                ORIGINAL_BRAND_ASSETS.artistWithBride
                              )}
                              alt={displayLabel}
                              referrerPolicy="no-referrer"
                              onError={(e) =>
                                handleStudioImageError(
                                  e,
                                  item.src,
                                  ORIGINAL_BRAND_ASSETS.artistWithBride,
                                  item.driveFileId
                                )
                              }
                              className="aspect-[4/3] w-full object-cover object-top"
                            />
                          )}
                          <span className="absolute left-2 top-2 rounded-md bg-black/75 px-2 py-0.5 text-[10px] font-semibold uppercase text-[#E6C86E]">
                            {isBundled ? 'Bundled' : isCloud ? 'Drive / Cloud' : 'Local'}
                          </span>
                          <div className="absolute right-2 top-2 flex gap-1">
                            <button
                              type="button"
                              title="Move Up"
                              disabled={fullIndex <= 0}
                              onClick={() =>
                                mutateDraft((p) => {
                                  const idxInFull = p.gallery.findIndex((g) => g.id === item.id);
                                  if (idxInFull <= 0) return p;
                                  const next = [...p.gallery];
                                  [next[idxInFull - 1], next[idxInFull]] = [
                                    next[idxInFull],
                                    next[idxInFull - 1],
                                  ];
                                  return {
                                    ...p,
                                    gallery: next.map((g, i) => ({ ...g, sortOrder: i + 1 })),
                                  };
                                })
                              }
                              className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-[#141210]/85 text-white disabled:opacity-35 cursor-pointer"
                            >
                              <ArrowUp className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              title="Move Down"
                              disabled={fullIndex < 0 || fullIndex >= draft.gallery.length - 1}
                              onClick={() =>
                                mutateDraft((p) => {
                                  const idxInFull = p.gallery.findIndex((g) => g.id === item.id);
                                  if (idxInFull < 0 || idxInFull >= p.gallery.length - 1) return p;
                                  const next = [...p.gallery];
                                  [next[idxInFull + 1], next[idxInFull]] = [
                                    next[idxInFull],
                                    next[idxInFull + 1],
                                  ];
                                  return {
                                    ...p,
                                    gallery: next.map((g, i) => ({ ...g, sortOrder: i + 1 })),
                                  };
                                })
                              }
                              className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-[#141210]/85 text-white disabled:opacity-35 cursor-pointer"
                            >
                              <ArrowDown className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                        <input
                          type="text"
                          value={item.title}
                          onChange={(e) =>
                            mutateDraft((p) => ({
                              ...p,
                              gallery: p.gallery.map((g) =>
                                g.id === item.id ? { ...g, title: e.target.value } : g
                              ),
                            }))
                          }
                          placeholder="Photo Title"
                          className="w-full rounded-lg border border-[#D4AF37]/25 bg-[#0A0A0A] px-3 py-1.5 text-sm font-semibold"
                        />

                        <textarea
                          rows={2}
                          value={item.caption}
                          onChange={(e) =>
                            mutateDraft((p) => ({
                              ...p,
                              gallery: p.gallery.map((g) =>
                                g.id === item.id ? { ...g, caption: e.target.value } : g
                              ),
                            }))
                          }
                          placeholder="Photo Description"
                          className="w-full rounded-lg border border-[#D4AF37]/25 bg-[#0A0A0A] px-3 py-1.5 text-xs"
                        />

                        <div className="grid grid-cols-2 gap-2">
                          <select
                            value={item.category}
                            onChange={(e) =>
                              mutateDraft((p) => ({
                                ...p,
                                gallery: p.gallery.map((g) =>
                                  g.id === item.id ? { ...g, category: e.target.value } : g
                                ),
                              }))
                            }
                            className="rounded-lg border border-[#D4AF37]/25 bg-[#0A0A0A] px-2.5 py-1.5 text-xs"
                          >
                            {draft.galleryCategories.map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                          </select>

                          <button
                            type="button"
                            onClick={() =>
                              setDriveModalContext({
                                targetLabel: `Replace "${displayLabel}"`,
                                defaultCategory: item.category || 'Bridal Makeup',
                                allowVideo: true,
                                onSelect: (media) => {
                                    mutateDraft((p) => ({
                                      ...p,
                                      gallery: p.gallery.map((g) =>
                                        g.id === item.id
                                          ? {
                                              ...g,
                                              src: media.previewUrl,
                                              mediaType: media.mediaType,
                                              driveFileId: media.driveFileId,
                                            }
                                          : g
                                      ),
                                    }));
                                    showSuccess(`Replaced "${displayLabel}" instantly. Tap "Publish & Update Website" to go live.`);
                                  },
                                })
                              }
                            className="inline-flex items-center justify-center gap-1 rounded-lg border border-[#D4AF37]/35 px-2.5 py-1.5 text-xs font-medium text-[#E6C86E] cursor-pointer hover:border-[#D4AF37]"
                          >
                            <Cloud className="h-3 w-3" />
                            <span>Drive Replace</span>
                          </button>
                        </div>

                        <div className="flex items-center justify-between pt-1">
                          <button
                            type="button"
                            onClick={() =>
                              setGalleryPreviewIds((prev) => ({
                                ...prev,
                                [item.id]: !prev[item.id],
                              }))
                            }
                            className="text-xs font-medium text-[#E6C86E] hover:underline cursor-pointer"
                          >
                            {galleryPreviewIds[item.id] ? 'Hide Full Preview' : 'Preview Full Image'}
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setConfirmDelete({
                                label: `Permanently delete gallery photo "${displayLabel}" from Admin, Supabase, and the public /gallery page?`,
                                onConfirm: () => {
                                  const currentDraft = draftRef.current;
                                  if (!currentDraft) return;
                                  const tombstones = new Set(currentDraft.deletedGalleryIds || []);
                                  tombstones.add(item.id);
                                  if (item.driveFileId) tombstones.add(item.driveFileId);
                                  if (item.src && !item.src.startsWith('data:') && item.src.length < 500) {
                                    tombstones.add(item.src);
                                  }

                                  const nextDraft: StudioCMSData = {
                                    ...currentDraft,
                                    deletedGalleryIds: Array.from(tombstones),
                                    gallery: currentDraft.gallery.filter((g) => g.id !== item.id),
                                  };
                                  // 1. Optimistic instant UI removal + immediate localStorage cache
                                  setDraft(nextDraft);
                                  draftRef.current = nextDraft;
                                  setDirty(false);
                                  try {
                                    localStorage.setItem(CMS_DRAFT_CACHE_KEY, JSON.stringify(nextDraft));
                                  } catch {
                                    // Ignore storage quota issues
                                  }
                                  showSuccess(`Deleted "${displayLabel}" from gallery & syncing permanently to Supabase...`);

                                  // 2. Non-blocking Supabase persistence (table delete + published/draft tombstone sync)
                                  void (async () => {
                                    try {
                                      await deleteSupabaseGalleryMediaItem({
                                        id: item.id,
                                        driveFileId: item.driveFileId,
                                        previewUrl: item.src,
                                      });
                                      let syncOk = true;
                                      let syncErr: string | undefined;
                                      if (token) {
                                        const res = await publishAdminCms(token, nextDraft);
                                        syncOk = res.syncedToCloud;
                                        syncErr = res.syncError;
                                      }
                                      onMediaChangedRef.current?.();
                                      if (syncOk) {
                                        showSuccess(`Deleted "${displayLabel}" permanently across all devices & /gallery.`);
                                      } else {
                                        showError(
                                          `Deleted "${displayLabel}" locally, but Supabase sync failed: ${syncErr || 'Unknown error'}`
                                        );
                                      }
                                    } catch (err) {
                                      showError(
                                        `Deleted "${displayLabel}" locally, but Supabase sync failed: ${
                                          err instanceof Error ? err.message : 'Unknown error'
                                        }`
                                      );
                                    }
                                  })();
                                },
                              })
                            }
                            className="inline-flex items-center gap-1 text-xs font-medium text-rose-400 hover:underline cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Delete</span>
                          </button>
                        </div>

                        {galleryPreviewIds[item.id] && (
                          <img
                            src={resolveStudioImageUrl(
                              item.src,
                              ORIGINAL_BRAND_ASSETS.artistWithBride
                            )}
                            alt={displayLabel}
                            referrerPolicy="no-referrer"
                            onError={(e) =>
                              handleStudioImageError(
                                e,
                                item.src,
                                ORIGINAL_BRAND_ASSETS.artistWithBride,
                                item.driveFileId
                              )
                            }
                            className="w-full rounded-lg object-contain max-h-64 border border-[#D4AF37]/30"
                          />
                        )}
                      </div>
                      );
                    })}
                  </div>
                    );
                  })()}
                </div>
              )}

              {/* TAB 4: CERTIFICATE GENERATOR & MANAGEMENT */}
              {activeTab === 'certificates' && (
                <CertificateGeneratorTab
                  academyCourses={academyCourses}
                  legacyCertificates={draft.certificates}
                  onUploadLegacyFile={handleCertificateUpload}
                  certUploading={certUploading}
                  certName={certName}
                  setCertName={setCertName}
                  certOrg={certOrg}
                  setCertOrg={setCertOrg}
                  certDate={certDate}
                  setCertDate={setCertDate}
                  certDesc={certDesc}
                  setCertDesc={setCertDesc}
                  onUpdateLegacyCert={(id, patch) =>
                    mutateDraft((p) => ({
                      ...p,
                      certificates: p.certificates.map((c) => (c.id === id ? { ...c, ...patch } : c)),
                    }))
                  }
                  onDeleteLegacyCert={(cert) =>
                    setConfirmDelete({
                      label: `Delete certificate "${cert.name}"?`,
                      onConfirm: () =>
                        mutateDraft((p) => ({
                          ...p,
                          certificates: p.certificates.filter((c) => c.id !== cert.id),
                        })),
                    })
                  }
                  onSuccess={showSuccess}
                  onError={showError}
                  onOpenVerify={(certNo) => {
                    if (onOpenVerify) {
                      onOpenVerify(certNo);
                    } else {
                      window.location.hash = `#/verify/${encodeURIComponent(certNo)}`;
                    }
                  }}
                />
              )}

              {/* TAB: ACADEMY COURSES & MODULES */}
              {activeTab === 'academy' && (
                <AcademyAdminTab
                  courses={academyCourses}
                  onCoursesUpdated={(courses) => onAcademyCoursesUpdated?.(courses)}
                  onSuccess={showSuccess}
                  onError={showError}
                />
              )}

              {/* TAB: OUR TEAM MANAGEMENT */}
              {activeTab === 'our-team' && (
                <OurTeamAdminTab
                  team={draft.team || DEFAULT_STUDIO_TEAM}
                  onChange={(nextTeam) =>
                    mutateDraft((p) => ({
                      ...p,
                      team: nextTeam,
                    }))
                  }
                  onSaveAndPublishTeam={async (nextTeam) => {
                    const updatedDraft: StudioCMSData = {
                      ...draft,
                      team: nextTeam,
                    };
                    setDraft(updatedDraft);
                    try {
                      localStorage.setItem('ds_studio_team_override_v1', JSON.stringify(nextTeam));
                    } catch {
                      // Ignore storage quota errors
                    }
                    onTeamUpdated?.(nextTeam);
                    try {
                      const res = await publishAdminCms(token, updatedDraft);
                      setDraft(res.draft);
                      setDirty(false);
                      onLiveCmsPublished();
                      if (res.syncedToCloud) {
                        showSuccess('Our Team updated and published live across all devices!');
                      } else {
                        showError(
                          `Our Team saved locally, but Supabase sync failed: ${res.syncError || 'Unknown error'}`
                        );
                      }
                    } catch (err) {
                      setDirty(false);
                      showError(
                        `Our Team saved locally, but Supabase sync failed: ${
                          err instanceof Error ? err.message : 'Unknown error'
                        }`
                      );
                    }
                  }}
                  onOpenDrivePicker={({ targetLabel, onSelectedUrl }) =>
                    setDriveModalContext({
                      targetLabel,
                      defaultCategory: 'Bridal Makeup',
                      allowVideo: false,
                      onSelect: (media) => {
                        onSelectedUrl(media.previewUrl);
                        showSuccess(`${targetLabel} selected from Google Drive (${media.title}).`);
                      },
                    })
                  }
                  onUploadLocalFile={(file, onUrlReady) =>
                    handleSingleAssetUpload(file, 'banner', onUrlReady)
                  }
                  onSuccess={showSuccess}
                  onError={showError}
                />
              )}

              {/* TAB 5: SERVICES MANAGEMENT */}
              {activeTab === 'services' && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between rounded-2xl border border-[#D4AF37]/25 bg-[#141210] p-5">
                    <div>
                      <h2 className="font-display text-2xl font-semibold">Services &amp; Packages</h2>
                      <p className="text-xs text-[#FAF7F2]/65">
                        Add, categorize, edit pricing tiers, upload service photos, or toggle visibility.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const newSrv: VerifiedServiceItem = {
                          id: `srv-${Date.now()}`,
                          slug: `service-${Date.now()}`,
                          route: '/services',
                          category: 'Makeup Services',
                          title: 'New Studio Service',
                          subtitle: 'Custom Package',
                          description: 'Describe your makeup or hairstyling service details here.',
                          priceLabel: '',
                          tiers: [],
                          highlights: ['Skin-safe branded cosmetics', 'Customized finishing'],
                          image: assetUrl('/src/assets/original/gallery_04_b98095cddb8d.webp'),
                          imageAlt: 'Studio service look',
                          enabled: true,
                          sortOrder: draft.services.length + 1,
                        };
                        mutateDraft((p) => ({
                          ...p,
                          services: [...p.services, newSrv],
                        }));
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold btn-champagne cursor-pointer"
                    >
                      <Plus className="h-4 w-4" />
                      <span>Add Service</span>
                    </button>
                  </div>

                  <div className="space-y-4">
                    {draft.services.map((srv, idx) => (
                      <div
                        key={srv.id}
                        className="rounded-2xl border border-[#D4AF37]/25 bg-[#141210] p-5"
                      >
                        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                          <div className="lg:col-span-3 space-y-2">
                            <img
                              src={resolveStudioImageUrl(
                                srv.image,
                                ORIGINAL_BRAND_ASSETS.artistWithBride
                              )}
                              alt={srv.title}
                              referrerPolicy="no-referrer"
                              onError={(e) =>
                                handleStudioImageError(
                                  e,
                                  srv.image,
                                  ORIGINAL_BRAND_ASSETS.artistWithBride
                                )
                              }
                              className="aspect-[4/3] w-full rounded-xl object-cover object-top border border-[#D4AF37]/25"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setDriveModalContext({
                                  targetLabel: `Service Photo: ${srv.title}`,
                                  defaultCategory: srv.category || 'Bridal Makeup',
                                  allowVideo: false,
                                  onSelect: (media) => {
                                    mutateDraft((p) => ({
                                      ...p,
                                      services: p.services.map((s) =>
                                        s.id === srv.id ? { ...s, image: media.previewUrl } : s
                                      ),
                                    }));
                                    showSuccess(
                                      `Service "${srv.title}" photo updated from Google Drive. Tap "Publish & Update Website" to go live.`
                                    );
                                  },
                                })
                              }
                              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold btn-champagne cursor-pointer"
                            >
                              <Cloud className="h-3.5 w-3.5" />
                              <span>Choose / Upload via Drive</span>
                            </button>
                            <label className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#D4AF37]/35 py-2 text-xs font-medium cursor-pointer hover:border-[#D4AF37]">
                              <Upload className="h-3.5 w-3.5" />
                              <span>Upload Local Photo</span>
                              <input
                                type="file"
                                accept="image/png,image/jpeg,image/webp"
                                className="hidden"
                                onChange={(e) => {
                                  const f = e.target.files?.[0];
                                  if (f) {
                                    handleSingleAssetUpload(f, 'services', (url) =>
                                      mutateDraft((p) => ({
                                        ...p,
                                        services: p.services.map((s) =>
                                          s.id === srv.id ? { ...s, image: url } : s
                                        ),
                                      }))
                                    );
                                  }
                                }}
                              />
                            </label>
                          </div>

                          <div className="lg:col-span-9 grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <input
                              type="text"
                              value={srv.title}
                              onChange={(e) =>
                                mutateDraft((p) => ({
                                  ...p,
                                  services: p.services.map((s) =>
                                    s.id === srv.id ? { ...s, title: e.target.value } : s
                                  ),
                                }))
                              }
                              placeholder="Service Title"
                              className="rounded-lg border border-[#D4AF37]/25 bg-[#0A0A0A] px-3 py-2 text-sm font-semibold"
                            />
                            <input
                              type="text"
                              value={srv.subtitle}
                              onChange={(e) =>
                                mutateDraft((p) => ({
                                  ...p,
                                  services: p.services.map((s) =>
                                    s.id === srv.id ? { ...s, subtitle: e.target.value } : s
                                  ),
                                }))
                              }
                              placeholder="Subtitle"
                              className="rounded-lg border border-[#D4AF37]/25 bg-[#0A0A0A] px-3 py-2 text-sm"
                            />
                            <input
                              type="text"
                              value={srv.priceLabel || ''}
                              onChange={(e) =>
                                mutateDraft((p) => ({
                                  ...p,
                                  services: p.services.map((s) =>
                                    s.id === srv.id ? { ...s, priceLabel: e.target.value } : s
                                  ),
                                }))
                              }
                              placeholder="Package Price (e.g. Starting at ₹7,000)"
                              className="rounded-lg border border-[#D4AF37]/25 bg-[#0A0A0A] px-3 py-2 text-sm"
                            />
                            <select
                              value={srv.category || 'Makeup Services'}
                              onChange={(e) =>
                                mutateDraft((p) => ({
                                  ...p,
                                  services: p.services.map((s) =>
                                    s.id === srv.id ? { ...s, category: e.target.value } : s
                                  ),
                                }))
                              }
                              className="rounded-lg border border-[#D4AF37]/25 bg-[#0A0A0A] px-3 py-2 text-sm"
                            >
                              <option value="Makeup Services">Makeup Services</option>
                              <option value="Pre-Bridal & Skincare Packages">
                                Pre-Bridal &amp; Skincare Packages
                              </option>
                              <option value="Bridal & Engagement Special Packages">
                                Bridal &amp; Engagement Special Packages
                              </option>
                              <option value="Ceremony Styling & Hair Draping">
                                Ceremony Styling &amp; Hair Draping
                              </option>
                            </select>

                            <select
                              value={srv.route}
                              onChange={(e) =>
                                mutateDraft((p) => ({
                                  ...p,
                                  services: p.services.map((s) =>
                                    s.id === srv.id
                                      ? { ...s, route: e.target.value as PageRoute }
                                      : s
                                  ),
                                }))
                              }
                              className="sm:col-span-2 rounded-lg border border-[#D4AF37]/25 bg-[#0A0A0A] px-3 py-2 text-sm"
                            >
                              <option value="/bridal-makeup">Bridal Makeup Page</option>
                              <option value="/party-makeup">Party Makeup Page</option>
                              <option value="/services">All Services Page</option>
                            </select>

                            <textarea
                              rows={2}
                              value={srv.description}
                              onChange={(e) =>
                                mutateDraft((p) => ({
                                  ...p,
                                  services: p.services.map((s) =>
                                    s.id === srv.id ? { ...s, description: e.target.value } : s
                                  ),
                                }))
                              }
                              placeholder="Description"
                              className="sm:col-span-2 rounded-lg border border-[#D4AF37]/25 bg-[#0A0A0A] px-3 py-2 text-xs"
                            />

                            {/* Optional Pricing Tiers (e.g. Classic / HD / Airbrush) */}
                            <div className="sm:col-span-2 rounded-xl border border-[#D4AF37]/20 bg-[#0A0A0A]/60 p-3 space-y-2">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#E6C86E]">
                                  Sub-Package Pricing Tiers (Optional)
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    mutateDraft((p) => ({
                                      ...p,
                                      services: p.services.map((s) =>
                                        s.id === srv.id
                                          ? {
                                              ...s,
                                              tiers: [
                                                ...(s.tiers || []),
                                                {
                                                  id: `tier-${Date.now()}`,
                                                  name: 'New Tier',
                                                  priceLabel: '₹0',
                                                },
                                              ],
                                            }
                                          : s
                                      ),
                                    }))
                                  }
                                  className="inline-flex items-center gap-1 rounded border border-[#D4AF37]/35 px-2.5 py-1 text-[11px] font-medium hover:border-[#D4AF37] cursor-pointer"
                                >
                                  <Plus className="h-3 w-3" />
                                  <span>Add Tier</span>
                                </button>
                              </div>
                              {srv.tiers && srv.tiers.length > 0 ? (
                                <div className="space-y-2">
                                  {srv.tiers.map((tier) => (
                                    <div key={tier.id} className="flex flex-wrap items-center gap-2">
                                      <input
                                        type="text"
                                        value={tier.name}
                                        onChange={(e) =>
                                          mutateDraft((p) => ({
                                            ...p,
                                            services: p.services.map((s) =>
                                              s.id === srv.id
                                                ? {
                                                    ...s,
                                                    tiers: (s.tiers || []).map((t) =>
                                                      t.id === tier.id
                                                        ? { ...t, name: e.target.value }
                                                        : t
                                                    ),
                                                  }
                                                : s
                                            ),
                                          }))
                                        }
                                        placeholder="Tier Name (e.g. HD Bridal Makeup)"
                                        className="min-w-[180px] flex-1 rounded-lg border border-[#D4AF37]/25 bg-[#141210] px-2.5 py-1.5 text-xs"
                                      />
                                      <input
                                        type="text"
                                        value={tier.priceLabel}
                                        onChange={(e) =>
                                          mutateDraft((p) => ({
                                            ...p,
                                            services: p.services.map((s) =>
                                              s.id === srv.id
                                                ? {
                                                    ...s,
                                                    tiers: (s.tiers || []).map((t) =>
                                                      t.id === tier.id
                                                        ? { ...t, priceLabel: e.target.value }
                                                        : t
                                                    ),
                                                  }
                                                : s
                                            ),
                                          }))
                                        }
                                        placeholder="Price (e.g. ₹10,000)"
                                        className="w-40 rounded-lg border border-[#D4AF37]/25 bg-[#141210] px-2.5 py-1.5 text-xs tabular-nums"
                                      />
                                      <button
                                        type="button"
                                        onClick={() =>
                                          mutateDraft((p) => ({
                                            ...p,
                                            services: p.services.map((s) =>
                                              s.id === srv.id
                                                ? {
                                                    ...s,
                                                    tiers: (s.tiers || []).filter(
                                                      (t) => t.id !== tier.id
                                                    ),
                                                  }
                                                : s
                                            ),
                                          }))
                                        }
                                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-rose-500/30 text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                                        aria-label="Remove tier"
                                      >
                                        <Trash2 className="h-3.5 w-3.5" />
                                      </button>
                                    </div>
                                  ))}
                                </div>
                              ) : (
                                <p className="text-[11px] text-[#FAF7F2]/55">
                                  Single-tier package — uses top Package Price field.
                                </p>
                              )}
                            </div>

                            <textarea
                              rows={3}
                              value={srv.highlights.join('\n')}
                              onChange={(e) =>
                                mutateDraft((p) => ({
                                  ...p,
                                  services: p.services.map((s) =>
                                    s.id === srv.id
                                      ? {
                                          ...s,
                                          highlights: e.target.value
                                            .split('\n')
                                            .map((x) => x.trim())
                                            .filter(Boolean),
                                        }
                                      : s
                                  ),
                                }))
                              }
                              placeholder="One highlight per line"
                              className="sm:col-span-2 rounded-lg border border-[#D4AF37]/25 bg-[#0A0A0A] px-3 py-2 text-xs"
                            />

                            <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-2 pt-1">
                              <div className="flex items-center gap-3">
                                <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={srv.enabled}
                                    onChange={(e) =>
                                      mutateDraft((p) => ({
                                        ...p,
                                        services: p.services.map((s) =>
                                          s.id === srv.id
                                            ? { ...s, enabled: e.target.checked }
                                            : s
                                        ),
                                      }))
                                    }
                                  />
                                  <span>Enabled on Website</span>
                                </label>

                                <button
                                  type="button"
                                  disabled={idx === 0}
                                  onClick={() =>
                                    mutateDraft((p) => {
                                      const next = [...p.services];
                                      [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                                      return {
                                        ...p,
                                        services: next.map((s, i) => ({ ...s, sortOrder: i + 1 })),
                                      };
                                    })
                                  }
                                  className="rounded border border-[#D4AF37]/30 px-2 py-1 text-xs disabled:opacity-40 cursor-pointer"
                                >
                                  Move Up
                                </button>
                                <button
                                  type="button"
                                  disabled={idx === draft.services.length - 1}
                                  onClick={() =>
                                    mutateDraft((p) => {
                                      const next = [...p.services];
                                      [next[idx + 1], next[idx]] = [next[idx], next[idx + 1]];
                                      return {
                                        ...p,
                                        services: next.map((s, i) => ({ ...s, sortOrder: i + 1 })),
                                      };
                                    })
                                  }
                                  className="rounded border border-[#D4AF37]/30 px-2 py-1 text-xs disabled:opacity-40 cursor-pointer"
                                >
                                  Move Down
                                </button>
                              </div>

                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmDelete({
                                    label: `Delete service "${srv.title}"?`,
                                    onConfirm: () =>
                                      mutateDraft((p) => ({
                                        ...p,
                                        services: p.services.filter((s) => s.id !== srv.id),
                                      })),
                                  })
                                }
                                className="inline-flex items-center gap-1 text-xs font-medium text-rose-400 cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                <span>Delete Service</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 2: APPOINTMENTS & INQUIRIES */}
              {activeTab === 'bookings' && (
                <div className="space-y-4">
                  <div className="flex flex-col gap-3 rounded-2xl border border-[#D4AF37]/25 bg-[#141210] p-5 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h2 className="font-display text-2xl font-semibold">
                        Studio Appointments &amp; Inquiries
                      </h2>
                      <p className="text-xs text-[#FAF7F2]/65">
                        View and manage customer appointment requests from the website and AI Chatbot, or add phone/walk-in inquiries.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={openNewAppointmentEntry}
                        className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold btn-champagne cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>New Appointment</span>
                      </button>
                      <div className="relative">
                        <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-[#FAF7F2]/45" />
                        <input
                          type="text"
                          value={bookingSearch}
                          onChange={(e) => setBookingSearch(e.target.value)}
                          placeholder="Search ID, client, mobile..."
                          className="rounded-lg border border-[#D4AF37]/30 bg-[#0A0A0A] pl-8 pr-3 py-1.5 text-xs"
                        />
                      </div>
                      <select
                        value={bookingStatusFilter}
                        onChange={(e) => setBookingStatusFilter(e.target.value)}
                        className="rounded-lg border border-[#D4AF37]/30 bg-[#0A0A0A] px-3 py-1.5 text-xs"
                      >
                        <option value="ALL">All Statuses</option>
                        {WORKFLOW_OPTIONS.map((w) => (
                          <option key={w} value={w}>
                            {w}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="overflow-x-auto rounded-2xl border border-[#D4AF37]/25 bg-[#141210]">
                    <table className="w-full min-w-[920px] border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-[#D4AF37]/25 bg-[#1B1814] text-[11px] uppercase tracking-wider text-[#FAF7F2]/80">
                          <th className="px-4 py-3">Ref ID</th>
                          <th className="px-4 py-3">Client</th>
                          <th className="px-4 py-3">Mobile</th>
                          <th className="px-4 py-3">Event Date</th>
                          <th className="px-4 py-3">Service / Package</th>
                          <th className="px-4 py-3">Location</th>
                          <th className="px-4 py-3">Source</th>
                          <th className="px-4 py-3">Notes</th>
                          <th className="px-4 py-3">Status &amp; Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#D4AF37]/15">
                        {filteredBookings.map((b) => (
                          <tr key={b.id} className="hover:bg-[#1A1815]">
                            <td className="px-4 py-3 font-semibold tabular-nums whitespace-nowrap">
                              {b.id}
                            </td>
                            <td className="px-4 py-3 font-medium whitespace-nowrap">{b.client}</td>
                            <td className="px-4 py-3 tabular-nums whitespace-nowrap">{b.mobile}</td>
                            <td className="px-4 py-3 tabular-nums whitespace-nowrap">{b.eventDate || '—'}</td>
                            <td className="px-4 py-3 max-w-[200px] truncate" title={b.package}>
                              {b.package}
                            </td>
                            <td className="px-4 py-3 text-[#FAF7F2]/75">{b.eventLocation || '—'}</td>
                            <td className="px-4 py-3 capitalize text-[#FAF7F2]/70">
                              {b.source || 'website'}
                            </td>
                            <td className="px-4 py-3 max-w-[180px] truncate text-[#FAF7F2]/70" title={b.notes}>
                              {b.notes || '—'}
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap">
                              <div className="flex items-center gap-2">
                                <select
                                  value={b.workflowStatus || 'New Booking'}
                                  onChange={(e) =>
                                    handleQuickWorkflowChange(
                                      b.id,
                                      e.target.value as BookingWorkflowStatus
                                    )
                                  }
                                  className="rounded border border-[#D4AF37]/30 bg-[#0A0A0A] px-2 py-1 text-[11px]"
                                >
                                  {WORKFLOW_OPTIONS.map((w) => (
                                    <option key={w} value={w}>
                                      {w}
                                    </option>
                                  ))}
                                </select>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setBookingModalMode('edit');
                                    setEditingBooking(b);
                                  }}
                                  className="rounded border border-[#D4AF37]/35 px-2.5 py-1 text-[11px] font-medium hover:border-[#D4AF37] cursor-pointer"
                                >
                                  Edit
                                </button>
                                {role === 'Owner' && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setConfirmDelete({
                                        label: `Delete appointment ${b.id} (${b.client})?`,
                                        onConfirm: async () => {
                                          try {
                                            await deleteAdminStudioBooking(token, b.id);
                                            setBookings((prev) => prev.filter((x) => x.id !== b.id));
                                            showSuccess(`Appointment ${b.id} removed.`);
                                          } catch (err) {
                                            showError(
                                              err instanceof Error ? err.message : 'Delete failed.'
                                            );
                                          }
                                        },
                                      })
                                    }
                                    className="text-rose-400 hover:text-rose-500 cursor-pointer"
                                    aria-label={`Delete ${b.id}`}
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                        {filteredBookings.length === 0 && (
                          <tr>
                            <td
                              colSpan={9}
                              className="px-4 py-8 text-center text-xs text-[#FAF7F2]/60"
                            >
                              No appointment requests recorded yet. Click &ldquo;New Appointment&rdquo; to add a manual inquiry, or requests from the website booking form and AI Chatbot will appear here automatically.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* TAB 8: GOOGLE MAPS SETTINGS */}
              {activeTab === 'maps' && (
                <div className="space-y-6 rounded-2xl border border-[#D4AF37]/25 bg-[#141210] p-6">
                  <h2 className="font-display text-2xl font-semibold border-b border-[#D4AF37]/15 pb-3">
                    Google Maps &amp; Studio Location Settings
                  </h2>
                  <div className="space-y-4">
                    <div>
                      <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider">
                        Studio Display Address
                      </label>
                      <textarea
                        rows={2}
                        value={draft.maps.studioAddress}
                        onChange={(e) =>
                          mutateDraft((p) => ({
                            ...p,
                            maps: { ...p.maps, studioAddress: e.target.value },
                          }))
                        }
                        className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3.5 py-2.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider">
                        Google Maps Profile URL
                      </label>
                      <input
                        type="url"
                        value={draft.maps.googleMapsUrl}
                        onChange={(e) =>
                          mutateDraft((p) => ({
                            ...p,
                            maps: { ...p.maps, googleMapsUrl: e.target.value },
                          }))
                        }
                        className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3.5 py-2.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider">
                        Google Maps Embed URL (`iframe src`)
                      </label>
                      <input
                        type="url"
                        value={draft.maps.googleMapsEmbedUrl}
                        onChange={(e) =>
                          mutateDraft((p) => ({
                            ...p,
                            maps: { ...p.maps, googleMapsEmbedUrl: e.target.value },
                          }))
                        }
                        className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3.5 py-2.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider">
                        Get Directions URL
                      </label>
                      <input
                        type="url"
                        value={draft.maps.directionsUrl}
                        onChange={(e) =>
                          mutateDraft((p) => ({
                            ...p,
                            maps: { ...p.maps, directionsUrl: e.target.value },
                          }))
                        }
                        className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3.5 py-2.5 text-sm"
                      />
                    </div>

                    {role === 'Owner' && (
                      <div className="rounded-xl border border-[#D4AF37]/25 bg-[#1B1814] p-4 space-y-2.5">
                        <p className="text-xs font-semibold uppercase tracking-wider">
                          Optional Server-Side Google Maps API Key ({draft.maps.hasCustomApiKey ? 'Configured' : 'Using Standard Free Embed'})
                        </p>
                        <div className="flex gap-2">
                          <input
                            type="password"
                            value={mapsKeyInput}
                            onChange={(e) => setMapsKeyInput(e.target.value)}
                            placeholder="Paste new Google Maps API Key (never returned to browser)"
                            className="flex-1 rounded-lg border border-[#D4AF37]/30 bg-[#141210] px-3 py-2 text-xs"
                          />
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await saveAdminSecrets(token, { googleMapsApiKey: mapsKeyInput });
                                setMapsKeyInput('');
                                showSuccess('Google Maps API key saved securely on server.');
                              } catch (err) {
                                showError(err instanceof Error ? err.message : 'Save failed.');
                              }
                            }}
                            className="rounded-lg px-4 py-2 text-xs font-semibold btn-champagne cursor-pointer"
                          >
                            Save Key
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 9: GOOGLE REVIEWS SETTINGS */}
              {activeTab === 'reviews' && (
                <div className="space-y-6">
                  <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#141210] p-6 space-y-4">
                    <h2 className="font-display text-2xl font-semibold">
                      Google Reviews Configuration (Verified Entries Only)
                    </h2>
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      <input
                        type="text"
                        value={draft.reviews.heading}
                        onChange={(e) =>
                          mutateDraft((p) => ({
                            ...p,
                            reviews: { ...p.reviews, heading: e.target.value },
                          }))
                        }
                        placeholder="Reviews Section Heading"
                        className="rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3.5 py-2.5 text-sm"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={draft.reviews.overallRatingText}
                          onChange={(e) =>
                            mutateDraft((p) => ({
                              ...p,
                              reviews: { ...p.reviews, overallRatingText: e.target.value },
                            }))
                          }
                          placeholder="Verified Rating (e.g. 5.0 ★)"
                          className="rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3 py-2.5 text-xs"
                        />
                        <input
                          type="text"
                          value={draft.reviews.totalReviewsText}
                          onChange={(e) =>
                            mutateDraft((p) => ({
                              ...p,
                              reviews: { ...p.reviews, totalReviewsText: e.target.value },
                            }))
                          }
                          placeholder="Review Count Label"
                          className="rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3 py-2.5 text-xs"
                        />
                      </div>
                      <input
                        type="url"
                        value={draft.reviews.googleReviewWriteUrl}
                        onChange={(e) =>
                          mutateDraft((p) => ({
                            ...p,
                            reviews: { ...p.reviews, googleReviewWriteUrl: e.target.value },
                          }))
                        }
                        placeholder="Write a Google Review URL"
                        className="rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3.5 py-2.5 text-sm"
                      />
                      <input
                        type="url"
                        value={draft.reviews.googleReviewAllUrl}
                        onChange={(e) =>
                          mutateDraft((p) => ({
                            ...p,
                            reviews: { ...p.reviews, googleReviewAllUrl: e.target.value },
                          }))
                        }
                        placeholder="View All Google Reviews URL"
                        className="rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3.5 py-2.5 text-sm"
                      />
                    </div>

                    <div className="pt-2 flex items-center justify-between">
                      <p className="text-xs text-[#FAF7F2]/70">
                        Add real verified client reviews copied from your Google Business Profile:
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          mutateDraft((p) => ({
                            ...p,
                            reviews: {
                              ...p.reviews,
                              reviews: [
                                ...p.reviews.reviews,
                                {
                                  id: `rev-${Date.now()}`,
                                  reviewerName: 'Verified Google Client',
                                  rating: 5,
                                  reviewDate: '',
                                  reviewText: '',
                                  sourceLabel: 'Google Review',
                                },
                              ],
                            },
                          }))
                        }
                        className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold btn-champagne cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Add Genuine Review</span>
                      </button>
                    </div>

                    <div className="space-y-3">
                      {draft.reviews.reviews.map((rev) => (
                        <div
                          key={rev.id}
                          className="rounded-xl border border-[#D4AF37]/25 bg-[#0A0A0A] p-4 space-y-2.5"
                        >
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                            <input
                              type="text"
                              value={rev.reviewerName}
                              onChange={(e) =>
                                mutateDraft((p) => ({
                                  ...p,
                                  reviews: {
                                    ...p.reviews,
                                    reviews: p.reviews.reviews.map((r) =>
                                      r.id === rev.id ? { ...r, reviewerName: e.target.value } : r
                                    ),
                                  },
                                }))
                              }
                              placeholder="Reviewer Name"
                              className="rounded-lg border border-[#D4AF37]/25 bg-[#141210] px-3 py-1.5 text-xs"
                            />
                            <select
                              value={rev.rating}
                              onChange={(e) =>
                                mutateDraft((p) => ({
                                  ...p,
                                  reviews: {
                                    ...p.reviews,
                                    reviews: p.reviews.reviews.map((r) =>
                                      r.id === rev.id
                                        ? { ...r, rating: Number(e.target.value) }
                                        : r
                                    ),
                                  },
                                }))
                              }
                              className="rounded-lg border border-[#D4AF37]/25 bg-[#141210] px-3 py-1.5 text-xs"
                            >
                              {[5, 4, 3, 2, 1].map((n) => (
                                <option key={n} value={n}>
                                  {n} Stars
                                </option>
                              ))}
                            </select>
                            <div className="flex gap-2">
                              <input
                                type="text"
                                value={rev.reviewDate}
                                onChange={(e) =>
                                  mutateDraft((p) => ({
                                    ...p,
                                    reviews: {
                                      ...p.reviews,
                                      reviews: p.reviews.reviews.map((r) =>
                                        r.id === rev.id ? { ...r, reviewDate: e.target.value } : r
                                      ),
                                    },
                                  }))
                                }
                                placeholder="Date (e.g. Nov 2025)"
                                className="flex-1 rounded-lg border border-[#D4AF37]/25 bg-[#141210] px-3 py-1.5 text-xs"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  mutateDraft((p) => ({
                                    ...p,
                                    reviews: {
                                      ...p.reviews,
                                      reviews: p.reviews.reviews.filter((r) => r.id !== rev.id),
                                    },
                                  }))
                                }
                                className="text-rose-400 cursor-pointer"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </div>
                          <textarea
                            rows={2}
                            value={rev.reviewText}
                            onChange={(e) =>
                              mutateDraft((p) => ({
                                ...p,
                                reviews: {
                                  ...p.reviews,
                                  reviews: p.reviews.reviews.map((r) =>
                                    r.id === rev.id ? { ...r, reviewText: e.target.value } : r
                                  ),
                                },
                              }))
                            }
                            placeholder="Exact Google review quote..."
                            className="w-full rounded-lg border border-[#D4AF37]/25 bg-[#141210] px-3 py-1.5 text-xs"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 10: CHATBOT MANAGEMENT */}
              {activeTab === 'chatbot' && (
                <div className="space-y-6 rounded-2xl border border-[#D4AF37]/25 bg-[#141210] p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D4AF37]/15 pb-3">
                    <div>
                      <h2 className="font-display text-2xl font-semibold">
                        AI Studio Receptionist Settings
                      </h2>
                      <p className="mt-0.5 text-xs text-[#FAF7F2]/65">
                        AI Provider Status:{' '}
                        <span
                          className={`font-semibold ${
                            draft.chatbot.aiProviderConfigured
                              ? 'text-emerald-400 '
                              : 'text-amber-400 '
                          }`}
                        >
                          {draft.chatbot.aiProviderConfigured
                            ? 'Configured & Active (Live AI + Studio Calendar)'
                            : 'Not Configured — Add GEMINI_API_KEY below or in environment secrets'}
                        </span>
                      </p>
                    </div>
                    <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={draft.chatbot.enabled}
                        onChange={(e) =>
                          mutateDraft((p) => ({
                            ...p,
                            chatbot: { ...p.chatbot, enabled: e.target.checked },
                          }))
                        }
                      />
                      <span>Chatbot Enabled</span>
                    </label>
                  </div>

                  {!draft.chatbot.aiProviderConfigured && (
                    <div className="flex items-start gap-3 rounded-xl border border-amber-500/45 bg-amber-500/10 p-4 text-xs text-amber-200">
                      <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                      <p className="leading-relaxed">
                        AI responses require an active Gemini API key. Configure{' '}
                        <code className="font-mono">GEMINI_API_KEY</code> in your runtime secrets or save an Owner override key below.
                      </p>
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-medium uppercase tracking-wider">
                        Assistant Display Name
                      </label>
                      <input
                        type="text"
                        value={draft.chatbot.assistantName}
                        onChange={(e) =>
                          mutateDraft((p) => ({
                            ...p,
                            chatbot: { ...p.chatbot, assistantName: e.target.value },
                          }))
                        }
                        className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3.5 py-2.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium uppercase tracking-wider">
                        Language Preference
                      </label>
                      <select
                        value={draft.chatbot.languagePreference}
                        onChange={(e) =>
                          mutateDraft((p) => ({
                            ...p,
                            chatbot: {
                              ...p.chatbot,
                              languagePreference: e.target.value as StudioCMSData['chatbot']['languagePreference'],
                            },
                          }))
                        }
                        className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3.5 py-2.5 text-sm"
                      >
                        <option value="Hinglish / Hindi / English">Hinglish / Hindi / English</option>
                        <option value="Hindi Primary">Hindi Primary</option>
                        <option value="English Primary">English Primary</option>
                      </select>
                    </div>
                    <div className="md:col-span-2">
                      <label className="mb-1 block text-xs font-medium uppercase tracking-wider">
                        Welcome Message
                      </label>
                      <textarea
                        rows={2}
                        value={draft.chatbot.welcomeMessage}
                        onChange={(e) =>
                          mutateDraft((p) => ({
                            ...p,
                            chatbot: { ...p.chatbot, welcomeMessage: e.target.value },
                          }))
                        }
                        className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3.5 py-2.5 text-sm"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="mb-1 block text-xs font-medium uppercase tracking-wider">
                        Booking &amp; Policy Instructions for AI
                      </label>
                      <textarea
                        rows={2}
                        value={draft.chatbot.bookingInstructions}
                        onChange={(e) =>
                          mutateDraft((p) => ({
                            ...p,
                            chatbot: { ...p.chatbot, bookingInstructions: e.target.value },
                          }))
                        }
                        className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3.5 py-2.5 text-sm"
                      />
                    </div>
                  </div>

                  {/* Custom Q&A Pairs */}
                  <div className="space-y-3 pt-2">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-semibold">Custom Studio Knowledge Q&amp;A</h3>
                      <button
                        type="button"
                        onClick={() =>
                          mutateDraft((p) => ({
                            ...p,
                            chatbot: {
                              ...p.chatbot,
                              customQaPairs: [
                                ...p.chatbot.customQaPairs,
                                { id: `qa-${Date.now()}`, question: '', answer: '' },
                              ],
                            },
                          }))
                        }
                        className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold btn-champagne cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Add Q&amp;A</span>
                      </button>
                    </div>
                    {draft.chatbot.customQaPairs.map((qa) => (
                      <div
                        key={qa.id}
                        className="grid grid-cols-1 gap-2 rounded-xl border border-[#D4AF37]/20 bg-[#0A0A0A] p-3 md:grid-cols-12"
                      >
                        <input
                          type="text"
                          value={qa.question}
                          onChange={(e) =>
                            mutateDraft((p) => ({
                              ...p,
                              chatbot: {
                                ...p.chatbot,
                                customQaPairs: p.chatbot.customQaPairs.map((x) =>
                                  x.id === qa.id ? { ...x, question: e.target.value } : x
                                ),
                              },
                            }))
                          }
                          placeholder="Customer Question"
                          className="md:col-span-5 rounded-lg border border-[#D4AF37]/25 bg-[#141210] px-3 py-1.5 text-xs"
                        />
                        <input
                          type="text"
                          value={qa.answer}
                          onChange={(e) =>
                            mutateDraft((p) => ({
                              ...p,
                              chatbot: {
                                ...p.chatbot,
                                customQaPairs: p.chatbot.customQaPairs.map((x) =>
                                  x.id === qa.id ? { ...x, answer: e.target.value } : x
                                ),
                              },
                            }))
                          }
                          placeholder="Verified Studio Answer"
                          className="md:col-span-6 rounded-lg border border-[#D4AF37]/25 bg-[#141210] px-3 py-1.5 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            mutateDraft((p) => ({
                              ...p,
                              chatbot: {
                                ...p.chatbot,
                                customQaPairs: p.chatbot.customQaPairs.filter(
                                  (x) => x.id !== qa.id
                                ),
                              },
                            }))
                          }
                          className="md:col-span-1 flex items-center justify-center text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>

                  {role === 'Owner' && (
                    <div className="rounded-xl border border-[#D4AF37]/25 bg-[#1B1814] p-4 space-y-2.5">
                      <p className="text-xs font-semibold uppercase tracking-wider">
                        Gemini AI Provider Key Override ({draft.chatbot.hasCustomProviderKey ? 'Custom Key Saved' : 'Using Runtime Secret'})
                      </p>
                      <div className="flex gap-2">
                        <input
                          type="password"
                          value={geminiKeyInput}
                          onChange={(e) => setGeminiKeyInput(e.target.value)}
                          placeholder="Paste Gemini API Key (stored strictly server-side)"
                          className="flex-1 rounded-lg border border-[#D4AF37]/30 bg-[#141210] px-3 py-2 text-xs"
                        />
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await saveAdminSecrets(token, { geminiApiKey: geminiKeyInput });
                              setGeminiKeyInput('');
                              showSuccess('Gemini AI API key saved securely on server.');
                            } catch (err) {
                              showError(err instanceof Error ? err.message : 'Save failed.');
                            }
                          }}
                          className="rounded-lg px-4 py-2 text-xs font-semibold btn-champagne cursor-pointer"
                        >
                          Save Key
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 11: CUSTOMER CONVERSATIONS */}
              {activeTab === 'conversations' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#D4AF37]/25 bg-[#141210] p-5">
                    <h2 className="font-display text-2xl font-semibold">
                      Customer Chatbot Conversations ({conversations.length})
                    </h2>
                    <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                      <input
                        type="checkbox"
                        checked={onlyUnansweredChats}
                        onChange={(e) => setOnlyUnansweredChats(e.target.checked)}
                      />
                      <span>Show Unanswered Only</span>
                    </label>
                  </div>

                  {conversations.length === 0 ? (
                    <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#141210] p-8 text-center text-sm text-[#FAF7F2]/65">
                      No chatbot conversations recorded yet.
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {conversations
                        .filter((c) => !onlyUnansweredChats || c.unanswered)
                        .map((conv) => (
                          <div
                            key={conv.id}
                            className="rounded-2xl border border-[#D4AF37]/25 bg-[#141210] p-5 space-y-3"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D4AF37]/15 pb-2.5 text-xs">
                              <span className="font-semibold tabular-nums">
                                Session: {conv.sessionId}
                              </span>
                              <div className="flex items-center gap-2">
                                {conv.unanswered && (
                                  <span className="rounded bg-amber-500/20 px-2 py-0.5 text-[11px] font-semibold text-amber-300">
                                    Needs Follow-up
                                  </span>
                                )}
                                <span className="text-[#FAF7F2]/55 tabular-nums">
                                  {new Date(conv.updatedAt).toLocaleString()}
                                </span>
                              </div>
                            </div>
                            <div className="space-y-2 max-h-60 overflow-y-auto">
                              {conv.messages.map((m, idx) => (
                                <div
                                  key={idx}
                                  className={`rounded-lg px-3 py-2 text-xs ${
                                    m.role === 'user'
                                      ? 'bg-[#1B1814] '
                                      : 'border border-[#D4AF37]/20'
                                  }`}
                                >
                                  <span className="font-semibold uppercase mr-2">{m.role}:</span>
                                  <span>{m.text}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        ))}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 12: TESTIMONIALS & FAQS */}
              {activeTab === 'faqs' && (
                <div className="space-y-6 rounded-2xl border border-[#D4AF37]/25 bg-[#141210] p-6">
                  <div className="flex items-center justify-between border-b border-[#D4AF37]/15 pb-3">
                    <div>
                      <h2 className="font-display text-2xl font-semibold">
                        Frequently Asked Questions
                      </h2>
                      <p className="text-xs text-[#FAF7F2]/65">
                        Managed FAQs appear on Home &amp; Services pages and also train the AI Chatbot.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        mutateDraft((p) => ({
                          ...p,
                          faqs: [
                            ...p.faqs,
                            { id: `faq-${Date.now()}`, question: '', answer: '' },
                          ],
                        }))
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold btn-champagne cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add FAQ</span>
                    </button>
                  </div>

                  {draft.faqs.length === 0 ? (
                    <p className="text-sm text-[#FAF7F2]/65">
                      No FAQs added yet. Click &ldquo;Add FAQ&rdquo; to publish verified studio answers.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {draft.faqs.map((faq) => (
                        <div
                          key={faq.id}
                          className="rounded-xl border border-[#D4AF37]/25 bg-[#0A0A0A] p-4 space-y-2.5"
                        >
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              value={faq.question}
                              onChange={(e) =>
                                mutateDraft((p) => ({
                                  ...p,
                                  faqs: p.faqs.map((f) =>
                                    f.id === faq.id ? { ...f, question: e.target.value } : f
                                  ),
                                }))
                              }
                              placeholder="Question"
                              className="flex-1 rounded-lg border border-[#D4AF37]/25 bg-[#141210] px-3 py-2 text-sm font-semibold"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                mutateDraft((p) => ({
                                  ...p,
                                  faqs: p.faqs.filter((f) => f.id !== faq.id),
                                }))
                              }
                              className="text-rose-400 cursor-pointer"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                          <textarea
                            rows={2}
                            value={faq.answer}
                            onChange={(e) =>
                              mutateDraft((p) => ({
                                ...p,
                                faqs: p.faqs.map((f) =>
                                  f.id === faq.id ? { ...f, answer: e.target.value } : f
                                ),
                              }))
                            }
                            placeholder="Verified Answer"
                            className="w-full rounded-lg border border-[#D4AF37]/25 bg-[#141210] px-3 py-2 text-xs"
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 13: CONTACT SETTINGS */}
              {activeTab === 'contact' && (
                <div className="space-y-4 rounded-2xl border border-[#D4AF37]/25 bg-[#141210] p-6">
                  <h2 className="font-display text-2xl font-semibold border-b border-[#D4AF37]/15 pb-3">
                    Contact Details, Opening Hours &amp; Social Media
                  </h2>
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-medium uppercase tracking-wider">
                        Phone Number (10 digits)
                      </label>
                      <input
                        type="text"
                        value={draft.content.phoneDisplay}
                        onChange={(e) =>
                          mutateDraft((p) => ({
                            ...p,
                            content: { ...p.content, phoneDisplay: e.target.value },
                          }))
                        }
                        className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3.5 py-2.5 text-sm tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium uppercase tracking-wider">
                        WhatsApp Number (with country code, e.g. 919580494058)
                      </label>
                      <input
                        type="text"
                        value={draft.content.whatsappNumber}
                        onChange={(e) =>
                          mutateDraft((p) => ({
                            ...p,
                            content: { ...p.content, whatsappNumber: e.target.value },
                          }))
                        }
                        className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3.5 py-2.5 text-sm tabular-nums"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="mb-1 block text-xs font-medium uppercase tracking-wider">
                        Studio Address
                      </label>
                      <input
                        type="text"
                        value={draft.content.address}
                        onChange={(e) =>
                          mutateDraft((p) => ({
                            ...p,
                            content: { ...p.content, address: e.target.value },
                          }))
                        }
                        className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3.5 py-2.5 text-sm"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="mb-1 block text-xs font-medium uppercase tracking-wider">
                        Opening Hours
                      </label>
                      <input
                        type="text"
                        value={draft.content.openingHours}
                        onChange={(e) =>
                          mutateDraft((p) => ({
                            ...p,
                            content: { ...p.content, openingHours: e.target.value },
                          }))
                        }
                        className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3.5 py-2.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium uppercase tracking-wider">
                        Instagram Handle
                      </label>
                      <input
                        type="text"
                        value={draft.content.instagramHandle}
                        onChange={(e) =>
                          mutateDraft((p) => ({
                            ...p,
                            content: { ...p.content, instagramHandle: e.target.value },
                          }))
                        }
                        className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3.5 py-2.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium uppercase tracking-wider">
                        Instagram URL
                      </label>
                      <input
                        type="url"
                        value={draft.content.instagramUrl}
                        onChange={(e) =>
                          mutateDraft((p) => ({
                            ...p,
                            content: { ...p.content, instagramUrl: e.target.value },
                          }))
                        }
                        className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3.5 py-2.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium uppercase tracking-wider">
                        Facebook URL (Optional)
                      </label>
                      <input
                        type="url"
                        value={draft.content.facebookUrl}
                        onChange={(e) =>
                          mutateDraft((p) => ({
                            ...p,
                            content: { ...p.content, facebookUrl: e.target.value },
                          }))
                        }
                        className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3.5 py-2.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium uppercase tracking-wider">
                        YouTube URL (Optional)
                      </label>
                      <input
                        type="url"
                        value={draft.content.youtubeUrl}
                        onChange={(e) =>
                          mutateDraft((p) => ({
                            ...p,
                            content: { ...p.content, youtubeUrl: e.target.value },
                          }))
                        }
                        className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3.5 py-2.5 text-sm"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="mb-1 block text-xs font-medium uppercase tracking-wider">
                        Bilingual Booking Instruction Note
                      </label>
                      <textarea
                        rows={2}
                        value={draft.content.bookingNoteBilingual}
                        onChange={(e) =>
                          mutateDraft((p) => ({
                            ...p,
                            content: { ...p.content, bookingNoteBilingual: e.target.value },
                          }))
                        }
                        className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3.5 py-2.5 text-sm"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 14: WEBSITE APPEARANCE (DARK MODE LOCKED) */}
              {activeTab === 'appearance' && (
                <div className="space-y-4 rounded-2xl border border-[#D4AF37]/25 bg-[#141210] p-6">
                  <h2 className="font-display text-2xl font-semibold border-b border-[#D4AF37]/15 pb-3 text-[#FAF7F2]">
                    Website Theme &amp; Announcement Display
                  </h2>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#FAF7F2]/75">
                        Studio Website Theme
                      </label>
                      <div className="rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3.5 py-2.5 text-sm text-[#E6C86E] font-medium">
                        Luxury Obsidian &amp; Gold (Permanent Dark Mode Only)
                      </div>
                    </div>
                    <div className="flex items-end pb-2">
                      <label className="inline-flex items-center gap-2 text-sm font-medium text-[#FAF7F2] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={draft.appearance.showAnnouncementBar}
                          onChange={(e) =>
                            mutateDraft((p) => ({
                              ...p,
                              appearance: {
                                ...p.appearance,
                                showAnnouncementBar: e.target.checked,
                              },
                            }))
                          }
                        />
                        <span>Display Top Offer Announcement Bar when Active</span>
                      </label>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB: ADMIN PROFILE */}
              {activeTab === 'profile' && (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!token) return;
                    setProfileSaving(true);
                    try {
                      const res = await updateAdminProfile(token, adminProfile);
                      setAdminProfile(res.adminProfile);
                      showSuccess('Admin profile saved.');
                    } catch (err) {
                      showError(err instanceof Error ? err.message : 'Failed to save admin profile.');
                    } finally {
                      setProfileSaving(false);
                    }
                  }}
                  className="space-y-6 rounded-2xl border border-[#D4AF37]/25 bg-[#141210] p-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D4AF37]/15 pb-3">
                    <div>
                      <h2 className="font-display text-2xl font-semibold">Admin Profile</h2>
                      <p className="text-xs text-[#FAF7F2]/65">
                        Manage owner / administrator contact info and studio branch details ({role || 'Owner'} Role).
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('settings')}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/35 px-3 py-1.5 text-xs font-medium hover:border-[#D4AF37] cursor-pointer"
                    >
                      <KeyRound className="h-3.5 w-3.5 text-[#E6C86E]" />
                      <span>Passcode &amp; Security</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider">
                        Display Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={adminProfile.displayName}
                        onChange={(e) =>
                          setAdminProfile((p) => ({ ...p, displayName: e.target.value }))
                        }
                        className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3.5 py-2.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider">
                        Role Title
                      </label>
                      <input
                        type="text"
                        value={adminProfile.roleTitle}
                        onChange={(e) =>
                          setAdminProfile((p) => ({ ...p, roleTitle: e.target.value }))
                        }
                        className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3.5 py-2.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider">
                        Admin Email
                      </label>
                      <input
                        type="email"
                        value={adminProfile.email}
                        onChange={(e) =>
                          setAdminProfile((p) => ({ ...p, email: e.target.value }))
                        }
                        className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3.5 py-2.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider">
                        Contact Phone
                      </label>
                      <input
                        type="text"
                        value={adminProfile.phone}
                        onChange={(e) =>
                          setAdminProfile((p) => ({ ...p, phone: e.target.value }))
                        }
                        className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3.5 py-2.5 text-sm tabular-nums"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider">
                        Studio Branch
                      </label>
                      <input
                        type="text"
                        value={adminProfile.studioBranch}
                        onChange={(e) =>
                          setAdminProfile((p) => ({ ...p, studioBranch: e.target.value }))
                        }
                        className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3.5 py-2.5 text-sm"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider">
                        Short Bio
                      </label>
                      <textarea
                        rows={3}
                        value={adminProfile.bio}
                        onChange={(e) =>
                          setAdminProfile((p) => ({ ...p, bio: e.target.value }))
                        }
                        className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3.5 py-2.5 text-sm"
                      />
                    </div>
                  </div>

                  {role === 'Owner' ? (
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={profileSaving}
                        className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-semibold btn-champagne cursor-pointer disabled:opacity-60"
                      >
                        <Save className="h-3.5 w-3.5" />
                        <span>{profileSaving ? 'Saving...' : 'Save Admin Profile'}</span>
                      </button>
                    </div>
                  ) : (
                    <p className="text-xs text-[#FAF7F2]/60">
                      Only the Owner role can modify Admin Profile details.
                    </p>
                  )}
                </form>
              )}

              {/* TAB 15: GENERAL SETTINGS, ROLES, BACKUP & LOGS */}
              {activeTab === 'settings' && (
                <div className="space-y-6">
                  {/* Backup & Restore */}
                  <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#141210] p-6 space-y-4">
                    <h2 className="font-display text-2xl font-semibold">
                      CMS Backup &amp; Restore
                    </h2>
                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            const backup = await downloadCmsBackup(token);
                            const blob = new Blob([JSON.stringify(backup, null, 2)], {
                              type: 'application/json',
                            });
                            const url = URL.createObjectURL(blob);
                            const a = document.createElement('a');
                            a.href = url;
                            a.download = `deepika-studio-backup-${new Date().toISOString().slice(0, 10)}.json`;
                            a.click();
                            URL.revokeObjectURL(url);
                            showSuccess('Studio backup JSON downloaded.');
                          } catch (err) {
                            showError(err instanceof Error ? err.message : 'Backup download failed.');
                          }
                        }}
                        className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold btn-champagne cursor-pointer"
                      >
                        <Download className="h-4 w-4" />
                        <span>Download Backup JSON</span>
                      </button>

                      {role === 'Owner' && (
                        <label className="inline-flex items-center gap-2 rounded-xl border border-[#D4AF37]/40 px-4 py-2.5 text-xs font-semibold cursor-pointer hover:border-[#D4AF37]">
                          <Upload className="h-4 w-4" />
                          <span>Restore from Backup JSON</span>
                          <input
                            type="file"
                            accept="application/json"
                            className="hidden"
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              try {
                                const text = await file.text();
                                const parsed = JSON.parse(text) as Record<string, unknown>;
                                await restoreCmsBackup(token, parsed);
                                await loadWorkspace();
                                onLiveCmsPublished();
                                showSuccess('CMS state restored from backup JSON.');
                              } catch (err) {
                                showError(
                                  err instanceof Error ? err.message : 'Invalid backup JSON.'
                                );
                              }
                            }}
                          />
                        </label>
                      )}
                    </div>
                  </div>

                  {/* Role Access & Notifications Webhook (Owner only) */}
                  {role === 'Owner' && (
                    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                      <div className="rounded-2xl border border-[#D4AF37]/30 bg-[#141210] p-6 space-y-5">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <h3 className="flex items-center gap-2 font-display text-xl font-semibold">
                              <KeyRound className="h-4 w-4 text-[#E6C86E]" />
                              <span>Admin 6-Digit PIN &amp; Security</span>
                            </h3>
                            <p className="mt-1 text-xs text-[#FAF7F2]/65">
                              {isDefaultPin
                                ? 'Default 6-digit PIN active — please update to your private PIN.'
                                : `Custom 6-digit PIN active${
                                    passcodeUpdatedAt
                                      ? ` · Updated ${new Date(passcodeUpdatedAt).toLocaleDateString()}`
                                      : ''
                                  } · Stays logged in until Sign Out`}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setShowSecurityCodes((v) => !v)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#D4AF37]/30 px-2.5 py-1.5 text-[11px] text-[#FAF7F2]/75 hover:border-[#D4AF37] cursor-pointer"
                          >
                            {showSecurityCodes ? (
                              <>
                                <EyeOff className="h-3.5 w-3.5" />
                                <span>Hide</span>
                              </>
                            ) : (
                              <>
                                <Eye className="h-3.5 w-3.5" />
                                <span>Show</span>
                              </>
                            )}
                          </button>
                        </div>

                        <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3.5 text-xs leading-relaxed text-emerald-100 space-y-1">
                          <p className="font-semibold text-emerald-200">
                            Synced Across Devices + Stay Logged In
                          </p>
                          <p className="text-emerald-100/85">
                            Your hashed 6-digit PIN is saved in Supabase with local backup. Once unlocked,
                            you stay logged in permanently until you tap <strong>Sign Out</strong>. Google Drive
                            uploads remain restricted to{' '}
                            <span className="font-semibold">{STUDIO_CONFIG.ADMIN_GDRIVE_EMAIL}</span>.
                          </p>
                        </div>

                        {/* Change 6-Digit PIN */}
                        <div className="space-y-2.5 border-t border-[#D4AF37]/15 pt-4">
                          <p className="text-xs font-semibold uppercase tracking-wider text-[#E6C86E]">
                            Change 6-Digit PIN
                          </p>
                          {token !== 'CLOUD_STATIC_GDRIVE' && (
                            <input
                              type={showSecurityCodes ? 'text' : 'password'}
                              inputMode="numeric"
                              maxLength={6}
                              value={currentOwnerPassInput}
                              onChange={(e) => setCurrentOwnerPassInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                              placeholder="Current 6-Digit PIN"
                              className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3 py-2 text-xs tabular-nums focus:border-[#D4AF37] focus:outline-none"
                            />
                          )}
                          <input
                            type={showSecurityCodes ? 'text' : 'password'}
                            inputMode="numeric"
                            maxLength={6}
                            value={newOwnerPassInput}
                            onChange={(e) => setNewOwnerPassInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                            placeholder="New 6-Digit PIN (numbers only)"
                            className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3 py-2 text-xs tabular-nums focus:border-[#D4AF37] focus:outline-none"
                          />
                          <input
                            type={showSecurityCodes ? 'text' : 'password'}
                            inputMode="numeric"
                            maxLength={6}
                            value={confirmNewOwnerPassInput}
                            onChange={(e) => setConfirmNewOwnerPassInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                            placeholder="Confirm New 6-Digit PIN"
                            className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3 py-2 text-xs tabular-nums focus:border-[#D4AF37] focus:outline-none"
                          />
                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            <button
                              type="button"
                              disabled={securitySaving !== 'idle'}
                              onClick={async () => {
                                if (token !== 'CLOUD_STATIC_GDRIVE' && currentOwnerPassInput.length !== 6) {
                                  showError('Enter your current 6-digit PIN first (or use Forgot PIN Google verify).');
                                  return;
                                }
                                if (newOwnerPassInput.length !== 6) {
                                  showError('New PIN must be exactly 6 digits (0-9).');
                                  return;
                                }
                                if (newOwnerPassInput !== confirmNewOwnerPassInput) {
                                  showError('New 6-digit PIN and confirm PIN do not match.');
                                  return;
                                }
                                setSecuritySaving('owner');
                                try {
                                  const res = await changeAdminPin({
                                    currentPin: currentOwnerPassInput,
                                    newPin: newOwnerPassInput,
                                    verifiedByGoogle: token === 'CLOUD_STATIC_GDRIVE',
                                  });
                                  setPasscodeUpdatedAt(res.passcodeUpdatedAt);
                                  setIsDefaultPin(false);
                                  setDismissDefaultPinNotice(true);
                                  setCurrentOwnerPassInput('');
                                  setNewOwnerPassInput('');
                                  setConfirmNewOwnerPassInput('');
                                  showSuccess(
                                    res.syncedToCloud
                                      ? '6-Digit Admin PIN updated & synced via Supabase!'
                                      : '6-Digit Admin PIN updated locally.'
                                  );
                                } catch (err) {
                                  showError(
                                    err instanceof Error ? err.message : 'Unable to change 6-digit PIN.'
                                  );
                                } finally {
                                  setSecuritySaving('idle');
                                }
                              }}
                              className="rounded-xl px-4 py-2 text-xs font-semibold btn-champagne cursor-pointer disabled:opacity-60"
                            >
                              {securitySaving === 'owner' ? 'Updating...' : 'Update 6-Digit PIN'}
                            </button>
                            <button
                              type="button"
                              onClick={() => openChangePinModal(false)}
                              className="rounded-xl border border-[#D4AF37]/35 px-3 py-2 text-xs font-medium text-[#E6C86E] hover:border-[#E6C86E] cursor-pointer"
                            >
                              Forgot PIN? Verify with Google
                            </button>
                          </div>
                        </div>
                      </div>

                      <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#141210] p-6 space-y-3">
                        <h3 className="font-display text-xl font-semibold">
                          Booking Alert Webhook &amp; Email
                        </h3>
                        <input
                          type="url"
                          value={webhookInput}
                          onChange={(e) => setWebhookInput(e.target.value)}
                          placeholder="WhatsApp / Automation Webhook URL (optional)"
                          className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3 py-2 text-xs"
                        />
                        <input
                          type="email"
                          value={notifyEmailInput}
                          onChange={(e) => setNotifyEmailInput(e.target.value)}
                          placeholder="Notification Email (optional)"
                          className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3 py-2 text-xs"
                        />
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await saveAdminSecrets(token, {
                                whatsappWebhookUrl: webhookInput,
                                notificationEmail: notifyEmailInput,
                              });
                              showSuccess('Alert integration settings saved on server.');
                            } catch (err) {
                              showError(err instanceof Error ? err.message : 'Save failed.');
                            }
                          }}
                          className="rounded-xl px-4 py-2 text-xs font-semibold btn-champagne cursor-pointer"
                        >
                          Save Alert Settings
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Server Error Logs */}
                  <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#141210] p-6 space-y-3">
                    <h3 className="font-display text-xl font-semibold">
                      System &amp; Sync Logs ({errorLogs.length})
                    </h3>
                    {errorLogs.length === 0 ? (
                      <p className="text-xs text-[#FAF7F2]/65">
                        No server errors logged.
                      </p>
                    ) : (
                      <div className="max-h-60 overflow-y-auto space-y-2 text-xs">
                        {errorLogs.map((log) => (
                          <div
                            key={log.id}
                            className="rounded-lg border border-rose-500/20 bg-rose-500/5 px-3 py-2"
                          >
                            <span className="font-semibold tabular-nums mr-2">
                              {new Date(log.timestamp).toLocaleString()}
                            </span>
                            <span className="font-semibold uppercase mr-2">[{log.scope}]</span>
                            <span>{log.message}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Datalist for appointment service suggestions */}
      <datalist id="appointment-service-suggestions">
        {(draft?.services || []).map((srv) => (
          <option key={srv.id} value={srv.title} />
        ))}
      </datalist>

      {/* Create / Edit Studio Appointment Modal */}
      {editingBooking && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A0A0A]/80 p-4 backdrop-blur-sm"
        >
          <form
            onSubmit={handleSaveBookingEdit}
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#D4AF37]/40 bg-[#141210] p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-[#D4AF37]/20 pb-3">
              <h3 className="font-display text-2xl font-semibold">
                {bookingModalMode === 'create'
                  ? 'New Appointment Inquiry'
                  : `Edit Appointment ${editingBooking.id}`}
              </h3>
              <button
                type="button"
                onClick={() => setEditingBooking(null)}
                className="cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
              {bookingModalMode === 'create' && (
                <div className="sm:col-span-2">
                  <label className="mb-1 block font-medium">Reference ID (Optional — auto-generated if blank)</label>
                  <input
                    type="text"
                    value={editingBooking.id}
                    onChange={(e) =>
                      setEditingBooking({ ...editingBooking, id: e.target.value })
                    }
                    placeholder="Auto-generated (e.g. BK-4821)"
                    className="w-full rounded-lg border border-[#D4AF37]/30 bg-[#0A0A0A] px-3 py-2"
                  />
                </div>
              )}
              <div>
                <label className="mb-1 block font-medium">Client Name *</label>
                <input
                  type="text"
                  required
                  value={editingBooking.client}
                  onChange={(e) =>
                    setEditingBooking({ ...editingBooking, client: e.target.value })
                  }
                  placeholder="Client full name"
                  className="w-full rounded-lg border border-[#D4AF37]/30 bg-[#0A0A0A] px-3 py-2"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium">Mobile *</label>
                <input
                  type="text"
                  required
                  value={editingBooking.mobile}
                  onChange={(e) =>
                    setEditingBooking({ ...editingBooking, mobile: e.target.value })
                  }
                  placeholder="10-digit mobile"
                  className="w-full rounded-lg border border-[#D4AF37]/30 bg-[#0A0A0A] px-3 py-2 tabular-nums"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium">Event Date</label>
                <input
                  type="date"
                  value={editingBooking.eventDate}
                  onChange={(e) =>
                    setEditingBooking({ ...editingBooking, eventDate: e.target.value })
                  }
                  className="w-full rounded-lg border border-[#D4AF37]/30 bg-[#0A0A0A] px-3 py-2"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium">Status</label>
                <select
                  value={editingBooking.workflowStatus || 'New Booking'}
                  onChange={(e) =>
                    setEditingBooking({
                      ...editingBooking,
                      workflowStatus: e.target.value as BookingWorkflowStatus,
                    })
                  }
                  className="w-full rounded-lg border border-[#D4AF37]/30 bg-[#0A0A0A] px-3 py-2"
                >
                  {WORKFLOW_OPTIONS.map((w) => (
                    <option key={w} value={w}>
                      {w}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block font-medium">Service / Package *</label>
                <input
                  type="text"
                  required
                  list="appointment-service-suggestions"
                  value={editingBooking.package}
                  onChange={(e) =>
                    setEditingBooking({ ...editingBooking, package: e.target.value })
                  }
                  placeholder="Select or type service package"
                  className="w-full rounded-lg border border-[#D4AF37]/30 bg-[#0A0A0A] px-3 py-2"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block font-medium">Venue / Location</label>
                <input
                  type="text"
                  value={editingBooking.eventLocation || ''}
                  onChange={(e) =>
                    setEditingBooking({ ...editingBooking, eventLocation: e.target.value })
                  }
                  placeholder="Studio (Barabanki) / Venue"
                  className="w-full rounded-lg border border-[#D4AF37]/30 bg-[#0A0A0A] px-3 py-2"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block font-medium">Notes</label>
                <textarea
                  rows={2}
                  value={editingBooking.notes || ''}
                  onChange={(e) =>
                    setEditingBooking({ ...editingBooking, notes: e.target.value })
                  }
                  placeholder="Preferred look, timing, skin prep notes..."
                  className="w-full rounded-lg border border-[#D4AF37]/30 bg-[#0A0A0A] px-3 py-2"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingBooking(null)}
                className="rounded-lg border border-[#D4AF37]/35 px-4 py-2 text-xs font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={bookingSaving}
                className="rounded-lg px-5 py-2 text-xs font-semibold btn-champagne cursor-pointer disabled:opacity-60"
              >
                {bookingSaving
                  ? 'Saving...'
                  : bookingModalMode === 'create'
                  ? 'Save Appointment'
                  : 'Update Appointment'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Confirmation Dialog for Destructive Deletes */}
      {confirmDelete && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A0A0A]/80 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-md rounded-2xl border border-rose-500/40 bg-[#141210] p-6 space-y-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 shrink-0 text-rose-400 mt-0.5" />
              <div>
                <h3 className="font-display text-xl font-semibold">Confirm Deletion</h3>
                <p className="mt-1 text-sm text-[#FAF7F2]/75">
                  {confirmDelete.label}
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="rounded-lg border border-[#D4AF37]/30 px-4 py-2 text-xs font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const fn = confirmDelete.onConfirm;
                  setConfirmDelete(null);
                  fn();
                }}
                className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-500 cursor-pointer"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Create / Change 6-Digit Admin PIN Modal */}
      {showPinModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-[#D4AF37]/45 bg-[#141210] p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <h3 className="flex items-center gap-2 font-display text-xl font-semibold text-[#E6C86E]">
                  <KeyRound className="h-5 w-5" />
                  <span>
                    {pinModalMode === 'create'
                      ? 'Create Your Own 6-Digit PIN'
                      : 'Change 6-Digit Admin PIN'}
                  </span>
                </h3>
                <p className="mt-1 text-xs text-[#FAF7F2]/65">
                  {pinModalMode === 'create'
                    ? 'Set your private 6-digit PIN to protect Studio Admin across all devices. You will stay logged in until you click Sign Out.'
                    : pinModalVerifiedByGoogle
                    ? `Verified via ${STUDIO_CONFIG.ADMIN_GDRIVE_EMAIL}. Set your new 6-digit PIN below.`
                    : 'Enter your current PIN (or verify with Google) to set a new 6-digit PIN.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowPinModal(false)}
                aria-label="Close change PIN modal"
                className="rounded-lg p-1 text-[#FAF7F2]/60 hover:bg-white/10 hover:text-[#FAF7F2] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveNewPinModal} className="space-y-3.5">
              {!pinModalVerifiedByGoogle && (
                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label className="text-[11px] font-medium uppercase tracking-wider text-[#FAF7F2]/75">
                      Current 6-Digit PIN
                    </label>
                    <button
                      type="button"
                      disabled={modalPinVerifyingGoogle}
                      onClick={async () => {
                        setModalPinVerifyingGoogle(true);
                        setModalPinError('');
                        try {
                          await signInWithGoogleDrive(true);
                          setPinModalVerifiedByGoogle(true);
                          setModalCurrentPin('');
                        } catch (err) {
                          setModalPinError(
                            err instanceof Error ? err.message : 'Google verification failed.'
                          );
                        } finally {
                          setModalPinVerifyingGoogle(false);
                        }
                      }}
                      className="text-[11px] font-medium text-[#E6C86E] hover:underline cursor-pointer disabled:opacity-50"
                    >
                      {modalPinVerifyingGoogle ? 'Verifying...' : 'Forgot? Verify with Google'}
                    </button>
                  </div>
                  <input
                    type={showModalPin ? 'text' : 'password'}
                    inputMode="numeric"
                    maxLength={6}
                    required
                    value={modalCurrentPin}
                    onChange={(e) => setModalCurrentPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="••••••"
                    className="w-full rounded-xl border border-[#D4AF37]/35 bg-[#0A0A0A] px-3.5 py-2.5 text-sm tracking-[0.35em] text-center font-bold tabular-nums focus:border-[#E6C86E] focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-[#FAF7F2]/75">
                  New 6-Digit PIN
                </label>
                <input
                  type={showModalPin ? 'text' : 'password'}
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={modalNewPin}
                  onChange={(e) => setModalNewPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="••••••"
                  className="w-full rounded-xl border border-[#D4AF37]/35 bg-[#0A0A0A] px-3.5 py-2.5 text-sm tracking-[0.35em] text-center font-bold tabular-nums focus:border-[#E6C86E] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-[#FAF7F2]/75">
                  Confirm New 6-Digit PIN
                </label>
                <input
                  type={showModalPin ? 'text' : 'password'}
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={modalConfirmPin}
                  onChange={(e) => setModalConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="••••••"
                  className="w-full rounded-xl border border-[#D4AF37]/35 bg-[#0A0A0A] px-3.5 py-2.5 text-sm tracking-[0.35em] text-center font-bold tabular-nums focus:border-[#E6C86E] focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-between text-[11px]">
                <button
                  type="button"
                  onClick={() => setShowModalPin((v) => !v)}
                  className="inline-flex items-center gap-1 text-[#FAF7F2]/65 hover:text-[#E6C86E] cursor-pointer"
                >
                  {showModalPin ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  <span>{showModalPin ? 'Hide digits' : 'Show digits'}</span>
                </button>
                <span className="text-[#FAF7F2]/50">Saved to Supabase + Local</span>
              </div>

              {modalPinError && (
                <p role="alert" className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-300">
                  {modalPinError}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPinModal(false)}
                  className="rounded-xl border border-[#D4AF37]/30 px-4 py-2 text-xs font-medium text-[#FAF7F2]/80 hover:border-[#D4AF37] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={modalPinSaving}
                  className="rounded-xl px-5 py-2 text-xs font-semibold btn-champagne cursor-pointer disabled:opacity-60"
                >
                  {modalPinSaving ? 'Saving PIN...' : 'Save New 6-Digit PIN'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Interactive Google Drive Media Manager Modal */}
      {driveModalContext && (
        <GoogleDriveMediaModal
          open={Boolean(driveModalContext)}
          onClose={() => setDriveModalContext(null)}
          categories={draft?.galleryCategories || ['Bridal Makeup', 'Party Makeup', 'Engagement Makeup']}
          defaultCategory={driveModalContext.defaultCategory}
          targetLabel={driveModalContext.targetLabel}
          allowVideo={driveModalContext.allowVideo}
          onSelectMedia={driveModalContext.onSelect}
          onSelectPair={driveModalContext.onSelectPair}
        />
      )}
    </section>
  );
};
