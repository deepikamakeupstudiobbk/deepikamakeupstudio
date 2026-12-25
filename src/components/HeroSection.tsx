import React from 'react';
import { ArrowRight, CalendarCheck, Images, Sparkles } from 'lucide-react';
import { motion } from 'motion/react';
import { ORIGINAL_BRAND_ASSETS } from '../data/originalStudioData';
import { handleStudioImageError, resolveStudioImageUrl } from '../lib/assetUrl';
import { PageRoute, WebsiteContentCMS } from '../types/studio';

interface HeroSectionProps {
  content: WebsiteContentCMS;
  onNavigate: (route: PageRoute) => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({ content, onNavigate }) => {
  return (
    <section className="relative overflow-hidden bg-[#141210] text-[#FAF7F2]">
      {/* Original / CMS-configured Hero Portrait Backdrop */}
      <div className="relative min-h-[580px] lg:min-h-[660px] flex items-center">
        <img
          src={resolveStudioImageUrl(content.heroImage, ORIGINAL_BRAND_ASSETS.heroBridal)}
          alt="Bridal makeup artistry at Deepika Sharma Makeup Studio & Academy, Barabanki"
          width={1536}
          height={1024}
          loading="eager"
          fetchPriority="high"
          decoding="sync"
          referrerPolicy="no-referrer"
          onError={(e) =>
            handleStudioImageError(e, content.heroImage, ORIGINAL_BRAND_ASSETS.heroBridal)
          }
          className="absolute inset-0 h-full w-full object-cover object-[78%_20%] sm:object-[72%_18%] opacity-90"
        />

        {/* Editorial Left-to-Right Vignette for WCAG Contrast */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#141210]/95 via-[#141210]/78 to-[#141210]/20 lg:via-[#141210]/70 lg:to-transparent"
        />
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#141210] to-transparent"
        />

        {/* Subtle Champagne Dust Shimmer */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <span
            className="stardust-particle absolute left-[12%] top-[24%] h-1.5 w-1.5 rounded-full bg-[#E6C86E]"
            style={{ '--duration': '7s', '--delay': '0s' } as React.CSSProperties}
          />
          <span
            className="stardust-particle absolute left-[36%] top-[68%] h-1 w-1 rounded-full bg-[#D4AF37]"
            style={{ '--duration': '5.5s', '--delay': '1.2s' } as React.CSSProperties}
          />
          <span
            className="stardust-particle absolute left-[48%] top-[18%] h-1.5 w-1.5 rounded-full bg-[#E6C86E]"
            style={{ '--duration': '6.5s', '--delay': '0.6s' } as React.CSSProperties}
          />
        </div>

        <div className="relative z-10 mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
          <motion.div
            initial={{ opacity: 1, y: 0 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            className="max-w-2xl"
          >
            <p className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.24em] text-[#E6C86E] font-medium mb-4">
              <Sparkles className="h-3.5 w-3.5 shrink-0" />
              <span>Lakhpedabagh · Barabanki, Uttar Pradesh</span>
            </p>

            <h1 className="font-display text-[clamp(2.25rem,4.5vw,3.75rem)] font-semibold leading-[1.08] tracking-tight text-[#FAF7F2]">
              {content.heroHeadline}
            </h1>

            <p className="mt-5 max-w-xl text-sm sm:text-base lg:text-lg leading-relaxed text-[#FAF7F2]/85">
              {content.heroSubheading}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={() => onNavigate('/book')}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold btn-champagne cursor-pointer whitespace-nowrap"
              >
                <CalendarCheck className="h-4 w-4 shrink-0" />
                <span>Book Your Appointment</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('/services')}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-full border border-[#D4AF37]/50 bg-[#141210]/65 px-5 py-3 text-sm font-medium text-[#FAF7F2] backdrop-blur-sm hover:border-[#E6C86E] hover:bg-[#141210]/90 transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>Explore Our Services</span>
                <ArrowRight className="h-4 w-4 text-[#E6C86E] shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('/gallery')}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-full border border-white/25 px-5 py-3 text-sm font-medium text-[#FAF7F2]/90 hover:border-[#D4AF37]/50 hover:text-[#E6C86E] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Images className="h-4 w-4 shrink-0" />
                <span>View Our Gallery</span>
              </button>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};
