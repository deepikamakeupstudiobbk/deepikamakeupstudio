import React, { useMemo, useState } from 'react';
import { ArrowRight, Check, Sparkles } from 'lucide-react';
import { SERVICES_CUSTOMIZATION_NOTE } from '../data/originalStudioData';
import { PageRoute, VerifiedServiceItem } from '../types/studio';

interface ServicesSectionProps {
  services: VerifiedServiceItem[];
  onNavigate: (route: PageRoute) => void;
  onBookService?: (serviceTitle: string) => void;
}

const ORDERED_CATEGORIES = [
  'Makeup Services',
  'Pre-Bridal & Skincare Packages',
  'Bridal & Engagement Special Packages',
  'Ceremony Styling & Hair Draping',
];

const CATEGORY_METADATA: Record<string, { index: string; caption: string }> = {
  'Makeup Services': {
    index: '01',
    caption: 'Classic, HD & Airbrush artistry for brides, engagements, and party guests.',
  },
  'Pre-Bridal & Skincare Packages': {
    index: '02',
    caption: 'Complete pre-wedding glow, facials, waxing, body polishing & hair nourishment.',
  },
  'Bridal & Engagement Special Packages': {
    index: '03',
    caption: 'Curated Diamond & Gold bridal and engagement preparation packages.',
  },
  'Ceremony Styling & Hair Draping': {
    index: '04',
    caption: 'Reception glamour, outdoor-ready Haldi & Mehndi looks, and traditional draping.',
  },
};

export const ServicesSection: React.FC<ServicesSectionProps> = ({
  services,
  onNavigate,
  onBookService,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  const visibleServices = useMemo(
    () =>
      [...services]
        .filter((s) => s.enabled !== false)
        .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99)),
    [services]
  );

  const availableCategories = useMemo(() => {
    const found = new Set<string>();
    for (const srv of visibleServices) {
      found.add(srv.category?.trim() || 'Makeup Services');
    }
    const sorted = [
      ...ORDERED_CATEGORIES.filter((c) => found.has(c)),
      ...Array.from(found).filter((c) => !ORDERED_CATEGORIES.includes(c)),
    ];
    return sorted;
  }, [visibleServices]);

  const categoriesToRender =
    selectedCategory === 'All'
      ? availableCategories
      : availableCategories.filter((c) => c === selectedCategory);

  const handleBook = (targetName: string) => {
    if (onBookService) {
      onBookService(targetName);
    } else {
      onNavigate('/book');
    }
  };

  return (
    <div className="space-y-10">
      {/* Category Filter Tabs (Clean editorial underlined navigation, no pill clutter) */}
      {availableCategories.length > 1 && (
        <div
          role="tablist"
          aria-label="Service Categories"
          className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 border-b border-[#D4AF37]/20 pb-3"
        >
          {['All', ...availableCategories].map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCategory(cat)}
                className={`min-h-[40px] max-w-full border-b-2 px-1 py-2 text-center text-xs font-semibold uppercase tracking-[0.12em] sm:tracking-[0.16em] transition-colors cursor-pointer sm:whitespace-nowrap ${
                  active
                    ? 'border-[#D4AF37] text-[#E6C86E]'
                    : 'border-transparent text-[#FAF7F2]/60 hover:text-[#FAF7F2]'
                }`}
              >
                {cat === 'All' ? 'All Services & Packages' : cat}
              </button>
            );
          })}
        </div>
      )}

      {/* Categorized Service Grids */}
      <div className="space-y-14">
        {categoriesToRender.map((categoryName) => {
          const categoryServices = visibleServices.filter(
            (s) => (s.category?.trim() || 'Makeup Services') === categoryName
          );
          if (categoryServices.length === 0) return null;
          const meta = CATEGORY_METADATA[categoryName];

          return (
            <div key={categoryName} className="space-y-6">
              <div className="flex flex-col gap-1 border-b border-[#D4AF37]/20 pb-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  {meta && (
                    <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#D4AF37] tabular-nums">
                      Section {meta.index}
                    </p>
                  )}
                  <h3 className="font-display text-2xl sm:text-3xl font-semibold text-[#FAF7F2]">
                    {categoryName}
                  </h3>
                </div>
                {meta && (
                  <p className="text-xs sm:text-sm text-[#FAF7F2]/70 max-w-md sm:text-right">
                    {meta.caption}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {categoryServices.map((service) => {
                  const hasTiers = Boolean(service.tiers && service.tiers.length > 0);
                  const defaultBookTarget =
                    service.tiers && service.tiers.length > 0
                      ? service.tiers[0].name
                      : service.title;

                  return (
                    <article
                      key={service.id}
                      className="flex flex-col overflow-hidden rounded-2xl border border-[#D4AF37]/25 bg-[#141210] gold-foil-border"
                    >
                      <div className="relative overflow-hidden">
                        <img
                          src={service.image}
                          alt={service.imageAlt || service.title}
                          width={800}
                          height={600}
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          className="aspect-[4/3] w-full object-cover object-top"
                        />
                        <div
                          aria-hidden="true"
                          className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#141210]/75 to-transparent"
                        />
                      </div>

                      <div className="flex flex-1 flex-col p-6">
                        <div className="flex items-baseline justify-between gap-3">
                          <p className="text-[11px] uppercase tracking-[0.18em] text-[#D4AF37]">
                            {service.subtitle}
                          </p>
                          {service.priceLabel && (
                            <span className="shrink-0 text-sm font-semibold text-[#E6C86E] tabular-nums">
                              {service.priceLabel}
                            </span>
                          )}
                        </div>

                        <h4 className="mt-1 font-display text-2xl font-semibold text-[#FAF7F2]">
                          {service.title}
                        </h4>

                        <p className="mt-2.5 text-sm leading-relaxed text-[#FAF7F2]/75">
                          {service.description}
                        </p>

                        {/* Structured Artistry & Pricing Tiers (Classic / HD / Airbrush) */}
                        {hasTiers && service.tiers && (
                          <div className="mt-4 border-t border-[#D4AF37]/20 pt-3">
                            <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#FAF7F2]/55">
                              Packages &amp; Pricing
                            </p>
                            <div className="divide-y divide-[#D4AF37]/15">
                              {service.tiers.map((tier) => (
                                <button
                                  key={tier.id}
                                  type="button"
                                  onClick={() => handleBook(tier.name)}
                                  title={`Book ${tier.name}`}
                                  className="group flex w-full min-h-[40px] items-center justify-between gap-3 py-2 text-left transition-colors hover:text-[#E6C86E] cursor-pointer"
                                >
                                  <span className="text-xs sm:text-sm font-medium text-[#FAF7F2] group-hover:text-[#E6C86E]">
                                    {tier.name}
                                  </span>
                                  <span className="shrink-0 text-xs sm:text-sm font-semibold text-[#E6C86E] tabular-nums">
                                    {tier.priceLabel}
                                  </span>
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Package Inclusions / Highlights */}
                        {service.highlights.length > 0 && (
                          <ul className="mt-4 space-y-2 border-t border-[#D4AF37]/15 pt-4">
                            {service.highlights.map((point) => (
                              <li
                                key={point}
                                className="flex items-start gap-2 text-xs sm:text-sm text-[#FAF7F2]/85"
                              >
                                <Check className="h-4 w-4 shrink-0 text-[#E6C86E] mt-0.5" />
                                <span>{point}</span>
                              </li>
                            ))}
                          </ul>
                        )}

                        <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-6">
                          <button
                            type="button"
                            onClick={() => handleBook(defaultBookTarget)}
                            className="inline-flex min-h-[42px] items-center justify-center rounded-full px-5 py-2.5 text-xs font-semibold uppercase tracking-wider btn-champagne cursor-pointer whitespace-nowrap"
                          >
                            {hasTiers ? 'Book Service' : 'Book Package'}
                          </button>
                          <button
                            type="button"
                            onClick={() => onNavigate(service.route || '/services')}
                            className="inline-flex min-h-[42px] items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#E6C86E] hover:text-[#FAF7F2] transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <span>View Details</span>
                            <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Required Customization Note */}
      <div className="flex items-center justify-center gap-2.5 rounded-2xl border border-[#D4AF37]/30 bg-[#141210] px-5 py-4 text-center text-xs sm:text-sm font-medium text-[#FAF7F2]/85">
        <Sparkles className="h-4 w-4 shrink-0 text-[#E6C86E]" />
        <span>{SERVICES_CUSTOMIZATION_NOTE}</span>
      </div>
    </div>
  );
};
