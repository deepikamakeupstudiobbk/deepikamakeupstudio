import React, { useState } from 'react';
import { Award, ExternalLink, FileText, Maximize2, ShieldCheck, X } from 'lucide-react';
import { assetUrl } from '../lib/assetUrl';
import { StudioCertificate } from '../types/studio';

interface CertificatesSectionProps {
  certificates: StudioCertificate[];
  onGoAdmin?: () => void;
  onVerifyCertificate?: (certNo?: string) => void;
}

export const CertificatesSection: React.FC<CertificatesSectionProps> = ({
  certificates,
  onGoAdmin,
  onVerifyCertificate,
}) => {
  const [activeCert, setActiveCert] = useState<StudioCertificate | null>(null);
  const [verifyInput, setVerifyInput] = useState('');

  return (
    <div className="space-y-8">
      {/* Public QR / Certificate No. Verification Bar */}
      {onVerifyCertificate && (
        <div className="rounded-3xl border border-[#D4AF37]/30 bg-[#141210] p-6 sm:p-7 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.2em] text-[#E6C86E] font-semibold">
              <ShieldCheck className="h-4 w-4" />
              <span>Online Credential Verification</span>
            </p>
            <h3 className="mt-1 font-display text-2xl font-semibold text-[#FAF7F2]">
              Verify Student Academy Certificate
            </h3>
            <p className="mt-1 text-xs sm:text-sm text-[#FAF7F2]/70">
              Enter a Certificate No. (e.g. <span className="font-mono text-[#E6C86E]">DSA-2026-001</span>) to verify authenticity in real time.
            </p>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onVerifyCertificate(verifyInput.trim());
            }}
            className="flex flex-wrap gap-2 w-full md:w-auto"
          >
            <input
              type="text"
              value={verifyInput}
              onChange={(e) => setVerifyInput(e.target.value.toUpperCase())}
              placeholder="DSA-2026-001"
              className="flex-1 md:w-52 rounded-xl border border-[#D4AF37]/35 bg-[#0A0A0A] px-3.5 py-2.5 text-xs font-mono uppercase text-[#FAF7F2]"
            />
            <button
              type="submit"
              className="rounded-xl px-5 py-2.5 text-xs font-semibold uppercase tracking-wider btn-champagne cursor-pointer whitespace-nowrap"
            >
              Verify No.
            </button>
          </form>
        </div>
      )}

      {/* Official Sample Certificate Format Showcase */}
      <div className="rounded-3xl border border-[#D4AF37]/30 bg-[#141210] p-6 sm:p-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-5">
            <button
              type="button"
              onClick={() =>
                setActiveCert({
                  id: 'official-sample-format',
                  name: 'Official Academy Certificate Format (Sample)',
                  issuingOrganization: 'Deepika Sharma Makeup Studio & Academy',
                  issueDate: 'Sample Credential · QR Verified',
                  description:
                    'Official studio-issued Certificate of Completion featuring unique QR verification, duration, training hours, and founder/trainer endorsements.',
                  fileUrl: assetUrl('/assets/aistudio/IMG-20260718-WA0004_a3226b19.webp'),
                  fileType: 'image',
                  fileName: 'Official_Sample_Certificate_Format.webp',
                  createdAt: new Date().toISOString(),
                })
              }
              className="group relative block w-full overflow-hidden rounded-2xl border border-[#D4AF37]/40 bg-[#0A0A0A] cursor-pointer text-left"
            >
              <img
                src={assetUrl('/assets/aistudio/IMG-20260718-WA0004_a3226b19.webp')}
                alt="Official Sample Certificate Format of Deepika Sharma Makeup Studio & Academy"
                width={1400}
                height={989}
                loading="lazy"
                decoding="async"
                className="aspect-[1120/792] w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
              />
              <span className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-full bg-[#141210]/90 px-3 py-1.5 text-[11px] font-medium text-[#E6C86E] border border-[#D4AF37]/35">
                <Maximize2 className="h-3 w-3" />
                <span>View Full Sample</span>
              </span>
            </button>
          </div>
          <div className="lg:col-span-7 space-y-3">
            <p className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.2em] text-[#E6C86E] font-semibold">
              <Award className="h-4 w-4" />
              <span>Official Studio Sample Format</span>
            </p>
            <h3 className="font-display text-2xl sm:text-3xl font-semibold text-[#FAF7F2]">
              Official Academy Certificate of Completion
            </h3>
            <p className="text-sm leading-relaxed text-[#FAF7F2]/75">
              Every graduate of Deepika Sharma Makeup Studio &amp; Academy receives this official Black &amp; Gold Certificate of Completion—complete with their roll/certificate number, course duration, training hours, official studio seal, and a unique QR code verifiable anytime online.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() =>
                  setActiveCert({
                    id: 'official-sample-format',
                    name: 'Official Academy Certificate Format (Sample)',
                    issuingOrganization: 'Deepika Sharma Makeup Studio & Academy',
                    issueDate: 'Sample Credential · QR Verified',
                    description:
                      'Official studio-issued Certificate of Completion featuring unique QR verification.',
                    fileUrl: assetUrl('/assets/aistudio/IMG-20260718-WA0004_a3226b19.webp'),
                    fileType: 'image',
                    fileName: 'Official_Sample_Certificate_Format.webp',
                    createdAt: new Date().toISOString(),
                  })
                }
                className="rounded-full px-5 py-2.5 text-xs font-semibold uppercase tracking-wider btn-champagne cursor-pointer"
              >
                Inspect Sample Certificate
              </button>
              {onGoAdmin && (
                <button
                  type="button"
                  onClick={onGoAdmin}
                  className="rounded-full border border-[#D4AF37]/40 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#FAF7F2] hover:border-[#D4AF37] transition-colors cursor-pointer"
                >
                  Generate Student Certificate
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {certificates.length === 0 ? null : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {certificates.map((cert) => (
            <article
              key={cert.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-[#D4AF37]/25 bg-[#141210] gold-foil-border"
            >
              <button
                type="button"
                onClick={() => setActiveCert(cert)}
                className="relative aspect-[4/3] w-full overflow-hidden bg-[#1A1714] cursor-pointer group text-left"
              >
                {cert.fileType === 'pdf' ? (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-6 text-center">
                    <FileText className="h-12 w-12 text-[#E6C86E]" />
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#FAF7F2]">
                      PDF Certificate Document
                    </p>
                    <p className="text-xs text-[#FAF7F2]/65 truncate max-w-full">
                      {cert.fileName}
                    </p>
                  </div>
                ) : (
                  <img
                    src={cert.fileUrl}
                    alt={cert.name}
                    width={800}
                    height={600}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                )}
                <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-[#141210]/85 px-3 py-1 text-[11px] font-medium text-[#E6C86E]">
                  <Maximize2 className="h-3 w-3" />
                  <span>View Full Size</span>
                </span>
              </button>

              <div className="flex flex-1 flex-col p-6">
                <div className="flex items-center gap-2 text-xs text-[#D4AF37]">
                  <span>{cert.issuingOrganization}</span>
                  {cert.issueDate && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{cert.issueDate}</span>
                    </>
                  )}
                </div>
                <h3 className="mt-1.5 font-display text-2xl font-semibold text-[#FAF7F2]">
                  {cert.name}
                </h3>
                {cert.description && (
                  <p className="mt-2 text-sm leading-relaxed text-[#FAF7F2]/75">
                    {cert.description}
                  </p>
                )}

                <div className="mt-auto pt-4">
                  <button
                    type="button"
                    onClick={() => setActiveCert(cert)}
                    className="rounded-full px-5 py-2.5 text-xs font-semibold uppercase tracking-wider btn-champagne cursor-pointer"
                  >
                    Open Certificate
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Full-Size Certificate Lightbox / PDF Modal */}
      {activeCert && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeCert.name}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A0A0A]/92 p-4 backdrop-blur-md"
          onClick={() => setActiveCert(null)}
        >
          <div
            className="relative flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#D4AF37]/40 bg-[#141210] text-[#FAF7F2] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 border-b border-white/10 px-5 py-4">
              <div>
                <p className="text-xs uppercase tracking-[0.18em] text-[#D4AF37]">
                  {activeCert.issuingOrganization} {activeCert.issueDate ? `· ${activeCert.issueDate}` : ''}
                </p>
                <h3 className="font-display text-2xl font-semibold">{activeCert.name}</h3>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={activeCert.fileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#D4AF37]/40 px-3.5 py-2 text-xs font-medium text-[#E6C86E] hover:border-[#E6C86E]"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>Open Original</span>
                </a>
                <button
                  type="button"
                  onClick={() => setActiveCert(null)}
                  aria-label="Close certificate preview"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 hover:border-[#E6C86E] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto bg-[#0A0A0A] p-4 flex items-center justify-center">
              {activeCert.fileType === 'pdf' ? (
                <iframe
                  src={activeCert.fileUrl}
                  title={activeCert.name}
                  className="h-[72vh] w-full rounded-lg bg-white"
                />
              ) : (
                <img
                  src={activeCert.fileUrl}
                  alt={activeCert.name}
                  width={1120}
                  height={792}
                  decoding="async"
                  className="max-h-[75dvh] max-w-full w-auto rounded-lg object-contain"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
