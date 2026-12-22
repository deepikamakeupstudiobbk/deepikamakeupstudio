import React, { useEffect, useMemo, useState } from 'react';
import { CalendarCheck, CheckCircle2, MessageCircle, Phone, Star } from 'lucide-react';
import { submitStudioBooking } from '../lib/studioApi';
import { StudioBookingRecord, GoogleReviewsCMS, VerifiedServiceItem, WebsiteContentCMS } from '../types/studio';

interface BookingSectionProps {
  services: VerifiedServiceItem[];
  content: WebsiteContentCMS;
  reviewsCms: GoogleReviewsCMS;
  defaultService?: string;
}

export const BookingSection: React.FC<BookingSectionProps> = ({
  services,
  content,
  reviewsCms,
  defaultService,
}) => {
  const enabledServices = useMemo(
    () =>
      [...services]
        .filter((s) => s.enabled !== false)
        .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99)),
    [services]
  );

  const packageOptions = useMemo(() => {
    const options: Array<{
      id: string;
      value: string;
      label: string;
      group: string;
    }> = [];
    for (const srv of enabledServices) {
      const group = srv.category?.trim() || 'Makeup Services';
      if (srv.tiers && srv.tiers.length > 0) {
        for (const tier of srv.tiers) {
          options.push({
            id: `${srv.id}-${tier.id}`,
            value: tier.name,
            label: `${tier.name} (${tier.priceLabel})`,
            group: `${srv.title} — ${group}`,
          });
        }
      } else {
        options.push({
          id: srv.id,
          value: srv.title,
          label: srv.priceLabel ? `${srv.title} (${srv.priceLabel})` : srv.title,
          group,
        });
      }
    }
    return options;
  }, [enabledServices]);

  const firstPackage = defaultService || packageOptions[0]?.value || 'HD Bridal Makeup';

  const [client, setClient] = useState('');
  const [mobile, setMobile] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [selectedPackage, setSelectedPackage] = useState(firstPackage);
  const [eventLocation, setEventLocation] = useState('Barabanki');
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmed, setConfirmed] = useState<{
    booking: StudioBookingRecord;
    bookingRef: string;
    whatsappConfirmUrl: string;
  } | null>(null);

  useEffect(() => {
    if (defaultService) {
      setSelectedPackage(defaultService);
    }
  }, [defaultService]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanDigits = mobile.replace(/\D/g, '');
    if (client.trim().length < 2) {
      setErrorMsg('Please enter your Client Name.');
      return;
    }
    if (cleanDigits.length < 10) {
      setErrorMsg('Please enter a valid 10-digit Mobile Number.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await submitStudioBooking({
        client: client.trim(),
        mobile: cleanDigits.slice(-10),
        eventDate,
        package: selectedPackage,
        eventLocation: eventLocation.trim(),
        notes: notes.trim(),
        source: 'website',
      });
      setConfirmed(result);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Unable to submit your appointment request right now.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const quickWaUrl = `https://wa.me/${content.whatsappNumber}?text=${encodeURIComponent(
    `Namaste ${content.businessName}, mujhe ${selectedPackage} ke liye appointment inquiry karni hai.`
  )}`;

  return (
    <div className="rounded-3xl border border-[#D4AF37]/30 bg-[#141210] p-6 sm:p-8 shadow-xl">
      <div className="mb-6 space-y-2 border-b border-[#D4AF37]/20 pb-6">
        <p className="text-xs uppercase tracking-[0.22em] text-[#E6C86E] font-medium">
          Appointment Inquiry Desk · Lakhpedabagh, Barabanki
        </p>
        <h3 className="font-display text-3xl font-semibold text-[#FAF7F2]">
          Book Your Appointment
        </h3>
        <p className="text-sm leading-relaxed text-[#FAF7F2]/75">
          {content.bookingNoteBilingual}
        </p>
      </div>

      {confirmed ? (
        <div className="space-y-6 rounded-2xl border border-[#D4AF37]/40 bg-[#1C1814] p-6 sm:p-8 text-center">
          <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-400" />
          <div className="space-y-2">
            <p className="text-xs uppercase tracking-[0.22em] text-[#E6C86E] font-semibold">
              Appointment Reference · <span className="tabular-nums">{confirmed.bookingRef}</span>
            </p>
            <h4 className="font-display text-2xl sm:text-3xl font-semibold text-[#FAF7F2]">
              Appointment Request Received
            </h4>
            <p className="text-sm text-[#FAF7F2]/80">
              Thank you, <strong>{confirmed.booking.client}</strong>. Your request for{' '}
              <strong>{confirmed.booking.package}</strong>
              {confirmed.booking.eventDate ? ` on ${confirmed.booking.eventDate}` : ''} has been
              received. Our studio team will confirm via WhatsApp or call on{' '}
              <span className="font-semibold tabular-nums">+91 {content.phoneDisplay}</span>.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <a
              href={confirmed.whatsappConfirmUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-emerald-600 px-6 py-3 text-xs sm:text-sm font-semibold text-white hover:bg-emerald-500 transition-colors"
            >
              <MessageCircle className="h-4 w-4" />
              <span>Send Reference on WhatsApp</span>
            </a>

            <a
              href={reviewsCms.googleReviewWriteUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/45 px-5 py-3 text-xs font-semibold uppercase tracking-wider text-[#FAF7F2] hover:border-[#D4AF37]"
            >
              <Star className="h-3.5 w-3.5 text-[#D4AF37]" />
              <span>Write a Google Review</span>
            </a>

            <button
              type="button"
              onClick={() => {
                setConfirmed(null);
                setClient('');
                setMobile('');
                setEventDate('');
                setNotes('');
              }}
              className="rounded-full border border-[#D4AF37]/30 px-5 py-3 text-xs font-semibold uppercase tracking-wider text-[#FAF7F2]/80 cursor-pointer"
            >
              New Request
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="booking-client"
                className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#FAF7F2]/75"
              >
                Client Name *
              </label>
              <input
                id="booking-client"
                type="text"
                required
                value={client}
                onChange={(e) => setClient(e.target.value)}
                placeholder="Client Name"
                className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3.5 py-2.5 text-sm text-[#FAF7F2] placeholder:text-[#FAF7F2]/35 focus:border-[#D4AF37] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="booking-mobile"
                className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#FAF7F2]/75"
              >
                Mobile *
              </label>
              <input
                id="booking-mobile"
                type="tel"
                required
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                placeholder="10-digit Mobile"
                className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3.5 py-2.5 text-sm text-[#FAF7F2] placeholder:text-[#FAF7F2]/35 focus:border-[#D4AF37] focus:outline-none tabular-nums"
              />
            </div>

            <div>
              <label
                htmlFor="booking-event-date"
                className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#FAF7F2]/75"
              >
                Event Date
              </label>
              <input
                id="booking-event-date"
                type="date"
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3.5 py-2.5 text-sm text-[#FAF7F2] focus:border-[#D4AF37] focus:outline-none tabular-nums"
              />
            </div>

            <div className="sm:col-span-3">
              <label
                htmlFor="booking-package"
                className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#FAF7F2]/75"
              >
                Service / Package *
              </label>
              <select
                id="booking-package"
                value={selectedPackage}
                onChange={(e) => setSelectedPackage(e.target.value)}
                className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3.5 py-2.5 text-sm text-[#FAF7F2] focus:border-[#D4AF37] focus:outline-none"
              >
                {Array.from(new Set(packageOptions.map((o) => o.group))).map((groupLabel) => (
                  <optgroup key={groupLabel} label={groupLabel} className="bg-[#141210] text-[#FAF7F2]">
                    {packageOptions
                      .filter((o) => o.group === groupLabel)
                      .map((opt) => (
                        <option key={opt.id} value={opt.value} className="bg-[#141210] text-[#FAF7F2]">
                          {opt.label}
                        </option>
                      ))}
                  </optgroup>
                ))}
                {!packageOptions.some((o) => o.value === selectedPackage) &&
                  selectedPackage !== 'Makeup Academy Inquiry' && (
                    <option value={selectedPackage} className="bg-[#141210] text-[#FAF7F2]">
                      {selectedPackage}
                    </option>
                  )}
                <option value="Makeup Academy Inquiry" className="bg-[#141210] text-[#FAF7F2]">
                  Makeup Academy Inquiry
                </option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="booking-location"
                className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#FAF7F2]/75"
              >
                Event Location
              </label>
              <input
                id="booking-location"
                type="text"
                value={eventLocation}
                onChange={(e) => setEventLocation(e.target.value)}
                placeholder="Studio / Venue Address"
                className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3.5 py-2.5 text-sm text-[#FAF7F2] placeholder:text-[#FAF7F2]/35 focus:border-[#D4AF37] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="booking-notes"
                className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#FAF7F2]/75"
              >
                Additional Requirements
              </label>
              <input
                id="booking-notes"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Time, outfit details..."
                className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3.5 py-2.5 text-sm text-[#FAF7F2] placeholder:text-[#FAF7F2]/35 focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-300"
            >
              {errorMsg}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-sm font-semibold btn-champagne cursor-pointer disabled:opacity-60"
            >
              <CalendarCheck className="h-4 w-4" />
              <span>{submitting ? 'Submitting...' : 'Request Appointment'}</span>
            </button>

            <a
              href={quickWaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-emerald-600/40 bg-emerald-600/10 px-6 py-3.5 text-sm font-semibold text-emerald-400 hover:bg-emerald-600 hover:text-white transition-colors"
            >
              <MessageCircle className="h-4 w-4" />
              <span>Book on WhatsApp</span>
            </a>

            <a
              href={`tel:+91${content.phoneDisplay}`}
              className="inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/35 px-5 py-3.5 text-sm font-medium text-[#FAF7F2] hover:border-[#D4AF37] transition-colors"
            >
              <Phone className="h-4 w-4 text-[#E6C86E]" />
              <span className="tabular-nums">{content.phoneDisplay}</span>
            </a>
          </div>
        </form>
      )}
    </div>
  );
};
