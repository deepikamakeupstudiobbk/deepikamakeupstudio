import React from 'react';
import { ExternalLink, MapPin, Navigation } from 'lucide-react';
import { GoogleMapsCMS } from '../types/studio';

interface VisitStudioMapProps {
  maps: GoogleMapsCMS;
  businessName: string;
  openingHours?: string;
  compact?: boolean;
}

export const VisitStudioMap: React.FC<VisitStudioMapProps> = ({
  maps,
  businessName,
  openingHours,
  compact = false,
}) => {
  if (compact) {
    return (
      <div className="space-y-2.5">
        <div className="overflow-hidden rounded-xl border border-[#D4AF37]/30 bg-[#1A1714] h-40">
          <iframe
            title={`${businessName} Location Preview`}
            src={maps.googleMapsEmbedUrl}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            className="h-full w-full border-0"
            allowFullScreen
          />
        </div>
        <div className="flex items-center justify-between gap-3 text-xs">
          <a
            href={maps.directionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 font-medium text-[#E6C86E] hover:underline whitespace-nowrap"
          >
            <Navigation className="h-3.5 w-3.5 shrink-0" />
            <span>Get Directions</span>
          </a>
          <a
            href={maps.googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[#FAF7F2]/70 hover:text-[#E6C86E] whitespace-nowrap"
          >
            <span>View Map</span>
            <ExternalLink className="h-3 w-3 shrink-0" />
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-3xl border border-[#D4AF37]/30 bg-[#141210] shadow-xl">
      <div className="grid grid-cols-1 lg:grid-cols-12">
        <div className="p-6 sm:p-8 lg:p-10 lg:col-span-5 flex flex-col justify-between gap-6">
          <div className="space-y-3">
            <p className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.22em] text-[#D4AF37] font-medium">
              <MapPin className="h-4 w-4 shrink-0" />
              <span>Visit Our Studio</span>
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold leading-tight text-[#FAF7F2]">
              Find Us in Lakhpedabagh, Barabanki
            </h2>
            <p className="text-sm sm:text-base leading-relaxed text-[#FAF7F2]/80">
              {maps.studioAddress}
            </p>
            {openingHours && (
              <p className="text-xs font-medium text-[#E6C86E]">
                {openingHours}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <a
              href={maps.directionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[42px] items-center gap-2 rounded-full px-6 py-2.5 text-xs font-semibold uppercase tracking-wider btn-champagne whitespace-nowrap"
            >
              <Navigation className="h-4 w-4 shrink-0" />
              <span>Get Directions</span>
            </a>
            <a
              href={maps.googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-[#D4AF37]/40 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#FAF7F2] hover:border-[#D4AF37] transition-colors whitespace-nowrap"
            >
              <span>Open in Google Maps</span>
              <ExternalLink className="h-3.5 w-3.5 shrink-0" />
            </a>
          </div>
        </div>

        <div className="lg:col-span-7 min-h-[320px] sm:min-h-[380px] bg-[#0A0A0A]">
          <iframe
            title={`${businessName} Interactive Google Map`}
            src={maps.googleMapsEmbedUrl}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            className="h-full w-full min-h-[320px] sm:min-h-[380px] border-0"
            allowFullScreen
          />
        </div>
      </div>
    </div>
  );
};
