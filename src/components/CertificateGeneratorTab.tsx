import React, { useCallback, useEffect, useRef, useState } from 'react';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import {
  Award,
  CheckCircle2,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Loader2,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { STUDIO_CONFIG } from '../config';
import { DEFAULT_ACADEMY_COURSES } from '../data/academyCoursesData';
import { assetUrl } from '../lib/assetUrl';
import {
  deleteSupabaseCertificate,
  fetchSupabaseCertificates,
  getNextCertificateNumber,
  saveSupabaseCertificate,
} from '../lib/supabaseClient';
import {
  AcademyCourseRecord,
  GeneratedCertificateRecord,
  StudioCertificate,
} from '../types/studio';
import { CertificateTemplate } from './CertificateTemplate';

interface CertificateGeneratorTabProps {
  academyCourses: AcademyCourseRecord[];
  legacyCertificates: StudioCertificate[];
  onUploadLegacyFile: (files: FileList | null) => void;
  certUploading: boolean;
  certName: string;
  setCertName: (v: string) => void;
  certOrg: string;
  setCertOrg: (v: string) => void;
  certDate: string;
  setCertDate: (v: string) => void;
  certDesc: string;
  setCertDesc: (v: string) => void;
  onUpdateLegacyCert: (id: string, patch: Partial<StudioCertificate>) => void;
  onDeleteLegacyCert: (cert: StudioCertificate) => void;
  onSuccess: (msg: string) => void;
  onError: (msg: string) => void;
  onOpenVerify: (certNo: string) => void;
}

function formatCourseDuration(weeks: number): string {
  if (weeks > 0 && weeks % 4 === 0) {
    const months = weeks / 4;
    return `${months} ${months === 1 ? 'Month' : 'Months'} / ${weeks} Weeks`;
  }
  return `${weeks} Weeks`;
}

export const CertificateGeneratorTab: React.FC<CertificateGeneratorTabProps> = ({
  academyCourses,
  legacyCertificates,
  onUploadLegacyFile,
  certUploading,
  certName,
  setCertName,
  certOrg,
  setCertOrg,
  certDate,
  setCertDate,
  certDesc,
  setCertDesc,
  onUpdateLegacyCert,
  onDeleteLegacyCert,
  onSuccess,
  onError,
  onOpenVerify,
}) => {
  const courseList = academyCourses.length > 0 ? academyCourses : DEFAULT_ACADEMY_COURSES;

  const [studentName, setStudentName] = useState('Anjali Verma');
  const [selectedCourseId, setSelectedCourseId] = useState(courseList[0]?.id || 'custom');
  const [courseName, setCourseName] = useState(
    courseList[0]?.title || 'Basic Professional Makeup Artist Course (Foundation)'
  );
  const [duration, setDuration] = useState(
    courseList[0] ? formatCourseDuration(courseList[0].duration_weeks) : '1 Month / 4 Weeks'
  );
  const [trainingHours, setTrainingHours] = useState<number>(
    courseList[0]?.training_hours || 60
  );
  const [completionDate, setCompletionDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [certificateNo, setCertificateNo] = useState('DSA-2026-001');
  const [leadTrainer, setLeadTrainer] = useState('Sneha Singh');
  const [issuedBy, setIssuedBy] = useState('Deepika Sharma');

  const [records, setRecords] = useState<GeneratedCertificateRecord[]>([]);
  const [loadingRecords, setLoadingRecords] = useState(false);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState<'png' | 'pdf' | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [lastGeneratedCertNo, setLastGeneratedCertNo] = useState<string | null>(null);
  const [sampleModalOpen, setSampleModalOpen] = useState(false);

  // Scaled responsive preview container measurement + unscaled offscreen export ref
  const previewContainerRef = useRef<HTMLDivElement | null>(null);
  const previewSectionRef = useRef<HTMLDivElement | null>(null);
  const exportSheetRef = useRef<HTMLDivElement | null>(null);
  const [previewScale, setPreviewScale] = useState(0.62);

  useEffect(() => {
    const updateScale = () => {
      if (!previewContainerRef.current) return;
      const availableWidth = previewContainerRef.current.clientWidth;
      if (availableWidth > 0) {
        setPreviewScale(Math.min(1, availableWidth / 1120));
      }
    };
    updateScale();
    window.addEventListener('resize', updateScale);
    return () => window.removeEventListener('resize', updateScale);
  }, []);

  const loadSupabaseCerts = useCallback(async () => {
    setLoadingRecords(true);
    try {
      const [rows, nextNo] = await Promise.all([
        fetchSupabaseCertificates(),
        getNextCertificateNumber(2026),
      ]);
      setRecords(rows);
      setCertificateNo(nextNo);
    } catch (err) {
      onError(
        err instanceof Error
          ? `Supabase certificates load issue: ${err.message}`
          : 'Unable to load certificates from Supabase.'
      );
    } finally {
      setLoadingRecords(false);
    }
  }, [onError]);

  useEffect(() => {
    loadSupabaseCerts();
  }, [loadSupabaseCerts]);

  const handleCourseDropdownChange = (courseId: string) => {
    setSelectedCourseId(courseId);
    const found = courseList.find((c) => c.id === courseId);
    if (found) {
      setCourseName(found.title);
      setDuration(formatCourseDuration(found.duration_weeks));
      setTrainingHours(found.training_hours);
    }
  };

  const handleSaveToSupabase = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!studentName.trim()) {
      onError('Please enter the Student Name before generating the certificate.');
      return;
    }
    if (!certificateNo.trim()) {
      onError('Please enter a valid Certificate / Roll Number.');
      return;
    }
    setSaving(true);
    try {
      const saved = await saveSupabaseCertificate({
        certificate_no: certificateNo.trim().toUpperCase(),
        student_name: studentName.trim(),
        course_name: courseName.trim(),
        duration: duration.trim(),
        training_hours: Number(trainingHours) || 60,
        completion_date: completionDate,
        lead_trainer: leadTrainer.trim() || 'Sneha Singh',
        issued_by: issuedBy.trim() || 'Deepika Sharma',
      });
      setLastGeneratedCertNo(saved.certificate_no);
      onSuccess(
        `Certificate ${saved.certificate_no} for ${saved.student_name} generated with a new QR Code & saved to Supabase!`
      );
      const rows = await fetchSupabaseCertificates();
      setRecords(rows);
      previewSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to generate & save certificate to Supabase.');
    } finally {
      setSaving(false);
    }
  };

  const handlePrepareNextCertificate = async () => {
    try {
      const nextNo = await getNextCertificateNumber(2026);
      setCertificateNo(nextNo);
      setStudentName('');
      setLastGeneratedCertNo(null);
      onSuccess(`Ready for next student (${nextNo}).`);
    } catch {
      setStudentName('');
      setLastGeneratedCertNo(null);
    }
  };

  const renderCanvasFromSheet = async (): Promise<HTMLCanvasElement> => {
    if (!exportSheetRef.current) {
      throw new Error('Certificate template not mounted.');
    }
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
            // Ignore decode error if image already loaded
          }
        }
      })
    );
    return html2canvas(exportSheetRef.current, {
      scale: 2,
      useCORS: true,
      backgroundColor: '#FAF3E3',
      logging: false,
      width: 1120,
      height: 792,
    });
  };

  const handleDownloadPng = async () => {
    setExporting('png');
    try {
      const canvas = await renderCanvasFromSheet();
      const dataUrl = canvas.toDataURL('image/png', 1.0);
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `${certificateNo.trim().toUpperCase()}_${(studentName || 'Student')
        .trim()
        .replace(/\s+/g, '_')}.png`;
      a.click();
      onSuccess('High-resolution PNG certificate downloaded.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'PNG export failed.');
    } finally {
      setExporting(null);
    }
  };

  const handleDownloadPdf = async () => {
    setExporting('pdf');
    try {
      const canvas = await renderCanvasFromSheet();
      const imgData = canvas.toDataURL('image/jpeg', 0.96);
      const pdf = new jsPDF({
        orientation: 'landscape',
        unit: 'pt',
        format: 'a4',
      });
      const pdfW = pdf.internal.pageSize.getWidth();
      const pdfH = pdf.internal.pageSize.getHeight();
      pdf.addImage(imgData, 'JPEG', 0, 0, pdfW, pdfH);
      pdf.save(
        `${certificateNo.trim().toUpperCase()}_${(studentName || 'Student')
          .trim()
          .replace(/\s+/g, '_')}.pdf`
      );
      onSuccess('Official Landscape A4 PDF certificate downloaded.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'PDF export failed.');
    } finally {
      setExporting(null);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleLoadExistingIntoPreview = (rec: GeneratedCertificateRecord) => {
    setCertificateNo(rec.certificate_no);
    setStudentName(rec.student_name);
    setCourseName(rec.course_name);
    setDuration(rec.duration);
    setTrainingHours(rec.training_hours);
    setCompletionDate(rec.completion_date);
    setLeadTrainer(rec.lead_trainer || 'Sneha Singh');
    setIssuedBy(rec.issued_by || 'Deepika Sharma');
    const matchedCourse = courseList.find(
      (c) => c.title.toLowerCase() === rec.course_name.toLowerCase()
    );
    setSelectedCourseId(matchedCourse?.id || 'custom');
    onSuccess(`Loaded ${rec.certificate_no} into live preview.`);
  };

  const handleDeleteSupabaseCert = async (rec: GeneratedCertificateRecord) => {
    try {
      await deleteSupabaseCertificate(rec.id);
      setRecords((prev) => prev.filter((r) => r.id !== rec.id));
      onSuccess(`Deleted ${rec.certificate_no} from Supabase.`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  const filteredRecords = records.filter((r) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      r.certificate_no.toLowerCase().includes(q) ||
      r.student_name.toLowerCase().includes(q) ||
      r.course_name.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-8">
      {/* Offscreen unscaled 1120x792 capture node for crisp PNG/PDF & Print */}
      <div
        aria-hidden="true"
        className="print:fixed print:inset-0 print:z-[9999] print:flex print:items-center print:justify-center print:bg-white"
        style={{
          position: 'fixed',
          left: '-12000px',
          top: '0',
          pointerEvents: 'none',
        }}
      >
        <CertificateTemplate
          sheetRef={exportSheetRef}
          certificateNo={certificateNo}
          studentName={studentName}
          courseName={courseName}
          duration={duration}
          trainingHours={trainingHours}
          completionDate={completionDate}
          leadTrainer={leadTrainer}
          issuedBy={issuedBy}
        />
      </div>

      {/* Official Sample Certificate Format Reference Banner */}
      <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#141210] p-4 sm:p-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between print:hidden">
        <div className="flex items-center gap-4">
          <img
            src={assetUrl('/assets/aistudio/IMG-20260718-WA0004_a3226b19.webp')}
            alt="Official Sample Certificate Format"
            width={96}
            height={64}
            loading="lazy"
            decoding="async"
            className="h-16 w-24 shrink-0 rounded-lg object-cover border border-[#D4AF37]/40"
          />
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#E6C86E]">
              Studio Sample Format Reference
            </p>
            <p className="text-sm font-medium text-[#FAF7F2]">
              Official Anjali Verma Certificate Layout (Preserved as Sample)
            </p>
            <p className="text-xs text-[#FAF7F2]/65">
              Fill student name, roll/certificate number &amp; issue date below, then click Generate Certificate for a new QR-verified certificate.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setSampleModalOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#D4AF37]/35 px-3.5 py-2 text-xs font-semibold text-[#E6C86E] hover:border-[#D4AF37] cursor-pointer whitespace-nowrap self-start sm:self-center"
        >
          <Eye className="h-3.5 w-3.5" />
          <span>View Sample Format</span>
        </button>
      </div>

      {/* Certificate Generator Builder */}
      <div className="rounded-2xl border border-[#D4AF37]/30 bg-[#141210] p-6 space-y-6 print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D4AF37]/15 pb-4">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.2em] text-[#E6C86E] font-semibold">
              <Award className="h-3.5 w-3.5" />
              <span>Supabase Cloud Synced Credential Studio</span>
            </p>
            <h2 className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-[#FAF7F2]">
              Official Certificate Generator (QR Verified)
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handlePrepareNextCertificate}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#D4AF37]/35 px-3.5 py-2 text-xs font-medium text-[#E6C86E] hover:border-[#D4AF37] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>New Student Entry</span>
            </button>
            <button
              type="button"
              onClick={loadSupabaseCerts}
              disabled={loadingRecords}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#D4AF37]/35 px-3.5 py-2 text-xs font-medium hover:border-[#D4AF37] cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingRecords ? 'animate-spin' : ''}`} />
              <span>Sync Latest No.</span>
            </button>
          </div>
        </div>

        <form onSubmit={handleSaveToSupabase} className="grid grid-cols-1 gap-4 md:grid-cols-12">
          <div className="md:col-span-4">
            <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#FAF7F2]/75">
              Student Name (Script Font) *
            </label>
            <input
              type="text"
              required
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              placeholder="e.g. Anjali Verma"
              className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="md:col-span-5">
            <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#FAF7F2]/75">
              Academy Course *
            </label>
            <select
              value={selectedCourseId}
              onChange={(e) => handleCourseDropdownChange(e.target.value)}
              className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3.5 py-2.5 text-sm"
            >
              {courseList.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title} ({c.duration_weeks} Weeks)
                </option>
              ))}
              <option value="custom">Custom Course Name...</option>
            </select>
          </div>

          <div className="md:col-span-3">
            <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#FAF7F2]/75">
              Certificate / Roll No. *
            </label>
            <input
              type="text"
              required
              value={certificateNo}
              onChange={(e) => setCertificateNo(e.target.value.toUpperCase())}
              placeholder="DSA-2026-001"
              className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3.5 py-2.5 text-sm font-mono text-[#E6C86E]"
            />
          </div>

          {selectedCourseId === 'custom' && (
            <div className="md:col-span-12">
              <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#FAF7F2]/75">
                Custom Course Title *
              </label>
              <input
                type="text"
                required
                value={courseName}
                onChange={(e) => setCourseName(e.target.value)}
                placeholder="Enter custom course name"
                className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3.5 py-2.5 text-sm"
              />
            </div>
          )}

          <div className="md:col-span-2">
            <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#FAF7F2]/75">
              Duration *
            </label>
            <input
              type="text"
              required
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              placeholder="3 Months / 12 Weeks"
              className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="md:col-span-2">
            <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#FAF7F2]/75">
              Training Hours *
            </label>
            <input
              type="number"
              min={1}
              required
              value={trainingHours}
              onChange={(e) => setTrainingHours(Number(e.target.value) || 0)}
              className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3.5 py-2.5 text-sm tabular-nums"
            />
          </div>

          <div className="md:col-span-3">
            <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#FAF7F2]/75">
              Issue / Completion Date *
            </label>
            <input
              type="date"
              required
              value={completionDate}
              onChange={(e) => setCompletionDate(e.target.value)}
              className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="md:col-span-2">
            <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#FAF7F2]/75">
              Lead Trainer
            </label>
            <input
              type="text"
              value={leadTrainer}
              onChange={(e) => setLeadTrainer(e.target.value)}
              className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="md:col-span-3">
            <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#FAF7F2]/75">
              Founder &amp; Director
            </label>
            <input
              type="text"
              value={issuedBy}
              onChange={(e) => setIssuedBy(e.target.value)}
              className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3.5 py-2.5 text-sm"
            />
          </div>

          {/* Action Toolbar */}
          <div className="md:col-span-12 flex flex-wrap items-center justify-between gap-3 border-t border-[#D4AF37]/15 pt-4">
            <p className="text-xs text-[#FAF7F2]/65">
              Unique QR Verification Link:{' '}
              <span className="font-mono text-[#E6C86E]">
                {STUDIO_CONFIG.PUBLIC_SITE_URL}/#/verify/{certificateNo}
              </span>
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-xs font-semibold btn-champagne cursor-pointer disabled:opacity-60"
              >
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
                <span>
                  {saving ? 'Generating Certificate...' : 'Generate Certificate (With New QR Code)'}
                </span>
              </button>

              <button
                type="button"
                disabled={exporting !== null}
                onClick={handleDownloadPng}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#D4AF37]/40 px-3.5 py-2.5 text-xs font-semibold text-[#E6C86E] hover:border-[#D4AF37] cursor-pointer disabled:opacity-60"
              >
                {exporting === 'png' ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Download className="h-4 w-4" />
                )}
                <span>Download PNG</span>
              </button>

              <button
                type="button"
                disabled={exporting !== null}
                onClick={handleDownloadPdf}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#D4AF37]/40 px-3.5 py-2.5 text-xs font-semibold text-[#E6C86E] hover:border-[#D4AF37] cursor-pointer disabled:opacity-60"
              >
                {exporting === 'pdf' ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <FileText className="h-4 w-4" />
                )}
                <span>Download PDF</span>
              </button>

              <button
                type="button"
                onClick={handlePrint}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#D4AF37]/30 px-3.5 py-2.5 text-xs font-medium hover:border-[#D4AF37] cursor-pointer"
              >
                <Printer className="h-4 w-4" />
                <span>Print</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenVerify(certificateNo)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3.5 py-2.5 text-xs font-medium text-emerald-300 hover:bg-emerald-500/20 cursor-pointer"
              >
                <ExternalLink className="h-4 w-4" />
                <span>Verify View</span>
              </button>
            </div>
          </div>
        </form>

        {lastGeneratedCertNo && (
          <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-emerald-200">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
              <span>
                Certificate <strong className="font-mono text-white">{lastGeneratedCertNo}</strong> generated with a unique QR Code and saved to Supabase! You can download PNG/PDF or print below.
              </span>
            </div>
            <button
              type="button"
              onClick={handlePrepareNextCertificate}
              className="rounded-lg border border-emerald-400/40 px-3 py-1.5 font-semibold text-emerald-200 hover:bg-emerald-500/20 cursor-pointer"
            >
              Issue Next Student
            </button>
          </div>
        )}

        {/* Live Responsive Certificate Preview */}
        <div ref={previewSectionRef} className="space-y-2">
          <div className="flex items-center justify-between text-xs text-[#FAF7F2]/65">
            <span>Live Generated Certificate Preview (Exact Studio Format + Unique QR Code)</span>
            <span className="tabular-nums">{Math.round(previewScale * 100)}% Scale</span>
          </div>
          <div
            ref={previewContainerRef}
            className="w-full overflow-hidden rounded-2xl border border-[#D4AF37]/30 bg-[#0A0A0A] p-2 sm:p-4 flex justify-center"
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
                  certificateNo={certificateNo}
                  studentName={studentName}
                  courseName={courseName}
                  duration={duration}
                  trainingHours={trainingHours}
                  completionDate={completionDate}
                  leadTrainer={leadTrainer}
                  issuedBy={issuedBy}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Full Sample Format Lightbox Modal */}
      {sampleModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Official Sample Certificate Format"
          onClick={() => setSampleModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-4xl w-full rounded-2xl border border-[#D4AF37]/40 bg-[#141210] p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-semibold text-[#FAF7F2]">
                Official Studio Sample Certificate Format
              </h3>
              <button
                type="button"
                onClick={() => setSampleModalOpen(false)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/20 text-[#FAF7F2] hover:border-[#E6C86E] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <img
              src={assetUrl('/assets/aistudio/IMG-20260718-WA0004_a3226b19.webp')}
              alt="Official Sample Certificate Format"
              width={1400}
              height={989}
              loading="lazy"
              decoding="async"
              className="w-full rounded-xl border border-[#D4AF37]/30"
            />
          </div>
        </div>
      )}

      {/* Supabase Issued Certificates Registry */}
      <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#141210] p-6 space-y-4 print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-2xl font-semibold text-[#FAF7F2]">
              Supabase Verified Certificates Registry ({records.length})
            </h3>
            <p className="text-xs text-[#FAF7F2]/65">
              Every issued certificate is verifiable online at{' '}
              <code className="font-mono text-[#E6C86E]">#/verify/:certNo</code>.
            </p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#FAF7F2]/50" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Cert No. or Student..."
              className="w-full rounded-xl border border-[#D4AF37]/25 bg-[#0A0A0A] pl-8 pr-3 py-2 text-xs"
            />
          </div>
        </div>

        {loadingRecords ? (
          <p className="text-xs text-[#FAF7F2]/65">Loading issued certificates from Supabase...</p>
        ) : filteredRecords.length === 0 ? (
          <div className="rounded-xl border border-[#D4AF37]/15 bg-[#0A0A0A] p-6 text-center text-xs text-[#FAF7F2]/65">
            No generated certificates stored in Supabase yet. Customize above and click &ldquo;Save to Supabase&rdquo;.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#D4AF37]/20 text-[11px] uppercase tracking-wider text-[#E6C86E]">
                  <th className="py-2.5 pr-4">Cert No.</th>
                  <th className="py-2.5 pr-4">Student Name</th>
                  <th className="py-2.5 pr-4">Course</th>
                  <th className="py-2.5 pr-4">Duration / Hrs</th>
                  <th className="py-2.5 pr-4">Completed</th>
                  <th className="py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D4AF37]/10">
                {filteredRecords.map((rec) => (
                  <tr key={rec.id} className="hover:bg-[#1B1814]">
                    <td className="py-3 pr-4 font-mono font-semibold text-[#E6C86E]">
                      {rec.certificate_no}
                    </td>
                    <td className="py-3 pr-4 font-medium text-[#FAF7F2]">{rec.student_name}</td>
                    <td className="py-3 pr-4 text-[#FAF7F2]/80">{rec.course_name}</td>
                    <td className="py-3 pr-4 tabular-nums text-[#FAF7F2]/75">
                      {rec.duration} · {rec.training_hours}h
                    </td>
                    <td className="py-3 pr-4 tabular-nums text-[#FAF7F2]/75">
                      {rec.completion_date}
                    </td>
                    <td className="py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleLoadExistingIntoPreview(rec)}
                          className="rounded-lg border border-[#D4AF37]/30 px-2.5 py-1 text-[11px] hover:border-[#D4AF37] cursor-pointer"
                        >
                          Load &amp; Export
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenVerify(rec.certificate_no)}
                          className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-1 text-[11px] text-emerald-300 cursor-pointer"
                        >
                          <CheckCircle2 className="h-3 w-3" />
                          <span>Verify</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteSupabaseCert(rec)}
                          aria-label={`Delete ${rec.certificate_no}`}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-rose-500/30 text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Legacy Studio Accreditations Uploader (Preserved) */}
      <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#141210] p-6 space-y-4 print:hidden">
        <h3 className="font-display text-xl font-semibold">
          Upload Scanned Studio / Academy Credentials (JPG, PNG, PDF)
        </h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <input
            type="text"
            value={certName}
            onChange={(e) => setCertName(e.target.value)}
            placeholder="Certificate Name *"
            className="rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3.5 py-2.5 text-sm"
          />
          <input
            type="text"
            value={certOrg}
            onChange={(e) => setCertOrg(e.target.value)}
            placeholder="Issuing Organization *"
            className="rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3.5 py-2.5 text-sm"
          />
          <input
            type="text"
            value={certDate}
            onChange={(e) => setCertDate(e.target.value)}
            placeholder="Issue Date (e.g. Oct 2024)"
            className="rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3.5 py-2.5 text-sm"
          />
          <input
            type="text"
            value={certDesc}
            onChange={(e) => setCertDesc(e.target.value)}
            placeholder="Short Description (Optional)"
            className="md:col-span-2 rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3.5 py-2.5 text-sm"
          />
          <label className="inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold btn-champagne cursor-pointer">
            <Upload className="h-4 w-4" />
            <span>{certUploading ? 'Uploading...' : 'Select JPG / PNG / PDF'}</span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp,application/pdf"
              className="hidden"
              onChange={(e) => onUploadLegacyFile(e.target.files)}
            />
          </label>
        </div>

        {legacyCertificates.length > 0 && (
          <div className="grid grid-cols-1 gap-4 pt-2 md:grid-cols-2 lg:grid-cols-3">
            {legacyCertificates.map((cert) => (
              <div
                key={cert.id}
                className="rounded-2xl border border-[#D4AF37]/25 bg-[#0A0A0A] p-4 space-y-3"
              >
                {cert.fileType === 'pdf' ? (
                  <div className="flex aspect-[4/3] items-center justify-center rounded-xl bg-[#1B1814]">
                    <div className="text-center">
                      <FileText className="mx-auto h-10 w-10 text-[#E6C86E]" />
                      <p className="mt-2 text-xs font-medium">{cert.fileName}</p>
                    </div>
                  </div>
                ) : (
                  <img
                    src={cert.fileUrl}
                    alt={cert.name}
                    referrerPolicy="no-referrer"
                    className="aspect-[4/3] w-full rounded-xl object-cover border border-[#D4AF37]/20"
                  />
                )}
                <input
                  type="text"
                  value={cert.name}
                  onChange={(e) => onUpdateLegacyCert(cert.id, { name: e.target.value })}
                  className="w-full rounded-lg border border-[#D4AF37]/25 bg-[#141210] px-3 py-1.5 text-sm font-semibold"
                />
                <div className="flex items-center justify-between pt-1">
                  <a
                    href={cert.fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-medium text-[#E6C86E] hover:underline"
                  >
                    Open Full File
                  </a>
                  <button
                    type="button"
                    onClick={() => onDeleteLegacyCert(cert)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
