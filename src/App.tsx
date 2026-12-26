import React, { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import { CalendarCheck, Eye, MessageCircle } from 'lucide-react';
import { DEFAULT_ACADEMY_COURSES } from './data/academyCoursesData';
import {
  ACADEMY_BENEFITS,
  ACADEMY_MODULES,
  DEFAULT_STUDIO_TEAM,
  GALLERY_CATEGORIES,
  ORIGINAL_BRAND_ASSETS,
  ORIGINAL_GALLERY_ITEMS,
  STUDIO_INFO,
  VERIFIED_SERVICES,
  VERIFIED_TRANSFORMATIONS,
  resolveBundledStudioAssetUrl,
} from './data/originalStudioData';
import {
  AdminRole,
  fetchPublicCms,
  getDisplayGalleryCaption,
  getDisplayGalleryTitle,
} from './lib/studioApi';
import { signOutGoogleDrive } from './lib/googleDrive';
import {
  clearPersistentAdminSession,
  fetchAcademyCoursesFromSupabase,
  fetchSupabaseGalleryMedia,
  readPersistentAdminSession,
  writePersistentAdminSession,
} from './lib/supabaseClient';
import {
  AcademyCourseRecord,
  OriginalGalleryItem,
  PageRoute,
  StudioCMSData,
  StudioTeamCMS,
  SupabaseGalleryMediaRecord,
} from './types/studio';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import {
  AboutPage,
  AcademyPage,
  BookPage,
  BridalMakeupPage,
  CertificatesPage,
  ContactPage,
  GalleryPage,
  HomePage,
  PartyMakeupPage,
  ReviewsPage,
  ServicesPage,
  TransformationsPage,
} from './components/PageViews';
import { SilkCurtainLoader } from './components/SilkCurtainLoader';

const AdminDashboard = lazy(() =>
  import('./components/AdminDashboard').then((m) => ({ default: m.AdminDashboard }))
);
const StudioChatbot = lazy(() =>
  import('./components/StudioChatbot').then((m) => ({ default: m.StudioChatbot }))
);
const VerifyCertificateView = lazy(() =>
  import('./components/VerifyCertificateView').then((m) => ({
    default: m.VerifyCertificateView,
  }))
);

const VALID_ROUTES: PageRoute[] = [
  '/',
  '/about',
  '/services',
  '/bridal-makeup',
  '/party-makeup',
  '/gallery',
  '/transformations',
  '/certificates',
  '/academy',
  '/reviews',
  '/contact',
  '/book',
  '/admin',
  '/verify',
];

function resolveLocation(): { route: PageRoute; certNo: string } {
  const hash = window.location.hash || '';
  const hashVerifyMatch = hash.match(/^#\/verify(?:\/([^/?#]+))?/i);
  if (hashVerifyMatch) {
    return {
      route: '/verify',
      certNo: hashVerifyMatch[1] ? decodeURIComponent(hashVerifyMatch[1]).toUpperCase() : '',
    };
  }

  const pathname = window.location.pathname || '/';
  const pathVerifyMatch = pathname.match(/^\/verify(?:\/([^/?#]+))?/i);
  if (pathVerifyMatch) {
    return {
      route: '/verify',
      certNo: pathVerifyMatch[1] ? decodeURIComponent(pathVerifyMatch[1]).toUpperCase() : '',
    };
  }

  const normalized = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
  const matched = VALID_ROUTES.find((r) => r === normalized) || '/';
  return { route: matched, certNo: '' };
}

function buildFallbackCms(): StudioCMSData {
  const now = new Date().toISOString();
  const encodedAddr = encodeURIComponent(
    `${STUDIO_INFO.businessName}, ${STUDIO_INFO.address}`
  );
  return {
    version: 1,
    updatedAt: now,
    publishedAt: now,
    content: {
      businessName: STUDIO_INFO.businessName,
      heroHeadline: STUDIO_INFO.heroHeadline,
      heroSubheading: STUDIO_INFO.heroSubheading,
      heroImage: ORIGINAL_BRAND_ASSETS.heroBridal,
      offerBannerText: '',
      offerBannerActive: false,
      aboutHeading: STUDIO_INFO.businessName,
      aboutParagraph1:
        'Located in Lakhpedabagh, Barabanki, Deepika Sharma Makeup Studio & Academy is led by Deepika Sharma—a Lakmé-certified professional makeup artist & cosmetologist with 10+ years of hands-on experience in bridal makeup, skin science, and beauty education.',
      aboutParagraph2:
        'Every look is thoughtfully customized for your skin tone, facial features, bridal attire, and wedding lighting—delivering luminous, skin-harmonized HD & Airbrush bridal artistry, refined engagement and party glam, precision saree draping, floral hairstyling, and career-focused training.',
      aboutImage: ORIGINAL_BRAND_ASSETS.artistWithBride,
      address: STUDIO_INFO.address,
      phoneDisplay: STUDIO_INFO.phoneDisplay,
      whatsappNumber: STUDIO_INFO.whatsappNumber,
      openingHours: 'Open Daily · 10:00 AM – 8:00 PM (By Appointment)',
      instagramHandle: STUDIO_INFO.instagramHandle,
      instagramUrl: STUDIO_INFO.instagramUrl,
      facebookUrl: '',
      youtubeUrl: '',
      bookingNoteBilingual: STUDIO_INFO.bookingNoteBilingual,
    },
    galleryCategories: GALLERY_CATEGORIES.filter((c) => c !== 'All'),
    gallery: ORIGINAL_GALLERY_ITEMS,
    deletedGalleryIds: [],
    transformations: VERIFIED_TRANSFORMATIONS,
    services: VERIFIED_SERVICES.map((s, idx) => ({
      ...s,
      enabled: true,
      sortOrder: idx + 1,
    })),
    certificates: [],
    academyModules: ACADEMY_MODULES,
    academyBenefits: ACADEMY_BENEFITS,
    faqs: [],
    maps: {
      studioAddress: STUDIO_INFO.address,
      googleMapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodedAddr}`,
      googleMapsEmbedUrl: `https://maps.google.com/maps?q=${encodedAddr}&t=&z=16&ie=UTF8&iwloc=&output=embed`,
      directionsUrl: `https://www.google.com/maps/dir/?api=1&destination=${encodedAddr}`,
      hasCustomApiKey: false,
    },
    reviews: {
      heading: 'Google Client Reviews',
      googleReviewWriteUrl: `https://www.google.com/maps/search/?api=1&query=${encodedAddr}`,
      googleReviewAllUrl: `https://www.google.com/maps/search/?api=1&query=${encodedAddr}`,
      overallRatingText: '',
      totalReviewsText: '',
      reviews: [],
    },
    chatbot: {
      enabled: true,
      assistantName: 'AI Chatbot Assistant',
      welcomeMessage: 'Hello! I am your AI Chatbot. How can I help you today?',
      languagePreference: 'Hinglish / Hindi / English',
      bookingInstructions:
        'Collect Client Name, Mobile (10 digits), Event Date, and Package, then save their appointment request.',
      customQaPairs: [],
      hasCustomProviderKey: false,
      aiProviderConfigured: true,
    },
    appearance: {
      defaultTheme: 'dark',
      showAnnouncementBar: false,
    },
    team: DEFAULT_STUDIO_TEAM,
  };
}

export default function App() {
  const initialLoc = useMemo(() => resolveLocation(), []);
  const [cms, setCms] = useState<StudioCMSData>(() => buildFallbackCms());
  const [supabaseGallery, setSupabaseGallery] = useState<SupabaseGalleryMediaRecord[]>([]);
  const [academyCourses, setAcademyCourses] = useState<AcademyCourseRecord[]>(
    DEFAULT_ACADEMY_COURSES
  );
  const [teamOverride, setTeamOverride] = useState<StudioTeamCMS | null>(() => {
    try {
      const raw = localStorage.getItem('ds_studio_team_override_v1');
      if (raw) return JSON.parse(raw) as StudioTeamCMS;
    } catch {
      // Ignore storage read errors
    }
    return null;
  });

  const [currentRoute, setCurrentRoute] = useState<PageRoute>(initialLoc.route);
  const [verifyCertNo, setVerifyCertNo] = useState<string>(initialLoc.certNo);
  const [presetBookingService, setPresetBookingService] = useState<string>('HD Bridal Makeup');

  // Persistent admin session in localStorage (stays logged in until explicit Sign Out, no expiry)
  const [adminToken, setAdminToken] = useState<string | null>(() => {
    const saved = readPersistentAdminSession();
    return saved ? saved.token : null;
  });
  const [adminRole, setAdminRole] = useState<AdminRole | null>(() => {
    const saved = readPersistentAdminSession();
    return saved ? saved.role : null;
  });
  const [previewDraft, setPreviewDraft] = useState<boolean>(false);
  const [adminInitialTab, setAdminInitialTab] = useState<'overview' | 'bookings'>('overview');

  const refreshSupabaseData = useCallback(async () => {
    try {
      const [mediaRows, courses] = await Promise.all([
        fetchSupabaseGalleryMedia().catch(() => [] as SupabaseGalleryMediaRecord[]),
        fetchAcademyCoursesFromSupabase().catch(() => DEFAULT_ACADEMY_COURSES),
      ]);
      setSupabaseGallery(mediaRows);
      if (courses.length > 0) {
        setAcademyCourses(courses);
      }
    } catch {
      // Non-fatal fallback to built-in studio defaults
    }
  }, []);

  const refreshCms = useCallback(async () => {
    try {
      const wantDraft = previewDraft && Boolean(adminToken);
      const res = await fetchPublicCms(wantDraft, adminToken || undefined);
      if (res.cms && res.cms.content) {
        const base = buildFallbackCms();
        const incomingContent = { ...base.content, ...(res.cms.content || {}) };
        const incomingTeam: StudioTeamCMS = res.cms.team || base.team || DEFAULT_STUDIO_TEAM;
        const deletedIds = Array.isArray(res.cms.deletedGalleryIds)
          ? res.cms.deletedGalleryIds.filter((v): v is string => typeof v === 'string' && v.length > 0)
          : [];
        const deletedSet = new Set(deletedIds);
        const hasExplicitGallery = Array.isArray(res.cms.gallery);
        const rawGallery = hasExplicitGallery ? res.cms.gallery : base.gallery;
        setCms({
          ...base,
          ...res.cms,
          deletedGalleryIds: deletedIds,
          content: {
            ...incomingContent,
            heroImage: resolveBundledStudioAssetUrl(
              incomingContent.heroImage,
              ORIGINAL_BRAND_ASSETS.heroBridal
            ),
            aboutImage: resolveBundledStudioAssetUrl(
              incomingContent.aboutImage,
              ORIGINAL_BRAND_ASSETS.artistWithBride
            ),
          },
          appearance: { ...base.appearance, ...(res.cms.appearance || {}), defaultTheme: 'dark' },
          maps: { ...base.maps, ...(res.cms.maps || {}) },
          reviews: { ...base.reviews, ...(res.cms.reviews || {}) },
          chatbot: { ...base.chatbot, ...(res.cms.chatbot || {}) },
          galleryCategories:
            Array.isArray(res.cms.galleryCategories) && res.cms.galleryCategories.length > 0
              ? res.cms.galleryCategories
              : base.galleryCategories,
          gallery: rawGallery
            .filter((g) => {
              if (deletedSet.has(g.id)) return false;
              if (g.driveFileId && deletedSet.has(g.driveFileId)) return false;
              if (g.src && !g.src.startsWith('data:') && deletedSet.has(g.src)) return false;
              return true;
            })
            .map((g) => ({
              ...g,
              src: resolveBundledStudioAssetUrl(g.src, g.src),
            })),
          services:
            Array.isArray(res.cms.services) && res.cms.services.length > 0
              ? res.cms.services.map((s) => ({
                  ...s,
                  image: resolveBundledStudioAssetUrl(s.image, s.image),
                }))
              : base.services,
          transformations:
            Array.isArray(res.cms.transformations) && res.cms.transformations.length > 0
              ? res.cms.transformations.map((t, idx) => {
                  const fallbackPair = base.transformations[idx];
                  return {
                    ...t,
                    beforeSrc: resolveBundledStudioAssetUrl(
                      t.beforeSrc,
                      fallbackPair?.beforeSrc || t.beforeSrc
                    ),
                    afterSrc: resolveBundledStudioAssetUrl(
                      t.afterSrc,
                      fallbackPair?.afterSrc || t.afterSrc
                    ),
                  };
                })
              : base.transformations,
          team: {
            ...incomingTeam,
            owner: {
              ...incomingTeam.owner,
              photoUrl: resolveBundledStudioAssetUrl(
                incomingTeam.owner?.photoUrl,
                DEFAULT_STUDIO_TEAM.owner.photoUrl
              ),
            },
            members: (incomingTeam.members || []).map((m) => ({
              ...m,
              photoUrl: resolveBundledStudioAssetUrl(m.photoUrl, ''),
            })),
          },
        });
      }
    } catch {
      // Built-in studio defaults + Supabase cloud tables power the site seamlessly
    }
  }, [previewDraft, adminToken]);

  useEffect(() => {
    refreshCms();
    refreshSupabaseData();
  }, [refreshCms, refreshSupabaseData]);

  // Enforce permanent Dark Mode across html root
  useEffect(() => {
    document.documentElement.classList.add('dark');
  }, []);

  useEffect(() => {
    const favicon = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (favicon) {
      favicon.href = ORIGINAL_BRAND_ASSETS.logo;
    }
  }, []);

  useEffect(() => {
    const onLocationChange = () => {
      const next = resolveLocation();
      setCurrentRoute(next.route);
      setVerifyCertNo(next.certNo);
    };
    window.addEventListener('popstate', onLocationChange);
    window.addEventListener('hashchange', onLocationChange);
    return () => {
      window.removeEventListener('popstate', onLocationChange);
      window.removeEventListener('hashchange', onLocationChange);
    };
  }, []);

  // Merge Supabase gallery_media items ahead of CMS gallery items without duplicating driveFileId
  const mergedCms = useMemo<StudioCMSData>(() => {
    const rawTeam = teamOverride || cms.team || DEFAULT_STUDIO_TEAM;
    const resolvedTeam: StudioTeamCMS = {
      ...rawTeam,
      owner: {
        ...rawTeam.owner,
        photoUrl: resolveBundledStudioAssetUrl(
          rawTeam.owner?.photoUrl,
          DEFAULT_STUDIO_TEAM.owner.photoUrl
        ),
      },
      members: (rawTeam.members || []).map((m) => ({
        ...m,
        photoUrl: resolveBundledStudioAssetUrl(m.photoUrl, ''),
      })),
    };
    const deletedSet = new Set(cms.deletedGalleryIds || []);
    const isDeleted = (item: { id?: string; driveFileId?: string; src?: string }) => {
      if (item.id && deletedSet.has(item.id)) return true;
      if (item.driveFileId && deletedSet.has(item.driveFileId)) return true;
      if (item.src && !item.src.startsWith('data:') && deletedSet.has(item.src)) return true;
      return false;
    };

    const cleanedCmsGallery: OriginalGalleryItem[] = cms.gallery
      .map((g) => {
        const cleanTitle = getDisplayGalleryTitle(g.title);
        return {
          ...g,
          src: resolveBundledStudioAssetUrl(g.src, g.src),
          title: cleanTitle,
          caption: getDisplayGalleryCaption(g.caption),
          alt: getDisplayGalleryTitle(g.alt) || cleanTitle || g.category || 'Studio Look',
        };
      })
      .filter((g) => !isDeleted(g));

    if (supabaseGallery.length === 0) {
      return {
        ...cms,
        team: resolvedTeam,
        gallery: cleanedCmsGallery,
      };
    }
    const existingDriveIds = new Set(
      cleanedCmsGallery.map((g) => g.driveFileId).filter(Boolean) as string[]
    );
    const cloudItems: OriginalGalleryItem[] = supabaseGallery
      .filter((m) => {
        if (existingDriveIds.has(m.drive_file_id)) return false;
        if (isDeleted({ id: `sb-${m.id}`, driveFileId: m.drive_file_id, src: m.preview_url })) {
          return false;
        }
        return true;
      })
      .map((m, idx) => {
        const cleanTitle = getDisplayGalleryTitle(m.title);
        return {
          id: `sb-${m.id}`,
          src: resolveBundledStudioAssetUrl(m.preview_url, m.preview_url),
          title: cleanTitle,
          caption: '',
          category: m.category || 'Bridal Makeup',
          alt: cleanTitle || m.category || 'Deepika Sharma Makeup Studio Look',
          framing: 'top',
          sortOrder: idx + 1,
          mediaType: m.media_type === 'video' ? 'video' : 'image',
          driveFileId: m.drive_file_id,
        };
      });

    return {
      ...cms,
      team: resolvedTeam,
      gallery: cloudItems.length > 0 ? [...cloudItems, ...cleanedCmsGallery] : cleanedCmsGallery,
    };
  }, [cms, supabaseGallery, teamOverride]);

  const navigate = (route: PageRoute, presetService?: string) => {
    if (presetService) {
      setPresetBookingService(presetService);
    }
    if (route !== '/verify' && window.location.hash) {
      window.history.pushState({}, '', route);
    } else if (window.location.pathname !== route) {
      window.history.pushState({}, '', route);
    }
    setCurrentRoute(route);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openVerifyCertificate = (certNo = '') => {
    const clean = certNo.trim().toUpperCase();
    setVerifyCertNo(clean);
    window.location.hash = clean ? `#/verify/${encodeURIComponent(clean)}` : '#/verify';
    setCurrentRoute('/verify');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const quickWaUrl = `https://wa.me/${mergedCms.content.whatsappNumber}?text=${encodeURIComponent(
    `Namaste ${mergedCms.content.businessName}! Mujhe appointment / bridal makeup inquiry karni hai.`
  )}`;

  const isPortalPage = currentRoute === '/admin';

  return (
    <div className="min-h-screen w-full overflow-x-hidden flex flex-col bg-[#0A0A0A] text-[#FAF7F2]">
      <SilkCurtainLoader />

      {previewDraft && adminToken && currentRoute !== '/admin' && (
        <div className="bg-[#D4AF37] px-4 py-2 text-center text-xs font-semibold text-[#141210] flex flex-wrap items-center justify-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <Eye className="h-3.5 w-3.5" />
            <span>Draft Preview Mode Active — Viewing unpublished admin edits</span>
          </span>
          <button
            type="button"
            onClick={() => navigate('/admin')}
            className="rounded-md bg-[#141210] px-2.5 py-1 text-[11px] text-[#E6C86E] cursor-pointer"
          >
            Back to Admin Panel
          </button>
        </div>
      )}

      <Navbar
        currentRoute={currentRoute}
        onNavigate={(route) => navigate(route)}
        content={mergedCms.content}
        isAdminAuthed={Boolean(adminToken)}
      />

      <main className="flex-1">
        {currentRoute === '/' && (
          <HomePage
            cms={mergedCms}
            onNavigate={navigate}
            onVerifyCertificate={openVerifyCertificate}
          />
        )}
        {currentRoute === '/about' && <AboutPage cms={mergedCms} onNavigate={navigate} />}
        {currentRoute === '/services' && <ServicesPage cms={mergedCms} onNavigate={navigate} />}
        {currentRoute === '/bridal-makeup' && (
          <BridalMakeupPage cms={mergedCms} onNavigate={navigate} />
        )}
        {currentRoute === '/party-makeup' && (
          <PartyMakeupPage cms={mergedCms} onNavigate={navigate} />
        )}
        {currentRoute === '/gallery' && <GalleryPage cms={mergedCms} onNavigate={navigate} />}
        {currentRoute === '/transformations' && (
          <TransformationsPage cms={mergedCms} onNavigate={navigate} />
        )}
        {currentRoute === '/certificates' && (
          <CertificatesPage
            cms={mergedCms}
            onNavigate={navigate}
            onVerifyCertificate={openVerifyCertificate}
          />
        )}
        {currentRoute === '/academy' && (
          <AcademyPage
            cms={mergedCms}
            academyCourses={academyCourses}
            onNavigate={navigate}
          />
        )}
        {currentRoute === '/reviews' && <ReviewsPage cms={mergedCms} onNavigate={navigate} />}
        {currentRoute === '/contact' && <ContactPage cms={mergedCms} onNavigate={navigate} />}
        {currentRoute === '/book' && (
          <BookPage
            cms={mergedCms}
            onNavigate={navigate}
            presetService={presetBookingService}
          />
        )}
        {currentRoute === '/verify' && (
          <Suspense
            fallback={
              <div className="mx-auto max-w-4xl px-4 py-20 text-center text-sm text-[#E6C86E]">
                Loading Certificate Verification...
              </div>
            }
          >
            <VerifyCertificateView
              initialCertNo={verifyCertNo}
              onNavigate={navigate}
              onSelectCertNo={(certNo) => openVerifyCertificate(certNo)}
            />
          </Suspense>
        )}
        {currentRoute === '/admin' && (
          <Suspense
            fallback={
              <div className="mx-auto max-w-4xl px-4 py-20 text-center text-sm text-[#E6C86E]">
                Loading Studio Admin Portal...
              </div>
            }
          >
            <AdminDashboard
              token={adminToken}
              role={adminRole}
              previewDraft={previewDraft}
              initialTab={adminInitialTab}
              fallbackCms={mergedCms}
              academyCourses={academyCourses}
              onAcademyCoursesUpdated={(courses) => setAcademyCourses(courses)}
              onTeamUpdated={(nextTeam) => setTeamOverride(nextTeam)}
              onOpenVerify={(certNo) => openVerifyCertificate(certNo)}
              onSupabaseMediaChanged={refreshSupabaseData}
              onAuthenticated={(tok, r) => {
                const normalizedToken =
                  tok === 'CLOUD_STATIC_GDRIVE' ? 'CLOUD_STATIC_GDRIVE' : 'CLOUD_STATIC_PIN';
                setAdminToken(normalizedToken);
                setAdminRole(r);
                writePersistentAdminSession({
                  token: normalizedToken,
                  role: 'Owner',
                  unlockedAt: new Date().toISOString(),
                });
              }}
              onLogout={() => {
                clearPersistentAdminSession();
                signOutGoogleDrive();
                setAdminToken(null);
                setAdminRole(null);
                setPreviewDraft(false);
              }}
              onTogglePreviewDraft={() => setPreviewDraft((prev) => !prev)}
              onLiveCmsPublished={() => {
                setPreviewDraft(false);
                refreshCms();
                refreshSupabaseData();
              }}
              onNavigate={(route) => navigate(route)}
            />
          </Suspense>
        )}
      </main>

      {!isPortalPage && (
        <Footer
          cms={mergedCms}
          onNavigate={(route) => {
            if (route === '/admin') setAdminInitialTab('overview');
            navigate(route);
          }}
        />
      )}

      {/* Public Floating Right-Side AI Chatbot + Mobile Action Bar */}
      {!isPortalPage && (
        <>
          <Suspense fallback={null}>
            <StudioChatbot
              chatbot={mergedCms.chatbot}
              content={mergedCms.content}
              services={mergedCms.services}
              maps={mergedCms.maps}
              reviews={mergedCms.reviews}
            />
          </Suspense>

          <div className="sm:hidden fixed inset-x-0 bottom-0 z-40 flex items-center gap-2 border-t border-[#D4AF37]/25 bg-[#141210]/95 px-3 py-2 backdrop-blur-md">
            <a
              href={quickWaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-full border border-[#D4AF37]/40 px-4 py-2 text-xs font-semibold text-[#FAF7F2] whitespace-nowrap"
            >
              <MessageCircle className="h-4 w-4 text-emerald-400 shrink-0" />
              <span>WhatsApp</span>
            </a>
            <button
              type="button"
              onClick={() => navigate('/book')}
              className="flex-1 inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-full py-2 text-xs font-semibold btn-champagne cursor-pointer whitespace-nowrap"
            >
              <CalendarCheck className="h-4 w-4 shrink-0" />
              <span>Book Appointment</span>
            </button>
          </div>
        </>
      )}
    </div>
  );
}
