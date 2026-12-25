import React, { useEffect, useState } from 'react';
import { ORIGINAL_BRAND_ASSETS, STUDIO_INFO } from '../data/originalStudioData';

export const SilkCurtainLoader: React.FC = () => {
  const [visible, setVisible] = useState(true);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const fadeTimer = window.setTimeout(() => setFading(true), 40);
    const hideTimer = window.setTimeout(() => setVisible(false), 380);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(hideTimer);
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#141210]/90 transition-opacity duration-300 pointer-events-none ${
        fading ? 'opacity-0' : 'opacity-100'
      }`}
    >
      <div className="flex flex-col items-center gap-4 px-6 text-center">
        <div className="h-20 w-20 rounded-full overflow-hidden border border-[#D4AF37]/60 shadow-[0_0_40px_rgba(212,175,55,0.25)]">
          <img
            src={ORIGINAL_BRAND_ASSETS.logo}
            alt={STUDIO_INFO.businessName}
            width={80}
            height={80}
            decoding="async"
            className="h-full w-full object-contain"
          />
        </div>
        <p className="font-display text-2xl sm:text-3xl tracking-[0.18em] uppercase text-[#FAF7F2]">
          Deepika Sharma
        </p>
        <p className="text-[11px] tracking-[0.3em] uppercase text-[#D4AF37]">
          Makeup Studio &amp; Academy · Barabanki
        </p>
      </div>
    </div>
  );
};
