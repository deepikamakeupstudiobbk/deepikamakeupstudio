import React from 'react';
import {
  Clock,
  Instagram,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { ORIGINAL_BRAND_ASSETS } from '../data/originalStudioData';
import { PageRoute, StudioCMSData } from '../types/studio';
import { VisitStudioMap } from './VisitStudioMap';

interface FooterProps {
  cms: StudioCMSData;
  onNavigate: (route: PageRoute) => void;
}

const STUDIO_ROUTES: Array<{ label: string; route: PageRoute }> = [
  { label: 'Home', route: '/' },
  { label: 'About Us', route: '/about' },
  { label: 'Services', route: '/services' },
  { label: 'Bridal Makeup', route: '/bridal-makeup' },
  { label: 'Party Makeup', route: '/party-makeup' },
  { label: 'Certificates', route: '/certificates' },
];

const EXPLORE_ROUTES: Array<{ label: string; route: PageRoute }> = [
  { label: 'Original Gallery', route: '/gallery' },
  { label: 'Before & After Transformations', route: '/transformations' },
  { label: 'Makeup Academy', route: '/academy' },
  { label: 'Google Reviews', route: '/reviews' },
  { label: 'Contact Us', route: '/contact' },
  { label: 'Book Appointment', route: '/book' },
];

export const Footer: React.FC<FooterProps> = ({ cms, onNavigate }) => {
  const { content, maps, reviews } = cms;
  const quickWaUrl = `https://wa.me/${content.whatsappNumber}?text=${encodeURIComponent(
    `Namaste ${content.businessName}! Mujhe makeup booking / academy inquiry karni hai.`
  )}`;

  return (
    <footer className="border-t border-[#D4AF37]/25 bg-[#141210] text-[#FAF7F2]">
      <div className="mx-auto max-w-7xl px-4 pt-12 pb-24 sm:px-6 sm:pt-16 sm:pb-20 lg:px-8">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-10">
          {/* Column 1: Studio Brand & Socials */}
          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-full overflow-hidden border border-[#D4AF37]/60 bg-[#0A0A0A] shrink-0">
                <img
                  src={ORIGINAL_BRAND_ASSETS.logo}
                  alt={content.businessName}
                  width={48}
                  height={48}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-contain"
                />
              </div>
              <div className="min-w-0">
                <p className="font-display text-xl font-semibold leading-tight text-[#FAF7F2] truncate">
                  Deepika Sharma
                </p>
                <p className="text-[11px] uppercase tracking-[0.2em] text-[#D4AF37] truncate">
                  Makeup Studio &amp; Academy
                </p>
              </div>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-[#FAF7F2]/75">
              {content.heroHeadline}
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              {content.instagramUrl && (
                <a
                  href={content.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[38px] items-center gap-2 rounded-full border border-[#D4AF37]/35 px-3.5 py-2 text-xs font-medium text-[#FAF7F2] hover:border-[#D4AF37] hover:text-[#E6C86E] transition-colors"
                >
                  <Instagram className="h-3.5 w-3.5 text-[#D4AF37] shrink-0" />
                  <span className="truncate">{content.instagramHandle}</span>
                </a>
              )}
              {reviews.googleReviewWriteUrl && (
                <a
                  href={reviews.googleReviewWriteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#D4AF37]/35 px-3.5 py-2 text-xs font-medium text-[#E6C86E] hover:border-[#D4AF37] transition-colors"
                >
                  <Star className="h-3.5 w-3.5 shrink-0" />
                  <span>Review on Google</span>
                </a>
              )}
            </div>
          </div>

          {/* Column 2: Studio Links */}
          <div className="min-w-0">
            <h3 className="font-display text-lg font-semibold text-[#E6C86E]">Studio</h3>
            <ul className="mt-4 space-y-2.5">
              {STUDIO_ROUTES.map((item) => (
                <li key={item.route}>
                  <button
                    type="button"
                    onClick={() => onNavigate(item.route)}
                    className="text-left text-sm leading-relaxed text-[#FAF7F2]/75 hover:text-[#E6C86E] transition-colors cursor-pointer"
                  >
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Portfolio & Academy Links */}
          <div className="min-w-0">
            <h3 className="font-display text-lg font-semibold text-[#E6C86E]">
              Portfolio &amp; Academy
            </h3>
            <ul className="mt-4 space-y-2.5">
              {EXPLORE_ROUTES.map((item) => (
                <li key={item.route}>
                  <button
                    type="button"
                    onClick={() => onNavigate(item.route)}
                    className="text-left text-sm leading-relaxed text-[#FAF7F2]/75 hover:text-[#E6C86E] transition-colors cursor-pointer"
                  >
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 4: Contact Details & Google Map Preview */}
          <div className="min-w-0">
            <h3 className="font-display text-lg font-semibold text-[#E6C86E]">Visit &amp; Contact</h3>
            <div className="mt-4 space-y-3 text-sm text-[#FAF7F2]/80">
              <div className="flex items-start gap-2.5">
                <MapPin className="h-4 w-4 shrink-0 text-[#D4AF37] mt-1" />
                <p className="text-xs sm:text-sm leading-relaxed">{content.address}</p>
              </div>
              {content.openingHours && (
                <div className="flex items-start gap-2.5 text-xs text-[#FAF7F2]/70">
                  <Clock className="h-3.5 w-3.5 shrink-0 text-[#D4AF37] mt-0.5" />
                  <span>{content.openingHours}</span>
                </div>
              )}
              <a
                href={`tel:+91${content.phoneDisplay}`}
                className="flex items-center gap-2.5 text-sm hover:text-[#E6C86E] transition-colors"
              >
                <Phone className="h-4 w-4 shrink-0 text-[#D4AF37]" />
                <span className="tabular-nums">+91 {content.phoneDisplay}</span>
              </a>
              <a
                href={quickWaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2.5 text-sm hover:text-[#E6C86E] transition-colors"
              >
                <MessageCircle className="h-4 w-4 shrink-0 text-emerald-400" />
                <span>Book on WhatsApp</span>
              </a>
            </div>

            <div className="mt-4">
              <VisitStudioMap
                maps={maps}
                businessName={content.businessName}
                compact
              />
            </div>
          </div>
        </div>

        {/* Bottom Copyright & Portals Bar */}
        <div className="mt-12 flex flex-col gap-4 border-t border-white/10 pt-6 text-xs text-[#FAF7F2]/60 sm:flex-row sm:items-center sm:justify-between lg:pr-16">
          <p>
            © {new Date().getFullYear()} {content.businessName}. All rights reserved.
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => onNavigate('/admin')}
              className="inline-flex items-center gap-1.5 text-[#FAF7F2]/80 hover:text-[#E6C86E] transition-colors cursor-pointer whitespace-nowrap"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-[#D4AF37]" />
              <span>Admin Login</span>
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};
