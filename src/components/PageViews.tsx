import React, { Suspense, lazy } from 'react';
import {
  ArrowRight,
  Award,
  CalendarCheck,
  Check,
  Clock,
  Facebook,
  HelpCircle,
  Instagram,
  MapPin,
  MessageCircle,
  Phone,
  Sparkles,
  Youtube,
} from 'lucide-react';
import {
  ORIGINAL_BRAND_ASSETS,
  SERVICES_CUSTOMIZATION_NOTE,
  STUDIO_AMBIENCE_GALLERY,
  WHY_CHOOSE_US,
} from '../data/originalStudioData';
import { assetUrl, handleStudioImageError, resolveStudioImageUrl } from '../lib/assetUrl';
import { getDisplayGalleryCaption, getDisplayGalleryTitle } from '../lib/studioApi';
import { AcademyCourseRecord, PageRoute, StudioCMSData } from '../types/studio';
import { AcademySection } from './AcademySection';
import { BeforeAfterSlider } from './BeforeAfterSlider';
import { CertificatesSection } from './CertificatesSection';
import { GalleryShowcase } from './GalleryShowcase';
import { GoogleReviewsSection } from './GoogleReviewsSection';
import { HeroSection } from './HeroSection';
import { OurTeamSection } from './OurTeamSection';
import { ServicesSection } from './ServicesSection';
import { VisitStudioMap } from './VisitStudioMap';

const BookingSection = lazy(() =>
  import('./BookingSection').then((m) => ({ default: m.BookingSection }))
);

interface PageProps {
  cms: StudioCMSData;
  onNavigate: (route: PageRoute, presetService?: string) => void;
  presetService?: string;
  academyCourses?: AcademyCourseRecord[];
  onVerifyCertificate?: (certNo?: string) => void;
}

const PageHeaderBanner: React.FC<{
  eyebrow: string;
  title: string;
  description: string;
  image: string;
  imageAlt: string;
}> = ({ eyebrow, title, description, image, imageAlt }) => (
  <section className="relative overflow-hidden bg-[#141210] text-[#FAF7F2]">
    <img
      src={image}
      alt={imageAlt}
      width={1536}
      height={1024}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      className="absolute inset-0 h-full w-full object-cover opacity-45"
    />
    <div
      aria-hidden="true"
      className="absolute inset-0 bg-gradient-to-t from-[#141210] via-[#141210]/70 to-[#141210]/60"
    />
    <div className="relative z-10 mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
      <p className="text-xs uppercase tracking-[0.24em] text-[#E6C86E] font-medium">
        {eyebrow}
      </p>
      <h1 className="mt-2 font-display text-[clamp(2rem,4vw,3rem)] font-semibold leading-tight text-[#FAF7F2]">
        {title}
      </h1>
      <p className="mt-4 max-w-2xl text-sm sm:text-base leading-relaxed text-[#FAF7F2]/80">
        {description}
      </p>
    </div>
  </section>
);

export const HomePage: React.FC<PageProps> = ({ cms, onNavigate, onVerifyCertificate }) => {
  const { content, services, gallery, galleryCategories, transformations, certificates, faqs, maps, reviews, appearance } = cms;

  return (
    <div className="space-y-0">
      {appearance.showAnnouncementBar && content.offerBannerActive && content.offerBannerText && (
        <div className="border-b border-[#D4AF37]/30 bg-[#141210] px-4 py-2.5 text-center text-xs sm:text-sm text-[#E6C86E]">
          <span>{content.offerBannerText}</span>
        </div>
      )}

      <HeroSection content={content} onNavigate={(route) => onNavigate(route)} />

      {/* About the Studio Preview */}
      <section className="bg-[#0A0A0A] py-12 sm:py-16 lg:py-20 dark:bg-[#0A0A0A]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center lg:gap-12">
            <div className="lg:col-span-6">
              <div className="overflow-hidden rounded-3xl border border-[#D4AF37]/30 shadow-xl">
                <img
                  src={resolveStudioImageUrl(
                    content.aboutImage,
                    ORIGINAL_BRAND_ASSETS.artistWithBride
                  )}
                  alt="Deepika Sharma giving bridal finishing touches in her Barabanki studio"
                  width={800}
                  height={1000}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  onError={(e) =>
                    handleStudioImageError(
                      e,
                      content.aboutImage,
                      ORIGINAL_BRAND_ASSETS.artistWithBride
                    )
                  }
                  className="aspect-[4/5] w-full object-cover object-top"
                />
              </div>
            </div>
            <div className="lg:col-span-6 space-y-5">
              <p className="text-xs uppercase tracking-[0.24em] text-[#D4AF37] dark:text-[#D4AF37] font-medium">
                About the Studio · Lakhpedabagh, Barabanki
              </p>
              <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-semibold leading-tight text-[#FAF7F2] dark:text-[#FAF7F2]">
                {content.aboutHeading}
              </h2>
              <p className="text-xs sm:text-sm font-semibold uppercase tracking-[0.16em] text-[#E6C86E]">
                Lakmé Certified Artist &amp; Cosmetologist · 10+ Years Experience
              </p>
              <p className="text-sm sm:text-base leading-relaxed text-[#FAF7F2]/75 dark:text-[#FAF7F2]/75">
                {content.aboutParagraph1}
              </p>
              <p className="text-sm sm:text-base leading-relaxed text-[#FAF7F2]/75 dark:text-[#FAF7F2]/75">
                {content.aboutParagraph2}
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate('/about')}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-full px-6 py-2.5 text-xs font-semibold uppercase tracking-wider btn-champagne cursor-pointer whitespace-nowrap"
                >
                  <span>Read Our Story</span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('/academy')}
                  className="inline-flex min-h-[42px] items-center justify-center rounded-full border border-[#D4AF37]/40 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#FAF7F2] dark:text-[#FAF7F2] hover:border-[#D4AF37] transition-colors cursor-pointer whitespace-nowrap"
                >
                  Explore Makeup Academy
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Bridal Transformations (Before & After Slider) */}
      <section className="border-y border-[#D4AF37]/15 bg-[#11100E] py-12 sm:py-16 lg:py-20 dark:bg-[#11100E]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto mb-8 sm:mb-12 max-w-2xl text-center">
            <p className="text-xs uppercase tracking-[0.24em] text-[#D4AF37] dark:text-[#D4AF37] font-medium">
              Before &amp; After Transformations
            </p>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl lg:text-5xl font-semibold text-[#FAF7F2] dark:text-[#FAF7F2]">
              Real Brides, Real Studio Results
            </h2>
            <p className="mt-3 text-sm sm:text-base leading-relaxed text-[#FAF7F2]/75 dark:text-[#FAF7F2]/75">
              Compare unretouched bare-face preparation against final studio makeup artistry across
              real clients.
            </p>
          </div>

          <BeforeAfterSlider
            transformations={transformations}
            compact
            onBookTransform={(look) => onNavigate('/book', look)}
            onViewAll={() => onNavigate('/transformations')}
          />
        </div>
      </section>

      {/* Featured Services */}
      <section className="bg-[#0A0A0A] py-12 sm:py-16 lg:py-20 dark:bg-[#0A0A0A]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto mb-8 sm:mb-12 max-w-2xl text-center">
            <p className="text-xs uppercase tracking-[0.24em] text-[#D4AF37] dark:text-[#D4AF37] font-medium">
              Our Artistry Menu
            </p>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl lg:text-5xl font-semibold text-[#FAF7F2] dark:text-[#FAF7F2]">
              Signature Makeup &amp; Styling Services
            </h2>
            <p className="mt-3 text-sm sm:text-base leading-relaxed text-[#FAF7F2]/75 dark:text-[#FAF7F2]/75">
              Verified studio services tailored for weddings, engagements, receptions, Haldi,
              Mehndi, and celebratory gatherings.
            </p>
          </div>

          <ServicesSection
            services={services}
            onNavigate={(route) => onNavigate(route)}
            onBookService={(srv) => onNavigate('/book', srv)}
          />
        </div>
      </section>

      {/* Why Choose Us */}
      <section className="border-y border-[#D4AF37]/15 bg-[#141210] py-12 sm:py-16 lg:py-20 text-[#FAF7F2]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center lg:gap-12">
            <div className="lg:col-span-6 space-y-6">
              <p className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.24em] text-[#E6C86E] font-medium">
                <Sparkles className="h-3.5 w-3.5 shrink-0" />
                <span>The Studio Promise</span>
              </p>
              <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-semibold text-[#FAF7F2]">
                Why Brides &amp; Clients Choose Us
              </h2>
              <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {WHY_CHOOSE_US.map((reason) => (
                  <li
                    key={reason}
                    className="flex items-start gap-2.5 rounded-xl border border-[#D4AF37]/25 bg-white/5 px-4 py-3.5 text-sm text-[#FAF7F2]/90"
                  >
                    <Check className="h-4 w-4 shrink-0 text-[#E6C86E] mt-0.5" />
                    <span>{reason}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="lg:col-span-6 grid grid-cols-2 gap-4">
              <img
                src={assetUrl('/assets/aistudio/IMG-20261216-WA0006_0770924d.webp')}
                alt="Happy studio clients dressed in festive pink and crimson glam makeup"
                width={800}
                height={600}
                loading="lazy"
                decoding="async"
                className="aspect-[4/3] w-full rounded-2xl object-cover object-top border border-[#D4AF37]/25"
              />
              <img
                src={assetUrl('/assets/aistudio/IMG_20260814_233333_135_6d1771b1.webp')}
                alt="Client in royal blue and gold silk saree with long-lasting studio makeup"
                width={800}
                height={600}
                loading="lazy"
                decoding="async"
                className="aspect-[4/3] w-full rounded-2xl object-cover object-top border border-[#D4AF37]/25"
              />
              <img
                src={assetUrl('/assets/aistudio/IMG-20261218-WA0000_001f6d2a.webp')}
                alt="Evening party glam client with luminous skin finish and soft curls"
                width={800}
                height={500}
                loading="lazy"
                decoding="async"
                className="col-span-2 aspect-[4/3] sm:aspect-[16/10] w-full rounded-2xl object-cover object-[50%_22%] border border-[#D4AF37]/25"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Our Team Section (Owner Passport Photo + Employees) */}
      <section className="border-b border-[#D4AF37]/15 bg-[#0A0A0A] py-12 sm:py-16 lg:py-20 dark:bg-[#0A0A0A]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <OurTeamSection team={cms.team} />
        </div>
      </section>

      {/* Featured Gallery */}
      <section className="bg-[#0A0A0A] py-12 sm:py-16 lg:py-20 dark:bg-[#0A0A0A]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto mb-8 sm:mb-12 max-w-2xl text-center">
            <p className="text-xs uppercase tracking-[0.24em] text-[#D4AF37] dark:text-[#D4AF37] font-medium">
              Original Portfolio
            </p>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl lg:text-5xl font-semibold text-[#FAF7F2] dark:text-[#FAF7F2]">
              Featured Bridal &amp; Glam Gallery
            </h2>
            <p className="mt-3 text-sm sm:text-base leading-relaxed text-[#FAF7F2]/75 dark:text-[#FAF7F2]/75">
              Authentic client photographs from our Barabanki studio. Click any photograph to zoom.
            </p>
          </div>

          <GalleryShowcase
            items={gallery}
            categories={galleryCategories}
            deletedIds={cms.deletedGalleryIds}
            limit={6}
            showFilters={false}
            onViewFullGallery={() => onNavigate('/gallery')}
          />
        </div>
      </section>

      {/* Studio & Academy Sample Certificate + Online Verification */}
      <section className="border-t border-[#D4AF37]/15 bg-[#11100E] py-12 sm:py-16 lg:py-20 dark:bg-[#11100E]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 sm:mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.24em] text-[#D4AF37] dark:text-[#D4AF37] font-medium">
                <Award className="h-4 w-4 shrink-0" />
                <span>Verified Credentials</span>
              </p>
              <h2 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-[#FAF7F2] dark:text-[#FAF7F2]">
                Studio &amp; Academy Sample Certificate
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/certificates')}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-[#D4AF37]/40 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#FAF7F2] dark:text-[#FAF7F2] hover:border-[#D4AF37] cursor-pointer whitespace-nowrap"
            >
              <span>View Certificates &amp; Verify</span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0" />
            </button>
          </div>

          <CertificatesSection
            certificates={certificates.slice(0, 3)}
            onVerifyCertificate={onVerifyCertificate}
          />
        </div>
      </section>

      {/* Google Reviews Section */}
      <section className="border-y border-[#D4AF37]/15 bg-[#11100E] py-12 sm:py-16 lg:py-20 dark:bg-[#11100E]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <GoogleReviewsSection reviewsCms={reviews} businessName={content.businessName} />
        </div>
      </section>

      {/* Visit Our Studio Google Map */}
      <section className="bg-[#0A0A0A] py-12 sm:py-16 lg:py-20 dark:bg-[#0A0A0A]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <VisitStudioMap
            maps={maps}
            businessName={content.businessName}
            openingHours={content.openingHours}
          />
        </div>
      </section>

      {/* FAQs Section (if populated in CMS) */}
      {faqs.length > 0 && (
        <section className="border-t border-[#D4AF37]/15 bg-[#11100E] py-12 sm:py-16 lg:py-20 dark:bg-[#11100E]">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
            <div className="mb-8 sm:mb-10 text-center">
              <p className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.24em] text-[#D4AF37] dark:text-[#D4AF37] font-medium">
                <HelpCircle className="h-4 w-4 shrink-0" />
                <span>Frequently Asked Questions</span>
              </p>
              <h2 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-[#FAF7F2] dark:text-[#FAF7F2]">
                Studio &amp; Booking Questions
              </h2>
            </div>
            <div className="space-y-4">
              {faqs.map((faq) => (
                <div
                  key={faq.id}
                  className="rounded-2xl border border-[#D4AF37]/25 bg-[#0A0A0A] p-6 dark:bg-[#141210]"
                >
                  <h3 className="font-display text-xl font-semibold text-[#FAF7F2] dark:text-[#FAF7F2]">
                    {faq.question}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#FAF7F2]/75 dark:text-[#FAF7F2]/75">
                    {faq.answer}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Booking CTA & Form Section */}
      <section className="border-t border-[#D4AF37]/15 bg-[#0A0A0A] py-12 sm:py-16 lg:py-20 dark:bg-[#0A0A0A]">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <Suspense
            fallback={
              <div className="rounded-3xl border border-[#D4AF37]/25 bg-[#141210] p-8 text-center text-sm text-[#E6C86E]">
                Loading booking form...
              </div>
            }
          >
            <BookingSection services={services} content={content} reviewsCms={reviews} />
          </Suspense>
        </div>
      </section>
    </div>
  );
};

export const AboutPage: React.FC<PageProps> = ({ cms, onNavigate }) => {
  const { content } = cms;
  return (
    <div>
      <PageHeaderBanner
        eyebrow="Our Studio & Artist Story"
        title={`About ${content.businessName}`}
        description="Crafting calm, timeless, camera-ready bridal elegance and professional makeup training in Lakhpedabagh, Barabanki."
        image={ORIGINAL_BRAND_ASSETS.servicesHero}
        imageAlt="Bridal accessories and makeup tools at Deepika Sharma Makeup Studio"
      />

      <section className="bg-[#0A0A0A] py-12 sm:py-16 lg:py-20 dark:bg-[#0A0A0A]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-16">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-5">
              <img
                src={resolveStudioImageUrl(
                  content.aboutImage,
                  ORIGINAL_BRAND_ASSETS.artistWithBride
                )}
                alt="Deepika Sharma styling a bride at her Barabanki studio"
                width={600}
                height={800}
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                onError={(e) =>
                  handleStudioImageError(
                    e,
                    content.aboutImage,
                    ORIGINAL_BRAND_ASSETS.artistWithBride
                  )
                }
                className="aspect-[3/4] w-full rounded-3xl object-cover object-top border border-[#D4AF37]/30 shadow-xl"
              />
            </div>
            <div className="lg:col-span-7 space-y-5">
              <p className="text-xs uppercase tracking-[0.22em] text-[#E6C86E] font-semibold">
                Lakmé Certified Artist &amp; Cosmetologist · 10+ Years Experience · Lakhpedabagh, Barabanki
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#FAF7F2] dark:text-[#FAF7F2]">
                Natural Radiance Meets Precision Bridal Artistry
              </h2>
              <p className="text-base leading-relaxed text-[#FAF7F2]/75 dark:text-[#FAF7F2]/75">
                {content.aboutParagraph1}
              </p>
              <p className="text-base leading-relaxed text-[#FAF7F2]/75 dark:text-[#FAF7F2]/75">
                {content.aboutParagraph2}
              </p>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 pt-2">
                {WHY_CHOOSE_US.map((item) => (
                  <div
                    key={item}
                    className="flex items-start gap-2.5 rounded-xl border border-[#D4AF37]/25 bg-[#11100E] px-4 py-3 text-sm dark:bg-[#141210]"
                  >
                    <Check className="h-4 w-4 shrink-0 text-[#E6C86E] dark:text-[#E6C86E] mt-0.5" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => onNavigate('/book')}
                  className="rounded-full px-6 py-3 text-xs font-semibold uppercase tracking-wider btn-champagne cursor-pointer"
                >
                  Book Your Appointment
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('/certificates')}
                  className="rounded-full border border-[#D4AF37]/40 px-5 py-3 text-xs font-semibold uppercase tracking-wider text-[#FAF7F2] dark:text-[#FAF7F2] cursor-pointer"
                >
                  View Certificates
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('/gallery')}
                  className="rounded-full border border-[#D4AF37]/40 px-5 py-3 text-xs font-semibold uppercase tracking-wider text-[#FAF7F2] dark:text-[#FAF7F2] cursor-pointer"
                >
                  Explore Real Portfolio
                </button>
              </div>
            </div>
          </div>

          {/* Our Team Section */}
          <div className="border-t border-[#D4AF37]/15 pt-14">
            <OurTeamSection team={cms.team} />
          </div>

          {/* Studio Ambience Flatlays */}
          <div>
            <h3 className="font-display text-2xl sm:text-3xl font-semibold text-center text-[#FAF7F2] dark:text-[#FAF7F2] mb-8">
              Studio Tools &amp; Ambience
            </h3>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
              {STUDIO_AMBIENCE_GALLERY.map((photo, idx) => (
                <img
                  key={idx}
                  src={photo.src}
                  alt={photo.alt}
                  width={800}
                  height={600}
                  loading="lazy"
                  decoding="async"
                  className="aspect-[4/3] w-full rounded-2xl object-cover border border-[#D4AF37]/25"
                />
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export const ServicesPage: React.FC<PageProps> = ({ cms, onNavigate }) => (
  <div>
    <PageHeaderBanner
      eyebrow="Verified Studio Services"
      title="Makeup, Hair Styling & Draping Services"
      description="Explore our full menu of Bridal HD & Airbrush Makeup, Party & Engagement Glam, Reception Looks, Haldi & Mehndi styling, and Hair & Draping."
      image={ORIGINAL_BRAND_ASSETS.servicesHero}
      imageAlt="Luxury bridal cosmetics and styling display"
    />

    <section className="bg-[#0A0A0A] py-12 sm:py-16 lg:py-20 dark:bg-[#0A0A0A]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-16">
        <ServicesSection
          services={cms.services}
          onNavigate={(route) => onNavigate(route)}
          onBookService={(srv) => onNavigate('/book', srv)}
        />

        <div className="rounded-3xl border border-[#D4AF37]/25 bg-[#11100E] p-8 dark:bg-[#141210]">
          <h2 className="font-display text-3xl font-semibold text-[#FAF7F2] dark:text-[#FAF7F2]">
            Why Choose Our Studio Services
          </h2>
          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {WHY_CHOOSE_US.map((item) => (
              <div key={item} className="flex items-start gap-2.5 text-sm">
                <Check className="h-4 w-4 shrink-0 text-[#E6C86E] dark:text-[#E6C86E] mt-0.5" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>

        {cms.faqs.length > 0 && (
          <div className="space-y-4">
            <h2 className="font-display text-3xl font-semibold text-[#FAF7F2] dark:text-[#FAF7F2]">
              Frequently Asked Questions
            </h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {cms.faqs.map((faq) => (
                <div
                  key={faq.id}
                  className="rounded-2xl border border-[#D4AF37]/25 bg-[#11100E] p-5 dark:bg-[#141210]"
                >
                  <h3 className="font-display text-xl font-semibold">{faq.question}</h3>
                  <p className="mt-2 text-sm text-[#FAF7F2]/75 dark:text-[#FAF7F2]/75">
                    {faq.answer}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  </div>
);

export const BridalMakeupPage: React.FC<PageProps> = ({ cms, onNavigate }) => {
  const bridalServices = cms.services.filter(
    (s) =>
      s.enabled &&
      (s.route === '/bridal-makeup' || /bridal|pre-bridal|hair/i.test(`${s.title} ${s.category || ''}`))
  );
  const displayServices = bridalServices.length > 0 ? bridalServices : cms.services.slice(0, 2);
  const bridalPhotos = cms.gallery.filter(
    (g) =>
      g.category === 'Bridal Makeup' ||
      g.category === 'HD Bridal Looks' ||
      g.secondaryCategories?.includes('Bridal Makeup')
  );

  return (
    <div>
      <PageHeaderBanner
        eyebrow="Signature Bridal Artistry & Pre-Bridal Care"
        title="Bridal Makeup, Pre-Bridal & Special Packages"
        description="Classic, HD & Airbrush bridal artistry paired with curated Pre-Bridal & Skincare and Diamond Bridal packages in Barabanki."
        image={ORIGINAL_BRAND_ASSETS.heroBridal}
        imageAlt="HD Bridal Makeup in Barabanki"
      />

      <section className="bg-[#0A0A0A] py-12 sm:py-16 lg:py-20 dark:bg-[#0A0A0A]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-16">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
            {displayServices.map((srv) => (
              <div
                key={srv.id}
                className="flex flex-col rounded-3xl border border-[#D4AF37]/30 bg-[#11100E] p-7 dark:bg-[#141210]"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <p className="text-xs uppercase tracking-[0.2em] text-[#D4AF37] dark:text-[#D4AF37]">
                    {srv.subtitle}
                  </p>
                  {srv.priceLabel && (
                    <span className="shrink-0 text-sm font-semibold text-[#E6C86E] dark:text-[#E6C86E] tabular-nums">
                      {srv.priceLabel}
                    </span>
                  )}
                </div>
                <h2 className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-[#FAF7F2] dark:text-[#FAF7F2]">
                  {srv.title}
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-[#FAF7F2]/75 dark:text-[#FAF7F2]/75">
                  {srv.description}
                </p>
                {srv.tiers && srv.tiers.length > 0 && (
                  <div className="mt-4 divide-y divide-[#D4AF37]/15 border-t border-[#D4AF37]/20 pt-3">
                    {srv.tiers.map((tier) => (
                      <button
                        key={tier.id}
                        type="button"
                        onClick={() => onNavigate('/book', tier.name)}
                        className="flex w-full min-h-[38px] items-center justify-between gap-2 py-1.5 text-left hover:text-[#E6C86E] dark:hover:text-[#E6C86E] cursor-pointer"
                      >
                        <span className="text-xs sm:text-sm font-medium">{tier.name}</span>
                        <span className="shrink-0 text-xs sm:text-sm font-semibold text-[#E6C86E] dark:text-[#E6C86E] tabular-nums">
                          {tier.priceLabel}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
                <ul className="mt-4 space-y-2 border-t border-[#D4AF37]/20 pt-4">
                  {srv.highlights.map((h) => (
                    <li key={h} className="flex items-start gap-2.5 text-sm">
                      <Check className="h-4 w-4 shrink-0 text-[#E6C86E] dark:text-[#E6C86E] mt-0.5" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  onClick={() =>
                    onNavigate('/book', srv.tiers?.[0]?.name || srv.title)
                  }
                  className="mt-auto pt-6 w-full"
                >
                  <span className="inline-flex min-h-[42px] w-full items-center justify-center rounded-full px-6 py-2.5 text-xs font-semibold uppercase tracking-wider btn-champagne cursor-pointer">
                    Book {srv.title}
                  </span>
                </button>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-center gap-2 rounded-2xl border border-[#D4AF37]/30 bg-[#11100E] px-5 py-4 text-center text-xs sm:text-sm font-medium text-[#FAF7F2]/85 dark:bg-[#141210] dark:text-[#FAF7F2]/85">
            <Sparkles className="h-4 w-4 shrink-0 text-[#E6C86E] dark:text-[#E6C86E]" />
            <span>{SERVICES_CUSTOMIZATION_NOTE}</span>
          </div>

          <div>
            <h2 className="font-display text-3xl font-semibold text-center text-[#FAF7F2] dark:text-[#FAF7F2] mb-8">
              Real Brides Dressed by Deepika Sharma
            </h2>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {bridalPhotos.map((item) => {
                const displayTitle = getDisplayGalleryTitle(item.title);
                const displayCaption = getDisplayGalleryCaption(item.caption);
                return (
                  <figure
                    key={item.id}
                    className="overflow-hidden rounded-2xl border border-[#D4AF37]/25 bg-[#11100E] dark:bg-[#141210]"
                  >
                    <img
                      src={item.src}
                      alt={item.alt || displayTitle || item.category}
                      width={600}
                      height={800}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="aspect-[3/4] w-full object-cover object-top"
                    />
                    <figcaption className="p-4">
                      <p className="text-[11px] uppercase tracking-[0.18em] text-[#D4AF37] dark:text-[#D4AF37]">
                        {item.category}
                      </p>
                      {displayTitle && (
                        <h3 className="mt-1 font-display text-xl font-semibold text-[#FAF7F2] dark:text-[#FAF7F2]">
                          {displayTitle}
                        </h3>
                      )}
                      {displayCaption && (
                        <p className="mt-1 text-xs text-[#FAF7F2]/75 dark:text-[#FAF7F2]/75">
                          {displayCaption}
                        </p>
                      )}
                    </figcaption>
                  </figure>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export const PartyMakeupPage: React.FC<PageProps> = ({ cms, onNavigate }) => {
  const eventServices = cms.services.filter(
    (s) =>
      s.enabled &&
      (s.route === '/party-makeup' || /party|engagement|reception|haldi/i.test(s.title))
  );
  const displayServices = eventServices.length > 0 ? eventServices : cms.services.slice(1, 4);
  const partyPhotos = cms.gallery.filter(
    (g) =>
      g.category === 'Party Makeup' ||
      g.category === 'Engagement Makeup' ||
      g.category === 'Reception Looks'
  );

  return (
    <div>
      <PageHeaderBanner
        eyebrow="Events, Engagement & Reception"
        title="Engagement, Party, Reception & Haldi Glam"
        description="Classic, HD & Airbrush Engagement and Party Makeup plus Diamond & Gold Engagement packages, Reception looks, and Haldi & Mehndi styling."
        image={ORIGINAL_BRAND_ASSETS.pinkBrushes}
        imageAlt="Makeup brushes prepared for party and engagement glam"
      />

      <section className="bg-[#0A0A0A] py-12 sm:py-16 lg:py-20 dark:bg-[#0A0A0A]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-16">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {displayServices.map((srv) => (
              <div
                key={srv.id}
                className="flex flex-col rounded-3xl border border-[#D4AF37]/30 bg-[#11100E] p-7 dark:bg-[#141210]"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <p className="text-xs uppercase tracking-[0.2em] text-[#D4AF37] dark:text-[#D4AF37]">
                    {srv.subtitle}
                  </p>
                  {srv.priceLabel && (
                    <span className="shrink-0 text-sm font-semibold text-[#E6C86E] dark:text-[#E6C86E] tabular-nums">
                      {srv.priceLabel}
                    </span>
                  )}
                </div>
                <h2 className="mt-1 font-display text-2xl font-semibold text-[#FAF7F2] dark:text-[#FAF7F2]">
                  {srv.title}
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-[#FAF7F2]/75 dark:text-[#FAF7F2]/75">
                  {srv.description}
                </p>
                {srv.tiers && srv.tiers.length > 0 && (
                  <div className="mt-4 divide-y divide-[#D4AF37]/15 border-t border-[#D4AF37]/20 pt-3">
                    {srv.tiers.map((tier) => (
                      <button
                        key={tier.id}
                        type="button"
                        onClick={() => onNavigate('/book', tier.name)}
                        className="flex w-full min-h-[38px] items-center justify-between gap-2 py-1.5 text-left hover:text-[#E6C86E] dark:hover:text-[#E6C86E] cursor-pointer"
                      >
                        <span className="text-xs sm:text-sm font-medium">{tier.name}</span>
                        <span className="shrink-0 text-xs sm:text-sm font-semibold text-[#E6C86E] dark:text-[#E6C86E] tabular-nums">
                          {tier.priceLabel}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
                <ul className="mt-4 space-y-2 border-t border-[#D4AF37]/20 pt-4">
                  {srv.highlights.map((h) => (
                    <li key={h} className="flex items-start gap-2 text-sm">
                      <Check className="h-4 w-4 shrink-0 text-[#E6C86E] dark:text-[#E6C86E] mt-0.5" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  onClick={() =>
                    onNavigate('/book', srv.tiers?.[0]?.name || srv.title)
                  }
                  className="mt-auto pt-6"
                >
                  <span className="inline-flex min-h-[42px] w-full items-center justify-center rounded-full py-2.5 text-center text-xs font-semibold uppercase tracking-wider btn-champagne cursor-pointer">
                    Book {srv.title}
                  </span>
                </button>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-center gap-2 rounded-2xl border border-[#D4AF37]/30 bg-[#11100E] px-5 py-4 text-center text-xs sm:text-sm font-medium text-[#FAF7F2]/85 dark:bg-[#141210] dark:text-[#FAF7F2]/85">
            <Sparkles className="h-4 w-4 shrink-0 text-[#E6C86E] dark:text-[#E6C86E]" />
            <span>{SERVICES_CUSTOMIZATION_NOTE}</span>
          </div>

          <div>
            <h2 className="font-display text-3xl font-semibold text-center text-[#FAF7F2] dark:text-[#FAF7F2] mb-8">
              Party, Engagement &amp; Reception Portfolio
            </h2>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {partyPhotos.map((item) => {
                const displayTitle = getDisplayGalleryTitle(item.title);
                const displayCaption = getDisplayGalleryCaption(item.caption);
                return (
                  <figure
                    key={item.id}
                    className="overflow-hidden rounded-2xl border border-[#D4AF37]/25 bg-[#11100E] dark:bg-[#141210]"
                  >
                    <img
                      src={item.src}
                      alt={item.alt || displayTitle || item.category}
                      width={600}
                      height={800}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="aspect-[3/4] w-full object-cover object-top"
                    />
                    <figcaption className="p-4">
                      <p className="text-[11px] uppercase tracking-[0.18em] text-[#D4AF37] dark:text-[#D4AF37]">
                        {item.category}
                      </p>
                      {displayTitle && (
                        <h3 className="mt-1 font-display text-xl font-semibold text-[#FAF7F2] dark:text-[#FAF7F2]">
                          {displayTitle}
                        </h3>
                      )}
                      {displayCaption && (
                        <p className="mt-1 text-xs text-[#FAF7F2]/75 dark:text-[#FAF7F2]/75">
                          {displayCaption}
                        </p>
                      )}
                    </figcaption>
                  </figure>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export const GalleryPage: React.FC<PageProps> = ({ cms, onNavigate }) => {
  const quickWaUrl = `https://wa.me/${cms.content.whatsappNumber}?text=${encodeURIComponent(
    `Namaste ${cms.content.businessName}! Mujhe appointment booking ki inquiry karni hai.`
  )}`;

  return (
    <div>
      <PageHeaderBanner
        eyebrow="Original Studio Photography"
        title="Bridal & Glam Portfolio Gallery"
        description="Browse all original photographs from Deepika Sharma Makeup Studio & Academy. Filter by look type or click any photo for full zoom."
        image={ORIGINAL_BRAND_ASSETS.galleryPolaroids}
        imageAlt="Polaroid portfolio collage of Deepika Sharma bridal makeup looks"
      />

      <section className="bg-[#0A0A0A] py-12 sm:py-16 lg:py-20 dark:bg-[#0A0A0A]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <GalleryShowcase
            items={cms.gallery}
            categories={cms.galleryCategories}
            deletedIds={cms.deletedGalleryIds}
            showFilters
          />

          <div className="mt-14 rounded-3xl border border-[#D4AF37]/30 bg-[#11100E] p-8 text-center dark:bg-[#141210]">
            <h2 className="font-display text-3xl font-semibold text-[#FAF7F2] dark:text-[#FAF7F2]">
              Ready to Reserve Your Event Date?
            </h2>
            <p className="mx-auto mt-2 max-w-xl text-sm text-[#FAF7F2]/75 dark:text-[#FAF7F2]/75">
              {cms.content.bookingNoteBilingual}
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('/book')}
                className="rounded-full px-6 py-3 text-xs font-semibold uppercase tracking-wider btn-champagne cursor-pointer"
              >
                Fill Booking Form
              </button>
              <a
                href={quickWaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-emerald-600/40 bg-emerald-600/15 px-6 py-3 text-xs font-semibold uppercase tracking-wider text-emerald-400"
              >
                <MessageCircle className="h-4 w-4" />
                <span>Book on WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export const TransformationsPage: React.FC<PageProps> = ({ cms, onNavigate }) => (
  <div>
    <PageHeaderBanner
      eyebrow="Before & After Showcase"
      title="Authentic Client Transformations"
      description="Every transformation features the exact same client before makeup and after studio finishing—demonstrating natural skin enhancement and artistry."
      image={ORIGINAL_BRAND_ASSETS.galleryPolaroids}
      imageAlt="Before and after bridal makeup transformations"
    />

    <section className="bg-[#0A0A0A] py-12 sm:py-16 lg:py-20 dark:bg-[#0A0A0A]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-20">
        <BeforeAfterSlider
          transformations={cms.transformations}
          onBookTransform={(look) => onNavigate('/book', look)}
        />

        <div className="border-t border-[#D4AF37]/20 pt-16">
          <div className="mx-auto mb-10 max-w-2xl text-center">
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#FAF7F2] dark:text-[#FAF7F2]">
              Complete Side-by-Side Bare Face &amp; Final Looks
            </h2>
            <p className="mt-2 text-sm text-[#FAF7F2]/75 dark:text-[#FAF7F2]/75">
              All {cms.transformations.length} verified client transformations from the studio archive.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
            {cms.transformations.map((pair) => (
              <article
                key={pair.id}
                className="overflow-hidden rounded-3xl border border-[#D4AF37]/25 bg-[#11100E] p-5 dark:bg-[#141210] gold-foil-border"
              >
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <img
                      src={pair.beforeSrc}
                      alt={pair.beforeAlt}
                      width={600}
                      height={800}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="aspect-[3/4] w-full rounded-xl object-cover object-top"
                    />
                    <p className="mt-2 text-center text-xs font-medium text-[#FAF7F2]/75 dark:text-[#FAF7F2]/75">
                      Bare Face
                    </p>
                  </div>
                  <div>
                    <img
                      src={pair.afterSrc}
                      alt={pair.afterAlt}
                      width={600}
                      height={800}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="aspect-[3/4] w-full rounded-xl object-cover object-top border border-[#D4AF37]/40"
                    />
                    <p className="mt-2 text-center text-xs font-semibold text-[#E6C86E] dark:text-[#E6C86E]">
                      After Studio Finish
                    </p>
                  </div>
                </div>
                <div className="mt-4 border-t border-[#D4AF37]/15 pt-4 flex items-center justify-between gap-4">
                  <div>
                    <h3 className="font-display text-xl font-semibold text-[#FAF7F2] dark:text-[#FAF7F2]">
                      {pair.title}
                    </h3>
                    <p className="text-xs text-[#FAF7F2]/70 dark:text-[#FAF7F2]/70">
                      {pair.lookType}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('/book', pair.lookType)}
                    className="shrink-0 rounded-full px-4 py-2 text-xs font-semibold btn-champagne cursor-pointer"
                  >
                    Book Look
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  </div>
);

export const CertificatesPage: React.FC<PageProps> = ({
  cms,
  onNavigate,
  onVerifyCertificate,
}) => (
  <div>
    <PageHeaderBanner
      eyebrow="Verified Accreditations & Academy Recognition"
      title="Studio & Academy Certificates"
      description="Inspect official certifications, artistry credentials, and training awards uploaded by Deepika Sharma Makeup Studio & Academy. Click any certificate for full-size view or verify a certificate number online."
      image={ORIGINAL_BRAND_ASSETS.academyHero}
      imageAlt="Official studio certificates showcase"
    />

    <section className="bg-[#0A0A0A] py-12 sm:py-16 lg:py-20 dark:bg-[#0A0A0A]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <CertificatesSection
          certificates={cms.certificates}
          onGoAdmin={() => onNavigate('/admin')}
          onVerifyCertificate={onVerifyCertificate}
        />
      </div>
    </section>
  </div>
);

export const AcademyPage: React.FC<PageProps> = ({ cms, academyCourses, onNavigate }) => (
  <div>
    <PageHeaderBanner
      eyebrow="Professional Makeup Training"
      title="Deepika Sharma Makeup Academy"
      description="Beginner to advanced bridal makeup, hairstyling, and saree draping training in Barabanki—featuring structured weekly modules, live practice, and verified certification."
      image={ORIGINAL_BRAND_ASSETS.academyHero}
      imageAlt="Makeup Academy training at Deepika Sharma Studio"
    />

    <section className="bg-[#0A0A0A] py-12 sm:py-16 lg:py-20 dark:bg-[#0A0A0A]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <AcademySection
          courses={academyCourses}
          modules={cms.academyModules}
          benefits={cms.academyBenefits}
          content={cms.content}
          onNavigate={(route, preset) => onNavigate(route, preset)}
        />
      </div>
    </section>
  </div>
);

export const ReviewsPage: React.FC<PageProps> = ({ cms }) => (
  <div>
    <PageHeaderBanner
      eyebrow="Client Experiences & Feedback"
      title="Google Client Reviews"
      description="Read verified client experiences from our Lakhpedabagh, Barabanki studio or share your own review directly on Google."
      image={ORIGINAL_BRAND_ASSETS.satinBackdrop}
      imageAlt="Client feedback and reviews at Deepika Sharma Makeup Studio"
    />

    <section className="bg-[#0A0A0A] py-12 sm:py-16 lg:py-20 dark:bg-[#0A0A0A]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-16">
        <GoogleReviewsSection
          reviewsCms={cms.reviews}
          businessName={cms.content.businessName}
        />

        <VisitStudioMap
          maps={cms.maps}
          businessName={cms.content.businessName}
          openingHours={cms.content.openingHours}
        />
      </div>
    </section>
  </div>
);

export const ContactPage: React.FC<PageProps> = ({ cms }) => {
  const { content, maps, reviews, services } = cms;
  const quickWaUrl = `https://wa.me/${content.whatsappNumber}?text=${encodeURIComponent(
    `Namaste ${content.businessName}! Mujhe appointment / studio visit ke baare mein poochhna hai.`
  )}`;

  return (
    <div>
      <PageHeaderBanner
        eyebrow="Studio Location & Booking Desk"
        title="Contact Deepika Sharma Makeup Studio"
        description="Visit our studio in Lakhpedabagh, Barabanki or connect directly on WhatsApp and Phone for bridal bookings and academy inquiries."
        image={ORIGINAL_BRAND_ASSETS.contactHero}
        imageAlt="WhatsApp appointment desk and bridal flatlay"
      />

      <section className="bg-[#0A0A0A] py-12 sm:py-16 lg:py-20 dark:bg-[#0A0A0A]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-14">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5 space-y-6">
              <div className="rounded-3xl border border-[#D4AF37]/30 bg-[#11100E] p-7 dark:bg-[#141210] space-y-5">
                <h2 className="font-display text-3xl font-semibold text-[#FAF7F2] dark:text-[#FAF7F2]">
                  Studio Contact Information
                </h2>

                <div className="flex items-start gap-3">
                  <MapPin className="h-5 w-5 shrink-0 text-[#E6C86E] dark:text-[#E6C86E] mt-1" />
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#E6C86E] dark:text-[#D4AF37]">
                      Studio Address
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-[#FAF7F2]/85 dark:text-[#FAF7F2]/85">
                      {content.address}
                    </p>
                  </div>
                </div>

                {content.openingHours && (
                  <div className="flex items-start gap-3">
                    <Clock className="h-5 w-5 shrink-0 text-[#E6C86E] dark:text-[#E6C86E] mt-1" />
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#E6C86E] dark:text-[#D4AF37]">
                        Opening Hours
                      </p>
                      <p className="mt-1 text-sm text-[#FAF7F2]/85 dark:text-[#FAF7F2]/85">
                        {content.openingHours}
                      </p>
                    </div>
                  </div>
                )}

                <div className="flex items-start gap-3">
                  <Phone className="h-5 w-5 shrink-0 text-[#E6C86E] dark:text-[#E6C86E] mt-1" />
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#E6C86E] dark:text-[#D4AF37]">
                      Phone / Call
                    </p>
                    <a
                      href={`tel:+91${content.phoneDisplay}`}
                      className="mt-1 inline-block text-base font-semibold text-[#FAF7F2] hover:text-[#E6C86E] dark:text-[#FAF7F2] tabular-nums"
                    >
                      +91 {content.phoneDisplay}
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <MessageCircle className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400 mt-1" />
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#E6C86E] dark:text-[#D4AF37]">
                      WhatsApp Booking
                    </p>
                    <a
                      href={quickWaUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1 inline-block text-sm font-semibold text-emerald-400 hover:underline"
                    >
                      Chat on WhatsApp (+91 {content.phoneDisplay})
                    </a>
                  </div>
                </div>

                {content.instagramUrl && (
                  <div className="flex items-start gap-3">
                    <Instagram className="h-5 w-5 shrink-0 text-[#D4AF37] dark:text-[#E6C86E] mt-1" />
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#E6C86E] dark:text-[#D4AF37]">
                        Instagram
                      </p>
                      <a
                        href={content.instagramUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 inline-block text-sm font-semibold text-[#FAF7F2] hover:text-[#E6C86E] dark:text-[#FAF7F2]"
                      >
                        {content.instagramHandle}
                      </a>
                    </div>
                  </div>
                )}

                {(content.facebookUrl || content.youtubeUrl) && (
                  <div className="flex flex-wrap gap-3 pt-2">
                    {content.facebookUrl && (
                      <a
                        href={content.facebookUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#D4AF37]/30 px-3.5 py-2 text-xs font-medium hover:border-[#D4AF37]"
                      >
                        <Facebook className="h-3.5 w-3.5 text-[#E6C86E] dark:text-[#E6C86E]" />
                        <span>Facebook</span>
                      </a>
                    )}
                    {content.youtubeUrl && (
                      <a
                        href={content.youtubeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#D4AF37]/30 px-3.5 py-2 text-xs font-medium hover:border-[#D4AF37]"
                      >
                        <Youtube className="h-3.5 w-3.5 text-[#E6C86E] dark:text-[#E6C86E]" />
                        <span>YouTube</span>
                      </a>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="lg:col-span-7">
              <Suspense
                fallback={
                  <div className="rounded-3xl border border-[#D4AF37]/25 bg-[#141210] p-8 text-center text-sm text-[#E6C86E]">
                    Loading booking form...
                  </div>
                }
              >
                <BookingSection services={services} content={content} reviewsCms={reviews} />
              </Suspense>
            </div>
          </div>

          {/* Full-Width Interactive Studio Google Map */}
          <VisitStudioMap
            maps={maps}
            businessName={content.businessName}
            openingHours={content.openingHours}
          />
        </div>
      </section>
    </div>
  );
};

export const BookPage: React.FC<PageProps> = ({ cms, presetService }) => {
  const { content, reviews, services } = cms;
  const quickWaUrl = `https://wa.me/${content.whatsappNumber}?text=${encodeURIComponent(
    `Namaste ${content.businessName}! Mujhe appointment booking ki inquiry karni hai.`
  )}`;

  return (
    <div>
      <PageHeaderBanner
        eyebrow="Online Booking & WhatsApp Inquiry"
        title="Book Your Makeup Appointment"
        description="Reserve your wedding, engagement, party, or academy slot directly—your booking saves straight to our Studio Booking Database for instant coordination."
        image={ORIGINAL_BRAND_ASSETS.servicesPinkFlatlay}
        imageAlt="Cosmetic flatlay prepared for bridal booking"
      />

      <section className="bg-[#0A0A0A] py-12 sm:py-16 lg:py-20 dark:bg-[#0A0A0A]">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 space-y-8">
          <Suspense
            fallback={
              <div className="rounded-3xl border border-[#D4AF37]/25 bg-[#141210] p-8 text-center text-sm text-[#E6C86E]">
                Loading booking form...
              </div>
            }
          >
            <BookingSection
              services={services}
              content={content}
              reviewsCms={reviews}
              defaultService={presetService}
            />
          </Suspense>

          <div className="flex flex-col items-center justify-between gap-4 rounded-2xl border border-[#D4AF37]/25 bg-[#11100E] p-6 sm:flex-row dark:bg-[#141210]">
            <div className="flex items-center gap-3">
              <CalendarCheck className="h-5 w-5 shrink-0 text-[#E6C86E] dark:text-[#E6C86E]" />
              <p className="text-sm text-[#FAF7F2]/80 dark:text-[#FAF7F2]/80">
                Prefer speaking directly? Call us at{' '}
                <a
                  href={`tel:+91${content.phoneDisplay}`}
                  className="font-semibold underline tabular-nums"
                >
                  +91 {content.phoneDisplay}
                </a>
              </p>
            </div>
            <a
              href={quickWaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-emerald-600 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-white hover:bg-emerald-500 transition-colors"
            >
              <MessageCircle className="h-4 w-4" />
              <span>Book on WhatsApp</span>
            </a>
          </div>
        </div>
      </section>
    </div>
  );
};
