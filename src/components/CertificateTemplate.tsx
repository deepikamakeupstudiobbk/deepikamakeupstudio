import React from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import { STUDIO_CONFIG } from '../config';
import { assetUrl } from '../lib/assetUrl';

export interface CertificateTemplateProps {
  certificateNo: string;
  studentName: string;
  courseName: string;
  duration: string;
  trainingHours: number;
  completionDate: string;
  leadTrainer?: string;
  issuedBy?: string;
  sheetRef?: React.RefObject<HTMLDivElement | null>;
}

const MONTHS_SHORT = [
  'JAN',
  'FEB',
  'MAR',
  'APR',
  'MAY',
  'JUN',
  'JUL',
  'AUG',
  'SEP',
  'OCT',
  'NOV',
  'DEC',
];

export function formatCertificateDate(rawDate: string): string {
  const trimmed = (rawDate || '').trim();
  if (!trimmed) return '15 MAY 2026';
  const isoMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (isoMatch) {
    const year = isoMatch[1];
    const monthIdx = Math.max(0, Math.min(11, Number(isoMatch[2]) - 1));
    const day = Number(isoMatch[3]);
    return `${day} ${MONTHS_SHORT[monthIdx] || 'MAY'} ${year}`;
  }
  return trimmed.toUpperCase();
}

export const CertificateTemplate: React.FC<CertificateTemplateProps> = ({
  certificateNo,
  studentName,
  courseName,
  duration,
  trainingHours,
  completionDate,
  leadTrainer = 'Sneha Singh',
  issuedBy = 'Deepika Sharma',
  sheetRef,
}) => {
  const cleanCertNo = (certificateNo || 'DSA-2026-001').trim().toUpperCase();
  const verifyUrl = `${STUDIO_CONFIG.PUBLIC_SITE_URL}/#/verify/${encodeURIComponent(cleanCertNo)}`;
  const displayName = (studentName || 'Anjali Verma').trim();
  const displayCourse = (courseName || 'BASIC PROFESSIONAL MAKEUP ARTIST COURSE')
    .trim()
    .toUpperCase();

  // Format duration cleanly across 1-2 compact lines matching the official layout
  const rawDuration = (duration || '3 MONTHS (12 WEEKS)').trim().toUpperCase();
  let durationPrimary = rawDuration;
  let durationSecondary = '';
  if (rawDuration.includes('/')) {
    const parts = rawDuration.split('/').map((s) => s.trim());
    durationPrimary = parts[0] || rawDuration;
    durationSecondary = parts[1] ? `(${parts[1]})` : '';
  } else {
    const parenMatch = rawDuration.match(/^(.+?)\s*(\(.+\))$/);
    if (parenMatch) {
      durationPrimary = parenMatch[1].trim();
      durationSecondary = parenMatch[2].trim();
    }
  }

  const displayHours = `${Number(trainingHours) || 180} HOURS`;
  const displayDate = formatCertificateDate(completionDate);
  const nameFontSize =
    displayName.length > 26 ? '40px' : displayName.length > 19 ? '48px' : '58px';
  const courseFontSize =
    displayCourse.length > 48 ? '15.5px' : displayCourse.length > 38 ? '17.5px' : '19px';

  const cleanIssuedBy = (issuedBy || 'Deepika Sharma').trim();
  const cleanLeadTrainer = (leadTrainer || 'Sneha Singh').trim();
  const customIssuedBy = cleanIssuedBy.toLowerCase() !== 'deepika sharma';
  const customLeadTrainer = cleanLeadTrainer.toLowerCase() !== 'sneha singh';

  return (
    <div
      ref={sheetRef}
      style={{
        width: '1120px',
        height: '792px',
        backgroundColor: '#FAF3E3',
        color: '#141210',
        position: 'relative',
        overflow: 'hidden',
        fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif",
        boxSizing: 'border-box',
      }}
    >
      {/* Exact Official Certificate Artwork Base (1492x1054 scaled to 1120x792) */}
      <img
        src={assetUrl('/assets/certificate-template-base.webp')}
        alt="Official Deepika Sharma Makeup Studio & Academy Certificate Format"
        width={1120}
        height={792}
        decoding="async"
        style={{
          position: 'absolute',
          inset: 0,
          width: '1120px',
          height: '792px',
          objectFit: 'fill',
          display: 'block',
          pointerEvents: 'none',
          userSelect: 'none',
        }}
      />

      {/* 1. Student Name (Great Vibes Script above the gold rule at y=54.08%) */}
      <div
        style={{
          position: 'absolute',
          left: '26%',
          width: '47.5%',
          top: '45.8%',
          height: '8.2%',
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'center',
          textAlign: 'center',
          paddingBottom: '2px',
          boxSizing: 'border-box',
        }}
      >
        <span
          style={{
            fontFamily: "'Great Vibes', 'Cormorant Garamond', cursive",
            fontSize: nameFontSize,
            lineHeight: 1.05,
            color: '#141210',
            whiteSpace: 'nowrap',
          }}
        >
          {displayName}
        </span>
      </div>

      {/* 2. Course Name (Bold Maroon Serif) */}
      <div
        style={{
          position: 'absolute',
          left: '16.1%',
          width: '64.6%',
          top: '59.7%',
          height: '3.4%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
        }}
      >
        <span
          style={{
            fontFamily: "'Cormorant Garamond', Georgia, serif",
            fontSize: courseFontSize,
            fontWeight: 700,
            letterSpacing: '0.8px',
            color: '#6B1D26',
            textTransform: 'uppercase',
            lineHeight: 1.1,
            whiteSpace: 'nowrap',
          }}
        >
          {displayCourse}
        </span>
      </div>

      {/* 3a. Info Col 1: DURATION value (beside calendar icon & under DURATION label) */}
      <div
        style={{
          position: 'absolute',
          left: '25.55%',
          top: '69.75%',
          width: '7.8%',
          textAlign: 'left',
          lineHeight: 1.25,
        }}
      >
        <div style={{ fontSize: '10.5px', fontWeight: 700, color: '#141210' }}>
          {durationPrimary}
        </div>
        {durationSecondary && (
          <div style={{ fontSize: '9.8px', fontWeight: 700, color: '#141210' }}>
            {durationSecondary}
          </div>
        )}
      </div>

      {/* 3b. Info Col 2: TRAINING HOURS value */}
      <div
        style={{
          position: 'absolute',
          left: '38.15%',
          top: '70.0%',
          width: '9.8%',
          textAlign: 'left',
          lineHeight: 1.25,
        }}
      >
        <div style={{ fontSize: '11px', fontWeight: 700, color: '#141210' }}>
          {displayHours}
        </div>
      </div>

      {/* 3c. Info Col 3: COURSE COMPLETED ON value */}
      <div
        style={{
          position: 'absolute',
          left: '53.0%',
          top: '70.0%',
          width: '13.4%',
          textAlign: 'left',
          lineHeight: 1.25,
        }}
      >
        <div style={{ fontSize: '11px', fontWeight: 700, color: '#141210' }}>
          {displayDate}
        </div>
      </div>

      {/* 3d. Info Col 4: CERTIFICATE NO. value */}
      <div
        style={{
          position: 'absolute',
          left: '70.45%',
          top: '69.9%',
          width: '10.3%',
          textAlign: 'left',
          lineHeight: 1.25,
        }}
      >
        <div style={{ fontSize: '11px', fontWeight: 700, color: '#141210' }}>
          {cleanCertNo}
        </div>
      </div>

      {/* 4. Right Side QR Code + Maroon Certificate No. Pill */}
      <div
        style={{
          position: 'absolute',
          left: '82.45%',
          top: '59.1%',
          width: '11.65%',
          textAlign: 'center',
        }}
      >
        <div
          style={{
            display: 'inline-block',
            padding: '7px',
            backgroundColor: '#FFFFFF',
            border: '1.5px solid #C8B48A',
            borderRadius: '8px',
            lineHeight: 0,
            boxShadow: '0 2px 6px rgba(20,18,16,0.06)',
          }}
        >
          <QRCodeCanvas
            value={verifyUrl}
            size={102}
            level="M"
            bgColor="#FFFFFF"
            fgColor="#141210"
          />
        </div>
        <div style={{ marginTop: '7px' }}>
          <span
            style={{
              display: 'inline-block',
              width: '100%',
              boxSizing: 'border-box',
              backgroundColor: '#6B1D26',
              color: '#FAF3E3',
              borderRadius: '999px',
              padding: '4px 8px',
              fontSize: '10.5px',
              fontWeight: 700,
              letterSpacing: '0.6px',
            }}
          >
            {cleanCertNo}
          </span>
        </div>
      </div>

      {/* 5a. Optional Custom Founder & Director Override */}
      {customIssuedBy && (
        <div
          style={{
            position: 'absolute',
            left: '12.5%',
            top: '77.8%',
            width: '20%',
            height: '13.5%',
            backgroundColor: '#F3ECE0',
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
          }}
        >
          <div
            style={{
              fontFamily: "'Great Vibes', 'Cormorant Garamond', cursive",
              fontSize: '28px',
              color: '#141210',
              lineHeight: 1,
              marginBottom: '4px',
            }}
          >
            {cleanIssuedBy}
          </div>
          <div
            style={{
              borderTop: '1px solid #C2962E',
              paddingTop: '4px',
              maxWidth: '185px',
              margin: '0 auto',
              width: '100%',
            }}
          >
            <div style={{ fontSize: '9.5px', fontWeight: 700, color: '#2B241D' }}>
              FOUNDER &amp; DIRECTOR
            </div>
            <div style={{ fontSize: '11.5px', fontWeight: 700, color: '#141210' }}>
              {cleanIssuedBy}
            </div>
          </div>
        </div>
      )}

      {/* 5b. Optional Custom Lead Trainer Override */}
      {customLeadTrainer && (
        <div
          style={{
            position: 'absolute',
            left: '58.0%',
            top: '77.8%',
            width: '17.5%',
            height: '13.5%',
            backgroundColor: '#F3ECE0',
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
          }}
        >
          <div
            style={{
              fontFamily: "'Great Vibes', 'Cormorant Garamond', cursive",
              fontSize: '28px',
              color: '#141210',
              lineHeight: 1,
              marginBottom: '4px',
            }}
          >
            {cleanLeadTrainer}
          </div>
          <div
            style={{
              borderTop: '1px solid #C2962E',
              paddingTop: '4px',
              maxWidth: '175px',
              margin: '0 auto',
              width: '100%',
            }}
          >
            <div style={{ fontSize: '9.5px', fontWeight: 700, color: '#2B241D' }}>
              LEAD TRAINER
            </div>
            <div style={{ fontSize: '11.5px', fontWeight: 700, color: '#141210' }}>
              {cleanLeadTrainer}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
