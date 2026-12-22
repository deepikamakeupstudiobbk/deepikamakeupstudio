import React from 'react';
import { ExternalLink, MessageSquareQuote, Star } from 'lucide-react';
import { CLIENT_REVIEW_HIGHLIGHTS } from '../data/originalStudioData';
import { GoogleReviewsCMS } from '../types/studio';

interface GoogleReviewsSectionProps {
  reviewsCms: GoogleReviewsCMS;
  businessName: string;
}

export const GoogleReviewsSection: React.FC<GoogleReviewsSectionProps> = ({
  reviewsCms,
  businessName,
}) => {
  const hasGenuineReviews = reviewsCms.reviews && reviewsCms.reviews.length > 0;

  return (
    <div className="space-y-10">
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between border-b border-[#D4AF37]/20 pb-8">
        <div>
          <p className="text-xs uppercase tracking-[0.24em] text-[#D4AF37] font-medium">
            Verified Client Feedback
          </p>
          <h2 className="mt-2 font-display text-3xl sm:text-5xl font-semibold text-[#FAF7F2]">
            {reviewsCms.heading || 'Google Customer Reviews'}
          </h2>
          {(reviewsCms.overallRatingText || reviewsCms.totalReviewsText) && (
            <div className="mt-3 flex flex-wrap items-center gap-3 text-sm font-medium text-[#FAF7F2]/85">
              {reviewsCms.overallRatingText && (
                <span className="inline-flex items-center gap-1.5 text-[#E6C86E] font-semibold">
                  <Star className="h-4 w-4 fill-current" />
                  <span>{reviewsCms.overallRatingText}</span>
                </span>
              )}
              {reviewsCms.totalReviewsText && (
                <span>· {reviewsCms.totalReviewsText}</span>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <a
            href={reviewsCms.googleReviewWriteUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[42px] items-center gap-2 rounded-full px-6 py-2.5 text-xs font-semibold uppercase tracking-wider btn-champagne whitespace-nowrap"
          >
            <Star className="h-3.5 w-3.5 shrink-0" />
            <span>Write a Google Review</span>
          </a>
          <a
            href={reviewsCms.googleReviewAllUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-[#D4AF37]/40 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#FAF7F2] hover:border-[#D4AF37] transition-colors whitespace-nowrap"
          >
            <span>View All Reviews</span>
            <ExternalLink className="h-3.5 w-3.5 shrink-0" />
          </a>
        </div>
      </div>

      {hasGenuineReviews ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {reviewsCms.reviews.map((rev) => (
            <article
              key={rev.id}
              className="flex flex-col justify-between rounded-2xl border border-[#D4AF37]/25 bg-[#141210] p-6 gold-foil-border"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-1 text-[#D4AF37]" aria-label={`${rev.rating} out of 5 stars`}>
                    {Array.from({ length: Math.min(5, Math.max(1, rev.rating)) }).map((_, i) => (
                      <Star key={i} className="h-4 w-4 fill-current" />
                    ))}
                  </div>
                  <span className="text-xs text-[#FAF7F2]/55">
                    {rev.sourceLabel || 'Google Review'}
                  </span>
                </div>
                <p className="text-sm leading-relaxed text-[#FAF7F2]/85">
                  “{rev.reviewText}”
                </p>
              </div>
              <div className="mt-5 border-t border-[#D4AF37]/15 pt-3 flex items-center justify-between text-xs">
                <span className="font-semibold text-[#FAF7F2]">
                  {rev.reviewerName}
                </span>
                {rev.reviewDate && (
                  <span className="text-[#FAF7F2]/55 tabular-nums">
                    {rev.reviewDate}
                  </span>
                )}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {CLIENT_REVIEW_HIGHLIGHTS.map((item) => (
              <div
                key={item.title}
                className="flex flex-col rounded-2xl border border-[#D4AF37]/25 bg-[#141210] p-6 gold-foil-border"
              >
                <MessageSquareQuote className="h-5 w-5 text-[#E6C86E] mb-3 shrink-0" />
                <h3 className="font-display text-xl font-semibold text-[#FAF7F2]">
                  {item.title}
                </h3>
                <p className="mt-2 text-xs sm:text-sm leading-relaxed text-[#FAF7F2]/75">
                  {item.detail}
                </p>
              </div>
            ))}
          </div>
          <p className="text-center text-xs sm:text-sm text-[#FAF7F2]/70">
            Verified customer reviews added by {businessName} or published on our Google Business
            Profile appear directly above. Click <strong className="font-semibold">View All Reviews</strong>{' '}
            to read live reviews on Google.
          </p>
        </div>
      )}
    </div>
  );
};
