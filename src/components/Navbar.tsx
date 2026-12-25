import React, { useEffect, useRef, useState } from 'react';
import { CalendarCheck, ChevronDown, Menu, ShieldCheck, X } from 'lucide-react';
import { ORIGINAL_BRAND_ASSETS, STUDIO_INFO } from '../data/originalStudioData';
import { PageRoute, WebsiteContentCMS } from '../types/studio';

interface NavbarProps {
  currentRoute: PageRoute;
  onNavigate: (route: PageRoute) => void;
  content?: WebsiteContentCMS;
  isAdminAuthed?: boolean;
}

const SERVICES_SUBLINKS: Array<{ label: string; route: PageRoute }> = [
  { label: 'All Services Overview', route: '/services' },
  { label: 'Bridal Makeup (HD & Airbrush)', route: '/bridal-makeup' },
  { label: 'Party, Engagement & Reception', route: '/party-makeup' },
];

const GALLERY_SUBLINKS: Array<{ label: string; route: PageRoute }> = [
  { label: 'Original Photo Gallery', route: '/gallery' },
  { label: 'Before & After Transformations', route: '/transformations' },
  { label: 'Studio Certificates', route: '/certificates' },
  { label: 'Google Client Reviews', route: '/reviews' },
];

const ALL_MOBILE_LINKS: Array<{ label: string; route: PageRoute }> = [
  { label: 'Home', route: '/' },
  { label: 'About Us', route: '/about' },
  { label: 'All Services', route: '/services' },
  { label: 'Bridal Makeup', route: '/bridal-makeup' },
  { label: 'Party Makeup', route: '/party-makeup' },
  { label: 'Photo Gallery', route: '/gallery' },
  { label: 'Before & After Transformations', route: '/transformations' },
  { label: 'Certificates', route: '/certificates' },
  { label: 'Makeup Academy', route: '/academy' },
  { label: 'Google Reviews', route: '/reviews' },
  { label: 'Contact Us', route: '/contact' },
  { label: 'Book Appointment', route: '/book' },
  { label: 'Admin Login', route: '/admin' },
];

export const Navbar: React.FC<NavbarProps> = ({
  currentRoute,
  onNavigate,
  content,
  isAdminAuthed = false,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<'services' | 'gallery' | null>(null);
  const navRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenDropdown(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleLink = (route: PageRoute) => {
    setOpenDropdown(null);
    setMobileOpen(false);
    onNavigate(route);
  };

  const isServicesActive =
    currentRoute === '/services' ||
    currentRoute === '/bridal-makeup' ||
    currentRoute === '/party-makeup';

  const isGalleryActive =
    currentRoute === '/gallery' ||
    currentRoute === '/transformations' ||
    currentRoute === '/certificates' ||
    currentRoute === '/reviews';

  const navTextClass = (active: boolean) =>
    `whitespace-nowrap shrink-0 text-sm font-medium transition-colors cursor-pointer ${
      active ? 'text-[#E6C86E]' : 'text-[#FAF7F2]/80 hover:text-[#E6C86E]'
    }`;

  const businessName = content?.businessName || STUDIO_INFO.businessName;

  return (
    <header
      ref={navRef}
      className="sticky top-0 z-40 border-b border-[#D4AF37]/20 bg-[#0A0A0A]/95 backdrop-blur-md"
    >
      <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Brand Logo & Wordmark */}
        <button
          type="button"
          onClick={() => handleLink('/')}
          className="flex items-center gap-2.5 sm:gap-3 text-left min-w-0 shrink cursor-pointer group"
        >
          <div className="h-11 w-11 rounded-full overflow-hidden border border-[#D4AF37]/60 bg-[#141210] shrink-0">
            <img
              src={ORIGINAL_BRAND_ASSETS.logo}
              alt={businessName}
              width={44}
              height={44}
              loading="eager"
              decoding="async"
              className="h-full w-full object-contain"
            />
          </div>
          <div className="leading-tight min-w-0">
            <span className="block font-display text-lg sm:text-xl font-semibold tracking-wide text-[#FAF7F2] truncate">
              Deepika Sharma
            </span>
            <span className="block text-[9px] sm:text-[10px] uppercase tracking-[0.14em] sm:tracking-[0.22em] text-[#D4AF37] truncate">
              Makeup Studio &amp; Academy
            </span>
          </div>
        </button>

        {/* Zone 2: Single-line Primary Navigation (Desktop) */}
        <nav aria-label="Main navigation" className="hidden lg:flex items-center gap-5 xl:gap-6">
          <button
            type="button"
            onClick={() => handleLink('/')}
            className={navTextClass(currentRoute === '/')}
          >
            Home
          </button>

          <button
            type="button"
            onClick={() => handleLink('/about')}
            className={navTextClass(currentRoute === '/about')}
          >
            About
          </button>

          {/* Services Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() =>
                setOpenDropdown((prev) => (prev === 'services' ? null : 'services'))
              }
              aria-expanded={openDropdown === 'services'}
              className={`inline-flex items-center gap-1 ${navTextClass(isServicesActive)}`}
            >
              <span>Services</span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform ${
                  openDropdown === 'services' ? 'rotate-180' : ''
                }`}
              />
            </button>
            {openDropdown === 'services' && (
              <div className="absolute left-0 top-full mt-3 w-64 rounded-xl border border-[#D4AF37]/30 bg-[#141210] p-2 shadow-xl">
                {SERVICES_SUBLINKS.map((item) => (
                  <button
                    key={item.route}
                    type="button"
                    onClick={() => handleLink(item.route)}
                    className={`w-full rounded-lg px-3.5 py-2.5 text-left text-sm transition-colors cursor-pointer ${
                      currentRoute === item.route
                        ? 'bg-[#D4AF37]/15 font-semibold text-[#E6C86E]'
                        : 'text-[#FAF7F2]/85 hover:bg-[#1E1B18]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Portfolio, Certificates & Reviews Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() =>
                setOpenDropdown((prev) => (prev === 'gallery' ? null : 'gallery'))
              }
              aria-expanded={openDropdown === 'gallery'}
              className={`inline-flex items-center gap-1 ${navTextClass(isGalleryActive)}`}
            >
              <span>Portfolio</span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform ${
                  openDropdown === 'gallery' ? 'rotate-180' : ''
                }`}
              />
            </button>
            {openDropdown === 'gallery' && (
              <div className="absolute left-0 top-full mt-3 w-64 rounded-xl border border-[#D4AF37]/30 bg-[#141210] p-2 shadow-xl">
                {GALLERY_SUBLINKS.map((item) => (
                  <button
                    key={item.route}
                    type="button"
                    onClick={() => handleLink(item.route)}
                    className={`w-full rounded-lg px-3.5 py-2.5 text-left text-sm transition-colors cursor-pointer ${
                      currentRoute === item.route
                        ? 'bg-[#D4AF37]/15 font-semibold text-[#E6C86E]'
                        : 'text-[#FAF7F2]/85 hover:bg-[#1E1B18]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => handleLink('/academy')}
            className={navTextClass(currentRoute === '/academy')}
          >
            Academy
          </button>

          <button
            type="button"
            onClick={() => handleLink('/contact')}
            className={navTextClass(currentRoute === '/contact')}
          >
            Contact
          </button>
        </nav>

        {/* Zone 3: Admin Login + Primary CTA */}
        <div className="flex items-center gap-2 shrink-0">

          <button
            type="button"
            onClick={() => handleLink('/admin')}
            aria-label="Open Admin Login Panel"
            title="Admin Login"
            className={`hidden sm:inline-flex items-center gap-1.5 rounded-full border px-3 py-2 text-[11px] font-semibold uppercase tracking-wider whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              currentRoute === '/admin' || isAdminAuthed
                ? 'border-[#D4AF37] bg-[#D4AF37]/20 text-[#E6C86E]'
                : 'border-[#D4AF37]/30 bg-[#141210] text-[#FAF7F2]/85 hover:border-[#D4AF37] hover:text-[#E6C86E]'
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
            <span>Admin Login</span>
          </button>

          <button
            type="button"
            onClick={() => handleLink('/book')}
            className="hidden sm:inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-semibold uppercase tracking-wider btn-champagne whitespace-nowrap shrink-0 cursor-pointer"
          >
            <CalendarCheck className="h-3.5 w-3.5 shrink-0" />
            <span>Book Now</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex lg:hidden h-10 w-10 items-center justify-center rounded-full border border-[#D4AF37]/30 bg-[#141210] text-[#FAF7F2] cursor-pointer"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer covering all routes + Admin Login */}
      {mobileOpen && (
        <div className="lg:hidden max-h-[calc(100dvh-72px)] overflow-y-auto border-t border-[#D4AF37]/20 bg-[#0A0A0A] px-4 py-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {ALL_MOBILE_LINKS.map((item) => (
              <button
                key={item.route}
                type="button"
                onClick={() => handleLink(item.route)}
                className={`rounded-lg px-3.5 py-2.5 text-left text-sm transition-colors cursor-pointer ${
                  currentRoute === item.route
                    ? 'bg-[#D4AF37]/20 font-semibold text-[#E6C86E]'
                    : 'text-[#FAF7F2]/85 hover:bg-[#171412]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </header>
  );
};
