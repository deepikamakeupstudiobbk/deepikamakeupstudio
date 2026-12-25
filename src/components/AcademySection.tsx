import React from 'react';
import { Award, CheckCircle2, Clock, GraduationCap, MessageCircle, Sparkles } from 'lucide-react';
import { DEFAULT_ACADEMY_COURSES } from '../data/academyCoursesData';
import { ORIGINAL_BRAND_ASSETS } from '../data/originalStudioData';
import { assetUrl } from '../lib/assetUrl';
import {
  AcademyCourseRecord,
  AcademyModule,
  PageRoute,
  WebsiteContentCMS,
} from '../types/studio';

interface AcademySectionProps {
  courses?: AcademyCourseRecord[];
  modules: AcademyModule[];
  benefits: string[];
  content: WebsiteContentCMS;
  onNavigate?: (route: PageRoute, presetService?: string) => void;
}

export const AcademySection: React.FC<AcademySectionProps> = ({
  courses,
  modules,
  benefits,
  content,
  onNavigate,
}) => {
  const displayCourses =
    courses && courses.length > 0 ? courses : DEFAULT_ACADEMY_COURSES;

  const academyWaUrl = `https://wa.me/${content.whatsappNumber}?text=${encodeURIComponent(
    `Namaste ${content.businessName}! Mujhe Makeup Academy course / batch admission inquiry karni hai.`
  )}`;

  return (
    <div className="space-y-14">
      {/* Academy Intro Split */}
      <div className="grid grid-cols-1 gap-0 overflow-hidden rounded-3xl border border-[#D4AF37]/30 bg-[#141210] lg:grid-cols-12">
        <div className="lg:col-span-6">
          <img
            src={ORIGINAL_BRAND_ASSETS.academyHero}
            alt="Makeup training session at Deepika Sharma Makeup Studio & Academy"
            width={1536}
            height={1024}
            loading="lazy"
            decoding="async"
            className="h-full min-h-[300px] w-full object-cover"
          />
        </div>
        <div className="flex flex-col justify-center p-6 sm:p-8 lg:p-10 lg:col-span-6">
          <p className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.22em] text-[#E6C86E] font-medium">
            <GraduationCap className="h-4 w-4 shrink-0" />
            <span>Deepika Sharma Makeup Academy · Barabanki</span>
          </p>
          <h2 className="mt-2 font-display text-3xl sm:text-4xl font-semibold leading-tight text-[#FAF7F2]">
            Learn Bridal, Party &amp; Professional Makeup Artistry
          </h2>
          <p className="mt-4 text-sm sm:text-base leading-relaxed text-[#FAF7F2]/75">
            Beginner to advanced hands-on training designed for aspiring artists in Barabanki and
            nearby regions—with one-to-one mentorship, live bridal practice, and student portfolio
            photoshoots.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <a
              href={academyWaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[42px] items-center gap-2 rounded-full px-6 py-2.5 text-xs font-semibold uppercase tracking-wider btn-champagne whitespace-nowrap"
            >
              <MessageCircle className="h-4 w-4 shrink-0" />
              <span>Inquire on WhatsApp</span>
            </a>
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('/book', displayCourses[0]?.title)}
                className="inline-flex min-h-[42px] items-center justify-center rounded-full border border-[#D4AF37]/40 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#FAF7F2] hover:border-[#D4AF37] transition-colors cursor-pointer whitespace-nowrap"
              >
                Request Batch Details
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Barabanki Academy Courses & Fee Tiers (Synced from Supabase) */}
      <div className="space-y-6">
        <div className="mx-auto max-w-2xl text-center">
          <p className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.24em] text-[#D4AF37] font-medium">
            <Sparkles className="h-3.5 w-3.5 shrink-0" />
            <span>Barabanki Academy Curriculum &amp; Fees</span>
          </p>
          <h2 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-[#FAF7F2]">
            Certification Courses &amp; Weekly Modules
          </h2>
          <p className="mt-2 text-sm text-[#FAF7F2]/75">
            Structured hands-on batches led by Deepika Sharma &amp; Lead Trainer Sneha Singh with verified academy certification.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {displayCourses.map((course, idx) => {
            const isFeatured = idx === 1;
            const waCourseUrl = `https://wa.me/${content.whatsappNumber}?text=${encodeURIComponent(
              `Namaste ${content.businessName}! Mujhe "${course.title}" (${course.duration_weeks} Weeks, ₹${course.fee_inr.toLocaleString('en-IN')}) ke next batch ki details chahiye.`
            )}`;

            return (
              <article
                key={course.id}
                className={`flex flex-col rounded-3xl border p-6 sm:p-7 transition-all gold-foil-border ${
                  isFeatured
                    ? 'border-[#D4AF37]/65 bg-gradient-to-b from-[#1B1712] to-[#141210] shadow-xl'
                    : 'border-[#D4AF37]/25 bg-[#141210]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D4AF37]/35 bg-[#D4AF37]/10 px-3 py-1 font-medium text-[#E6C86E] tabular-nums">
                    <Clock className="h-3.5 w-3.5" />
                    <span>
                      {course.duration_weeks} Weeks ({course.training_hours} Hours)
                    </span>
                  </span>
                  {isFeatured && (
                    <span className="rounded-full bg-[#D4AF37] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#141210]">
                      Popular
                    </span>
                  )}
                </div>

                <h3 className="mt-4 font-display text-2xl font-semibold leading-snug text-[#FAF7F2]">
                  {course.title}
                </h3>

                <div className="mt-3 flex items-baseline gap-2 border-b border-[#D4AF37]/20 pb-4">
                  <span className="font-display text-3xl sm:text-4xl font-bold text-[#E6C86E] tabular-nums">
                    ₹{Number(course.fee_inr || 0).toLocaleString('en-IN')}
                  </span>
                  <span className="text-xs text-[#FAF7F2]/60">Complete Course Fee</span>
                </div>

                <div className="mt-5 flex-1 space-y-3">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#D4AF37]">
                    Weekly Curriculum Breakdown
                  </p>
                  <ul className="space-y-3">
                    {course.modules.map((mod, mIdx) => (
                      <li
                        key={`${course.id}-mod-${mIdx}`}
                        className="rounded-xl border border-[#D4AF37]/15 bg-[#0A0A0A]/60 p-3 text-xs sm:text-sm"
                      >
                        <span className="block text-[11px] font-bold uppercase tracking-wider text-[#E6C86E]">
                          {mod.weekLabel}
                        </span>
                        <span className="mt-1 block leading-relaxed text-[#FAF7F2]/85">
                          {mod.summary}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6 flex flex-wrap gap-2.5 pt-4 border-t border-[#D4AF37]/15">
                  {onNavigate && (
                    <button
                      type="button"
                      onClick={() => onNavigate('/book', course.title)}
                      className="flex-1 inline-flex min-h-[42px] items-center justify-center rounded-full px-4 py-2.5 text-xs font-semibold uppercase tracking-wider btn-champagne cursor-pointer whitespace-nowrap"
                    >
                      Enroll / Book Batch
                    </button>
                  )}
                  <a
                    href={waCourseUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-full border border-[#D4AF37]/40 px-4 py-2.5 text-xs font-semibold text-[#E6C86E] hover:border-[#D4AF37] whitespace-nowrap"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    <span>WhatsApp</span>
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* Core Training Focus Modules (Preserved) */}
      {modules.length > 0 && (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {modules.map((mod) => (
            <div
              key={mod.id}
              className="flex flex-col rounded-2xl border border-[#D4AF37]/25 bg-[#141210] p-6 gold-foil-border"
            >
              <h3 className="font-display text-2xl font-semibold text-[#FAF7F2]">
                {mod.title}
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-[#FAF7F2]/75">
                {mod.description}
              </p>
              <ul className="mt-5 space-y-2.5 border-t border-[#D4AF37]/15 pt-4">
                {mod.topics.map((topic) => (
                  <li
                    key={topic}
                    className="flex items-start gap-2 text-xs sm:text-sm text-[#FAF7F2]/85"
                  >
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#E6C86E] mt-0.5" />
                    <span>{topic}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}

      {/* Verified Benefits & Advantages */}
      <div className="rounded-3xl border border-[#D4AF37]/25 bg-[#171412] p-6 sm:p-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-[#D4AF37] font-medium">
              <Award className="h-4 w-4 shrink-0" />
              <span>Student Benefits &amp; Advantages</span>
            </p>
            <h3 className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-[#FAF7F2]">
              Why Students Choose Our Academy
            </h3>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {benefits.map((benefit) => (
            <div
              key={benefit}
              className="flex items-center gap-2.5 rounded-xl border border-[#D4AF37]/20 bg-[#141210] px-4 py-3.5 text-sm font-medium text-[#FAF7F2]"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#E6C86E]" />
              <span>{benefit}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Official Academy Certificate Sample Preview */}
      <div className="rounded-3xl border border-[#D4AF37]/30 bg-[#141210] p-6 sm:p-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-5">
            <img
              src={assetUrl('/assets/aistudio/IMG-20260718-WA0004_a3226b19.webp')}
              alt="Official Sample Certificate Format issued by Deepika Sharma Makeup Studio & Academy"
              width={1400}
              height={989}
              loading="lazy"
              decoding="async"
              className="aspect-[1120/792] w-full rounded-2xl object-cover border border-[#D4AF37]/40"
            />
          </div>
          <div className="lg:col-span-7 space-y-3">
            <p className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-[#E6C86E] font-medium">
              <Award className="h-4 w-4 shrink-0" />
              <span>QR-Verified Graduation Credential</span>
            </p>
            <h3 className="font-display text-2xl sm:text-3xl font-semibold text-[#FAF7F2]">
              Official Academy Certificate Format (Sample)
            </h3>
            <p className="text-sm leading-relaxed text-[#FAF7F2]/75">
              Upon completing your course and practical portfolio assessment, you receive an official Black &amp; Gold Certificate of Completion signed by Founder Deepika Sharma &amp; Lead Trainer Sneha Singh, complete with a unique Certificate No. and scannable QR verification.
            </p>
            {onNavigate && (
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate('/certificates')}
                  className="rounded-full border border-[#D4AF37]/40 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#E6C86E] hover:border-[#D4AF37] cursor-pointer"
                >
                  Verify or View Sample Certificate
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
