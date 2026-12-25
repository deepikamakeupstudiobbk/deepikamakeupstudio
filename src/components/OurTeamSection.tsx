import React from 'react';
import { Calendar, MapPin, ShieldCheck, Users } from 'lucide-react';
import { DEFAULT_STUDIO_TEAM } from '../data/originalStudioData';
import { StudioTeamCMS } from '../types/studio';

interface OurTeamSectionProps {
  team?: StudioTeamCMS;
}

const MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

function formatJoiningDate(rawDate: string): string {
  const clean = (rawDate || '').trim();
  if (!clean) return '—';
  const isoMatch = clean.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (isoMatch) {
    const year = isoMatch[1];
    const month = MONTHS_SHORT[Math.max(0, Math.min(11, Number(isoMatch[2]) - 1))] || 'Jan';
    const day = Number(isoMatch[3]);
    return `${day} ${month} ${year}`;
  }
  return clean;
}

function getInitials(name: string): string {
  return (name || 'DS')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');
}

export const OurTeamSection: React.FC<OurTeamSectionProps> = ({ team }) => {
  const data = team && team.owner ? team : DEFAULT_STUDIO_TEAM;
  const owner = data.owner;
  const members = Array.isArray(data.members) ? data.members : [];

  return (
    <div className="space-y-10">
      {/* Section Header */}
      <div className="mx-auto max-w-2xl text-center">
        <p className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.24em] text-[#D4AF37] font-medium">
          <Users className="h-3.5 w-3.5 shrink-0" />
          <span>Studio Leadership &amp; Faculty</span>
        </p>
        <h2 className="mt-2 font-display text-3xl sm:text-4xl lg:text-5xl font-semibold text-[#FAF7F2]">
          {data.heading || 'Our Team'}
        </h2>
        <p className="mt-3 text-sm sm:text-base leading-relaxed text-[#FAF7F2]/75">
          {data.subheading}
        </p>
      </div>

      {/* Studio Owner Profile with Passport-Size Photograph */}
      <div className="mx-auto max-w-4xl rounded-3xl border border-[#D4AF37]/35 bg-[#141210] p-6 sm:p-8 shadow-xl gold-foil-border">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:gap-8">
          {/* Passport-Size Portrait Frame */}
          <div className="mx-auto sm:mx-0 shrink-0 text-center">
            <div className="w-36 sm:w-40 aspect-[3.5/4.5] overflow-hidden rounded-xl border-2 border-[#D4AF37]/65 bg-[#0A0A0A] p-1 shadow-lg">
              {owner.photoUrl ? (
                <img
                  src={owner.photoUrl}
                  alt={`${owner.name} — ${owner.designation}`}
                  width={350}
                  height={450}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="h-full w-full rounded-lg object-cover object-top"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center rounded-lg bg-[#1A1714] font-display text-3xl font-bold text-[#E6C86E]">
                  {getInitials(owner.name)}
                </div>
              )}
            </div>
            <p className="mt-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#E6C86E]">
              Studio Owner
            </p>
          </div>

          {/* Owner Details */}
          <div className="flex-1 space-y-3 text-center sm:text-left">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-[#E6C86E]">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
              <span>{owner.credentials}</span>
            </div>

            <h3 className="font-display text-3xl sm:text-4xl font-semibold text-[#FAF7F2]">
              {owner.name}
            </h3>

            <p className="text-sm font-semibold text-[#D4AF37]">{owner.designation}</p>

            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-3 gap-y-1 text-xs text-[#FAF7F2]/75">
              <span>{owner.experience}</span>
              <span aria-hidden="true">&middot;</span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-[#D4AF37]" />
                <span>{owner.location}</span>
              </span>
            </div>

            <p className="pt-1 text-sm leading-relaxed text-[#FAF7F2]/80">{owner.bio}</p>
          </div>
        </div>
      </div>

      {/* Studio Team / Employees Directory */}
      {members.length > 0 && (
        <div className="space-y-4">
          <p className="text-center text-xs font-semibold uppercase tracking-[0.22em] text-[#D4AF37]">
            Certified Makeup Artists &amp; Academy Team
          </p>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {members.map((member) => (
              <article
                key={member.id}
                className="flex items-center gap-4 rounded-2xl border border-[#D4AF37]/25 bg-[#141210] p-5 gold-foil-border"
              >
                {/* Employee Passport-Size Portrait */}
                <div className="w-24 aspect-[3.5/4.5] shrink-0 overflow-hidden rounded-xl border border-[#D4AF37]/45 bg-[#0A0A0A] p-0.5">
                  {member.photoUrl ? (
                    <img
                      src={member.photoUrl}
                      alt={`${member.name} — ${member.designation}`}
                      width={210}
                      height={270}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="h-full w-full rounded-lg object-cover object-top"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center rounded-lg bg-gradient-to-b from-[#1D1914] to-[#0E0C0A] text-center">
                      <span className="font-display text-2xl font-bold text-[#E6C86E]">
                        {getInitials(member.name)}
                      </span>
                      <span className="mt-1 text-[9px] uppercase tracking-widest text-[#FAF7F2]/45">
                        Team
                      </span>
                    </div>
                  )}
                </div>

                {/* Employee Details */}
                <div className="min-w-0 flex-1 space-y-1.5">
                  <h3 className="font-display text-2xl font-semibold leading-tight text-[#FAF7F2] truncate">
                    {member.name}
                  </h3>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#E6C86E]">
                    {member.designation}
                  </p>
                  <p className="inline-flex items-center gap-1.5 text-xs text-[#FAF7F2]/75 tabular-nums">
                    <Calendar className="h-3.5 w-3.5 shrink-0 text-[#D4AF37]" />
                    <span>Joined: {formatJoiningDate(member.dateOfJoining)}</span>
                  </p>
                  {member.specialty && (
                    <p className="text-xs leading-relaxed text-[#FAF7F2]/65">
                      {member.specialty}
                    </p>
                  )}
                </div>
              </article>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
