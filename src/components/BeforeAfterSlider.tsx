import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeftRight, Sparkles } from 'lucide-react';
import { ORIGINAL_BRAND_ASSETS } from '../data/originalStudioData';
import { handleStudioImageError, resolveStudioImageUrl } from '../lib/assetUrl';
import { TransformationPair } from '../types/studio';

interface BeforeAfterSliderProps {
  transformations: TransformationPair[];
  compact?: boolean;
  onBookTransform?: (lookName: string) => void;
  onViewAll?: () => void;
}

export const BeforeAfterSlider: React.FC<BeforeAfterSliderProps> = ({
  transformations,
  compact = false,
  onBookTransform,
  onViewAll,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [sliderPercent, setSliderPercent] = useState(52);
  const containerRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);

  const pairs = compact ? transformations.slice(0, 6) : transformations;
  const activePair: TransformationPair | undefined = pairs[activeIndex] || transformations[0];

  useEffect(() => {
    if (activeIndex >= pairs.length && pairs.length > 0) {
      setActiveIndex(0);
      setSliderPercent(52);
    }
  }, [activeIndex, pairs.length]);

  if (!activePair) return null;

  const resolvedAfterSrc = resolveStudioImageUrl(
    activePair.afterSrc,
    ORIGINAL_BRAND_ASSETS.artistWithBride
  );
  const resolvedBeforeSrc = resolveStudioImageUrl(
    activePair.beforeSrc,
    ORIGINAL_BRAND_ASSETS.artistWithBride
  );

  const updateFromClientX = (clientX: number) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = Math.max(0, Math.min(clientX - rect.left, rect.width));
    setSliderPercent(Math.round((x / rect.width) * 100));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    draggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateFromClientX(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    updateFromClientX(e.clientX);
  };

  const handlePointerUp = () => {
    draggingRef.current = false;
  };

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
        {/* Interactive Drag Comparison Stage */}
        <div className="lg:col-span-6">
          <div
            ref={containerRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            role="slider"
            aria-label={`Before and after comparison for ${activePair.title}`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={sliderPercent}
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'ArrowLeft') setSliderPercent((p) => Math.max(0, p - 5));
              if (e.key === 'ArrowRight') setSliderPercent((p) => Math.min(100, p + 5));
            }}
            className="relative mx-auto aspect-[3/4] max-w-md w-full overflow-hidden rounded-2xl border border-[#D4AF37]/40 bg-[#141210] select-none touch-none cursor-ew-resize shadow-2xl"
          >
            {/* After Makeup (Full Base Layer) */}
            <img
              key={`stage-after-${activePair.id}-${activePair.afterSrc}`}
              src={resolvedAfterSrc}
              alt={activePair.afterAlt}
              width={600}
              height={800}
              loading="lazy"
              decoding="async"
              draggable={false}
              referrerPolicy="no-referrer"
              onError={(e) =>
                handleStudioImageError(
                  e,
                  activePair.afterSrc,
                  ORIGINAL_BRAND_ASSETS.artistWithBride
                )
              }
              className="absolute inset-0 h-full w-full object-cover object-top"
            />

            {/* Bare Face (Clipped Left Layer) */}
            <div
              className="absolute inset-0 overflow-hidden"
              style={{ clipPath: `inset(0 ${100 - sliderPercent}% 0 0)` }}
            >
              <img
                key={`stage-before-${activePair.id}-${activePair.beforeSrc}`}
                src={resolvedBeforeSrc}
                alt={activePair.beforeAlt}
                width={600}
                height={800}
                loading="lazy"
                decoding="async"
                draggable={false}
                referrerPolicy="no-referrer"
                onError={(e) =>
                  handleStudioImageError(
                    e,
                    activePair.beforeSrc,
                    ORIGINAL_BRAND_ASSETS.artistWithBride
                  )
                }
                className="h-full w-full object-cover object-top"
              />
            </div>

            {/* Subtle Center Divider Line & Drag Handle */}
            <div
              className="pointer-events-none absolute inset-y-0 w-0.5 bg-[#E6C86E] shadow-[0_0_12px_rgba(230,200,110,0.8)]"
              style={{ left: `${sliderPercent}%` }}
            >
              <div className="absolute left-1/2 top-1/2 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-[#E6C86E] bg-[#141210]/90 text-[#E6C86E] shadow-lg">
                <ArrowLeftRight className="h-4 w-4" />
              </div>
            </div>

            {/* Corner Uncluttered Labels */}
            <span className="pointer-events-none absolute left-3 top-3 rounded-md bg-[#141210]/80 px-2.5 py-1 text-[11px] font-medium uppercase tracking-wider text-[#FAF7F2]">
              Bare Face
            </span>
            <span className="pointer-events-none absolute right-3 top-3 rounded-md bg-[#D4AF37] px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#141210]">
              After Glam
            </span>
          </div>
          <p className="mt-3 text-center text-xs text-[#FAF7F2]/65">
            Drag left or right to compare real studio bare-face &amp; final look
          </p>
        </div>

        {/* Transformation Details + Pair Selector */}
        <div className="lg:col-span-6 space-y-6">
          <div>
            <p className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.22em] text-[#E6C86E] font-medium">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Real Studio Client Transformation</span>
            </p>
            <h3 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-[#FAF7F2]">
              {activePair.title}
            </h3>
            <p className="mt-1 text-sm font-medium text-[#D4AF37]">
              {activePair.lookType}
            </p>
            <p className="mt-3 text-sm sm:text-base leading-relaxed text-[#FAF7F2]/75">
              {activePair.description}
            </p>
          </div>

          {/* Side-by-side verified preview thumbnails */}
          <div className="grid grid-cols-2 gap-3 max-w-sm">
            <div className="overflow-hidden rounded-xl border border-[#D4AF37]/25 bg-[#1A1714]">
              <img
                key={`thumb-before-${activePair.id}-${activePair.beforeSrc}`}
                src={resolvedBeforeSrc}
                alt={activePair.beforeAlt}
                width={300}
                height={400}
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                onError={(e) =>
                  handleStudioImageError(
                    e,
                    activePair.beforeSrc,
                    ORIGINAL_BRAND_ASSETS.artistWithBride
                  )
                }
                className="aspect-[3/4] w-full object-cover object-top"
              />
              <p className="px-2.5 py-1.5 text-center text-[11px] font-medium text-[#FAF7F2]/80">
                Before Makeup
              </p>
            </div>
            <div className="overflow-hidden rounded-xl border border-[#D4AF37]/40 bg-[#1A1714]">
              <img
                key={`thumb-after-${activePair.id}-${activePair.afterSrc}`}
                src={resolvedAfterSrc}
                alt={activePair.afterAlt}
                width={300}
                height={400}
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                onError={(e) =>
                  handleStudioImageError(
                    e,
                    activePair.afterSrc,
                    ORIGINAL_BRAND_ASSETS.artistWithBride
                  )
                }
                className="aspect-[3/4] w-full object-cover object-top"
              />
              <p className="px-2.5 py-1.5 text-center text-[11px] font-semibold text-[#E6C86E]">
                After Studio Finish
              </p>
            </div>
          </div>

          {/* Switcher Buttons */}
          <div>
            <p className="mb-2.5 text-xs uppercase tracking-[0.18em] text-[#FAF7F2]/60">
              Select Client Transformation ({pairs.length})
            </p>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {pairs.map((pair, idx) => (
                <button
                  key={pair.id}
                  type="button"
                  onClick={() => {
                    setActiveIndex(idx);
                    setSliderPercent(52);
                  }}
                  aria-label={`View ${pair.title} transformation`}
                  className={`overflow-hidden rounded-lg border transition-all cursor-pointer ${
                    idx === activeIndex
                      ? 'border-[#D4AF37] ring-2 ring-[#D4AF37]/40 scale-[1.02]'
                      : 'border-[#D4AF37]/20 opacity-75 hover:opacity-100'
                  }`}
                >
                  <img
                    src={resolveStudioImageUrl(pair.afterSrc, ORIGINAL_BRAND_ASSETS.artistWithBride)}
                    alt={pair.title}
                    width={160}
                    height={160}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    onError={(e) =>
                      handleStudioImageError(
                        e,
                        pair.afterSrc,
                        ORIGINAL_BRAND_ASSETS.artistWithBride
                      )
                    }
                    className="aspect-square w-full object-cover object-top"
                  />
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            {onBookTransform && (
              <button
                type="button"
                onClick={() => onBookTransform(activePair.lookType)}
                className="inline-flex min-h-[42px] items-center justify-center rounded-full px-6 py-2.5 text-xs font-semibold uppercase tracking-wider btn-champagne cursor-pointer whitespace-nowrap"
              >
                Book Similar Look
              </button>
            )}
            {onViewAll && (
              <button
                type="button"
                onClick={onViewAll}
                className="inline-flex min-h-[42px] items-center justify-center rounded-full border border-[#D4AF37]/40 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#FAF7F2] hover:border-[#D4AF37] transition-colors cursor-pointer whitespace-nowrap"
              >
                View All {transformations.length} Transformations
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
