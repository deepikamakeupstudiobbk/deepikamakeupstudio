import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, X, ZoomIn } from 'lucide-react';
import { ORIGINAL_BRAND_ASSETS } from '../data/originalStudioData';
import { handleStudioImageError, resolveStudioImageUrl } from '../lib/assetUrl';
import { getDisplayGalleryCaption, getDisplayGalleryTitle } from '../lib/studioApi';
import { GalleryCategory, OriginalGalleryItem } from '../types/studio';

interface GalleryShowcaseProps {
  items: OriginalGalleryItem[];
  categories: string[];
  deletedIds?: string[];
  initialCategory?: GalleryCategory;
  limit?: number;
  showFilters?: boolean;
  onViewFullGallery?: () => void;
}

export const GalleryShowcase: React.FC<GalleryShowcaseProps> = ({
  items,
  categories,
  deletedIds,
  initialCategory = 'All',
  limit,
  showFilters = true,
  onViewFullGallery,
}) => {
  const filterTabs = useMemo(() => ['All', ...categories.filter((c) => c !== 'All')], [categories]);
  const [selectedCategory, setSelectedCategory] = useState<GalleryCategory>(initialCategory);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const sortedItems = useMemo(() => {
    const blocked = new Set((deletedIds || []).filter(Boolean));
    const visible = blocked.size
      ? items.filter((item) => {
          if (blocked.has(item.id)) return false;
          if (item.driveFileId && blocked.has(item.driveFileId)) return false;
          if (item.src && !item.src.startsWith('data:') && blocked.has(item.src)) return false;
          return true;
        })
      : items;
    return [...visible].sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999));
  }, [items, deletedIds]);

  const filteredItems = useMemo(() => {
    const base =
      selectedCategory === 'All'
        ? sortedItems
        : sortedItems.filter(
            (item) =>
              item.category === selectedCategory ||
              item.secondaryCategories?.includes(selectedCategory)
          );
    return limit ? base.slice(0, limit) : base;
  }, [sortedItems, selectedCategory, limit]);

  useEffect(() => {
    if (lightboxIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIndex(null);
      if (e.key === 'ArrowRight') {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev + 1) % filteredItems.length
        );
      }
      if (e.key === 'ArrowLeft') {
        setLightboxIndex((prev) =>
          prev === null
            ? null
            : (prev - 1 + filteredItems.length) % filteredItems.length
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxIndex, filteredItems.length]);

  const activeLightboxItem: OriginalGalleryItem | null =
    lightboxIndex !== null ? filteredItems[lightboxIndex] || null : null;

  return (
    <div>
      {showFilters && (
        <div
          role="tablist"
          aria-label="Filter gallery by makeup category"
          className="mb-8 flex flex-wrap items-center justify-center gap-2"
        >
          {filterTabs.map((category) => {
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setSelectedCategory(category);
                  setLightboxIndex(null);
                }}
                className={`rounded-full px-4 py-2 text-xs sm:text-sm font-medium transition-all cursor-pointer ${
                  active
                    ? 'btn-champagne font-semibold shadow-sm'
                    : 'border border-[#D4AF37]/30 bg-[#141210] text-[#FAF7F2]/80 hover:border-[#D4AF37]'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>
      )}

      {/* Portrait Grid Preserving Natural Proportions (3:4 vertical framing with object-top) */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {filteredItems.map((item, idx) => {
          const displayTitle = getDisplayGalleryTitle(item.title);
          const displayCaption = getDisplayGalleryCaption(item.caption);
          const accessibleLabel = displayTitle || item.category || 'Studio Look';
          return (
            <figure
              key={item.id}
              className="group relative flex flex-col overflow-hidden rounded-2xl border border-[#D4AF37]/25 bg-[#141210] gold-foil-border"
            >
              <button
                type="button"
                onClick={() => setLightboxIndex(idx)}
                aria-label={`Open full view of ${accessibleLabel}`}
                className="relative block w-full overflow-hidden cursor-zoom-in text-left"
              >
                {item.mediaType === 'video' ? (
                  <iframe
                    src={item.src}
                    title={item.alt || accessibleLabel}
                    allow="autoplay"
                    className="aspect-[3/4] w-full border-0 bg-black"
                  />
                ) : (
                  <img
                    src={resolveStudioImageUrl(item.src, ORIGINAL_BRAND_ASSETS.artistWithBride)}
                    alt={item.alt || accessibleLabel}
                    width={600}
                    height={800}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    onError={(e) =>
                      handleStudioImageError(
                        e,
                        item.src,
                        ORIGINAL_BRAND_ASSETS.artistWithBride,
                        item.driveFileId
                      )
                    }
                    className={`aspect-[3/4] w-full object-cover ${
                      item.framing === 'center' ? 'object-center' : 'object-top'
                    } transition-transform duration-500 group-hover:scale-[1.03]`}
                  />
                )}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#141210]/85 via-transparent to-transparent opacity-80 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity duration-300"
                />
                <span className="pointer-events-none absolute right-3 top-3 inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#141210]/70 text-[#E6C86E] opacity-0 group-hover:opacity-100 transition-opacity">
                  <ZoomIn className="h-4 w-4" />
                </span>
              </button>

              <figcaption className="flex-1 p-4 sm:p-5">
                <p className="text-[11px] uppercase tracking-[0.18em] text-[#D4AF37]">
                  {item.category}
                </p>
                {displayTitle && (
                  <h3 className="mt-1 font-display text-xl font-semibold text-[#FAF7F2]">
                    {displayTitle}
                  </h3>
                )}
                {displayCaption && (
                  <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-[#FAF7F2]/70">
                    {displayCaption}
                  </p>
                )}
              </figcaption>
            </figure>
          );
        })}
      </div>

      {onViewFullGallery && (
        <div className="mt-10 text-center">
          <button
            type="button"
            onClick={onViewFullGallery}
            className="inline-flex min-h-[44px] items-center justify-center rounded-full px-7 py-3 text-sm font-semibold btn-champagne cursor-pointer"
          >
            Explore Complete Original Gallery
          </button>
        </div>
      )}

      {/* Uncropped Zoom Lightbox Modal */}
      {activeLightboxItem && lightboxIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeLightboxItem.title}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A0A0A]/94 p-4 backdrop-blur-md"
          onClick={() => setLightboxIndex(null)}
        >
          <div
            className="relative flex max-h-[94dvh] w-full max-w-4xl flex-col items-center gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex w-full items-center justify-end">
              <button
                type="button"
                onClick={() => setLightboxIndex(null)}
                aria-label="Close image zoom"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#D4AF37]/40 bg-[#141210] text-[#FAF7F2] hover:border-[#E6C86E] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <img
              src={resolveStudioImageUrl(
                activeLightboxItem.src,
                ORIGINAL_BRAND_ASSETS.artistWithBride
              )}
              alt={activeLightboxItem.alt || activeLightboxItem.title}
              width={800}
              height={1067}
              decoding="async"
              referrerPolicy="no-referrer"
              onError={(e) =>
                handleStudioImageError(
                  e,
                  activeLightboxItem.src,
                  ORIGINAL_BRAND_ASSETS.artistWithBride,
                  activeLightboxItem.driveFileId
                )
              }
              className="max-h-[70dvh] max-w-full w-auto rounded-xl object-contain border border-[#D4AF37]/30 shadow-2xl"
            />

            <div className="flex w-full items-center justify-between gap-4 text-[#FAF7F2]">
              <button
                type="button"
                onClick={() =>
                  setLightboxIndex(
                    (lightboxIndex - 1 + filteredItems.length) % filteredItems.length
                  )
                }
                aria-label="Previous photograph"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#D4AF37]/40 bg-[#141210] hover:border-[#E6C86E] cursor-pointer"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>

              <div className="min-w-0 text-center">
                <p className="text-xs uppercase tracking-[0.2em] text-[#D4AF37]">
                  {activeLightboxItem.category}
                </p>
                {getDisplayGalleryTitle(activeLightboxItem.title) && (
                  <p className="font-display text-lg sm:text-xl font-semibold truncate">
                    {getDisplayGalleryTitle(activeLightboxItem.title)}
                  </p>
                )}
                {getDisplayGalleryCaption(activeLightboxItem.caption) && (
                  <p className="text-xs text-[#FAF7F2]/70 line-clamp-2">
                    {getDisplayGalleryCaption(activeLightboxItem.caption)}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() =>
                  setLightboxIndex((lightboxIndex + 1) % filteredItems.length)
                }
                aria-label="Next photograph"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#D4AF37]/40 bg-[#141210] hover:border-[#E6C86E] cursor-pointer"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
