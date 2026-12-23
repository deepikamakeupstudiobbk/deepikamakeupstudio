import React, { useEffect, useId, useRef, useState } from 'react';
import {
  CalendarCheck,
  CheckCircle2,
  MapPin,
  MessageCircle,
  Minus,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { submitStudioBooking } from '../lib/studioApi';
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

type AvatarExpression =
  | 'idle'
  | 'happy'
  | 'thinking'
  | 'speaking'
  | 'empathetic'
  | 'polite_decline';

function inferExpressionFromReply(
  userQuery: string,
  replyText: string,
  suggestedAction?: string
): Exclude<AvatarExpression, 'thinking' | 'speaking'> {
  const u = userQuery.toLowerCase();
  const r = replyText.toLowerCase();

  // Polite decline for men's services or out-of-scope grooming
  if (
    /\b(men|mens|men's|gents|male|groom|dulha|beard|shave|shaving|dadhi|mard|ladka|ladko|papa|husband|bhai)\b/i.test(
      u
    ) ||
    /(दूल्हा|पुरुष|लड़के|दाढ़ी|मर्द|जेंट्स|बियर्ड)/.test(userQuery) ||
    /(men's grooming|only provide ladies|sirf ladies makeup|मेन्स ग्रूमिंग)/i.test(r)
  ) {
    return 'polite_decline';
  }

  // Empathetic understanding for off-topic problems or complaints
  if (
    /\b(bijli|electricity|light bill|power bill|meter|uppcl|recharge|mobile bill|wifi|broadband|dth|sim|jio|airtel|vodafone|network|gas|cylinder|water bill|pani|ration|pension|aadhar|pan card|complaint|shikayat|refund|bank|atm|upi fail|order|courier|delivery|police|weather|mausam|barish|rain|train|flight|irctc|ticket|movie|cricket|ipl|news|joke|politics|recipe|stock|crypto|trivia)\b/i.test(
      u
    ) ||
    /(बिजली|मीटर|रिचार्ज|शिकायत|गैस|सिलेंडर|पानी|बैंक|ऑर्डर|डिलीवरी|मौसम|बारिश|क्रिकेट|खबर|ट्रेन|फ्लाइट)/.test(
      userQuery
    ) ||
    /(samajh sakti|samajh rahi|pareshani|dikkat|frustrating|inconvenient|stressful|sorry|maaf|समझ सकती|समझ रही|परेशानी|दिक्कत)/i.test(
      r
    )
  ) {
    return 'empathetic';
  }

  // Happy for bridal/party/academy/bookings/reviews/hair/saree
  if (
    suggestedAction === 'open_booking' ||
    suggestedAction === 'share_reviews' ||
    suggestedAction === 'share_map' ||
    /\b(bridal|bride|hd|airbrush|engagement|reception|party|haldi|mehndi|mehendi|sangeet|hair|hairstyle|saree|sari|draping|dupatta|academy|course|certificate|book|booking|appointment|confirmed|dhanyawad|thank|welcome|swagat|review|rating|pimple|skin)\b/i.test(
      `${u} ${r}`
    )
  ) {
    return 'happy';
  }

  return 'idle';
}

const EXPRESSION_META: Record<
  AvatarExpression,
  {
    status: string;
    emoji: string;
    ringColor: string;
    borderColor: string;
    dotClass: string;
    textClass: string;
  }
> = {
  idle: {
    status: 'Ready to help',
    emoji: '',
    ringColor: 'rgba(212, 175, 55, 0.4)',
    borderColor: 'border-[#D4AF37]/60',
    dotClass: 'bg-emerald-400',
    textClass: 'text-[#FAF7F2]/75',
  },
  happy: {
    status: '😊 Happy to help',
    emoji: '😊',
    ringColor: 'rgba(244, 196, 48, 0.72)',
    borderColor: 'border-[#F4C430]/80',
    dotClass: 'bg-[#F4C430]',
    textClass: 'text-[#F8E7A8]',
  },
  thinking: {
    status: '🤔 Thinking...',
    emoji: '🤔',
    ringColor: 'rgba(230, 200, 110, 0.68)',
    borderColor: 'border-[#E6C86E]/80',
    dotClass: 'bg-[#E6C86E] animate-pulse',
    textClass: 'text-[#E6C86E]',
  },
  speaking: {
    status: '💬 Replying...',
    emoji: '💬',
    ringColor: 'rgba(244, 212, 108, 0.78)',
    borderColor: 'border-[#F4D46C]/90',
    dotClass: 'bg-[#F4D46C] animate-pulse',
    textClass: 'text-[#F8E7A8]',
  },
  empathetic: {
    status: '😔 Samajh sakti hoon',
    emoji: '😔',
    ringColor: 'rgba(130, 176, 222, 0.62)',
    borderColor: 'border-[#82B0DE]/70',
    dotClass: 'bg-sky-300',
    textClass: 'text-sky-200',
  },
  polite_decline: {
    status: '🙏 Ladies services only',
    emoji: '🙏',
    ringColor: 'rgba(218, 165, 32, 0.66)',
    borderColor: 'border-amber-400/75',
    dotClass: 'bg-amber-400',
    textClass: 'text-amber-200',
  },
};

interface ReceptionistAvatarProps {
  expression?: AvatarExpression;
  size?: 'sm' | 'md' | 'lg' | 'header';
  active?: boolean;
  showBadge?: boolean;
  className?: string;
}

const ReceptionistAvatar: React.FC<ReceptionistAvatarProps> = ({
  expression = 'idle',
  size = 'md',
  active = false,
  showBadge = false,
  className = '',
}) => {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  const [isBlinking, setIsBlinking] = useState(false);

  // Natural blinking (skip when eyes are curved joyfully shut in happy state)
  useEffect(() => {
    if (expression === 'happy') {
      setIsBlinking(false);
      return;
    }
    let blinkTimeout: ReturnType<typeof setTimeout> | undefined;
    const interval = setInterval(() => {
      setIsBlinking(true);
      blinkTimeout = setTimeout(() => setIsBlinking(false), 150);
    }, 3400);
    return () => {
      clearInterval(interval);
      if (blinkTimeout) clearTimeout(blinkTimeout);
    };
  }, [expression]);

  const sizeClass =
    size === 'sm'
      ? 'h-8 w-8'
      : size === 'header'
      ? 'h-14 w-14'
      : size === 'lg'
      ? 'h-12 w-12'
      : 'h-10 w-10';

  const meta = EXPRESSION_META[expression];

  // Clear, readable head motion per mood
  const headAnimate =
    expression === 'speaking'
      ? { y: [0, -2.0, 0.6, -1.4, 0], rotate: [0, 2.2, -1.4, 1.4, 0] }
      : expression === 'thinking'
      ? { rotate: -5, y: -0.8 }
      : expression === 'happy'
      ? { y: [0, -2, 0], rotate: [0, 2.4, -1.2, 0] }
      : expression === 'polite_decline'
      ? { rotate: [0, -3.8, 2.8, -1.5, 0], y: [0, 0.8, 0] }
      : expression === 'empathetic'
      ? { rotate: 3.2, y: 1.2 }
      : { y: [0, -0.8, 0], rotate: 0 };

  const headTransition =
    expression === 'speaking'
      ? { duration: 0.72, repeat: Infinity, ease: 'easeInOut' as const }
      : expression === 'happy'
      ? { duration: 1.6, repeat: 1, ease: 'easeInOut' as const }
      : expression === 'polite_decline'
      ? { duration: 1.35, ease: 'easeInOut' as const }
      : expression === 'idle'
      ? { duration: 3.4, repeat: Infinity, ease: 'easeInOut' as const }
      : { duration: 0.4, ease: 'easeOut' as const };

  // Bold, unmistakable eyebrow shapes for all 6 emotions
  const leftBrowPath =
    expression === 'thinking'
      ? 'M 29.5 36.2 Q 36.5 31.8 43.2 35.6'
      : expression === 'empathetic'
      ? 'M 29.5 40.4 Q 36.5 38.2 43.4 33.4'
      : expression === 'happy'
      ? 'M 29.5 35.4 Q 36.5 30.8 43.4 34.4'
      : expression === 'polite_decline'
      ? 'M 29.8 38.0 Q 36.6 36.8 43.2 37.8'
      : 'M 29.8 37.4 Q 36.5 34.2 43.2 36.4';

  const rightBrowPath =
    expression === 'thinking'
      ? 'M 56.8 34.2 Q 63.5 29.2 70.5 34.4'
      : expression === 'empathetic'
      ? 'M 56.6 33.4 Q 63.5 38.2 70.5 40.4'
      : expression === 'happy'
      ? 'M 56.6 34.4 Q 63.5 30.8 70.5 35.4'
      : expression === 'polite_decline'
      ? 'M 56.8 35.2 Q 63.5 30.6 70.2 35.2'
      : 'M 56.8 36.4 Q 63.5 34.2 70.2 37.4';

  // Strong pupil glance direction for thinking / soft downcast for empathetic
  const pupilShiftX = expression === 'thinking' ? 2.5 : 0;
  const pupilShiftY =
    expression === 'thinking' ? -1.7 : expression === 'empathetic' ? 1.1 : 0;

  const frameGradTop =
    expression === 'empathetic'
      ? '#C8DEF2'
      : expression === 'polite_decline'
      ? '#FCD34D'
      : '#FBF0C1';
  const frameGradMid =
    expression === 'empathetic'
      ? '#7FA9D6'
      : expression === 'polite_decline'
      ? '#D97706'
      : '#D4AF37';
  const frameGradBot =
    expression === 'empathetic'
      ? '#6B5B3A'
      : expression === 'polite_decline'
      ? '#854D0E'
      : '#8A6717';

  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center rounded-full ${sizeClass} ${className}`}
      aria-hidden="true"
    >
      {/* Dynamic outer halo glow matching emotion */}
      <motion.span
        className="pointer-events-none absolute -inset-[3px] rounded-full"
        style={{
          boxShadow: `0 0 0 1.25px ${meta.ringColor}, 0 0 ${
            expression === 'speaking' || expression === 'happy' ? '18px' : '14px'
          } ${meta.ringColor}`,
        }}
        animate={
          active ||
          expression === 'speaking' ||
          expression === 'thinking' ||
          expression === 'happy' ||
          expression === 'empathetic'
            ? { opacity: [0.58, 1, 0.58], scale: [1, 1.07, 1] }
            : { opacity: [0.42, 0.72, 0.42], scale: 1 }
        }
        transition={{
          duration:
            expression === 'speaking'
              ? 0.72
              : expression === 'thinking'
              ? 1.15
              : expression === 'empathetic'
              ? 2.2
              : 2.6,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
      />

      <svg
        viewBox="0 0 100 100"
        className="relative h-full w-full rounded-full overflow-hidden"
        role="img"
        aria-label={`Beauty artist receptionist (${meta.status})`}
      >
        <defs>
          <radialGradient id={`bg-${uid}`} cx="50%" cy="40%" r="65%">
            <stop
              offset="0%"
              stopColor={expression === 'empathetic' ? '#1E2A38' : '#332517'}
            />
            <stop
              offset="58%"
              stopColor={expression === 'empathetic' ? '#131820' : '#17120E'}
            />
            <stop offset="100%" stopColor="#090807" />
          </radialGradient>
          <linearGradient id={`gold-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={frameGradTop} />
            <stop offset="50%" stopColor={frameGradMid} />
            <stop offset="100%" stopColor={frameGradBot} />
          </linearGradient>
          <linearGradient id={`skin-${uid}`} x1="30%" y1="12%" x2="70%" y2="95%">
            <stop offset="0%" stopColor="#F5C9A3" />
            <stop offset="55%" stopColor="#E1A275" />
            <stop offset="100%" stopColor="#C18054" />
          </linearGradient>
          <linearGradient id={`hair-${uid}`} x1="25%" y1="0%" x2="75%" y2="100%">
            <stop offset="0%" stopColor="#2E201C" />
            <stop offset="55%" stopColor="#140E0C" />
            <stop offset="100%" stopColor="#080505" />
          </linearGradient>
          <linearGradient id={`drape-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#261E18" />
            <stop offset="100%" stopColor="#0C0A09" />
          </linearGradient>
          <clipPath id={`clip-${uid}`}>
            <circle cx="50" cy="50" r="46" />
          </clipPath>
        </defs>

        {/* Studio backdrop */}
        <circle cx="50" cy="50" r="49" fill={`url(#bg-${uid})`} />

        <g clipPath={`url(#clip-${uid})`}>
          {/* Soft backlight rim */}
          <circle
            cx="50"
            cy="46"
            r="36"
            fill={
              expression === 'empathetic'
                ? '#7FB3E6'
                : expression === 'happy'
                ? '#F4C430'
                : '#D4AF37'
            }
            opacity={
              expression === 'happy'
                ? 0.22
                : expression === 'empathetic'
                ? 0.16
                : expression === 'speaking'
                ? 0.16
                : 0.1
            }
          />

          {/* Shoulders & Black-and-Gold Studio Drape */}
          <path
            d="M 8 100 C 12 81, 29 76, 42 75 L 58 75 C 71 76, 88 81, 92 100 Z"
            fill={`url(#drape-${uid})`}
          />
          <path
            d="M 21 99 C 28 85, 42 80, 50 80 C 58 80, 72 85, 79 99"
            fill="none"
            stroke={`url(#gold-${uid})`}
            strokeWidth="1.8"
            opacity="0.78"
          />

          {/* Animated Head & Face (scaled generously for crystal-clear expressions) */}
          <motion.g
            style={{ originX: '50px', originY: '72px' }}
            animate={headAnimate}
            transition={headTransition}
          >
            {/* Neck */}
            <path d="M 42 66 L 42 79 Q 50 84 58 79 L 58 66 Z" fill="#C9895E" />
            <ellipse cx="50" cy="68.5" rx="8.2" ry="3.6" fill="#9A5D39" opacity="0.45" />

            {/* Delicate Gold Necklace & Pendant */}
            <path
              d="M 38.5 78 Q 50 85 61.5 78"
              fill="none"
              stroke="#E6C86E"
              strokeWidth="1.5"
            />
            <circle cx="50" cy="82.5" r="2.0" fill="#F8E7A8" />

            {/* Sleek Top Bun + Gold Gajra Pearl Accent */}
            <circle cx="50" cy="14" r="14" fill={`url(#hair-${uid})`} />
            <circle cx="62" cy="17.5" r="2.1" fill="#F8E7A8" />
            <circle cx="64.2" cy="21" r="1.6" fill="#D4AF37" />
            <circle cx="59.6" cy="14.6" r="1.5" fill="#E6C86E" />

            {/* Back Hair Framing */}
            <ellipse cx="50" cy="43" rx="28" ry="27" fill={`url(#hair-${uid})`} />

            {/* Gold Jhumka Earrings with Pearl Drop */}
            <motion.g
              animate={
                expression === 'speaking' || expression === 'happy'
                  ? { rotate: [-4, 4, -4] }
                  : { rotate: 0 }
              }
              transition={{ duration: 0.9, repeat: Infinity, ease: 'easeInOut' }}
              style={{ originX: '22.8px', originY: '50px' }}
            >
              <circle cx="22.8" cy="50.5" r="2.7" fill="#E6C86E" />
              <path d="M 19.8 53 Q 22.8 58.6 25.8 53 Z" fill="#D4AF37" />
              <circle cx="22.8" cy="58.6" r="1.5" fill="#FFF7DC" />
            </motion.g>
            <motion.g
              animate={
                expression === 'speaking' || expression === 'happy'
                  ? { rotate: [4, -4, 4] }
                  : { rotate: 0 }
              }
              transition={{ duration: 0.9, repeat: Infinity, ease: 'easeInOut' }}
              style={{ originX: '77.2px', originY: '50px' }}
            >
              <circle cx="77.2" cy="50.5" r="2.7" fill="#E6C86E" />
              <path d="M 74.2 53 Q 77.2 58.6 80.2 53 Z" fill="#D4AF37" />
              <circle cx="77.2" cy="58.6" r="1.5" fill="#FFF7DC" />
            </motion.g>

            {/* Ears */}
            <ellipse cx="24.2" cy="47.5" rx="3.1" ry="5.1" fill="#D4956A" />
            <ellipse cx="75.8" cy="47.5" rx="3.1" ry="5.1" fill="#D4956A" />

            {/* Sculpted Face Shape (generous fill for high readability) */}
            <path
              d="M 26 42 C 26 24.5, 36.5 19.5, 50 19.5 C 63.5 19.5, 74 24.5, 74 42 C 74 56.5, 64.5 70, 50 71.2 C 35.5 70, 26 56.5, 26 42 Z"
              fill={`url(#skin-${uid})`}
            />

            {/* Sleek Hair Framing Forehead */}
            <path
              d="M 23.2 42 C 21.5 23, 34 15.5, 50 15.5 C 66 15.5, 78.5 23, 76.8 42 C 73.8 32, 66.5 25.5, 52.2 22.8 C 50 23.4, 49.4 24, 48.2 23 C 34 26, 26.2 32.5, 23.2 42 Z"
              fill={`url(#hair-${uid})`}
            />
            <path
              d="M 33 21.8 Q 41 18 49.5 18.6"
              fill="none"
              stroke="#62483F"
              strokeWidth="1.2"
              strokeLinecap="round"
              opacity="0.55"
            />

            {/* Clear Maroon & Gold Bindi */}
            <circle cx="50" cy="31.2" r="2.0" fill="#9E2235" />
            <circle cx="50" cy="31.2" r="0.72" fill="#F8E7A8" opacity="0.92" />

            {/* High-Contrast Rosy Cheek Blush */}
            <ellipse
              cx="33.5"
              cy="52.4"
              rx="6.2"
              ry="3.4"
              fill={expression === 'empathetic' ? '#C47D88' : '#E06772'}
              opacity={
                expression === 'happy' ? 0.44 : expression === 'empathetic' ? 0.16 : 0.24
              }
            />
            <ellipse
              cx="66.5"
              cy="52.4"
              rx="6.2"
              ry="3.4"
              fill={expression === 'empathetic' ? '#C47D88' : '#E06772'}
              opacity={
                expression === 'happy' ? 0.44 : expression === 'empathetic' ? 0.16 : 0.24
              }
            />

            {/* Thick, Bold, Expressive Eyebrows */}
            <motion.path
              d={leftBrowPath}
              fill="none"
              stroke="#19100E"
              strokeWidth="2.8"
              strokeLinecap="round"
              animate={{ d: leftBrowPath }}
              transition={{ duration: 0.24 }}
            />
            <motion.path
              d={rightBrowPath}
              fill="none"
              stroke="#19100E"
              strokeWidth="2.8"
              strokeLinecap="round"
              animate={{ d: rightBrowPath }}
              transition={{ duration: 0.24 }}
            />

            {/* High-Contrast Eyes */}
            {expression === 'happy' ? (
              /* Big joyful curved smiling eyes */
              <g>
                <path
                  d="M 30.2 44.6 Q 36.8 36.6 43.4 44.6"
                  fill="none"
                  stroke="#160D0B"
                  strokeWidth="3.0"
                  strokeLinecap="round"
                />
                <path
                  d="M 56.6 44.6 Q 63.2 36.6 69.8 44.6"
                  fill="none"
                  stroke="#160D0B"
                  strokeWidth="3.0"
                  strokeLinecap="round"
                />
                <circle cx="29.4" cy="40.6" r="1.1" fill="#F8E7A8" />
                <circle cx="70.6" cy="40.6" r="1.1" fill="#F8E7A8" />
              </g>
            ) : (
              /* Large crisp almond eyes with pupils, catchlights & winged liner */
              <motion.g
                style={{ originX: '50px', originY: '43.6px' }}
                animate={{ scaleY: isBlinking ? 0.1 : 1 }}
                transition={{ duration: 0.08 }}
              >
                {/* Left Eye */}
                <ellipse
                  cx="36.8"
                  cy="43.8"
                  rx="6.2"
                  ry={expression === 'empathetic' ? 4.4 : 4.0}
                  fill="#FFFBF7"
                  stroke="#2C1B17"
                  strokeWidth="0.9"
                />
                <circle
                  cx={36.8 + pupilShiftX}
                  cy={43.8 + pupilShiftY}
                  r="2.9"
                  fill="#1F120E"
                />
                <circle
                  cx={35.8 + pupilShiftX}
                  cy={42.6 + pupilShiftY}
                  r="1.05"
                  fill="#FFFFFF"
                />
                {expression === 'empathetic' && (
                  <circle cx="38.1" cy="45.6" r="0.65" fill="#B8DDF8" opacity="0.9" />
                )}
                <path
                  d="M 29.4 42.6 Q 36.8 38.2 43.4 43.2"
                  fill="none"
                  stroke="#140C0A"
                  strokeWidth="2.35"
                  strokeLinecap="round"
                />

                {/* Right Eye */}
                <ellipse
                  cx="63.2"
                  cy="43.8"
                  rx="6.2"
                  ry={expression === 'empathetic' ? 4.4 : 4.0}
                  fill="#FFFBF7"
                  stroke="#2C1B17"
                  strokeWidth="0.9"
                />
                <circle
                  cx={63.2 + pupilShiftX}
                  cy={43.8 + pupilShiftY}
                  r="2.9"
                  fill="#1F120E"
                />
                <circle
                  cx={62.2 + pupilShiftX}
                  cy={42.6 + pupilShiftY}
                  r="1.05"
                  fill="#FFFFFF"
                />
                {expression === 'empathetic' && (
                  <circle cx="64.5" cy="45.6" r="0.65" fill="#B8DDF8" opacity="0.9" />
                )}
                <path
                  d="M 56.6 43.2 Q 63.2 38.2 70.6 42.6"
                  fill="none"
                  stroke="#140C0A"
                  strokeWidth="2.35"
                  strokeLinecap="round"
                />
              </motion.g>
            )}

            {/* Subtle Nose Contour */}
            <path
              d="M 50 45.2 Q 48 51.0 50 53.0 Q 51.8 53.5 52.8 52.2"
              fill="none"
              stroke="#B0724C"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
            <circle cx="50" cy="50.8" r="0.85" fill="#FDE4CE" opacity="0.65" />

            {/* Unmistakable Distinct Mouth Shapes Per Emotion */}
            {expression === 'happy' ? (
              /* Wide cheerful open smile with bright teeth */
              <g>
                <path
                  d="M 38.2 57.2 Q 50 69.8 61.8 57.2 Q 50 59.8 38.2 57.2 Z"
                  fill="#9E2B3E"
                />
                <path
                  d="M 40.6 58.2 Q 50 63.4 59.4 58.2 Q 50 59.5 40.6 58.2 Z"
                  fill="#FFF9F0"
                />
                <path
                  d="M 38 57.2 Q 50 60.0 62 57.2"
                  fill="none"
                  stroke="#7D1D2E"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                />
                <path
                  d="M 38.4 57.6 Q 50 70.0 61.6 57.6"
                  fill="none"
                  stroke="#B84355"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                />
              </g>
            ) : expression === 'speaking' ? (
              /* Lively animated talking mouth motion */
              <motion.g
                style={{ originX: '50px', originY: '60.4px' }}
                animate={{
                  scaleY: [0.42, 1.32, 0.65, 1.24, 0.42],
                  scaleX: [1.08, 0.88, 1.02, 0.9, 1.08],
                }}
                transition={{ duration: 0.48, repeat: Infinity, ease: 'easeInOut' }}
              >
                <ellipse cx="50" cy="60.4" rx="7.2" ry="4.4" fill="#8C2334" />
                <path d="M 44.5 58.2 Q 50 60.0 55.5 58.2" fill="#FFF8EE" />
                <ellipse
                  cx="50"
                  cy="60.4"
                  rx="7.3"
                  ry="4.5"
                  fill="none"
                  stroke="#B84759"
                  strokeWidth="1.7"
                />
              </motion.g>
            ) : expression === 'thinking' ? (
              /* Neutral pensive curved mouth */
              <path
                d="M 43.2 60.8 Q 50.2 58.6 57.2 60.0"
                fill="none"
                stroke="#9F3B4D"
                strokeWidth="2.8"
                strokeLinecap="round"
              />
            ) : expression === 'empathetic' ? (
              /* Clearly downturned sad / compassionate gentle mouth */
              <g>
                <path
                  d="M 40.2 63.4 Q 50 56.2 59.8 63.4"
                  fill="none"
                  stroke="#94394A"
                  strokeWidth="3.0"
                  strokeLinecap="round"
                />
                <path
                  d="M 45.2 63.8 Q 50 62.6 54.8 63.8"
                  fill="none"
                  stroke="#C97683"
                  strokeWidth="1.1"
                  strokeLinecap="round"
                  opacity="0.7"
                />
              </g>
            ) : expression === 'polite_decline' ? (
              /* Calm courteous straight-gentle smile */
              <g>
                <path
                  d="M 41.8 60.2 Q 50 62.4 58.2 60.2"
                  fill="none"
                  stroke="#9E3C4E"
                  strokeWidth="2.7"
                  strokeLinecap="round"
                />
                <path
                  d="M 44.6 59.2 Q 50 59.9 55.4 59.2"
                  fill="none"
                  stroke="#C96474"
                  strokeWidth="1.0"
                  strokeLinecap="round"
                  opacity="0.6"
                />
              </g>
            ) : (
              /* idle: warm relaxed smile */
              <g>
                <path
                  d="M 41.4 58.6 Q 50 65.8 58.6 58.6 Q 50 60.6 41.4 58.6 Z"
                  fill="#B44354"
                />
                <path
                  d="M 41.2 58.6 Q 50 65.6 58.8 58.6"
                  fill="none"
                  stroke="#872636"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                />
              </g>
            )}
          </motion.g>

          {/* Animated expression accents inside frame */}
          {expression === 'thinking' && (
            <motion.g
              animate={{ opacity: [0.4, 1, 0.4], y: [0, -1.8, 0] }}
              transition={{ duration: 0.95, repeat: Infinity, ease: 'easeInOut' }}
            >
              <circle cx="77" cy="24" r="2.6" fill="#F8E7A8" />
              <circle cx="83" cy="17.5" r="1.9" fill="#D4AF37" />
              <circle cx="73" cy="16" r="1.5" fill="#F4C430" />
            </motion.g>
          )}
          {expression === 'happy' && (
            <motion.g
              animate={{ opacity: [0.45, 1, 0.45], scale: [0.85, 1.18, 0.85] }}
              transition={{ duration: 1.3, repeat: Infinity, ease: 'easeInOut' }}
              style={{ originX: '50px', originY: '26px' }}
            >
              <path
                d="M 80 15 L 81.5 19.5 L 86 21 L 81.5 22.5 L 80 27 L 78.5 22.5 L 74 21 L 78.5 19.5 Z"
                fill="#FDE68A"
              />
              <path
                d="M 19 20 L 20.1 23.2 L 23.3 24.3 L 20.1 25.4 L 19 28.6 L 17.9 25.4 L 14.7 24.3 L 17.9 23.2 Z"
                fill="#F8E7A8"
              />
            </motion.g>
          )}
        </g>

        {/* Clean High-Contrast Gold / Mood Frame */}
        <circle
          cx="50"
          cy="50"
          r="46.4"
          fill="none"
          stroke={`url(#gold-${uid})`}
          strokeWidth="3.5"
        />
        <circle
          cx="50"
          cy="50"
          r="44.0"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="0.6"
          opacity="0.28"
        />
      </svg>

      {/* Small Mood Indicator Badge on Header Avatar */}
      <AnimatePresence mode="wait">
        {showBadge && meta.emoji && (
          <motion.span
            key={expression}
            initial={{ scale: 0.4, opacity: 0, y: 2 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.4, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 420, damping: 22 }}
            className={`absolute -right-1 -bottom-1 inline-flex h-5 w-5 items-center justify-center rounded-full border ${meta.borderColor} bg-[#141210] text-[11px] leading-none shadow-[0_4px_10px_rgba(0,0,0,0.75)]`}
          >
            {meta.emoji}
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
};

const DEFAULT_AI_WELCOME = 'Namaste! I am your AI Beauty Assistant. How can I help you today?';

const QUICK_REPLIES: Array<{ label: string; prompt: string }> = [
  { label: 'Bridal Makeup', prompt: 'Bridal makeup ke options aur details bataiye' },
  { label: 'Party Makeup', prompt: 'Party aur engagement makeup ke options bataiye' },
  { label: 'Hair Styling', prompt: 'Hair styling aur saree draping ke baare mein bataiye' },
  { label: 'Service Prices', prompt: 'Bridal, engagement, party makeup aur pre-bridal packages ke prices bataiye' },
  { label: 'Academy Courses', prompt: 'Makeup academy courses fees aur duration bataiye' },
  { label: 'Book Appointment', prompt: 'Mujhe appointment book karni hai, UPI advance details bataiye' },
  { label: 'Studio Location', prompt: 'Studio Barabanki mein kahan hai? Address aur directions bhejein' },
];

type DetectedLang = 'hi' | 'hinglish' | 'en';

function detectUserLanguage(text: string): DetectedLang {
  if (/[\u0900-\u097F]/.test(text)) return 'hi';
  if (
    /\b(kya|kitna|kitne|kaise|kaisa|kaisi|batao|bataiye|chahiye|hai|hain|nahi|nhi|hoga|hogi|shadi|shaadi|dulhan|dulha|bijli|ladka|ladko|mard|fees|kahan|kaha|kab|aur|mein|me|ke|ka|ki|mujhe|mera|meri|aap|karna|karni|karwao|karwana|tic|tikta|daag|pimple|pehle|advance|book\s*kar|rate|price\s*bata)\b/i.test(
      text
    )
  ) {
    return 'hinglish';
  }
  return 'en';
}

function formatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

function buildLocalStudioReply(
  query: string,
  content: WebsiteContentCMS,
  services: VerifiedServiceItem[],
  maps: GoogleMapsCMS,
  reviews: GoogleReviewsCMS
): { reply: string; suggestedAction: string } {
  const q = query.toLowerCase().trim();
  const lang = detectUserLanguage(query);
  const phone = content.phoneDisplay || '9580494058';
  const studioAddr =
    maps.studioAddress ||
    content.address ||
    'LB0738, Lakhpedabagh Rd, behind Akash Palace, Lakhpedabagh, Barabanki, UP 225001';

  // 1. Strict Men's Services Guard
  if (
    /\b(men|mens|men's|gents|gent|male|groom|dulha|boy|boys|beard|shave|shaving|mustache|dadhi|mard|ladka|ladko|papa|husband|bhai)\b/i.test(
      q
    ) ||
    /(दूल्हा|पुरुष|लड़के|दाढ़ी|मर्द|जेंट्स|बियर्ड)/.test(query)
  ) {
    const reply =
      lang === 'hi'
        ? `हम केवल लेडीज़ मेकअप, हेयरस्टाइलिंग, साड़ी ड्रेपिंग और ब्यूटी एकेडमी सेवाएँ प्रदान करते हैं। मेन्स ग्रूमिंग सेवाएँ यहाँ उपलब्ध नहीं हैं।\nअगर आपको ब्राइडल/पार्टी मेकअप या एकेडमी कोर्स की जानकारी चाहिए तो ज़रूर बताइए!`
        : lang === 'hinglish'
        ? `Hum sirf ladies makeup, hairstyling, saree draping aur beauty academy services provide karte hain. Men's grooming services yahan available nahi hain.\nAgar aapko bridal/party makeup ya academy courses ke baare mein jaanna ho to zaroor bataiye!`
        : `We only provide ladies' makeup, hairstyling, saree draping, and beauty academy services. Men's grooming services are not available here.\nIf you'd like details on bridal/party makeup or academy courses, I'd be happy to help!`;
    return { reply, suggestedAction: 'none' };
  }

  // 2. Empathetic Off-Topic Handlers (show brief empathy -> state what we do -> guide to right place)
  if (/\b(bijli|electricity|light bill|power bill|meter|uppcl)\b/i.test(q) || /(बिजली|मीटर)/.test(query)) {
    const reply =
      lang === 'hi'
        ? `बिजली बिल की परेशानी समझ सकती हूँ, लेकिन हम Deepika Sharma Makeup Studio & Academy में ब्राइडल/पार्टी मेकअप और एकेडमी कोर्स देते हैं। बिजली बिल के लिए कृपया नज़दीकी बिजली ऑफिस या आधिकारिक बिजली पोर्टल (UPPCL) से संपर्क करें।`
        : lang === 'hinglish'
        ? `Bijli bill ki pareshani samajh sakti hoon, lekin hum Deepika Sharma Makeup Studio & Academy mein bridal/party makeup aur academy courses dete hain. Bijli bill ke liye aap bijli office ya official portal (UPPCL) se sampark karein.`
        : `I completely understand how stressful electricity bill issues can be, though at Deepika Sharma Makeup Studio & Academy we specialize in bridal/party makeup and academy courses. For electricity bills, please reach out to your local electricity office or official portal (UPPCL).`;
    return { reply, suggestedAction: 'none' };
  }

  if (
    /\b(recharge|mobile bill|wifi|broadband|dth|sim|jio|airtel|vodafone|vi\s*recharge|network)\b/i.test(q) ||
    /(रिचार्ज|मोबाइल बिल|वाईफाई|सिम)/.test(query)
  ) {
    const reply =
      lang === 'hi'
        ? `रिचार्ज या नेटवर्क की दिक्कत वाकई परेशान करती है, लेकिन हम Deepika Sharma Makeup Studio & Academy में ब्राइडल/पार्टी मेकअप और एकेडमी कोर्स प्रदान करते हैं। इसके लिए कृपया अपने टेलीकॉम ऐप (Jio/Airtel/Vi) या कस्टमर केयर से संपर्क करें।`
        : lang === 'hinglish'
        ? `Recharge ya network ki dikkat waqai pareshan karti hai, lekin hum Deepika Sharma Makeup Studio & Academy mein bridal/party makeup aur academy courses dete hain. Iske liye aap apne telecom app (Jio/Airtel/Vi) ya customer care se sampark karein.`
        : `I understand how frustrating recharge or network issues can be, though we focus on bridal/party makeup and beauty academy courses at Deepika Sharma Makeup Studio & Academy. Please check your telecom provider's official app or customer care for help.`;
    return { reply, suggestedAction: 'none' };
  }

  if (
    /\b(gas|cylinder|water bill|pani|ration|pension|aadhar|pan card|complaint|shikayat|refund|bank|atm|upi fail|order|courier|delivery|police)\b/i.test(
      q
    ) ||
    /(शिकायत|गैस|सिलेंडर|पानी|बैंक|ऑर्डर|डिलीवरी|आधार|पैन)/.test(query)
  ) {
    const reply =
      lang === 'hi'
        ? `आपकी परेशानी मैं समझ सकती हूँ, लेकिन हम Deepika Sharma Makeup Studio & Academy में केवल ब्राइडल/पार्टी मेकअप, हेयरस्टाइलिंग, साड़ी ड्रेपिंग और एकेडमी कोर्स की सेवाएँ देते हैं। इस शिकायत या समस्या के लिए कृपया संबंधित विभाग के ऑफिस या आधिकारिक हेल्पलाइन/पोर्टल से संपर्क करें।`
        : lang === 'hinglish'
        ? `Aapki pareshani main samajh sakti hoon, lekin hum Deepika Sharma Makeup Studio & Academy mein sirf bridal/party makeup, hairstyling, saree draping aur academy courses dete hain. Is complaint ya issue ke liye aap related department ke office, customer support ya official portal se sampark karein.`
        : `I truly understand how inconvenient that is, though Deepika Sharma Makeup Studio & Academy only offers bridal/party makeup, hairstyling, saree draping, and beauty academy courses. For this complaint or service issue, please reach out to the concerned department or official support portal.`;
    return { reply, suggestedAction: 'none' };
  }

  if (/\b(weather|mausam|barish|rain|garmi|thandi|temperature|forecast)\b/i.test(q) || /(मौसम|बारिश|गर्मी|ठंड)/.test(query)) {
    const reply =
      lang === 'hi'
        ? `मौसम के हिसाब से प्लानिंग करना ज़रूरी होता है! वैसे हम Deepika Sharma Makeup Studio & Academy में ब्राइडल/पार्टी मेकअप और एकेडमी कोर्स देते हैं — सटीक मौसम अपडेट के लिए कृपया Google Weather या मौसम ऐप देखें।`
        : lang === 'hinglish'
        ? `Mausam ke hisaab se plan karna zaroori hota hai! Waise hum Deepika Sharma Makeup Studio & Academy mein bridal/party makeup aur academy courses dete hain — live mausam updates ke liye aap Weather app ya Google par check karein.`
        : `It's always smart to check the weather before making plans! Since we focus on bridal/party makeup and beauty academy courses here, please check your weather app or Google for live forecasts.`;
    return { reply, suggestedAction: 'none' };
  }

  if (
    /\b(train|flight|irctc|ticket|bus|metro|cab|uber|ola|hotel|movie|film|song|gaana|cricket|ipl|score|match|news|joke|chutkula|math|calculate|solve|coding|code|python|javascript|homework|exam|politics|election|modi|rahul|president|prime minister|capital of|recipe|khana kaise|stock|crypto|bitcoin|trivia)\b/i.test(
      q
    ) ||
    /(क्रिकेट|खबर|फिल्म|गाना|चुटकुला|राजनीति|ट्रेन|फ्लाइट|टिकट|रेसिपी)/.test(query)
  ) {
    const reply =
      lang === 'hi'
        ? `मैं आपकी बात समझ रही हूँ! लेकिन मैं Deepika Sharma Makeup Studio & Academy की रिसेप्शनिस्ट हूँ और यहाँ ब्राइडल/पार्टी मेकअप, साड़ी ड्रेपिंग, हेयरस्टाइलिंग और एकेडमी कोर्स में मदद करती हूँ। इस विषय के लिए आप संबंधित ऐप या आधिकारिक वेबसाइट पर जा सकती हैं।`
        : lang === 'hinglish'
        ? `Main aapki baat samajh rahi hoon! Lekin hum Deepika Sharma Makeup Studio & Academy mein bridal/party makeup, saree draping, hairstyling aur academy courses ki services dete hain. Is topic ke liye aap related official app ya website check kar sakti hain — aur agar kabhi makeup ya course chahiye ho to batayein!`
        : `I hear you! I'm here specifically to help with Deepika Sharma Makeup Studio & Academy's bridal/party makeup, hairstyling, saree draping, and academy courses. For that topic, the relevant official app or website will be the best place to check—and let me know anytime you need beauty or course details!`;
    return { reply, suggestedAction: 'none' };
  }

  // 3. Academy Courses (4-week Basic ₹15,000, 8-week Advanced ₹32,000, 12-week Pro ₹50,000)
  if (
    /\b(academy|course|courses|class|classes|sikhe|sikhna|seekh|learn|training|diploma|beautician|fee|fees|duration|certificate|week|weeks)\b/i.test(
      q
    ) ||
    /(एकेडमी|कोर्स|सीखना|फीस|सर्टिफिकेट|ब्यूटीशियन)/.test(query)
  ) {
    const reply =
      lang === 'hi'
        ? `बहुत अच्छा लगा कि आप मेकअप सीखना चाहती हैं! हमारी Lakhpedabagh, Barabanki एकेडमी में 3 कोर्स हैं:\n• 4-Week Basic Course — ₹15,000\n• 8-Week Advanced Bridal Course — ₹32,000\n• 12-Week Pro Master Course — ₹50,000\nहर कोर्स में प्रैक्टिकल ट्रेनिंग और QR-Verified Certificate मिलता है। सीट बुक करने के लिए नीचे Book Now फॉर्म भरें या WhatsApp करें (+91 ${phone})।`
        : lang === 'hinglish'
        ? `Bahut accha laga ki aap makeup seekhna chahti hain! Humari Lakhpedabagh, Barabanki Academy mein 3 career-focused courses hain:\n• 4-Week Basic Course — ₹15,000\n• 8-Week Advanced Bridal Course — ₹32,000\n• 12-Week Pro Master Course — ₹50,000\nSabhi courses mein live practical training aur QR-verified certificate milta hai. Admission ke liye neeche Book Appointment form bhar dein ya WhatsApp karein (+91 ${phone}).`
        : `We'd love to help you start your beauty career! Our Lakhpedabagh, Barabanki Academy offers:\n• 4-Week Basic Course — ₹15,000\n• 8-Week Advanced Bridal Course — ₹32,000\n• 12-Week Pro Master Course — ₹50,000\nAll courses include hands-on practice and a QR-verified certificate. You can tap Book Now below or WhatsApp us on +91 ${phone}!`;
    return { reply, suggestedAction: 'open_booking' };
  }

  // 4. Location / Address / Map / Timings
  if (
    /\b(address|location|where|kahan|kaha|direction|map|reach|timing|timings|open|close|hours|time|lakhpedabagh|barabanki|akash palace)\b/i.test(
      q
    ) ||
    /(पता|कहाँ|लोकेशन|समय|कब खुलता)/.test(query)
  ) {
    const reply =
      lang === 'hi'
        ? `आपका हमेशा स्वागत है! हमारा स्टूडियो यहाँ है:\n${studioAddr}\nसमय: रोज़ सुबह 10:00 बजे से रात 8:00 बजे तक (अपॉइंटमेंट द्वारा)।\nकॉल / WhatsApp: +91 ${phone}`
        : lang === 'hinglish'
        ? `Aapka humesha swagat hai! Humara studio address hai:\n${studioAddr}\nTiming: ${content.openingHours || 'Open Daily · 10:00 AM – 8:00 PM (By Appointment)'}.\nNeeche directions link par click karein ya aane se pehle WhatsApp (+91 ${phone}) par message kar dein.`
        : `You're always welcome to visit us! Our studio is located at:\n${studioAddr}\nHours: ${content.openingHours || 'Open Daily · 10:00 AM – 8:00 PM (By Appointment)'}.\nUse the directions link below or message us on WhatsApp (+91 ${phone}) before visiting!`;
    return { reply, suggestedAction: 'share_map' };
  }

  // 5. UPI QR Advance Booking / Payment / Appointment Booking
  if (
    /\b(upi|qr|advance|payment|pay|book|booking|appointment|slot|slots|reserve|date|lock|confirm)\b/i.test(
      q
    ) ||
    /(बुक|बुकिंग|अपॉइंटमेंट|पेमेंट|एडवांस|स्लॉट)/.test(query)
  ) {
    const reply =
      lang === 'hi'
        ? `बिलकुल! आपकी तारीख लॉक करने के लिए मैंने नीचे Book Now फॉर्म खोल दिया है। स्लॉट कन्फर्म करने के लिए UPI QR के ज़रिए एडवांस बुकिंग सुविधा उपलब्ध है — फॉर्म सबमिट करते ही हमारी टीम WhatsApp (+91 ${phone}) पर UPI QR और बुकिंग कन्फर्मेशन भेज देगी।`
        : lang === 'hinglish'
        ? `Bilkul! Aapki date lock karne ke liye maine neeche Booking Form open kar diya hai. Slot confirm karne ke liye UPI QR advance booking available hai — form submit karte hi humari team WhatsApp (+91 ${phone}) par UPI QR details aur final confirmation share kar degi!`
        : `I'd love to lock your date! I've opened the Booking Form below. Advance confirmation via UPI QR is available—once you submit your details, our team will share the UPI QR and confirm your slot on WhatsApp (+91 ${phone}).`;
    return { reply, suggestedAction: 'open_booking' };
  }

  // 6. Hairstyling & Saree / Dupatta Draping
  if (
    /\b(hair|hairstyle|hairstyling|bun|curl|curls|braid|floral|gajra|saree|sari|draping|dupatta|pleat|lehenga)\b/i.test(
      q
    ) ||
    /(हेयर|बाल|साड़ी|ड्रेपिंग|दुपट्टा|जूड़ा)/.test(query)
  ) {
    const reply =
      lang === 'hi'
        ? `जी बिलकुल! हम ब्राइडल और पार्टी के लिए फ्लोरल बन, ओपन कर्ल्स, ब्रेड्स, हेयर एसेसरी सेटिंग और परफेक्ट साड़ी/दुपट्टा ड्रेपिंग प्रदान करते हैं। आपकी ड्रेस और पसंद के अनुसार हर लुक तैयार होता है। बुक करने के लिए WhatsApp करें: +91 ${phone}`
        : lang === 'hinglish'
        ? `Ji bilkul! Hum bridal aur party functions ke liye custom Hairstyling (floral bun, open curls, braids, accessory setting) aur neat Saree/Dupatta Draping provide karte hain. Aapki outfit aur face shape ke according style set kiya jata hai. Book karne ke liye neeche Book Appointment press karein ya WhatsApp karein (+91 ${phone}).`
        : `Yes, of course! We provide custom Hairstyling (floral bridal buns, soft open curls, braids, accessory setting) and precision Saree & Dupatta Draping tailored to your outfit and face shape. Book below or message us on WhatsApp (+91 ${phone})!`;
    return { reply, suggestedAction: 'open_booking' };
  }

  // 7. Google Reviews / Ratings
  if (/\b(review|reviews|rating|ratings|feedback|star|stars)\b/i.test(q)) {
    const ratingInfo = reviews.overallRatingText
      ? ` (${reviews.overallRatingText}${reviews.totalReviewsText ? `, ${reviews.totalReviewsText}` : ''})`
      : '';
    const reply =
      lang === 'hi'
        ? `हमारे क्लाइंट्स और दुल्हनों के असली अनुभव और Google Reviews${ratingInfo} आप नीचे दिए गए लिंक पर पढ़ सकती हैं।`
        : lang === 'hinglish'
        ? `Humari real brides aur clients ke genuine Google Reviews${ratingInfo} aap neeche diye gaye link par dekh sakti hain!`
        : `You can read genuine Google Reviews from our brides and clients${ratingInfo} using the link below!`;
    return { reply, suggestedAction: 'share_reviews' };
  }

  // 8. Skin Concerns (acne / pimples / sensitive / oily / dry)
  if (/\b(pimple|pimples|acne|sensitive|oily|dry|dark spot|marks|skin|daag|muhase)\b/i.test(q)) {
    const reply =
      lang === 'hi'
        ? `बिलकुल चिंता मत कीजिए! Deepika जी हर स्किन टाइप (oily, dry, acne-prone या sensitive) को समझकर साफ हाइजीनिक ब्रश और स्किन-सेफ ब्रांडेड प्रोडक्ट्स से स्मूद व नैचुरल बेस बनाती हैं। व्यक्तिगत सलाह के लिए WhatsApp (+91 ${phone}) पर बात कर सकती हैं।`
        : lang === 'hinglish'
        ? `Bilkul tension mat lijiye! Deepika ji aapki skin type (oily/dry/acne-prone/sensitive) ke hisaab se gentle skin prep, clean hygienic brushes aur breathable branded products use karti hain taki makeup natural aur flawless lage. Personal consultation ke liye WhatsApp karein (+91 ${phone}).`
        : `Please don't worry at all! Every look begins with gentle prep tailored to oily, dry, sensitive, or acne-prone skin using hygienic brushes and breathable branded products for a smooth, natural finish. Feel free to consult us on WhatsApp (+91 ${phone}).`;
    return { reply, suggestedAction: 'none' };
  }

  // 9. Bridal, HD, Airbrush, Engagement, Party & Prices
  if (
    /\b(bridal|bride|hd|airbrush|engagement|ring|reception|party|haldi|mehndi|mehendi|sangeet|price|prices|cost|rate|rates|charge|charges|package|packages|pre-bridal|prebridal|makeup)\b/i.test(
      q
    ) ||
    /(ब्राइडल|दुल्हन|पार्टी|एंगेजमेंट|हल्दी|मेहंदी|रिसेप्शन|मेकअप|रेट|प्राइस|पैकेज|खर्च)/.test(query)
  ) {
    const serviceLines = services
      .filter((s) => s.enabled !== false)
      .slice(0, 6)
      .map((s) => {
        if (s.tiers && s.tiers.length > 0) {
          return `• ${s.title}: ${s.tiers.map((t) => `${t.name} (${t.priceLabel})`).join(', ')}`;
        }
        return `• ${s.title}${s.priceLabel ? ` (${s.priceLabel})` : ''}`;
      })
      .join('\n');

    const reply =
      lang === 'hi'
        ? `यहाँ हमारे प्रमुख मेकअप और प्री-ब्राइडल पैकेज हैं (HD & Airbrush Bridal, Engagement, Reception, Party, Haldi/Mehndi):\n${serviceLines}\nआपकी स्किन टोन और आउटफिट के हिसाब से हर लुक कस्टमाइज़ किया जाता है। डेट लॉक करने के लिए नीचे Book Now करें या WhatsApp (+91 ${phone}) पर बात करें!`
        : lang === 'hinglish'
        ? `Humare studio mein Bridal (HD & Airbrush), Engagement, Reception, Party, Haldi/Mehndi aur Pre-Bridal packages milte hain:\n${serviceLines}\nHar look aapki skin tone, outfit aur function timing ke according customize hota hai. Apni event date bataiye ya neeche Book Now / WhatsApp (+91 ${phone}) karein!`
        : `Here are our signature makeup & pre-bridal packages (HD & Airbrush Bridal, Engagement, Reception, Party, Haldi/Mehndi):\n${serviceLines}\nEvery look is customized for your skin tone, outfit, and lighting. Share your event date, tap Book Now below, or WhatsApp us on +91 ${phone}!`;
    return { reply, suggestedAction: 'open_booking' };
  }

  // 10. Contact / Phone / WhatsApp
  if (/\b(phone|number|call|contact|whatsapp|instagram|insta)\b/i.test(q)) {
    const reply =
      lang === 'hi'
        ? `आप हमसे सीधे कॉल या WhatsApp पर +91 ${phone} पर जुड़ सकती हैं। पता: ${studioAddr}`
        : lang === 'hinglish'
        ? `Aap humse seedhe Call ya WhatsApp par +91 ${phone} par baat kar sakti hain! Instagram: ${content.instagramHandle}.`
        : `You can reach us anytime on Call or WhatsApp at +91 ${phone}. Instagram: ${content.instagramHandle}.`;
    return { reply, suggestedAction: 'none' };
  }

  // 11. Warm General / Casual Greeting Fallback
  const reply =
    lang === 'hi'
      ? `नमस्ते! Deepika Sharma Makeup Studio & Academy (लखपेड़ाबाग, बाराबंकी) में आपका दिल से स्वागत है। मैं आपकी ब्राइडल मेकअप (HD & Airbrush), एंगेजमेंट/पार्टी लुक, साड़ी ड्रेपिंग, हेयरस्टाइलिंग, एकेडमी कोर्स (₹15,000 / ₹32,000 / ₹50,000) या UPI QR एडवांस बुकिंग में मदद कर सकती हूँ — बताइए कैसे मदद करूँ?`
      : lang === 'hinglish'
      ? `Namaste! Main Deepika Sharma Makeup Studio & Academy (Lakhpedabagh, Barabanki) ki receptionist hoon. Main aapki Bridal Makeup (HD & Airbrush), Engagement/Party look, Hairstyling, Saree Draping, Academy Courses (₹15,000 / ₹32,000 / ₹50,000) ya UPI QR advance booking mein madad kar sakti hoon. Bataiye, aaj kya dekhna chahti hain?`
      : `Hello! Warm welcome to Deepika Sharma Makeup Studio & Academy (Lakhpedabagh, Barabanki). I can help you with Bridal Makeup (HD & Airbrush), Engagement/Party glam, Hairstyling, Saree Draping, Academy Courses (₹15,000 / ₹32,000 / ₹50,000), studio location, or UPI QR advance booking. How can I assist you today?`;
  return { reply, suggestedAction: 'none' };
}

async function tryDirectGeminiClientReply(
  history: UiMessage[],
  content: WebsiteContentCMS,
  services: VerifiedServiceItem[],
  maps: GoogleMapsCMS
): Promise<{ reply: string; suggestedAction: string } | null> {
  const apiKey = (import.meta.env.VITE_GEMINI_API_KEY || '').trim();
  if (!apiKey) return null;

  try {
    const enabledList = services
      .filter((s) => s.enabled !== false)
      .map((s) => {
        const tierStr =
          s.tiers && s.tiers.length > 0
            ? s.tiers.map((t) => `${t.name}: ${t.priceLabel}`).join('; ')
            : s.priceLabel || 'Custom studio quote';
        return `- ${s.title} (${tierStr})`;
      })
      .join('\n');

    const systemPrompt = `You are a smart, warm, empathetic human receptionist for Deepika Sharma Makeup Studio & Academy in Lakhpedabagh, Barabanki, UP (Phone/WhatsApp: +91 ${content.phoneDisplay || '9580494058'}, Address: ${maps.studioAddress || content.address}).

CONVERSATION RULES:
1. Match the user's exact language and script naturally (Hinglish, Hindi Devanagari, or English). Sound genuinely warm and human—concise (2-4 natural sentences), never robotic.
2. OFF-TOPIC QUERIES (bijli bill, recharge, complaints, weather, bank, courier, trivia, random chat):
   - First show brief genuine empathy for what they mentioned.
   - Then politely state what Deepika Sharma Makeup Studio & Academy does (bridal/party makeup & academy courses).
   - Finally guide them to the right place (e.g., bijli office/official portal for electricity bill, telecom app/customer care for recharge, weather app for weather, related department for complaints).
   - Tone example: "Bijli bill ki pareshani samajh sakti hoon, lekin hum Deepika Sharma Makeup Studio & Academy mein bridal/party makeup aur academy courses dete hain. Bijli bill ke liye aap bijli office ya official portal se sampark karein."
3. MEN'S SERVICES QUERIES (men's salon, groom, dulha, beard, shave, haircut for men):
   - Politely decline warmly: "Hum sirf ladies makeup, hairstyling, saree draping aur beauty academy services provide karte hain. Men's grooming services yahan available nahi hain." (Match language.)
4. STUDIO & ACADEMY KNOWLEDGE:
   - Services: Bridal (HD & Airbrush), Engagement, Party Makeup, Haldi/Mehndi, Saree Draping, Hairstyling.
${enabledList}
   - Academy Courses: 4-week Basic (₹15,000), 8-week Advanced Bridal (₹32,000), 12-week Pro Master (₹50,000) with practical training & QR-verified certificates.
   - Location: Lakhpedabagh, Barabanki (LB0738, Lakhpedabagh Rd, behind Akash Palace, UP 225001). Open daily 10 AM – 8 PM by appointment.
   - Booking: Inline Book Now form, UPI QR advance booking available, confirm via WhatsApp +91 ${content.phoneDisplay || '9580494058'}.
5. Never invent unverified prices or medical claims.`;

    const contents = history.slice(-10).map((m) => ({
      role: m.role === 'user' ? 'user' : 'model',
      parts: [{ text: m.text.slice(0, 1200) }],
    }));

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents,
        }),
      }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    if (!text) return null;

    const latestUser = history[history.length - 1]?.text || '';
    const action = /(address|location|map|direction|kahan|kaha)/i.test(latestUser)
      ? 'share_map'
      : /(review|rating)/i.test(latestUser)
      ? 'share_reviews'
      : /(book|appointment|slot|upi|advance|course|academy)/i.test(latestUser)
      ? 'open_booking'
      : 'none';

    return { reply: text, suggestedAction: action };
  } catch {
    return null;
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
  const [expression, setExpression] = useState<AvatarExpression>('idle');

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
  const exprTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (exprTimerRef.current) clearTimeout(exprTimerRef.current);
    };
  }, []);

  const triggerSpeakThenMood = (
    targetMood: Exclude<AvatarExpression, 'thinking' | 'speaking'>
  ) => {
    if (exprTimerRef.current) clearTimeout(exprTimerRef.current);
    setExpression('speaking');
    exprTimerRef.current = setTimeout(() => {
      setExpression(targetMood);
    }, 1500);
  };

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

  const isAiConfigured = true;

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
    if (exprTimerRef.current) clearTimeout(exprTimerRef.current);
    setExpression('thinking');
    if (isMinimized) setIsMinimized(false);

    if (/(book|appointment|reserve|slot|date lock|upi|advance)/i.test(clean)) {
      setShowBookingForm(true);
    }

    try {
      const geminiResult = await tryDirectGeminiClientReply(
        nextHistory,
        content,
        services,
        maps
      );
      const result =
        geminiResult || buildLocalStudioReply(clean, content, services, maps, reviews);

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
      triggerSpeakThenMood(
        inferExpressionFromReply(clean, result.reply, result.suggestedAction)
      );
    } catch {
      const fallback = buildLocalStudioReply(clean, content, services, maps, reviews);
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: fallback.reply,
          timestamp: new Date().toISOString(),
          action: fallback.suggestedAction,
        },
      ]);
      triggerSpeakThenMood(
        inferExpressionFromReply(clean, fallback.reply, fallback.suggestedAction)
      );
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
      triggerSpeakThenMood('happy');
    } catch (err) {
      setBkError(err instanceof Error ? err.message : 'Appointment request could not be saved.');
    } finally {
      setBkSaving(false);
    }
  };

  const handleClear = () => {
    if (exprTimerRef.current) clearTimeout(exprTimerRef.current);
    setExpression('idle');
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
        <motion.button
          type="button"
          onClick={handleOpenToggle}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.96 }}
          aria-label={isMinimized ? 'Open AI Assistant' : 'AI Assistant'}
          title="AI Assistant"
          className="fixed right-4 bottom-20 sm:right-6 sm:bottom-6 z-40 inline-flex h-14 w-14 sm:h-14 sm:w-auto items-center justify-center sm:justify-start gap-2.5 rounded-full border border-[#E6C86E]/80 bg-[#141210]/95 p-0.5 sm:pl-1.5 sm:pr-4 text-[#E6C86E] shadow-[0_12px_32px_rgba(0,0,0,0.7)] ring-2 ring-[#D4AF37]/30 backdrop-blur-sm transition-shadow hover:border-[#E6C86E] hover:shadow-[0_16px_40px_rgba(212,175,55,0.45)] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#D4AF37] cursor-pointer"
        >
          <ReceptionistAvatar
            size="lg"
            expression={expression}
            active={isMinimized}
          />
          <span className="hidden sm:inline text-xs font-semibold tracking-wider uppercase whitespace-nowrap">
            AI Assistant
          </span>
        </motion.button>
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
            <div className="flex items-center justify-between gap-3 border-b border-[#D4AF37]/25 bg-[#141210] px-4 py-3 text-[#FAF7F2] shrink-0">
              <div className="flex items-center gap-3.5 min-w-0">
                <ReceptionistAvatar
                  size="header"
                  expression={expression}
                  showBadge
                  active={
                    loading ||
                    expression === 'speaking' ||
                    expression === 'happy' ||
                    expression === 'empathetic'
                  }
                />
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37] truncate">
                    AI Receptionist
                  </p>
                  <p className="font-display text-base sm:text-lg font-semibold leading-tight text-[#E6C86E] truncate">
                    {windowTitle}
                  </p>
                  <p
                    className={`mt-0.5 flex items-center gap-1.5 text-[11px] font-medium truncate ${EXPRESSION_META[expression].textClass}`}
                  >
                    <span
                      aria-hidden="true"
                      className={`inline-block h-1.5 w-1.5 rounded-full shrink-0 ${
                        isAiConfigured
                          ? EXPRESSION_META[expression].dotClass
                          : 'bg-amber-400'
                      }`}
                    />
                    <span className="truncate">
                      {isAiConfigured
                        ? EXPRESSION_META[expression].status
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
                <div className="flex items-end justify-start gap-2">
                  <ReceptionistAvatar size="sm" expression="thinking" active />
                  <div className="inline-flex items-center gap-1.5 rounded-2xl rounded-bl-sm border border-[#D4AF37]/25 bg-[#161513] px-3.5 py-2.5 text-xs text-[#E6C86E]/90">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#D4AF37] animate-bounce [animation-delay:0ms]" />
                    <span className="h-1.5 w-1.5 rounded-full bg-[#E6C86E] animate-bounce [animation-delay:150ms]" />
                    <span className="h-1.5 w-1.5 rounded-full bg-[#F4C430] animate-bounce [animation-delay:300ms]" />
                    <span className="ml-1 text-[11px] text-[#FAF7F2]/65">Thinking</span>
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
