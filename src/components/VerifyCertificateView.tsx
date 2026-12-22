import React, { useCallback, useEffect, useRef, useState } from 'react';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  CheckCircle2,
  Download,
  FileText,
  Loader2,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { fetchCertificateByNumber } from '../lib/supabaseClient';
import { GeneratedCertificateRecord, PageRoute } from '../types/studio';
import { CertificateTemplate } from './CertificateTemplate';

interface VerifyCertificateViewProps {
  initialCertNo?: string;
  onNavigate: (route: PageRoute) => void;
  onSelectCertNo?: (certNo: string) => void;
}

export const VerifyCertificateView: React.FC<VerifyCertificateViewProps> = ({
  initialCertNo = '',
  onNavigate,
  onSelectCertNo,
}) => {
  const [queryInput, setQueryInput] = useState(initialCertNo);
  const [activeCertNo, setActiveCertNo] = useState(initialCertNo);
  const [loading, setLoading] = useState(false);
  const [record, setRecord] = useState<GeneratedCertificateRecord | null>(null);
  const [searchedOnce, setSearchedOnce] = useState(Boolean(initialCertNo));
  const [errorMsg, setErrorMsg] = useState('');
  const [exporting, setExporting] = useState<'png' | 'pdf' | null>(null);

  const previewContainerRef = useRef<HTMLDivElement | null>(null);
  const exportSheetRef = useRef<HTMLDivElement | null>(null);
  const [previewScale, setPreviewScale] = useState(0.7);

  useEffect(() => {
    const updateScale = () => {
      if (!previewContainerRef.current) return;
      const w = previewContainerRef.current.clientWidth;
      if (w > 0) setPreviewScale(Math.min(1, w / 1120));
    };
    updateScale();
    window.addEventListener('resize', updateScale);
    return () => window.removeEventListener('resize', updateScale);
  }, [record]);

  const performLookup = useCallback(async (certNo: string) => {
    const clean = certNo.trim().toUpperCase();
    if (!clean) return;
    setLoading(true);
    setErrorMsg('');
    setSearchedOnce(true);
    setActiveCertNo(clean);
    try {
      const found = await fetchCertificateByNumber(clean);
      setRecord(found);
    } catch (err) {
      setRecord(null);
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to query Supabase verification database.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialCertNo) {
      setQueryInput(initialCertNo);
      performLookup(initialCertNo);
    }
  }, [initialCertNo, performLookup]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = queryInput.trim().toUpperCase();
    if (!clean) return;
    if (onSelectCertNo) {
      onSelectCertNo(clean);
    }
    performLookup(clean);
  };

  const handleDownloadExport = async (type: 'png' | 'pdf') => {
    if (!exportSheetRef.current || !record) return;
    setExporting(type);
    try {
      if (document.fonts && document.fonts.ready) {
        await document.fonts.ready;
      }
      const imgs = Array.from(exportSheetRef.current.querySelectorAll('img'));
      await Promise.all(
        imgs.map(async (img) => {
          if (!img.complete) {
            await new Promise<void>((resolve) => {
              img.addEventListener('load', () => resolve(), { once: true });
              img.addEventListener('error', () => resolve(), { once: true });
            });
          }
          if (typeof img.decode === 'function') {
            try {
              await img.decode();
            } catch {
              // Ignore decode warning
            }
          }
        })
      );
      const canvas = await html2canvas(exportSheetRef.current, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#FAF3E3',
        width: 1120,
        height: 792,
      });
      if (type === 'png') {
        const a = document.createElement('a');
        a.href = canvas.toDataURL('image/png', 1.0);
        a.download = `${record.certificate_no}.png`;
        a.click();
      } else {
        const pdf = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
        pdf.addImage(
          canvas.toDataURL('image/jpeg', 0.96),
          'JPEG',
          0,
          0,
          pdf.internal.pageSize.getWidth(),
          pdf.internal.pageSize.getHeight()
        );
        pdf.save(`${record.certificate_no}.pdf`);
      }
    } finally {
      setExporting(null);
    }
  };

  return (
    <section className="min-h-[80vh] bg-[#0A0A0A] py-12 sm:py-16 text-[#FAF7F2]">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onNavigate('/certificates')}
            className="inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/35 px-4 py-2 text-xs font-medium text-[#FAF7F2] hover:border-[#D4AF37] cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Certificates</span>
          </button>

          <span className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.2em] text-[#E6C86E]">
            <ShieldCheck className="h-4 w-4" />
            <span>Official Credential Verification</span>
          </span>
        </div>

        {/* Verification Search Box */}
        <div className="rounded-3xl border border-[#D4AF37]/30 bg-[#141210] p-6 sm:p-8 space-y-4">
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#FAF7F2]">
            Verify Academy Certificate Authenticity
          </h1>
          <p className="text-sm text-[#FAF7F2]/75">
            Enter a Certificate Number (for example <code className="font-mono text-[#E6C86E]">DSA-2026-001</code>) or scan the QR code on an official Deepika Sharma Makeup Studio &amp; Academy certificate.
          </p>
          <form onSubmit={handleSearchSubmit} className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#FAF7F2]/50" />
              <input
                type="text"
                required
                value={queryInput}
                onChange={(e) => setQueryInput(e.target.value.toUpperCase())}
                placeholder="Enter Certificate No. (e.g. DSA-2026-001)"
                className="w-full rounded-xl border border-[#D4AF37]/35 bg-[#0A0A0A] pl-10 pr-4 py-3 text-sm font-mono uppercase text-[#FAF7F2] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-xl px-6 py-3 text-xs font-semibold uppercase tracking-wider btn-champagne cursor-pointer disabled:opacity-60"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
              <span>{loading ? 'Verifying...' : 'Verify Certificate'}</span>
            </button>
          </form>
        </div>

        {/* Result */}
        {loading ? (
          <div className="rounded-3xl border border-[#D4AF37]/25 bg-[#141210] p-12 text-center">
            <Loader2 className="mx-auto h-8 w-8 animate-spin text-[#E6C86E]" />
            <p className="mt-3 text-sm text-[#FAF7F2]/75">
              Checking Supabase official registry for <strong className="font-mono">{activeCertNo}</strong>...
            </p>
          </div>
        ) : errorMsg ? (
          <div className="rounded-3xl border border-rose-500/40 bg-rose-500/10 p-8 text-center">
            <AlertTriangle className="mx-auto h-9 w-9 text-rose-400" />
            <p className="mt-3 text-sm font-medium text-rose-200">{errorMsg}</p>
          </div>
        ) : record ? (
          <div className="space-y-6">
            {/* Authentic Status Banner */}
            <div className="rounded-3xl border border-emerald-500/40 bg-emerald-500/10 p-6 sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <div className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-300">
                    <CheckCircle2 className="h-7 w-7" />
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-300">
                      Authentic &amp; Verified Credential
                    </p>
                    <h2 className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-[#FAF7F2]">
                      {record.student_name}
                    </h2>
                    <p className="mt-1 text-sm text-[#FAF7F2]/85">
                      Certificate No: <span className="font-mono font-semibold text-[#E6C86E]">{record.certificate_no}</span>
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={exporting !== null}
                    onClick={() => handleDownloadExport('png')}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#D4AF37]/40 bg-[#141210] px-4 py-2 text-xs font-semibold text-[#E6C86E] cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>{exporting === 'png' ? 'Exporting...' : 'Download PNG'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={exporting !== null}
                    onClick={() => handleDownloadExport('pdf')}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#D4AF37]/40 bg-[#141210] px-4 py-2 text-xs font-semibold text-[#E6C86E] cursor-pointer"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    <span>{exporting === 'pdf' ? 'Exporting...' : 'Download PDF'}</span>
                  </button>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-1 gap-3 border-t border-emerald-500/20 pt-5 sm:grid-cols-2 lg:grid-cols-4 text-xs">
                <div className="rounded-xl bg-[#0A0A0A]/60 p-3.5">
                  <span className="block text-[10px] uppercase tracking-wider text-[#FAF7F2]/60">
                    Course Completed
                  </span>
                  <span className="mt-1 block font-semibold text-[#FAF7F2]">{record.course_name}</span>
                </div>
                <div className="rounded-xl bg-[#0A0A0A]/60 p-3.5">
                  <span className="block text-[10px] uppercase tracking-wider text-[#FAF7F2]/60">
                    Duration &amp; Hours
                  </span>
                  <span className="mt-1 block font-semibold text-[#E6C86E] tabular-nums">
                    {record.duration} ({record.training_hours} Hours)
                  </span>
                </div>
                <div className="rounded-xl bg-[#0A0A0A]/60 p-3.5">
                  <span className="block text-[10px] uppercase tracking-wider text-[#FAF7F2]/60">
                    Completion Date
                  </span>
                  <span className="mt-1 block font-semibold text-[#FAF7F2] tabular-nums">
                    {record.completion_date}
                  </span>
                </div>
                <div className="rounded-xl bg-[#0A0A0A]/60 p-3.5">
                  <span className="block text-[10px] uppercase tracking-wider text-[#FAF7F2]/60">
                    Faculty &amp; Director
                  </span>
                  <span className="mt-1 block font-semibold text-[#FAF7F2]">
                    {record.issued_by} / {record.lead_trainer}
                  </span>
                </div>
              </div>
            </div>

            {/* Offscreen Export Sheet */}
            <div
              aria-hidden="true"
              style={{ position: 'fixed', left: '-12000px', top: 0, pointerEvents: 'none' }}
            >
              <CertificateTemplate
                sheetRef={exportSheetRef}
                certificateNo={record.certificate_no}
                studentName={record.student_name}
                courseName={record.course_name}
                duration={record.duration}
                trainingHours={record.training_hours}
                completionDate={record.completion_date}
                leadTrainer={record.lead_trainer}
                issuedBy={record.issued_by}
              />
            </div>

            {/* Visible Responsive Certificate Render */}
            <div
              ref={previewContainerRef}
              className="w-full overflow-hidden rounded-2xl border border-[#D4AF37]/30 bg-[#141210] p-2 sm:p-4 flex justify-center"
            >
              <div
                style={{
                  width: `${1120 * previewScale}px`,
                  height: `${792 * previewScale}px`,
                  position: 'relative',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    transform: `scale(${previewScale})`,
                    transformOrigin: 'top left',
                    width: '1120px',
                    height: '792px',
                  }}
                >
                  <CertificateTemplate
                    certificateNo={record.certificate_no}
                    studentName={record.student_name}
                    courseName={record.course_name}
                    duration={record.duration}
                    trainingHours={record.training_hours}
                    completionDate={record.completion_date}
                    leadTrainer={record.lead_trainer}
                    issuedBy={record.issued_by}
                  />
                </div>
              </div>
            </div>
          </div>
        ) : searchedOnce ? (
          <div className="rounded-3xl border border-amber-500/40 bg-amber-500/10 p-10 text-center">
            <Award className="mx-auto h-10 w-10 text-amber-400" />
            <h2 className="mt-3 font-display text-2xl font-semibold text-[#FAF7F2]">
              No Certificate Found for &ldquo;{activeCertNo}&rdquo;
            </h2>
            <p className="mt-2 text-sm text-[#FAF7F2]/75">
              Please double-check the Certificate Number printed on the document (e.g. DSA-2026-001) or contact Deepika Sharma Makeup Studio &amp; Academy (+91 9580494058).
            </p>
          </div>
        ) : null}
      </div>
    </section>
  );
};
