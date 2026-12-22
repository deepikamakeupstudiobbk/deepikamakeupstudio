import React, { useEffect, useRef, useState } from 'react';
import {
  Bot,
  CalendarCheck,
  CheckCircle2,
  MapPin,
  MessageCircle,
  Minus,
  Send,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { sendChatbotMessage, submitStudioBooking } from '../lib/studioApi';
import {
  ChatbotCMS,
  GoogleMapsCMS,
  GoogleReviewsCMS,
  VerifiedServiceItem,
  WebsiteContentCMS,
} from '../types/studio';

interface StudioChatbotProps {
  chatbot: ChatbotCMS;
  content: WebsiteContentCMS;
  services: VerifiedServiceItem[];
  maps: GoogleMapsCMS;
  reviews: GoogleReviewsCMS;
}

interface UiMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  action?: string;
}

const DEFAULT_AI_WELCOME = 'Hello! I am your AI Chatbot. How can I help you today?';

const QUICK_REPLIES: Array<{ label: string; prompt: string }> = [
  { label: 'Bridal Makeup', prompt: 'Bridal makeup ke options aur details bataiye' },
  { label: 'Party Makeup', prompt: 'Party aur engagement makeup ke options bataiye' },
  { label: 'Hair Styling', prompt: 'Hair styling aur saree draping ke baare mein bataiye' },
  { label: 'Service Prices', prompt: 'Bridal, engagement, party makeup aur pre-bridal packages ke prices bataiye' },
  { label: 'Academy Courses', prompt: 'Makeup academy courses aur benefits ke baare mein bataiye' },
  { label: 'Book Appointment', prompt: 'Mujhe appointment book karni hai, slots check kar dein' },
  { label: 'Studio Location', prompt: 'Studio Barabanki mein kahan hai? Address aur directions bhejein' },
];

function formatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

export const StudioChatbot: React.FC<StudioChatbotProps> = ({
  chatbot,
  content,
  services,
  maps,
  reviews,
}) => {
  const welcomeText = chatbot.welcomeMessage || DEFAULT_AI_WELCOME;
  const windowTitle = chatbot.assistantName || 'AI Chatbot Assistant';

  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [sessionId] = useState(() => `sess-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`);
  const [messages, setMessages] = useState<UiMessage[]>(() => [
    {
      id: 'welcome',
      role: 'assistant',
      text: welcomeText,
      timestamp: new Date().toISOString(),
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  // In-chat Studio Booking form
  const [showBookingForm, setShowBookingForm] = useState(false);
  const [bkClient, setBkClient] = useState('');
  const [bkMobile, setBkMobile] = useState('');
  const [bkDate, setBkDate] = useState('');
  const [bkPackage, setBkPackage] = useState(
    services.find((s) => s.enabled)?.tiers?.[0]?.name ||
      services.find((s) => s.enabled)?.title ||
      'HD Bridal Makeup'
  );
  const [bkSaving, setBkSaving] = useState(false);
  const [bkError, setBkError] = useState('');
  const [bkSuccessRef, setBkSuccessRef] = useState<string | null>(null);

  const endRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen && !isMinimized) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen, isMinimized, showBookingForm]);

  useEffect(() => {
    setMessages((prev) =>
      prev.length === 1 && prev[0].id === 'welcome'
        ? [{ ...prev[0], text: welcomeText }]
        : prev
    );
  }, [welcomeText]);

  if (!chatbot.enabled) return null;

  const isAiConfigured = chatbot.aiProviderConfigured !== false;

  const handleOpenToggle = () => {
    setIsOpen(true);
    setIsMinimized(false);
    setTimeout(() => inputRef.current?.focus(), 180);
  };

  const handleClose = () => {
    setIsOpen(false);
    setIsMinimized(false);
  };

  const handleSend = async (rawText: string) => {
    const clean = rawText.trim();
    if (!clean || loading) return;

    const now = new Date().toISOString();
    const userMsg: UiMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: clean,
      timestamp: now,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);
    if (isMinimized) setIsMinimized(false);

    if (/(book|appointment|reserve|slot|date lock)/i.test(clean)) {
      setShowBookingForm(true);
    }

    try {
      const result = await sendChatbotMessage(
        sessionId,
        nextHistory.map((m) => ({
          role: m.role,
          text: m.text,
          timestamp: m.timestamp,
        }))
      );

      if (result.suggestedAction === 'open_booking') {
        setShowBookingForm(true);
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: result.reply,
          timestamp: new Date().toISOString(),
          action: result.suggestedAction,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          text:
            err instanceof Error
              ? err.message
              : `Abhi AI Chatbot connect karne mein problem aa rahi hai. Aap directly +91 ${content.phoneDisplay} par WhatsApp ya call kar sakti hain.`,
          timestamp: new Date().toISOString(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleChatBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBkError('');
    const digits = bkMobile.replace(/\D/g, '');
    if (bkClient.trim().length < 2 || digits.length < 10) {
      setBkError('Please enter valid Client Name and 10-digit Mobile.');
      return;
    }

    setBkSaving(true);
    try {
      const res = await submitStudioBooking({
        client: bkClient.trim(),
        mobile: digits.slice(-10),
        eventDate: bkDate,
        package: bkPackage,
        source: 'chatbot',
      });

      setBkSuccessRef(res.bookingRef);
      setShowBookingForm(false);
      setMessages((prev) => [
        ...prev,
        {
          id: `bk-${Date.now()}`,
          role: 'assistant',
          text: `Dhanyawad ${bkClient.trim()}! Aapki appointment request (${res.bookingRef}) studio ko bhej di gayi hai. Studio team WhatsApp / Call (+91 ${content.phoneDisplay}) se confirm karegi.`,
          timestamp: new Date().toISOString(),
        },
      ]);
    } catch (err) {
      setBkError(err instanceof Error ? err.message : 'Appointment request could not be saved.');
    } finally {
      setBkSaving(false);
    }
  };

  const handleClear = () => {
    setShowBookingForm(false);
    setBkSuccessRef(null);
    setMessages([
      {
        id: 'welcome',
        role: 'assistant',
        text: welcomeText,
        timestamp: new Date().toISOString(),
      },
    ]);
  };

  const whatsappUrl = `https://wa.me/${content.whatsappNumber}?text=${encodeURIComponent(
    `Namaste ${content.businessName}! Mujhe AI Chatbot ke baad appointment help chahiye.`
  )}`;

  return (
    <>
      {/* Fixed Right-Side Floating "AI Assistant" Button */}
      {(!isOpen || isMinimized) && (
        <button
          type="button"
          onClick={handleOpenToggle}
          aria-label={isMinimized ? 'Open AI Assistant' : 'AI Assistant'}
          title="AI Assistant"
          className="fixed right-4 bottom-20 sm:right-6 sm:bottom-6 z-40 inline-flex h-12 items-center gap-2.5 rounded-full border border-[#E6C86E]/80 bg-[#141210] px-4 text-[#E6C86E] shadow-[0_12px_32px_rgba(0,0,0,0.65)] ring-2 ring-[#D4AF37]/30 transition-transform hover:scale-105 hover:border-[#E6C86E] hover:shadow-[0_16px_38px_rgba(212,175,55,0.45)] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#D4AF37] cursor-pointer"
        >
          <span className="relative inline-flex items-center justify-center">
            <Bot className="h-5 w-5 text-[#E6C86E]" />
            <Sparkles className="absolute -right-1.5 -top-1.5 h-2.5 w-2.5 text-[#F4C430]" />
          </span>
          <span className="text-xs font-semibold tracking-wider uppercase whitespace-nowrap">
            AI Assistant
          </span>
        </button>
      )}

      {/* Right-Side Responsive Floating AI Chatbot Window (Dark Mode) */}
      <AnimatePresence>
        {isOpen && !isMinimized && (
          <motion.aside
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            aria-label={windowTitle}
            className="fixed right-3 bottom-3 sm:right-6 sm:bottom-6 z-50 flex h-[min(600px,calc(100dvh-24px))] w-[calc(100vw-1.5rem)] max-w-[400px] flex-col overflow-hidden rounded-2xl border border-[#D4AF37]/50 bg-[#0E0D0C] text-[#FAF7F2] shadow-[0_24px_60px_-12px_rgba(0,0,0,0.8)]"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-3 border-b border-[#D4AF37]/25 bg-[#141210] px-4 py-3.5 text-[#FAF7F2] shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#D4AF37]/50 bg-[#D4AF37]/15 text-[#E6C86E]">
                  <Bot className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37] truncate">
                    AI Chatbot
                  </p>
                  <p className="font-display text-base sm:text-lg font-semibold leading-tight text-[#E6C86E] truncate">
                    {windowTitle}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[#FAF7F2]/70 truncate">
                    <span
                      aria-hidden="true"
                      className={`inline-block h-1.5 w-1.5 rounded-full shrink-0 ${
                        isAiConfigured ? 'bg-emerald-400' : 'bg-amber-400'
                      }`}
                    />
                    <span className="truncate">
                      {isAiConfigured
                        ? `Automated AI · ${chatbot.languagePreference}`
                        : 'AI setup required in Admin'}
                    </span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={handleClear}
                  title="Clear conversation"
                  aria-label="Clear chat"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#FAF7F2]/75 hover:bg-white/10 hover:text-[#E6C86E] transition-colors cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setIsMinimized(true)}
                  title="Minimize chat"
                  aria-label="Minimize chat"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#FAF7F2]/75 hover:bg-white/10 hover:text-[#E6C86E] transition-colors cursor-pointer"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={handleClose}
                  title="Close chat"
                  aria-label="Close chat"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#FAF7F2]/75 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Scrollable Messages Area */}
            <div className="min-h-0 flex-1 overflow-y-auto p-4 space-y-3.5 bg-[#0E0D0C]">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[86%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                      m.role === 'user'
                        ? 'bg-[#D4AF37] text-[#141210] font-medium rounded-br-sm'
                        : 'border border-[#D4AF37]/25 bg-[#161513] text-[#FAF7F2] rounded-bl-sm shadow-xs'
                    }`}
                  >
                    <p>{m.text}</p>
                    {m.action === 'share_map' && (
                      <a
                        href={maps.directionsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#E6C86E] underline"
                      >
                        <MapPin className="h-3.5 w-3.5" />
                        <span>Open Studio Directions</span>
                      </a>
                    )}
                    {m.action === 'share_reviews' && (
                      <a
                        href={reviews.googleReviewAllUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#E6C86E] underline"
                      >
                        <span>View Google Reviews</span>
                      </a>
                    )}
                  </div>
                  <span className="mt-1 px-1 text-[10px] text-[#FAF7F2]/45 tabular-nums">
                    {formatTime(m.timestamp)}
                  </span>
                </div>
              ))}

              {loading && (
                <div className="flex justify-start">
                  <div className="rounded-2xl rounded-bl-sm border border-[#D4AF37]/25 bg-[#161513] px-4 py-2 text-xs text-[#FAF7F2]/70">
                    AI Chatbot is typing...
                  </div>
                </div>
              )}

              {messages.length <= 2 && !loading && (
                <div className="pt-1">
                  <p className="mb-2 text-[11px] font-medium uppercase tracking-wider text-[#FAF7F2]/55">
                    Quick Topics
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_REPLIES.map((q) => (
                      <button
                        key={q.label}
                        type="button"
                        onClick={() => handleSend(q.prompt)}
                        className="rounded-lg border border-[#D4AF37]/30 bg-[#161513] px-2.5 py-1.5 text-left text-xs font-medium text-[#FAF7F2] hover:border-[#D4AF37] hover:bg-[#1E1C19] transition-colors cursor-pointer"
                      >
                        {q.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Direct In-Chat Studio Booking Form */}
              {showBookingForm && (
                <form
                  onSubmit={handleChatBookingSubmit}
                  className="rounded-xl border border-[#D4AF37]/40 bg-[#161513] p-3.5 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#E6C86E]">
                      Request Appointment
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowBookingForm(false)}
                      className="text-xs text-[#FAF7F2]/55 hover:text-[#FAF7F2] cursor-pointer"
                    >
                      Close
                    </button>
                  </div>

                  <input
                    type="text"
                    required
                    value={bkClient}
                    onChange={(e) => setBkClient(e.target.value)}
                    placeholder="Client Name *"
                    className="w-full rounded-lg border border-[#D4AF37]/25 bg-[#0A0A0A] px-3 py-2 text-xs text-[#FAF7F2] placeholder:text-[#FAF7F2]/40 focus:border-[#D4AF37] focus:outline-none"
                  />

                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="tel"
                      required
                      value={bkMobile}
                      onChange={(e) => setBkMobile(e.target.value)}
                      placeholder="Mobile (10 digits) *"
                      className="w-full rounded-lg border border-[#D4AF37]/25 bg-[#0A0A0A] px-3 py-2 text-xs text-[#FAF7F2] placeholder:text-[#FAF7F2]/40 focus:border-[#D4AF37] focus:outline-none tabular-nums"
                    />
                    <input
                      type="date"
                      value={bkDate}
                      onChange={(e) => setBkDate(e.target.value)}
                      className="w-full rounded-lg border border-[#D4AF37]/25 bg-[#0A0A0A] px-2.5 py-2 text-xs text-[#FAF7F2] focus:border-[#D4AF37] focus:outline-none tabular-nums"
                    />
                  </div>

                  <select
                    value={bkPackage}
                    onChange={(e) => setBkPackage(e.target.value)}
                    className="w-full rounded-lg border border-[#D4AF37]/25 bg-[#0A0A0A] px-3 py-2 text-xs text-[#FAF7F2] focus:border-[#D4AF37] focus:outline-none"
                  >
                    {services
                      .filter((s) => s.enabled)
                      .map((s) =>
                        s.tiers && s.tiers.length > 0 ? (
                          <optgroup key={s.id} label={s.title} className="bg-[#141210] text-[#FAF7F2]">
                            {s.tiers.map((t) => (
                              <option key={`${s.id}-${t.id}`} value={t.name} className="bg-[#141210] text-[#FAF7F2]">
                                {t.name} ({t.priceLabel})
                              </option>
                            ))}
                          </optgroup>
                        ) : (
                          <option key={s.id} value={s.title} className="bg-[#141210] text-[#FAF7F2]">
                            {s.title}
                            {s.priceLabel ? ` (${s.priceLabel})` : ''}
                          </option>
                        )
                      )}
                    <option value="Makeup Academy Inquiry" className="bg-[#141210] text-[#FAF7F2]">
                      Makeup Academy Inquiry
                    </option>
                  </select>

                  {bkError && <p className="text-[11px] text-rose-400">{bkError}</p>}

                  <button
                    type="submit"
                    disabled={bkSaving}
                    className="w-full rounded-lg py-2.5 text-xs font-semibold btn-champagne cursor-pointer disabled:opacity-60"
                  >
                    {bkSaving ? 'Submitting...' : 'Confirm Request'}
                  </button>
                </form>
              )}

              {bkSuccessRef && (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>Appointment request {bkSuccessRef} received</span>
                </div>
              )}

              <div ref={endRef} />
            </div>

            {/* Action Bar: Book in Chat + WhatsApp Handoff */}
            <div className="flex items-center justify-between gap-2 border-t border-[#D4AF37]/20 bg-[#141210] px-4 py-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowBookingForm((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E6C86E] hover:underline cursor-pointer whitespace-nowrap"
              >
                <CalendarCheck className="h-3.5 w-3.5" />
                <span>{showBookingForm ? 'Hide Booking Form' : 'Book Appointment'}</span>
              </button>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400 hover:underline whitespace-nowrap"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span>WhatsApp Studio</span>
              </a>
            </div>

            {/* Fixed Bottom Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend(input);
              }}
              className="flex items-center gap-2 border-t border-[#D4AF37]/20 bg-[#0A0A0A] p-3 shrink-0"
            >
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask AI Chatbot in Hindi, Hinglish or English..."
                className="min-w-0 flex-1 rounded-xl border border-[#D4AF37]/30 bg-[#141210] px-3.5 py-2.5 text-sm text-[#FAF7F2] placeholder:text-[#FAF7F2]/45 focus:border-[#D4AF37] focus:outline-none"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                aria-label="Send message"
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl btn-champagne disabled:opacity-45 cursor-pointer"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
};
