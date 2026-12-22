import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  AdminNotification,
  AdminProfileInfo,
  ChatConversationLog,
  ChatConversationMessage,
  ServerErrorLog,
  StudioBookingRecord,
  StudioCMSData,
} from '../src/types/studio';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '../data');
export const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
const STATE_FILE = path.join(DATA_DIR, 'studio_state.json');

export interface ServerSecrets {
  geminiApiKey?: string;
  googleMapsApiKey?: string;
  whatsappWebhookUrl?: string;
  notificationEmail?: string;
}

export interface PersistedStudioState {
  draft: StudioCMSData;
  published: StudioCMSData;
  appointments: StudioBookingRecord[];
  notifications: AdminNotification[];
  conversations: ChatConversationLog[];
  errorLogs: ServerErrorLog[];
  secrets: ServerSecrets;
  adminProfile?: AdminProfileInfo;
  auth: {
    ownerPasscodeHash?: { salt: string; hash: string };
    managerPasscodeHash?: { salt: string; hash: string };
    sessionVersion?: number;
    managerSessionVersion?: number;
    updatedAt?: string;
  };
}

export function createDefaultAdminProfile(): AdminProfileInfo {
  return {
    displayName: 'Deepika Sharma',
    roleTitle: 'Founder & Lead Makeup Artist',
    email: 'deepikamakeupstudibbk@gmail.com',
    phone: '9580494058',
    bio: 'Lead Bridal Makeup Artist & Academy Director at Deepika Sharma Makeup Studio & Academy, Lakhpedabagh, Barabanki.',
    studioBranch: 'Lakhpedabagh, Barabanki (Main Studio)',
  };
}

function createInitialCMSData(): StudioCMSData {
  const now = new Date().toISOString();
  const studioAddress =
    'LB0738, Lakhpedabagh Rd, behind akash palace, Lakhpedabagh, Barabanki, Barel, Uttar Pradesh 225001';
  const encodedAddress = encodeURIComponent(
    'Deepika Sharma Makeup Studio & Academy, LB0738, Lakhpedabagh Rd, behind akash palace, Lakhpedabagh, Barabanki, Uttar Pradesh 225001'
  );

  return {
    version: 1,
    updatedAt: now,
    publishedAt: now,
    content: {
      businessName: 'Deepika Sharma Makeup Studio & Academy',
      heroHeadline: 'Enhancing Your Natural Beauty, Creating Timeless Bridal Elegance.',
      heroSubheading:
        'Professional Bridal Makeup, HD & Airbrush Makeup, Party Glam and Premium Styling in Barabanki.',
      heroImage: '/src/assets/original/home_02_736da775d977.png',
      offerBannerText: '',
      offerBannerActive: false,
      aboutHeading: 'Deepika Sharma Makeup Studio & Academy',
      aboutParagraph1:
        'Located in Lakhpedabagh, Barabanki, Deepika Sharma Makeup Studio & Academy is led by Deepika Sharma—a Lakmé-certified professional makeup artist & cosmetologist with 10+ years of hands-on experience in bridal makeup, skin science, and beauty education.',
      aboutParagraph2:
        'Every look is thoughtfully customized for your skin tone, facial features, bridal attire, and wedding lighting—delivering luminous, skin-harmonized HD & Airbrush bridal artistry, refined engagement and party glam, precision saree draping, floral hairstyling, and career-focused training.',
      aboutImage: '/src/assets/original/gallery_06_0a31c30b188f.jpg',
      address: studioAddress,
      phoneDisplay: '9580494058',
      whatsappNumber: '919580494058',
      openingHours: 'Open Daily · 10:00 AM – 8:00 PM (By Appointment)',
      instagramHandle: '@DeepikaMakeupStudiobbk',
      instagramUrl: 'https://www.instagram.com/DeepikaMakeupStudiobbk/',
      facebookUrl: '',
      youtubeUrl: '',
      bookingNoteBilingual:
        "अपनी makeup appointment book करने के लिए 'Book on WhatsApp' बटन पर क्लिक करें। Online booking के लिए नीचे दिया गया form भर सकते हैं। Confirmation WhatsApp / Call से किया जाएगा।",
    },
    galleryCategories: [
      'Bridal Makeup',
      'Party Makeup',
      'Engagement Makeup',
      'Before & After',
      'HD Bridal Looks',
      'Reception Looks',
    ],
    gallery: [
      {
        id: 'gal-04',
        src: '/src/assets/original/gallery_04_b98095cddb8d.jpg',
        title: 'Royal Peacock Red Bridal Lehenga',
        caption: 'Complete HD bridal makeup, kundan setting & dupatta draping.',
        category: 'Bridal Makeup',
        secondaryCategories: ['HD Bridal Looks', 'Before & After'],
        alt: 'Royal red peacock bridal lehenga makeup look by Deepika Sharma',
        framing: 'top',
        sortOrder: 1,
      },
      {
        id: 'gal-new-lavender-bride',
        src: '/assets/aistudio/IMG_20260814_233418_360_1eb4b8eb.jpg',
        title: 'Lavender & Crimson Bridal — DS Studio',
        caption: 'Lavender bridal lehenga & crimson veil with traditional nath, chooda & HD studio glam.',
        category: 'Bridal Makeup',
        secondaryCategories: ['HD Bridal Looks'],
        alt: 'Bridal makeup look in lavender lehenga and crimson dupatta at Deepika Sharma Studio',
        framing: 'top',
        sortOrder: 2,
      },
      {
        id: 'gal-new-crimson-velvet-seated',
        src: '/assets/aistudio/IMG_20260603_111953_510_e6375be0.jpg',
        title: 'Royal Crimson Velvet Bridal',
        caption: 'Classic maroon velvet bridal lehenga with luminous HD base, gold jewelry, nath & red chooda.',
        category: 'Bridal Makeup',
        secondaryCategories: ['HD Bridal Looks'],
        alt: 'Seated royal crimson velvet bridal makeup portrait at Deepika Sharma Makeup Studio',
        framing: 'top',
        sortOrder: 3,
      },
      {
        id: 'gal-new-orange-braid',
        src: '/assets/aistudio/IMG_20260814_233118_270_287c9197.jpg',
        title: 'Burnt Orange Bridal Floral Braid — DS Studio',
        caption: 'Intricate long bridal bubble braid adorned with baby’s breath & gold floral pins under the DS logo wall.',
        category: 'Bridal Makeup',
        secondaryCategories: ['HD Bridal Looks'],
        alt: 'Burnt orange bridal lehenga with floral braided hairstyle inside Deepika Sharma Studio',
        framing: 'top',
        sortOrder: 4,
      },
      {
        id: 'gal-new-navy-poolside',
        src: '/assets/aistudio/IMG-20261218-WA0000_001f6d2a.jpg',
        title: 'Midnight Navy Evening Party Glam',
        caption: 'Soft berry-pink lip, crisp winged liner & textured wavy ponytail for evening celebrations.',
        category: 'Engagement Makeup',
        secondaryCategories: ['Party Makeup', 'Reception Looks'],
        alt: 'Midnight navy sequined outfit engagement and party makeup look by Deepika Sharma',
        framing: 'top',
        sortOrder: 5,
      },
      {
        id: 'gal-new-peach-gold-ds',
        src: '/assets/aistudio/IMG_20260814_233249_061_c0ff8cde.jpg',
        title: 'Peach & Rose-Gold Bridal — DS Studio',
        caption: 'Soft-focus traditional makeup paired with side-swept curls, kundan jewelry & coral-gold lehenga.',
        category: 'Reception Looks',
        secondaryCategories: ['Bridal Makeup', 'Engagement Makeup'],
        alt: 'Full portrait of peach and rose-gold embroidered bridal lehenga in front of DS studio backdrop',
        framing: 'top',
        sortOrder: 6,
      },
      {
        id: 'gal-06',
        src: '/src/assets/original/gallery_06_0a31c30b188f.jpg',
        title: 'Deepika Sharma — Studio Finishing Touch',
        caption: 'Personal one-to-one bridal attention inside the Lakhpedabagh studio.',
        category: 'Bridal Makeup',
        secondaryCategories: ['HD Bridal Looks'],
        alt: 'Makeup artist Deepika Sharma applying finishing touch to bride in studio',
        framing: 'top',
        sortOrder: 7,
      },
      {
        id: 'gal-new-plum-ds',
        src: '/assets/aistudio/IMG_20260814_233345_446_c45dc076.jpg',
        title: 'Deep Plum & Gold Reception — DS Studio',
        caption: 'Sculpted evening radiance with rose-brown lip & floral peplum lehenga styling.',
        category: 'Reception Looks',
        secondaryCategories: ['Engagement Makeup', 'Bridal Makeup'],
        alt: 'Deep plum gold embroidered lehenga reception makeup inside Deepika Sharma Studio',
        framing: 'top',
        sortOrder: 8,
      },
      {
        id: 'gal-new-crimson-velvet-veil',
        src: '/assets/aistudio/IMG_20260603_112018_148_179e323d.jpg',
        title: 'Crimson Velvet Bridal — Veil Pose',
        caption: 'Rich velvet bridal dupatta setting, bold crimson lip, sculpted kohl eyes & mehendi detailing.',
        category: 'HD Bridal Looks',
        secondaryCategories: ['Bridal Makeup'],
        alt: 'Bride in crimson velvet lehenga holding sheer red veil inside makeup studio',
        framing: 'top',
        sortOrder: 9,
      },
      {
        id: 'gal-new-brown-waves-ds',
        src: '/assets/aistudio/IMG_20260814_233147_100_6f910689.jpg',
        title: 'Glossy Soft Brown Waves — DS Studio',
        caption: 'Smooth blowout & luminous layered soft curls styled inside the Lakhpedabagh studio.',
        category: 'Party Makeup',
        secondaryCategories: ['Reception Looks'],
        alt: 'Long brown wavy layered hair styling showcase in front of DS studio logo wall',
        framing: 'top',
        sortOrder: 10,
      },
      {
        id: 'gal-new-festive-duo',
        src: '/assets/aistudio/IMG-20261216-WA0006_0770924d.jpg',
        title: 'Pink & Crimson Festive Duo Glam',
        caption: 'Luminous daytime festive finish with floral hairpins & soft rose lips for celebrations.',
        category: 'Party Makeup',
        secondaryCategories: ['Engagement Makeup'],
        alt: 'Two women styled in festive pink and crimson party makeup by Deepika Sharma Studio',
        framing: 'top',
        sortOrder: 11,
      },
      {
        id: 'gal-new-crimson-velvet-full',
        src: '/assets/aistudio/IMG_20260814_233104_702_b14f5e84.jpg',
        title: 'Royal Velvet Bridal Full Portrait — DS Studio',
        caption: 'Complete bridal lehenga draping, traditional gold jewelry & radiant wedding glow under DS lighting.',
        category: 'Bridal Makeup',
        secondaryCategories: ['HD Bridal Looks'],
        alt: 'Full-length portrait of royal maroon velvet bride standing in front of DS studio logo wall',
        framing: 'top',
        sortOrder: 12,
      },
      {
        id: 'gal-new-lavender-closeup',
        src: '/assets/aistudio/IMG_20260814_233428_655_f2d68beb.jpg',
        title: 'Lavender & Rani Pink Bridal Closeup',
        caption: 'Soft rosy smokey eyes, precision nath & maang tikka setting, and glowing bridal skin finish.',
        category: 'HD Bridal Looks',
        secondaryCategories: ['Bridal Makeup'],
        alt: 'Close-up bridal portrait in lavender lehenga and rani pink veil at Deepika Sharma Studio',
        framing: 'top',
        sortOrder: 13,
      },
      {
        id: 'gal-new-royal-saree',
        src: '/assets/aistudio/IMG_20260814_233333_135_6d1771b1.jpg',
        title: 'Royal Blue & Gold Silk Saree Glam',
        caption: 'Bold wine lip, defined kohl eyes, soft curls & gold-bordered saree draping.',
        category: 'Party Makeup',
        secondaryCategories: ['Reception Looks'],
        alt: 'Royal blue silk saree party and reception makeup look with maang tikka',
        framing: 'top',
        sortOrder: 14,
      },
      {
        id: 'gal-new-powder-blue',
        src: '/assets/aistudio/IMG_20260814_233440_568_0e240ce4.jpg',
        title: 'Powder Blue Lehenga & Braided Waves',
        caption: 'Soft-focus dewy skin, matte mauve lips & front braided hairstyle in Barabanki studio.',
        category: 'Party Makeup',
        secondaryCategories: ['Engagement Makeup', 'Reception Looks'],
        alt: 'Powder blue embroidered lehenga makeup look seated inside studio',
        framing: 'top',
        sortOrder: 15,
      },
      {
        id: 'gal-new-eye-blend',
        src: '/assets/aistudio/IMG_20261214_103453_482555a7.jpg',
        title: 'Studio Shimmer Eye & Dewy Base Prep',
        caption: 'Close-up rose-copper shimmer eye blending and waterproof liner precision in studio chair.',
        category: 'Before & After',
        secondaryCategories: ['HD Bridal Looks', 'Party Makeup'],
        alt: 'In-studio eye makeup blending and shimmer eyeshadow closeup',
        framing: 'center',
        sortOrder: 16,
      },
      {
        id: 'gal-new-brow-prep',
        src: '/assets/aistudio/IMG_20260814_235759_879_4ddecfda.jpg',
        title: 'Precision Brow Sculpt & Smooth Base Prep',
        caption: 'Clean skin balancing, sculpted brows & neutral matte base stage prior to final glam.',
        category: 'Before & After',
        secondaryCategories: ['Engagement Makeup'],
        alt: 'Pre-glam smooth base preparation and sculpted eyebrow portrait in studio',
        framing: 'top',
        sortOrder: 17,
      },
      {
        id: 'gal-31',
        src: '/src/assets/original/gallery_31_03580cf307fb.jpg',
        title: 'Champagne Gold HD Bridal Portrait',
        caption: 'Luminous HD bridal finishing in champagne-gold embroidered lehenga.',
        category: 'HD Bridal Looks',
        secondaryCategories: ['Bridal Makeup'],
        alt: 'Champagne gold HD bridal makeup look with soft curls and maang tikka',
        framing: 'top',
        sortOrder: 18,
      },
      {
        id: 'gal-33',
        src: '/src/assets/original/gallery_33_8ad5701d606d.jpg',
        title: 'Crimson Heritage Bridal Look',
        caption: 'Classic red bridal transformation with nath & shimmer eyes.',
        category: 'Bridal Makeup',
        secondaryCategories: ['HD Bridal Looks', 'Before & After'],
        alt: 'Crimson bridal makeup look in embroidered red lehenga',
        framing: 'top',
        sortOrder: 19,
      },
      {
        id: 'gal-05',
        src: '/src/assets/original/gallery_05_fe90817a70cc.jpg',
        title: 'Seated Bridal Portrait',
        caption: 'Waterproof HD bridal base with flawless lehenga drape.',
        category: 'HD Bridal Looks',
        secondaryCategories: ['Bridal Makeup'],
        alt: 'Seated royal red bridal lehenga portrait showcasing makeup finishing',
        framing: 'top',
        sortOrder: 20,
      },
      {
        id: 'gal-07',
        src: '/src/assets/original/gallery_07_648b5408c089.jpg',
        title: 'Bridal Side Profile & Veil Setting',
        caption: 'Double dupatta pinning and sculpted cheekbone highlight.',
        category: 'Bridal Makeup',
        secondaryCategories: ['HD Bridal Looks'],
        alt: 'Side portrait of red bridal lehenga makeup and dupatta drape',
        framing: 'top',
        sortOrder: 21,
      },
      {
        id: 'gal-08',
        src: '/src/assets/original/gallery_08_50dd8b65ccd4.jpg',
        title: 'Floral Braided Bridal Hairstyle',
        caption: 'Traditional paranda/floral bridal braid & accessories setting.',
        category: 'Bridal Makeup',
        alt: 'Bridal braided hairstyle with red flowers and gold hair accessories',
        framing: 'top',
        sortOrder: 22,
      },
      {
        id: 'gal-09',
        src: '/src/assets/original/gallery_09_57a5ba0bd4ac.jpg',
        title: 'Studio Bridal Showcase',
        caption: 'Balanced skin finish under warm studio photography lights.',
        category: 'HD Bridal Looks',
        secondaryCategories: ['Bridal Makeup'],
        alt: 'Full studio portrait of red bridal look',
        framing: 'top',
        sortOrder: 23,
      },
      {
        id: 'gal-15',
        src: '/src/assets/original/gallery_15_5f59fcf806b4.jpg',
        title: 'Magenta Bridal & Mangalsutra Glam',
        caption: 'Rich magenta-toned bridal look with defined eyes.',
        category: 'Bridal Makeup',
        secondaryCategories: ['Before & After'],
        alt: 'Magenta bridal makeup look with traditional gold mangalsutra',
        framing: 'top',
        sortOrder: 24,
      },
      {
        id: 'gal-17',
        src: '/src/assets/original/gallery_17_3d13d84dce35.jpg',
        title: 'Lilac Beaded Gown — Engagement Glam',
        caption: 'Soft lavender shimmer eyes & subtle glass-skin highlight.',
        category: 'Engagement Makeup',
        secondaryCategories: ['Reception Looks', 'Before & After'],
        alt: 'Lilac beaded gown engagement makeup look',
        framing: 'top',
        sortOrder: 25,
      },
      {
        id: 'gal-19',
        src: '/src/assets/original/gallery_19_1d0888b280bb.jpg',
        title: 'Bronze & Gold Lehenga Reception Look',
        caption: 'Sculpted evening contour, metallic lids & pearl choker pairing.',
        category: 'Reception Looks',
        secondaryCategories: ['Engagement Makeup', 'Before & After'],
        alt: 'Bronze and gold embroidered lehenga reception glam makeup',
        framing: 'top',
        sortOrder: 26,
      },
      {
        id: 'gal-25',
        src: '/src/assets/original/gallery_25_bb7bbf95f205.jpg',
        title: 'Teal Embellished Engagement Look',
        caption: 'Refined engagement glam paired with diamond jewelry.',
        category: 'Engagement Makeup',
        secondaryCategories: ['Reception Looks', 'Before & After'],
        alt: 'Teal embellished engagement gown makeup look',
        framing: 'top',
        sortOrder: 27,
      },
      {
        id: 'gal-10',
        src: '/src/assets/original/gallery_10_1e8d17948cf1.jpg',
        title: 'Royal Blue Velvet Saree Glam',
        caption: 'Evening party makeup with sleek bun & crisp saree pleats.',
        category: 'Party Makeup',
        secondaryCategories: ['Reception Looks'],
        alt: 'Royal blue velvet saree party makeup portrait',
        framing: 'top',
        sortOrder: 28,
      },
      {
        id: 'gal-11',
        src: '/src/assets/original/gallery_11_980f9513cd77.jpg',
        title: 'Blue Velvet Saree — Close Look',
        caption: 'Smooth matte skin base & smoky kohl eye finishing.',
        category: 'Party Makeup',
        alt: 'Close portrait of blue velvet saree party makeup',
        framing: 'top',
        sortOrder: 29,
      },
      {
        id: 'gal-12',
        src: '/src/assets/original/gallery_12_ee243fb36b29.jpg',
        title: 'Blue Velvet Saree — Side Angle',
        caption: 'Customized evening party hairstyling & pearl drop setting.',
        category: 'Party Makeup',
        alt: 'Side profile party makeup in blue velvet saree',
        framing: 'top',
        sortOrder: 30,
      },
      {
        id: 'gal-13',
        src: '/src/assets/original/gallery_13_523a288f9f11.jpg',
        title: 'Blue Velvet Saree — Full Draping',
        caption: 'Full outfit saree draping and luminous party finish.',
        category: 'Reception Looks',
        secondaryCategories: ['Party Makeup'],
        alt: 'Full portrait of blue velvet saree draping and party makeup',
        framing: 'top',
        sortOrder: 31,
      },
      {
        id: 'gal-21',
        src: '/src/assets/original/gallery_21_f05eddd0ab21.jpg',
        title: 'Blush Pink Saree & Emerald Kundan',
        caption: 'Luminous party look balanced with statement green kundan set.',
        category: 'Party Makeup',
        secondaryCategories: ['Before & After', 'Engagement Makeup'],
        alt: 'Pink saree party makeup with emerald kundan necklace',
        framing: 'top',
        sortOrder: 32,
      },
      {
        id: 'gal-23',
        src: '/src/assets/original/gallery_23_addb5871118b.jpg',
        title: 'Emerald Banarasi Silk Look',
        caption: 'Classic winged liner & clean Banarasi silk draping.',
        category: 'Party Makeup',
        secondaryCategories: ['Before & After'],
        alt: 'Emerald Banarasi silk saree party makeup look',
        framing: 'top',
        sortOrder: 33,
      },
      {
        id: 'gal-27',
        src: '/src/assets/original/gallery_27_20269e4a525e.jpg',
        title: 'Rose Pink & Gold Festive Party',
        caption: 'Warm golden shimmer eye & satin berry lip.',
        category: 'Party Makeup',
        secondaryCategories: ['Before & After'],
        alt: 'Rose pink and gold embroidered festive party makeup',
        framing: 'top',
        sortOrder: 34,
      },
      {
        id: 'gal-28',
        src: '/src/assets/original/gallery_28_0b438c458083.jpg',
        title: 'Black Mirror-Work Festive Glam',
        caption: 'Clean soft-glam skin & wine lip for sangeet & cocktail nights.',
        category: 'Party Makeup',
        secondaryCategories: ['Reception Looks'],
        alt: 'Black mirror-work ethnic suit party makeup',
        framing: 'top',
        sortOrder: 35,
      },
      {
        id: 'gal-29',
        src: '/src/assets/original/gallery_29_e8b62fbe9352.jpg',
        title: 'Mustard Gold Haldi & Festive Lehenga',
        caption: 'Waterproof natural glow with braided crown hairstyling.',
        category: 'Party Makeup',
        secondaryCategories: ['Engagement Makeup'],
        alt: 'Mustard gold embroidered lehenga festive and Haldi makeup look',
        framing: 'top',
        sortOrder: 36,
      },
      {
        id: 'gal-30',
        src: '/src/assets/original/gallery_30_c043edbce6fc.jpg',
        title: 'Silver Shimmer Cut-Crease Eye Detail',
        caption: 'Precision glitter & shimmer eye blending prior to full base.',
        category: 'Before & After',
        secondaryCategories: ['HD Bridal Looks'],
        alt: 'Close-up silver shimmer eye makeup detail in studio',
        framing: 'center',
        sortOrder: 37,
      },
    ],
    transformations: [
      {
        id: 'pair-royal-red-bride',
        title: 'Royal Red Bridal Lehenga',
        lookType: 'HD Bridal Look & Floral Braid',
        description:
          'Full HD bridal base with luminous sculpted eyes, crimson lip, kundan jewelry setting, and floral braided hair.',
        beforeSrc: '/src/assets/original/gallery_03_4fff86ee8df0.jpg',
        beforeAlt: 'Bride bare face before makeup in maroon blouse',
        afterSrc: '/src/assets/original/gallery_04_b98095cddb8d.jpg',
        afterAlt: 'Complete HD bridal makeup look in royal red peacock lehenga',
      },
      {
        id: 'pair-crimson-bride',
        title: 'Crimson Traditional Bridal',
        lookType: 'HD Bridal Finish & Nath Setting',
        description:
          'Seamless complexion balancing and shimmer-crease bridal eyes paired with traditional red lehenga dupatta draping.',
        beforeSrc: '/src/assets/original/gallery_32_54543bdbcf3a.jpg',
        beforeAlt: 'Bride bare face before bridal makeup in red blouse',
        afterSrc: '/src/assets/original/gallery_33_8ad5701d606d.jpg',
        afterAlt: 'Complete crimson bridal transformation with bridal jewelry',
      },
      {
        id: 'pair-magenta-bride',
        title: 'Magenta Bridal Glow',
        lookType: 'Bridal Glam & Mangalsutra Styling',
        description:
          'Soft-focus bridal skin prep with defined kohl eyes and rose-berry lips matched to magenta wedding embroidery.',
        beforeSrc: '/src/assets/original/gallery_14_8d87cb7b989c.jpg',
        beforeAlt: 'Bare face before magenta bridal makeup transformation',
        afterSrc: '/src/assets/original/gallery_15_5f59fcf806b4.jpg',
        afterAlt: 'Finished magenta bridal makeup look with jewelry',
      },
      {
        id: 'pair-lilac-gown',
        title: 'Lilac Beaded Gown Look',
        lookType: 'Engagement & Reception Glam',
        description:
          'Modern soft-glam engagement finish with halo shimmer eyelids, contoured cheeks, and sleek half-pinned waves.',
        beforeSrc: '/src/assets/original/gallery_16_4a462f9457e4.jpg',
        beforeAlt: 'Bare face before lilac engagement gown makeup',
        afterSrc: '/src/assets/original/gallery_17_3d13d84dce35.jpg',
        afterAlt: 'Finished engagement makeup look in lilac beaded gown',
      },
      {
        id: 'pair-bronze-lehenga',
        title: 'Bronze & Gold Lehenga Glam',
        lookType: 'Reception & Sangeet Look',
        description:
          'Warm metallic bronze eye blending with luminous complexion and pearl choker styling for evening celebrations.',
        beforeSrc: '/src/assets/original/gallery_18_7e196c445e6d.jpg',
        beforeAlt: 'Bare face before bronze and gold reception makeup',
        afterSrc: '/src/assets/original/gallery_19_1d0888b280bb.jpg',
        afterAlt: 'Finished reception look in bronze and gold embroidered lehenga',
      },
      {
        id: 'pair-pink-saree-kundan',
        title: 'Blush Pink Silk Saree',
        lookType: 'Party & Engagement Makeup',
        description:
          'Soft pink-toned glam harmonizing with emerald kundan jewelry and clean festive saree pleats.',
        beforeSrc: '/src/assets/original/gallery_20_c7ad6c11fb81.jpg',
        beforeAlt: 'Bare face before blush pink saree party makeup',
        afterSrc: '/src/assets/original/gallery_21_f05eddd0ab21.jpg',
        afterAlt: 'Finished pink saree party glam with emerald necklace',
      },
      {
        id: 'pair-emerald-banarasi',
        title: 'Emerald Banarasi Silk Look',
        lookType: 'Festive Party & Saree Draping',
        description:
          'Classic winged liner, radiant base, and crisp Banarasi silk saree draping for traditional family functions.',
        beforeSrc: '/src/assets/original/gallery_22_eb094a62c2e8.jpg',
        beforeAlt: 'Bare face before emerald Banarasi saree makeup',
        afterSrc: '/src/assets/original/gallery_23_addb5871118b.jpg',
        afterAlt: 'Finished emerald Banarasi silk saree party makeup',
      },
      {
        id: 'pair-teal-engagement',
        title: 'Teal Embellished Gown Look',
        lookType: 'Engagement & Reception Makeup',
        description:
          'Balanced evening contour and natural-finish lip tailored for diamond jewelry and cool-toned attire.',
        beforeSrc: '/src/assets/original/gallery_24_3377ffb48040.jpg',
        beforeAlt: 'Bare face before teal engagement look',
        afterSrc: '/src/assets/original/gallery_25_bb7bbf95f205.jpg',
        afterAlt: 'Finished engagement makeup in teal embellished outfit',
      },
      {
        id: 'pair-rose-party',
        title: 'Rose Pink Festive Glam',
        lookType: 'Party Makeup Look',
        description:
          'Warm matte-dewy balance with subtle golden shimmer lids and sculpted brows for family festivities.',
        beforeSrc: '/src/assets/original/gallery_26_f22e90c70c63.jpg',
        beforeAlt: 'Bare face before rose pink festive party makeup',
        afterSrc: '/src/assets/original/gallery_27_20269e4a525e.jpg',
        afterAlt: 'Finished festive party makeup look in rose pink embroidered blouse',
      },
    ],
    services: [
      {
        id: 'bridal-makeup',
        slug: 'bridal-makeup',
        route: '/bridal-makeup',
        category: 'Makeup Services',
        title: 'Bridal Makeup',
        subtitle: 'Classic, HD & Airbrush Artistry',
        description:
          'Long-lasting, camera-ready bridal finishing tailored to your skin tone, outfit, and wedding lighting—designed to preserve natural skin elegance.',
        priceLabel: 'Starting at ₹7,000',
        tiers: [
          { id: 'bridal-classic', name: 'Classic Bridal Makeup', priceLabel: 'Starting at ₹7,000' },
          { id: 'bridal-hd', name: 'HD Bridal Makeup', priceLabel: '₹10,000' },
          { id: 'bridal-airbrush', name: 'Airbrush Bridal Makeup', priceLabel: '₹15,000' },
        ],
        highlights: [
          'Premium skin preparation & color correction',
          'Customized bridal hairstyle & floral setting',
          'Saree & double dupatta draping',
          'Waterproof long-lasting wedding finishing',
        ],
        image: '/src/assets/original/gallery_04_b98095cddb8d.jpg',
        imageAlt: 'Deepika Sharma HD Bridal Makeup in red bridal lehenga',
        enabled: true,
        sortOrder: 1,
      },
      {
        id: 'engagement-makeup',
        slug: 'engagement-makeup',
        route: '/party-makeup',
        category: 'Makeup Services',
        title: 'Engagement Makeup',
        subtitle: 'Classic (Kryolan), HD & Airbrush',
        description:
          'Luminous, ceremony-ready engagement makeup customized around your gown or lehenga tones, jewelry, and evening photography lighting.',
        priceLabel: 'Starting at ₹5,000',
        tiers: [
          {
            id: 'eng-classic',
            name: 'Classic Engagement Makeup (Kryolan)',
            priceLabel: 'Starting at ₹5,000',
          },
          { id: 'eng-hd', name: 'HD Engagement Makeup', priceLabel: '₹7,000' },
          { id: 'eng-airbrush', name: 'Airbrush Engagement Makeup', priceLabel: '₹10,000' },
        ],
        highlights: [
          'Kryolan Classic, HD & Airbrush base options',
          'Soft shimmer or sculpted eye finishing',
          'Customized engagement hairstyle & draping',
          'Skin-safe branded cosmetics',
        ],
        image: '/src/assets/original/gallery_17_3d13d84dce35.jpg',
        imageAlt: 'Engagement glam makeup in lilac beaded gown',
        enabled: true,
        sortOrder: 2,
      },
      {
        id: 'party-makeup',
        slug: 'party-makeup',
        route: '/party-makeup',
        category: 'Makeup Services',
        title: 'Party Makeup',
        subtitle: 'Soft Glam to Bold Party Looks',
        description:
          'Effortless party and festive glam tailored for wedding guests, family celebrations, cocktail evenings, and sangeet nights.',
        priceLabel: 'Starting at ₹1,500',
        tiers: [
          { id: 'party-classic', name: 'Classic Party Makeup', priceLabel: 'Starting at ₹1,500' },
          { id: 'party-hd', name: 'HD Party Makeup', priceLabel: '₹3,000' },
          { id: 'party-airbrush', name: 'Airbrush Party Makeup', priceLabel: '₹5,000' },
        ],
        highlights: [
          'Soft glam & bold evening look options',
          'Customized eye finishing & lip shade',
          'Party hairstyle & outfit pinning',
          'Skin-safe branded products',
        ],
        image: '/assets/aistudio/IMG-20261218-WA0000_001f6d2a.jpg',
        imageAlt: 'Midnight navy sequined evening party makeup look by Deepika Sharma',
        enabled: true,
        sortOrder: 3,
      },
      {
        id: 'gold-pre-bridal-package',
        slug: 'gold-pre-bridal-package',
        route: '/bridal-makeup',
        category: 'Pre-Bridal & Skincare Packages',
        title: 'Gold Pre-Bridal Package',
        subtitle: 'Pre-Bridal & Skincare Package',
        description:
          'Essential pre-wedding glow, waxing, body bleaching, massage, and polishing designed for smooth, radiant bridal skin.',
        priceLabel: '₹7,000',
        highlights: [
          'Gold Bleach & Gold Facial',
          'Hand Wax, Half Leg Wax, Tummy Wax & Back Wax',
          'Hand Bleach, Leg Bleach & Back Bleach',
          'Relaxing Tummy & Back Massage',
          'Hand & Leg Polishing',
        ],
        image: '/assets/aistudio/IMG_20260814_233428_655_f2d68beb.jpg',
        imageAlt: 'Radiant bridal skin glow portrait for Gold Pre-Bridal Package',
        enabled: true,
        sortOrder: 4,
      },
      {
        id: 'cashmara-luxury-package',
        slug: 'cashmara-luxury-package',
        route: '/bridal-makeup',
        category: 'Pre-Bridal & Skincare Packages',
        title: 'Cashmara Luxury Package',
        subtitle: 'Pre-Bridal & Skincare Package',
        description:
          'Full-body pre-bridal pampering combining O2 & Cashmara radiance care with full-body polishing, manicure, pedicure, and hair spa.',
        priceLabel: '₹10,000',
        highlights: [
          'O2 Face Bleach & Cashmara Facial',
          'Full Body Bleach & Full Body Wax',
          'Full Body Polishing',
          'Manicure & Pedicure',
          'Nourishing Hair Spa',
        ],
        image: '/assets/aistudio/IMG_20260814_233440_568_0e240ce4.jpg',
        imageAlt: 'Client inside studio skincare and pre-bridal preparation area for Cashmara Luxury Package',
        enabled: true,
        sortOrder: 5,
      },
      {
        id: 'o3-signature-package',
        slug: 'o3-signature-package',
        route: '/bridal-makeup',
        category: 'Pre-Bridal & Skincare Packages',
        title: 'O3+ Signature Package',
        subtitle: 'Pre-Bridal & Skincare Package',
        description:
          'Our signature O3+ facial ritual paired with full-body brightening care, full-body polishing, manicure-pedicure, and hair nourishment.',
        priceLabel: '₹11,000',
        highlights: [
          'O3+ Face Bleach & O3+ Facial',
          'Full Body Bleach & Full Body Wax',
          'Full Body Polishing',
          'Manicure & Pedicure',
          'Nourishing Hair Spa',
        ],
        image: '/assets/aistudio/IMG_20260603_112018_148_179e323d.jpg',
        imageAlt: 'Glowing crimson velvet bridal look showcasing O3+ Signature Package results',
        enabled: true,
        sortOrder: 6,
      },
      {
        id: 'bridal-special-diamond-package',
        slug: 'bridal-special-diamond-package',
        route: '/bridal-makeup',
        category: 'Bridal & Engagement Special Packages',
        title: 'Bridal Special: Diamond Package',
        subtitle: 'Bridal Special Package',
        description:
          'Diamond-infused bridal glow treatment with targeted waxing, gentle bleaching, relaxing body massage, and luminous hand & leg polishing.',
        priceLabel: '₹9,000',
        highlights: [
          'Diamond Bleach & Diamond Facial',
          'Hand Wax, Half Leg Wax, Tummy Wax & Back Wax',
          'Hand Bleach & Back Bleach',
          'Relaxing Tummy & Back Massage',
          'Hand & Leg Polishing',
        ],
        image: '/assets/aistudio/IMG_20260603_111953_510_e6375be0.jpg',
        imageAlt: 'Royal crimson velvet bridal makeup look with traditional jewelry and chooda',
        enabled: true,
        sortOrder: 7,
      },
      {
        id: 'engagement-diamond-package',
        slug: 'engagement-diamond-package',
        route: '/party-makeup',
        category: 'Bridal & Engagement Special Packages',
        title: 'Engagement Diamond Package',
        subtitle: 'Engagement Special Package',
        description:
          'Targeted diamond radiance ritual preparing your skin and body with silky smoothness and even tone ahead of your ring ceremony.',
        priceLabel: '₹8,000',
        highlights: [
          'Diamond Face Bleach & Diamond Facial',
          'Hand Wax, Half Leg Wax, Tummy Wax & Back Wax',
          'Hand Bleach & Back Bleach',
          'Relaxing Tummy & Back Massage',
          'Hand & Leg Polishing',
        ],
        image: '/src/assets/original/gallery_25_bb7bbf95f205.jpg',
        imageAlt: 'Engagement Diamond Package glowing look in embellished gown',
        enabled: true,
        sortOrder: 8,
      },
      {
        id: 'engagement-gold-package',
        slug: 'engagement-gold-package',
        route: '/party-makeup',
        category: 'Bridal & Engagement Special Packages',
        title: 'Engagement Gold Package',
        subtitle: 'Engagement Special Package',
        description:
          'Complete pre-engagement grooming pairing Gold facial care, waxing, bleach, massage, polishing, and refreshing hair cut & hair spa.',
        priceLabel: '₹6,000',
        highlights: [
          'Gold Face Bleach & Gold Facial',
          'Hand Wax, Half Leg Wax, Tummy Wax & Back Wax',
          'Hand Bleach & Back Bleach',
          'Relaxing Tummy & Back Massage',
          'Hand & Leg Polishing',
          'Hair Cut & Hair Spa',
        ],
        image: '/src/assets/original/gallery_27_20269e4a525e.jpg',
        imageAlt: 'Festive gold and rose pink engagement glow look',
        enabled: true,
        sortOrder: 9,
      },
      {
        id: 'reception-glam-look',
        slug: 'reception-glam',
        route: '/party-makeup',
        category: 'Ceremony Styling & Hair Draping',
        title: 'Reception Glam Look',
        subtitle: 'Evening Red-Carpet Finish',
        description:
          'Radiant reception glamour crafted with sculpted face contouring, luminous eyes, synchronized hairstyle, and neat outfit draping.',
        priceLabel: '',
        highlights: [
          'Glamorous finishing',
          'Elegant face contouring',
          'Draping and hairstyle included',
        ],
        image: '/assets/aistudio/IMG_20260814_233345_446_c45dc076.jpg',
        imageAlt: 'Reception glam makeup look in deep plum and gold embroidered lehenga',
        enabled: true,
        sortOrder: 10,
      },
      {
        id: 'haldi-mehndi-looks',
        slug: 'haldi-mehndi',
        route: '/party-makeup',
        category: 'Ceremony Styling & Hair Draping',
        title: 'Haldi & Mehndi Looks',
        subtitle: 'Dewy Outdoor-Ready Radiance',
        description:
          'Fresh, breathable natural glow designed specifically for vibrant daytime Haldi and Mehndi rituals with waterproof longevity.',
        priceLabel: '',
        highlights: [
          'Fresh natural glow',
          'Waterproof finishing',
          'Suitable for outdoor events',
        ],
        image: '/src/assets/original/gallery_29_e8b62fbe9352.jpg',
        imageAlt: 'Haldi and festive look in mustard gold lehenga with braided hairstyle',
        enabled: true,
        sortOrder: 11,
      },
      {
        id: 'hair-styling-draping',
        slug: 'hair-draping',
        route: '/bridal-makeup',
        category: 'Ceremony Styling & Hair Draping',
        title: 'Hair Styling & Draping',
        subtitle: 'Precision Buns, Floral & Saree Setting',
        description:
          'Traditional bridal buns, structured waves, fresh floral setting, bridal passaa/maang tikka placement, and crisp saree & dupatta draping.',
        priceLabel: '',
        highlights: [
          'Bridal buns and party hairstyles',
          'Saree and dupatta draping',
          'Flowers and accessories setting',
        ],
        image: '/assets/aistudio/IMG_20260814_233118_270_287c9197.jpg',
        imageAlt: 'Burnt orange bridal lehenga with long floral braided hairstyle at Deepika Sharma Studio',
        enabled: true,
        sortOrder: 12,
      },
    ],
    certificates: [],
    academyModules: [
      {
        id: 'basic-to-advanced',
        title: 'Basic to Advanced Professional Makeup',
        description:
          'Beginner-friendly to advanced artistry training focused on skin science, color balance, and confident practical execution.',
        topics: [
          'Skin preparation and product knowledge',
          'Foundation theory and face structuring',
          'Eye finishing and blending techniques',
          'Client consultation',
          'Practical makeup application',
        ],
      },
      {
        id: 'bridal-makeup-training',
        title: 'Bridal Makeup Training',
        description:
          'Complete Indian wedding makeup training covering ceremony-specific looks from morning rituals to reception stage lighting.',
        topics: [
          'HD & airbrush bridal looks',
          'Reception finishing',
          'Engagement glam',
          'Haldi & mehndi styling',
          'Saree and dupatta draping',
          'Bridal hairstyle training',
        ],
      },
      {
        id: 'hairstyling-and-draping',
        title: 'Hairstyling & Draping',
        description:
          'Hands-on hair design and traditional garment pinning techniques essential for every working bridal & party artist.',
        topics: [
          'Party & bridal hairstyles',
          'Bridal bun techniques',
          'Saree and dupatta setting',
          'Accessories fixing',
        ],
      },
    ],
    academyBenefits: [
      'Live bridal practice opportunities',
      'Student portfolio photoshoot',
      'Trend-based techniques',
      'Affordable fee structure',
      'One-to-one training support',
      'Professional environment',
      'Certification',
    ],
    faqs: [
      {
        id: 'faq-location',
        question: 'Where is Deepika Sharma Makeup Studio & Academy located?',
        answer:
          'Our studio is located at LB0738, Lakhpedabagh Rd, behind akash palace, Lakhpedabagh, Barabanki, Barel, Uttar Pradesh 225001.',
      },
      {
        id: 'faq-booking',
        question: 'How do I book my bridal or party makeup appointment?',
        answer:
          'Click Book Appointment or Book on WhatsApp (9580494058). Every online booking saves directly to our studio booking desk and confirmation is shared via WhatsApp or phone call.',
      },
      {
        id: 'faq-academy',
        question: 'What is covered in the Makeup Academy training?',
        answer:
          'Our academy covers Basic to Advanced Professional Makeup, Bridal Makeup Training (HD & Airbrush, Reception, Engagement, Haldi & Mehndi), and Hairstyling & Draping with live bridal practice and student portfolio shoots.',
      },
    ],
    maps: {
      studioAddress,
      googleMapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodedAddress}`,
      googleMapsEmbedUrl: `https://maps.google.com/maps?q=${encodedAddress}&t=&z=16&ie=UTF8&iwloc=&output=embed`,
      directionsUrl: `https://www.google.com/maps/dir/?api=1&destination=${encodedAddress}`,
      hasCustomApiKey: false,
    },
    reviews: {
      heading: 'Google Customer Reviews',
      googleReviewWriteUrl:
        'https://www.google.com/search?q=Deepika+Sharma+Makeup+Studio+%26+Academy+Barabanki+reviews',
      googleReviewAllUrl:
        'https://www.google.com/search?q=Deepika+Sharma+Makeup+Studio+%26+Academy+Barabanki+reviews',
      overallRatingText: '',
      totalReviewsText: '',
      reviews: [],
    },
    chatbot: {
      enabled: true,
      assistantName: 'AI Chatbot Assistant',
      welcomeMessage: 'Hello! I am your AI Chatbot. How can I help you today?',
      languagePreference: 'Hinglish / Hindi / English',
      bookingInstructions:
        'Collect Client Name, Mobile Number, Event Date, and Package/Service before saving the appointment request on the studio website.',
      customQaPairs: [],
      hasCustomProviderKey: false,
      aiProviderConfigured: false,
    },
    appearance: {
      defaultTheme: 'dark',
      showAnnouncementBar: false,
    },
  };
}

let cachedState: PersistedStudioState | null = null;

function ensureDirs() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
}

const LEGACY_WELCOME_MESSAGE =
  'Namaste! Deepika Sharma Makeup Studio & Academy, Barabanki mein aapka swagat hai. Bridal makeup, party glam, studio location ya appointment booking ke liye poochhein!';
const LEGACY_WELCOME_MESSAGE_2 =
  'Namaste! Welcome to Deepika Sharma Makeup Studio & Academy. 💄\n\nAapko bridal makeup, party makeup, hair styling, academy courses ya appointment booking ke baare mein kya jaanna hai? Main aapki help kar sakti hoon.';

export function loadStudioState(): PersistedStudioState {
  if (cachedState) return cachedState;
  ensureDirs();
  if (fs.existsSync(STATE_FILE)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8')) as PersistedStudioState;
      const base = createInitialCMSData();
      let didMigrateChatbotOrTheme = false;

      const normalizeChatbot = (bot?: StudioCMSData['chatbot']): StudioCMSData['chatbot'] => {
        const merged = { ...base.chatbot, ...(bot || {}) };
        if (
          !merged.welcomeMessage ||
          merged.welcomeMessage.trim() === LEGACY_WELCOME_MESSAGE ||
          merged.welcomeMessage.trim() === LEGACY_WELCOME_MESSAGE_2
        ) {
          merged.welcomeMessage = base.chatbot.welcomeMessage;
          didMigrateChatbotOrTheme = true;
        }
        if (!merged.assistantName || merged.assistantName.trim() === 'Deepika Studio Receptionist') {
          merged.assistantName = base.chatbot.assistantName;
          didMigrateChatbotOrTheme = true;
        }
        return merged;
      };
      const isLegacyUnpricedSeed = (srvs?: StudioCMSData['services']): boolean =>
        Array.isArray(srvs) &&
        srvs.length <= 5 &&
        srvs.every((s) => !s.priceLabel && (!s.tiers || s.tiers.length === 0));

      const migratedDraftServices = isLegacyUnpricedSeed(parsed.draft?.services)
        ? (JSON.parse(JSON.stringify(base.services)) as StudioCMSData['services'])
        : parsed.draft?.services || base.services;

      const migratedPublishedServices = isLegacyUnpricedSeed(parsed.published?.services)
        ? (JSON.parse(JSON.stringify(base.services)) as StudioCMSData['services'])
        : parsed.published?.services || base.services;

      const didMigrateServices =
        isLegacyUnpricedSeed(parsed.draft?.services) || isLegacyUnpricedSeed(parsed.published?.services);

      const cleanContent = (content?: Record<string, unknown>): StudioCMSData['content'] => {
        const merged = { ...base.content, ...(content || {}) } as Record<string, unknown>;
        delete merged['erpPortalUrl'];
        return merged as unknown as StudioCMSData['content'];
      };

      const draftRawContent = parsed.draft?.content as unknown as Record<string, unknown> | undefined;
      const pubRawContent = parsed.published?.content as unknown as Record<string, unknown> | undefined;
      const hadLegacyField =
        Boolean(draftRawContent && 'erpPortalUrl' in draftRawContent) ||
        Boolean(pubRawContent && 'erpPortalUrl' in pubRawContent);

      if (parsed.draft?.appearance?.defaultTheme !== 'dark' || parsed.published?.appearance?.defaultTheme !== 'dark') {
        didMigrateChatbotOrTheme = true;
      }

      cachedState = {
        draft: {
          ...base,
          ...parsed.draft,
          content: cleanContent(draftRawContent),
          services: migratedDraftServices,
          chatbot: normalizeChatbot(parsed.draft?.chatbot),
          appearance: {
            ...(parsed.draft?.appearance || base.appearance),
            defaultTheme: 'dark',
          },
        },
        published: {
          ...base,
          ...parsed.published,
          content: cleanContent(pubRawContent),
          services: migratedPublishedServices,
          chatbot: normalizeChatbot(parsed.published?.chatbot),
          appearance: {
            ...(parsed.published?.appearance || base.appearance),
            defaultTheme: 'dark',
          },
        },
        appointments: Array.isArray((parsed as unknown as { appointments?: StudioBookingRecord[] }).appointments)
          ? (parsed as unknown as { appointments: StudioBookingRecord[] }).appointments
          : [],
        notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
        conversations: Array.isArray(parsed.conversations) ? parsed.conversations : [],
        errorLogs: Array.isArray(parsed.errorLogs) ? parsed.errorLogs : [],
        secrets: parsed.secrets || {},
        adminProfile: parsed.adminProfile || createDefaultAdminProfile(),
        auth: parsed.auth || {},
      };
      if (didMigrateServices || hadLegacyField || didMigrateChatbotOrTheme) {
        saveStudioState(cachedState);
      }
      return cachedState;
    } catch {
      // Fall back cleanly if corrupted
    }
  }

  const initialCms = createInitialCMSData();
  cachedState = {
    draft: JSON.parse(JSON.stringify(initialCms)) as StudioCMSData,
    published: initialCms,
    appointments: [],
    notifications: [],
    conversations: [],
    errorLogs: [],
    secrets: {},
    adminProfile: createDefaultAdminProfile(),
    auth: {},
  };
  saveStudioState(cachedState);
  return cachedState;
}

export function saveStudioState(next: PersistedStudioState): void {
  ensureDirs();
  cachedState = next;
  const tmpFile = `${STATE_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(next, null, 2), 'utf8');
  fs.renameSync(tmpFile, STATE_FILE);
}

export function sanitizeCmsForPublic(cms: StudioCMSData, secrets: ServerSecrets): StudioCMSData {
  const envGemini = (process.env.GEMINI_API_KEY || '').trim();
  const customGemini = (secrets.geminiApiKey || '').trim();
  const hasCustomProviderKey = Boolean(customGemini && customGemini !== 'MY_GEMINI_API_KEY');
  const aiProviderConfigured =
    hasCustomProviderKey || Boolean(envGemini && envGemini !== 'MY_GEMINI_API_KEY');

  return {
    ...cms,
    maps: {
      ...cms.maps,
      hasCustomApiKey: Boolean(secrets.googleMapsApiKey || process.env.GOOGLE_MAPS_API_KEY),
    },
    chatbot: {
      ...cms.chatbot,
      hasCustomProviderKey,
      aiProviderConfigured,
    },
  };
}

export function appendErrorLog(scope: string, message: string): void {
  try {
    const state = loadStudioState();
    const entry: ServerErrorLog = {
      id: `err-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
      scope,
      message: message.slice(0, 500),
    };
    state.errorLogs = [entry, ...state.errorLogs].slice(0, 100);
    saveStudioState(state);
  } catch {
    // ignore logging failure
  }
}

export function addAdminNotification(
  notif: Omit<AdminNotification, 'id' | 'createdAt' | 'read'>
): void {
  const state = loadStudioState();
  state.notifications = [
    {
      ...notif,
      id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt: new Date().toISOString(),
      read: false,
    },
    ...state.notifications,
  ].slice(0, 100);
  saveStudioState(state);
}

export function upsertConversationLog(
  sessionId: string,
  userMsg: ChatConversationMessage,
  assistantMsg: ChatConversationMessage,
  opts?: { unanswered?: boolean; bookingRef?: string }
): void {
  const state = loadStudioState();
  const idx = state.conversations.findIndex((c) => c.sessionId === sessionId);
  if (idx >= 0) {
    const existing = state.conversations[idx];
    existing.messages.push(userMsg, assistantMsg);
    existing.updatedAt = assistantMsg.timestamp;
    if (opts?.unanswered) existing.unanswered = true;
    if (opts?.bookingRef) existing.bookingRef = opts.bookingRef;
  } else {
    state.conversations.unshift({
      id: `conv-${Date.now()}`,
      sessionId,
      startedAt: userMsg.timestamp,
      updatedAt: assistantMsg.timestamp,
      unanswered: opts?.unanswered || false,
      bookingRef: opts?.bookingRef,
      messages: [userMsg, assistantMsg],
    });
  }
  state.conversations = state.conversations.slice(0, 150);
  saveStudioState(state);
}

export function hashPasscode(passcode: string, salt?: string): { salt: string; hash: string } {
  const actualSalt = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(passcode, actualSalt, 64).toString('hex');
  return { salt: actualSalt, hash: derived };
}

export function verifyHashMatch(
  passcode: string,
  stored: { salt: string; hash: string }
): boolean {
  const derived = crypto.scryptSync(passcode, stored.salt, 64).toString('hex');
  const a = Buffer.from(derived, 'hex');
  const b = Buffer.from(stored.hash, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
