import home01Logo from '../assets/original/home_01_786b18a243d5.webp';
import home02Hero from '../assets/original/home_02_736da775d977.webp';
import home03BrushNecklace from '../assets/original/home_03_8fab4fd02efc.webp';
import home04Highlighter from '../assets/original/home_04_f42b2d3665bc.webp';
import home05PinkBrushes from '../assets/original/home_05_1242b76cef14.webp';
import home06Cosmetics from '../assets/original/home_06_ca6583ea157b.webp';
import home07Satin from '../assets/original/home_07_f802ac1c95b8.webp';

import services02Hero from '../assets/original/services_02_627800193f7f.webp';
import services03PinkFlatlay from '../assets/original/services_03_3928d51ab681.webp';

import gallery02Polaroids from '../assets/original/gallery_02_6299fb58701d.webp';
import gallery03BeforeRed from '../assets/original/gallery_03_4fff86ee8df0.webp';
import gallery04AfterRedFull from '../assets/original/gallery_04_b98095cddb8d.webp';
import gallery05RedSeated from '../assets/original/gallery_05_fe90817a70cc.webp';
import gallery06DeepikaArtist from '../assets/original/gallery_06_0a31c30b188f.webp';
import gallery07RedSide from '../assets/original/gallery_07_648b5408c089.webp';
import gallery08RedBraid from '../assets/original/gallery_08_50dd8b65ccd4.webp';
import gallery09RedStudio from '../assets/original/gallery_09_57a5ba0bd4ac.webp';

import gallery10BlueSaree1 from '../assets/original/gallery_10_1e8d17948cf1.webp';
import gallery11BlueSaree2 from '../assets/original/gallery_11_980f9513cd77.webp';
import gallery12BlueSaree3 from '../assets/original/gallery_12_ee243fb36b29.webp';
import gallery13BlueSaree4 from '../assets/original/gallery_13_523a288f9f11.webp';

import gallery14BeforeMagenta from '../assets/original/gallery_14_8d87cb7b989c.webp';
import gallery15AfterMagenta from '../assets/original/gallery_15_5f59fcf806b4.webp';
import gallery16BeforeLilac from '../assets/original/gallery_16_4a462f9457e4.webp';
import gallery17AfterLilac from '../assets/original/gallery_17_3d13d84dce35.webp';
import gallery18BeforeBronze from '../assets/original/gallery_18_7e196c445e6d.webp';
import gallery19AfterBronze from '../assets/original/gallery_19_1d0888b280bb.webp';
import gallery20BeforePinkSaree from '../assets/original/gallery_20_c7ad6c11fb81.webp';
import gallery21AfterPinkSaree from '../assets/original/gallery_21_f05eddd0ab21.webp';
import gallery22BeforeEmerald from '../assets/original/gallery_22_eb094a62c2e8.webp';
import gallery23AfterEmerald from '../assets/original/gallery_23_addb5871118b.webp';
import gallery24BeforeTeal from '../assets/original/gallery_24_3377ffb48040.webp';
import gallery25AfterTeal from '../assets/original/gallery_25_bb7bbf95f205.webp';
import gallery26BeforeRoseParty from '../assets/original/gallery_26_f22e90c70c63.webp';
import gallery27AfterRoseParty from '../assets/original/gallery_27_20269e4a525e.webp';

import gallery28BlackMirrorSuit from '../assets/original/gallery_28_0b438c458083.webp';
import gallery29MustardLehenga from '../assets/original/gallery_29_e8b62fbe9352.webp';
import gallery30EyeProgress from '../assets/original/gallery_30_c043edbce6fc.webp';
import gallery31ChampagneBride from '../assets/original/gallery_31_03580cf307fb.webp';
import gallery32BeforeCrimson from '../assets/original/gallery_32_54543bdbcf3a.webp';
import gallery33AfterCrimson from '../assets/original/gallery_33_8ad5701d606d.webp';

import courses02AcademyHero from '../assets/original/courses_02_6a265cc3b39c.webp';
import contact02ContactHero from '../assets/original/contact_02_99eb01a65bcd.webp';

import {
  AcademyModule,
  GalleryCategory,
  OriginalGalleryItem,
  StudioTeamCMS,
  TransformationPair,
  VerifiedServiceItem,
} from '../types/studio';
import { assetUrl } from '../lib/assetUrl';

export const STUDIO_INFO = {
  businessName: 'Deepika Sharma Makeup Studio & Academy',
  shortName: 'Deepika Sharma',
  subBrand: 'Makeup Studio & Academy',
  city: 'Barabanki, Uttar Pradesh',
  address:
    'LB0738, Lakhpedabagh Rd, behind akash palace, Lakhpedabagh, Barabanki, Barel, Uttar Pradesh 225001',
  phoneDisplay: '9580494058',
  phoneHref: 'tel:+919580494058',
  whatsappNumber: '919580494058',
  whatsappUrl: 'https://wa.me/919580494058',
  instagramHandle: '@DeepikaMakeupStudiobbk',
  instagramUrl: 'https://www.instagram.com/DeepikaMakeupStudiobbk/',
  googleSiteUrl: 'https://sites.google.com/view/deepikamakeupstudio/home',
  heroHeadline: 'Enhancing Your Natural Beauty, Creating Timeless Bridal Elegance.',
  heroSubheading:
    'Professional Bridal Makeup, HD & Airbrush Makeup, Party Glam and Premium Styling in Barabanki.',
  bookingNoteBilingual:
    "अपनी makeup appointment book करने के लिए 'Book on WhatsApp' बटन पर क्लिक करें। Online booking के लिए नीचे दिया गया form भर सकते हैं। Confirmation WhatsApp / Call से किया जाएगा।",
  bookingNoteEnglish:
    'Click "Book on WhatsApp" for direct chat or submit the online appointment form below. Confirmation will be shared via WhatsApp or phone call.',
};

export const ORIGINAL_BRAND_ASSETS = {
  logo: home01Logo,
  heroBridal: home02Hero,
  brushNecklace: home03BrushNecklace,
  highlighterFlatlay: home04Highlighter,
  pinkBrushes: home05PinkBrushes,
  cosmeticsFlatlay: home06Cosmetics,
  satinBackdrop: home07Satin,
  servicesHero: services02Hero,
  servicesPinkFlatlay: services03PinkFlatlay,
  galleryPolaroids: gallery02Polaroids,
  academyHero: courses02AcademyHero,
  contactHero: contact02ContactHero,
  artistWithBride: gallery06DeepikaArtist,
};

// Maps every local src/assets/original basename (extension-agnostic) to its Vite-bundled import.
// Ensures legacy CMS snapshots saved in Supabase/localStorage with .jpg/.png/.webp paths never 404.
const BUNDLED_ORIGINAL_ASSETS: Record<string, string> = {
  home_01_786b18a243d5: home01Logo,
  home_02_736da775d977: home02Hero,
  home_03_8fab4fd02efc: home03BrushNecklace,
  home_04_f42b2d3665bc: home04Highlighter,
  home_05_1242b76cef14: home05PinkBrushes,
  home_06_ca6583ea157b: home06Cosmetics,
  home_07_f802ac1c95b8: home07Satin,
  services_02_627800193f7f: services02Hero,
  services_03_3928d51ab681: services03PinkFlatlay,
  gallery_02_6299fb58701d: gallery02Polaroids,
  gallery_03_4fff86ee8df0: gallery03BeforeRed,
  gallery_04_b98095cddb8d: gallery04AfterRedFull,
  gallery_05_fe90817a70cc: gallery05RedSeated,
  gallery_06_0a31c30b188f: gallery06DeepikaArtist,
  gallery_07_648b5408c089: gallery07RedSide,
  gallery_08_50dd8b65ccd4: gallery08RedBraid,
  gallery_09_57a5ba0bd4ac: gallery09RedStudio,
  gallery_10_1e8d17948cf1: gallery10BlueSaree1,
  gallery_11_980f9513cd77: gallery11BlueSaree2,
  gallery_12_ee243fb36b29: gallery12BlueSaree3,
  gallery_13_523a288f9f11: gallery13BlueSaree4,
  gallery_14_8d87cb7b989c: gallery14BeforeMagenta,
  gallery_15_5f59fcf806b4: gallery15AfterMagenta,
  gallery_16_4a462f9457e4: gallery16BeforeLilac,
  gallery_17_3d13d84dce35: gallery17AfterLilac,
  gallery_18_7e196c445e6d: gallery18BeforeBronze,
  gallery_19_1d0888b280bb: gallery19AfterBronze,
  gallery_20_c7ad6c11fb81: gallery20BeforePinkSaree,
  gallery_21_f05eddd0ab21: gallery21AfterPinkSaree,
  gallery_22_eb094a62c2e8: gallery22BeforeEmerald,
  gallery_23_addb5871118b: gallery23AfterEmerald,
  gallery_24_3377ffb48040: gallery24BeforeTeal,
  gallery_25_bb7bbf95f205: gallery25AfterTeal,
  gallery_26_f22e90c70c63: gallery26BeforeRoseParty,
  gallery_27_20269e4a525e: gallery27AfterRoseParty,
  gallery_28_0b438c458083: gallery28BlackMirrorSuit,
  gallery_29_e8b62fbe9352: gallery29MustardLehenga,
  gallery_30_c043edbce6fc: gallery30EyeProgress,
  gallery_31_03580cf307fb: gallery31ChampagneBride,
  gallery_32_54543bdbcf3a: gallery32BeforeCrimson,
  gallery_33_8ad5701d606d: gallery33AfterCrimson,
  courses_02_6a265cc3b39c: courses02AcademyHero,
  contact_02_99eb01a65bcd: contact02ContactHero,
};

const AISTUDIO_WEBP_BASENAMES = new Set<string>([
  'IMG_20260603_111953_510_e6375be0',
  'IMG_20260603_112018_148_179e323d',
  'IMG-20260718-WA0004_a3226b19',
  'IMG_20260814_233049_065_e6375be0',
  'IMG_20260814_233104_702_b14f5e84',
  'IMG_20260814_233118_270_287c9197',
  'IMG_20260814_233147_100_6f910689',
  'IMG_20260814_233249_061_c0ff8cde',
  'IMG_20260814_233333_135_6d1771b1',
  'IMG_20260814_233345_446_c45dc076',
  'IMG_20260814_233418_360_1eb4b8eb',
  'IMG_20260814_233428_655_f2d68beb',
  'IMG_20260814_233440_568_0e240ce4',
  'IMG_20260814_235759_879_4ddecfda',
  'IMG_20261214_103453_482555a7',
  'IMG-20261216-WA0006_0770924d',
  'IMG-20261218-WA0000_001f6d2a',
]);

export function resolveBundledStudioAssetUrl(rawUrl?: string, fallback = ''): string {
  const url = String(rawUrl || '').trim();
  if (!url) return fallback;

  // Match /src/assets/original/<basename>.<ext> (or relative)
  const origMatch = url.match(/assets\/original\/([^/?#]+?)\.(?:png|jpe?g|webp)(?:[?#].*)?$/i);
  if (origMatch && BUNDLED_ORIGINAL_ASSETS[origMatch[1]]) {
    return BUNDLED_ORIGINAL_ASSETS[origMatch[1]];
  }

  // Match /assets/aistudio/<basename>.<ext> for converted studio photos
  const aiMatch = url.match(/\/assets\/aistudio\/([^/?#]+?)\.(?:png|jpe?g|webp)(?:[?#].*)?$/i);
  if (aiMatch && AISTUDIO_WEBP_BASENAMES.has(aiMatch[1])) {
    return assetUrl(`/assets/aistudio/${aiMatch[1]}.webp`);
  }

  // Match certificate base template
  if (/\/assets\/certificate-template-base\.(?:png|jpe?g|webp)(?:[?#].*)?$/i.test(url)) {
    return assetUrl('/assets/certificate-template-base.webp');
  }

  return url;
}

export const SERVICES_CUSTOMIZATION_NOTE =
  'Note: Packages can be customized according to your skin type and requirements.';

export const VERIFIED_SERVICES: VerifiedServiceItem[] = [
  // 1. MAKEUP SERVICES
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
    image: gallery04AfterRedFull,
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
    image: gallery17AfterLilac,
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
    image: assetUrl('/assets/aistudio/IMG-20261218-WA0000_001f6d2a.webp'),
    imageAlt: 'Midnight navy sequined evening party makeup look by Deepika Sharma',
    enabled: true,
    sortOrder: 3,
  },

  // 2. PRE-BRIDAL & SKINCARE PACKAGES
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
    image: assetUrl('/assets/aistudio/IMG_20260814_233428_655_f2d68beb.webp'),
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
    image: assetUrl('/assets/aistudio/IMG_20260814_233440_568_0e240ce4.webp'),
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
    image: assetUrl('/assets/aistudio/IMG_20260603_112018_148_179e323d.webp'),
    imageAlt: 'Glowing crimson velvet bridal look showcasing O3+ Signature Package results',
    enabled: true,
    sortOrder: 6,
  },

  // 3. BRIDAL & ENGAGEMENT SPECIAL PACKAGES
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
    image: assetUrl('/assets/aistudio/IMG_20260603_111953_510_e6375be0.webp'),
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
    image: gallery25AfterTeal,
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
    image: gallery27AfterRoseParty,
    imageAlt: 'Festive gold and rose pink engagement glow look',
    enabled: true,
    sortOrder: 9,
  },

  // 4. CEREMONY STYLING & HAIR DRAPING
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
    image: assetUrl('/assets/aistudio/IMG_20260814_233345_446_c45dc076.webp'),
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
    image: gallery29MustardLehenga,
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
    image: assetUrl('/assets/aistudio/IMG_20260814_233118_270_287c9197.webp'),
    imageAlt: 'Burnt orange bridal lehenga with long floral braided hairstyle at Deepika Sharma Studio',
    enabled: true,
    sortOrder: 12,
  },
];

export const WHY_CHOOSE_US: string[] = [
  'Lakmé professionally qualified artist',
  '10+ years experience in makeup & cosmetology',
  'Natural and long-lasting bridal finish',
  'Customized detailing for every bride',
  'Branded and skin-safe products',
  'Clean and comfortable makeup studio',
  'Latest techniques and premium styling',
  'Affordable bridal and party packages',
  'Professional hair styling and draping',
];

export const CLIENT_REVIEW_HIGHLIGHTS: Array<{ title: string; detail: string }> = [
  {
    title: 'Elegant Bridal Finishing',
    detail: 'Brides consistently praise the breathable, luminous HD and airbrush skin finish.',
  },
  {
    title: 'Friendly Studio Experience',
    detail: 'Warm, calm, and comfortable pre-wedding preparation in Lakhpedabagh, Barabanki.',
  },
  {
    title: 'Affordable Packages',
    detail: 'Thoughtfully structured bridal, engagement, and party packages tailored to client needs.',
  },
  {
    title: 'Customized Styling & Detailing',
    detail: 'Personalized eye artistry, hairstyle setting, and precision saree/dupatta draping.',
  },
];

export const ACADEMY_MODULES: AcademyModule[] = [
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
];

export const ACADEMY_BENEFITS: string[] = [
  'Live bridal practice opportunities',
  'Student portfolio photoshoot',
  'Trend-based techniques',
  'Affordable fee structure',
  'One-to-one training support',
  'Professional environment',
  'Certification',
];

// All 9 verified identical-person Bare Face -> After Face studio transformations
export const VERIFIED_TRANSFORMATIONS: TransformationPair[] = [
  {
    id: 'pair-royal-red-bride',
    title: 'Royal Red Bridal Lehenga',
    lookType: 'HD Bridal Look & Floral Braid',
    description:
      'Full HD bridal base with luminous sculpted eyes, crimson lip, kundan jewelry setting, and floral braided hair.',
    beforeSrc: gallery03BeforeRed,
    beforeAlt: 'Bride bare face before makeup in maroon blouse',
    afterSrc: gallery04AfterRedFull,
    afterAlt: 'Complete HD bridal makeup look in royal red peacock lehenga',
  },
  {
    id: 'pair-crimson-bride',
    title: 'Crimson Traditional Bridal',
    lookType: 'HD Bridal Finish & Nath Setting',
    description:
      'Seamless complexion balancing and shimmer-crease bridal eyes paired with traditional red lehenga dupatta draping.',
    beforeSrc: gallery32BeforeCrimson,
    beforeAlt: 'Bride bare face before bridal makeup in red blouse',
    afterSrc: gallery33AfterCrimson,
    afterAlt: 'Complete crimson bridal transformation with bridal jewelry',
  },
  {
    id: 'pair-magenta-bride',
    title: 'Magenta Bridal Glow',
    lookType: 'Bridal Glam & Mangalsutra Styling',
    description:
      'Soft-focus bridal skin prep with defined kohl eyes and rose-berry lips matched to magenta wedding embroidery.',
    beforeSrc: gallery14BeforeMagenta,
    beforeAlt: 'Bare face before magenta bridal makeup transformation',
    afterSrc: gallery15AfterMagenta,
    afterAlt: 'Finished magenta bridal makeup look with jewelry',
  },
  {
    id: 'pair-lilac-gown',
    title: 'Lilac Beaded Gown Look',
    lookType: 'Engagement & Reception Glam',
    description:
      'Modern soft-glam engagement finish with halo shimmer eyelids, contoured cheeks, and sleek half-pinned waves.',
    beforeSrc: gallery16BeforeLilac,
    beforeAlt: 'Bare face before lilac engagement gown makeup',
    afterSrc: gallery17AfterLilac,
    afterAlt: 'Finished engagement makeup look in lilac beaded gown',
  },
  {
    id: 'pair-bronze-lehenga',
    title: 'Bronze & Gold Lehenga Glam',
    lookType: 'Reception & Sangeet Look',
    description:
      'Warm metallic bronze eye blending with luminous complexion and pearl choker styling for evening celebrations.',
    beforeSrc: gallery18BeforeBronze,
    beforeAlt: 'Bare face before bronze and gold reception makeup',
    afterSrc: gallery19AfterBronze,
    afterAlt: 'Finished reception look in bronze and gold embroidered lehenga',
  },
  {
    id: 'pair-pink-saree-kundan',
    title: 'Blush Pink Silk Saree',
    lookType: 'Party & Engagement Makeup',
    description:
      'Soft pink-toned glam harmonizing with emerald kundan jewelry and clean festive saree pleats.',
    beforeSrc: gallery20BeforePinkSaree,
    beforeAlt: 'Bare face before blush pink saree party makeup',
    afterSrc: gallery21AfterPinkSaree,
    afterAlt: 'Finished pink saree party glam with emerald necklace',
  },
  {
    id: 'pair-emerald-banarasi',
    title: 'Emerald Banarasi Silk Look',
    lookType: 'Festive Party & Saree Draping',
    description:
      'Classic winged liner, radiant base, and crisp Banarasi silk saree draping for traditional family functions.',
    beforeSrc: gallery22BeforeEmerald,
    beforeAlt: 'Bare face before emerald Banarasi saree makeup',
    afterSrc: gallery23AfterEmerald,
    afterAlt: 'Finished emerald Banarasi silk saree party makeup',
  },
  {
    id: 'pair-teal-engagement',
    title: 'Teal Embellished Gown Look',
    lookType: 'Engagement & Reception Makeup',
    description:
      'Balanced evening contour and natural-finish lip tailored for diamond jewelry and cool-toned attire.',
    beforeSrc: gallery24BeforeTeal,
    beforeAlt: 'Bare face before teal engagement look',
    afterSrc: gallery25AfterTeal,
    afterAlt: 'Finished engagement makeup in teal embellished outfit',
  },
  {
    id: 'pair-rose-party',
    title: 'Rose Pink Festive Glam',
    lookType: 'Party Makeup Look',
    description:
      'Warm matte-dewy balance with subtle golden shimmer lids and sculpted brows for family festivities.',
    beforeSrc: gallery26BeforeRoseParty,
    beforeAlt: 'Bare face before rose pink festive party makeup',
    afterSrc: gallery27AfterRoseParty,
    afterAlt: 'Finished festive party makeup look in rose pink embroidered blouse',
  },
];

export const GALLERY_CATEGORIES: GalleryCategory[] = [
  'All',
  'Bridal Makeup',
  'Party Makeup',
  'Engagement Makeup',
  'Before & After',
  'HD Bridal Looks',
  'Reception Looks',
];

export const ORIGINAL_GALLERY_ITEMS: OriginalGalleryItem[] = [
  {
    id: 'gal-04',
    src: gallery04AfterRedFull,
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
    src: assetUrl('/assets/aistudio/IMG_20260814_233418_360_1eb4b8eb.webp'),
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
    src: assetUrl('/assets/aistudio/IMG_20260603_111953_510_e6375be0.webp'),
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
    src: assetUrl('/assets/aistudio/IMG_20260814_233118_270_287c9197.webp'),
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
    src: assetUrl('/assets/aistudio/IMG-20261218-WA0000_001f6d2a.webp'),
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
    src: assetUrl('/assets/aistudio/IMG_20260814_233249_061_c0ff8cde.webp'),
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
    src: gallery06DeepikaArtist,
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
    src: assetUrl('/assets/aistudio/IMG_20260814_233345_446_c45dc076.webp'),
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
    src: assetUrl('/assets/aistudio/IMG_20260603_112018_148_179e323d.webp'),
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
    src: assetUrl('/assets/aistudio/IMG_20260814_233147_100_6f910689.webp'),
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
    src: assetUrl('/assets/aistudio/IMG-20261216-WA0006_0770924d.webp'),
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
    src: assetUrl('/assets/aistudio/IMG_20260814_233104_702_b14f5e84.webp'),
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
    src: assetUrl('/assets/aistudio/IMG_20260814_233428_655_f2d68beb.webp'),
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
    src: assetUrl('/assets/aistudio/IMG_20260814_233333_135_6d1771b1.webp'),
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
    src: assetUrl('/assets/aistudio/IMG_20260814_233440_568_0e240ce4.webp'),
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
    src: assetUrl('/assets/aistudio/IMG_20261214_103453_482555a7.webp'),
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
    src: assetUrl('/assets/aistudio/IMG_20260814_235759_879_4ddecfda.webp'),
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
    src: gallery31ChampagneBride,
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
    src: gallery33AfterCrimson,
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
    src: gallery05RedSeated,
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
    src: gallery07RedSide,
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
    src: gallery08RedBraid,
    title: 'Floral Braided Bridal Hairstyle',
    caption: 'Traditional paranda/floral bridal braid & accessories setting.',
    category: 'Bridal Makeup',
    alt: 'Bridal braided hairstyle with red flowers and gold hair accessories',
    framing: 'top',
    sortOrder: 22,
  },
  {
    id: 'gal-09',
    src: gallery09RedStudio,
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
    src: gallery15AfterMagenta,
    title: 'Magenta Bridal & Mangalsutra Glam',
    caption: 'Rich magenta-toned bridal look with defined eyes.',
    category: 'Bridal Makeup',
    secondaryCategories: ['Before & After'],
    alt: 'Magenta bridal makeup look with traditional gold mangalsutra',
    framing: 'top',
  },
  {
    id: 'gal-17',
    src: gallery17AfterLilac,
    title: 'Lilac Beaded Gown — Engagement Glam',
    caption: 'Soft lavender shimmer eyes & subtle glass-skin highlight.',
    category: 'Engagement Makeup',
    secondaryCategories: ['Reception Looks', 'Before & After'],
    alt: 'Lilac beaded gown engagement makeup look',
    framing: 'top',
  },
  {
    id: 'gal-19',
    src: gallery19AfterBronze,
    title: 'Bronze & Gold Lehenga Reception Look',
    caption: 'Sculpted evening contour, metallic lids & pearl choker pairing.',
    category: 'Reception Looks',
    secondaryCategories: ['Engagement Makeup', 'Before & After'],
    alt: 'Bronze and gold embroidered lehenga reception glam makeup',
    framing: 'top',
  },
  {
    id: 'gal-25',
    src: gallery25AfterTeal,
    title: 'Teal Embellished Engagement Look',
    caption: 'Refined engagement glam paired with diamond jewelry.',
    category: 'Engagement Makeup',
    secondaryCategories: ['Reception Looks', 'Before & After'],
    alt: 'Teal embellished engagement gown makeup look',
    framing: 'top',
  },
  {
    id: 'gal-10',
    src: gallery10BlueSaree1,
    title: 'Royal Blue Velvet Saree Glam',
    caption: 'Evening party makeup with sleek bun & crisp saree pleats.',
    category: 'Party Makeup',
    secondaryCategories: ['Reception Looks'],
    alt: 'Royal blue velvet saree party makeup portrait',
    framing: 'top',
  },
  {
    id: 'gal-11',
    src: gallery11BlueSaree2,
    title: 'Blue Velvet Saree — Close Look',
    caption: 'Smooth matte skin base & smoky kohl eye finishing.',
    category: 'Party Makeup',
    alt: 'Close portrait of blue velvet saree party makeup',
    framing: 'top',
  },
  {
    id: 'gal-12',
    src: gallery12BlueSaree3,
    title: 'Blue Velvet Saree — Side Angle',
    caption: 'Customized evening party hairstyling & pearl drop setting.',
    category: 'Party Makeup',
    alt: 'Side profile party makeup in blue velvet saree',
    framing: 'top',
  },
  {
    id: 'gal-13',
    src: gallery13BlueSaree4,
    title: 'Blue Velvet Saree — Full Draping',
    caption: 'Full outfit saree draping and luminous party finish.',
    category: 'Reception Looks',
    secondaryCategories: ['Party Makeup'],
    alt: 'Full portrait of blue velvet saree draping and party makeup',
    framing: 'top',
  },
  {
    id: 'gal-21',
    src: gallery21AfterPinkSaree,
    title: 'Blush Pink Saree & Emerald Kundan',
    caption: 'Luminous party look balanced with statement green kundan set.',
    category: 'Party Makeup',
    secondaryCategories: ['Before & After', 'Engagement Makeup'],
    alt: 'Pink saree party makeup with emerald kundan necklace',
    framing: 'top',
  },
  {
    id: 'gal-23',
    src: gallery23AfterEmerald,
    title: 'Emerald Banarasi Silk Look',
    caption: 'Classic winged liner & clean Banarasi silk draping.',
    category: 'Party Makeup',
    secondaryCategories: ['Before & After'],
    alt: 'Emerald Banarasi silk saree party makeup look',
    framing: 'top',
  },
  {
    id: 'gal-27',
    src: gallery27AfterRoseParty,
    title: 'Rose Pink & Gold Festive Party',
    caption: 'Warm golden shimmer eye & satin berry lip.',
    category: 'Party Makeup',
    secondaryCategories: ['Before & After'],
    alt: 'Rose pink and gold embroidered festive party makeup',
    framing: 'top',
  },
  {
    id: 'gal-28',
    src: gallery28BlackMirrorSuit,
    title: 'Black Mirror-Work Festive Glam',
    caption: 'Clean soft-glam skin & wine lip for sangeet & cocktail nights.',
    category: 'Party Makeup',
    secondaryCategories: ['Reception Looks'],
    alt: 'Black mirror-work ethnic suit party makeup',
    framing: 'top',
  },
  {
    id: 'gal-29',
    src: gallery29MustardLehenga,
    title: 'Mustard Gold Haldi & Festive Lehenga',
    caption: 'Waterproof natural glow with braided crown hairstyling.',
    category: 'Party Makeup',
    secondaryCategories: ['Engagement Makeup'],
    alt: 'Mustard gold embroidered lehenga festive and Haldi makeup look',
    framing: 'top',
  },
  {
    id: 'gal-30',
    src: gallery30EyeProgress,
    title: 'Silver Shimmer Cut-Crease Eye Detail',
    caption: 'Precision glitter & shimmer eye blending prior to full base.',
    category: 'Before & After',
    secondaryCategories: ['HD Bridal Looks'],
    alt: 'Close-up silver shimmer eye makeup detail in studio',
    framing: 'center',
  },
];

export const STUDIO_AMBIENCE_GALLERY = [
  {
    src: home03BrushNecklace,
    alt: 'Bridal gold jewelry and rose gold makeup brushes',
  },
  {
    src: home04Highlighter,
    alt: 'Shimmer highlighter and studio blending brushes',
  },
  {
    src: home05PinkBrushes,
    alt: 'Soft pastel studio brush collection',
  },
  {
    src: home06Cosmetics,
    alt: 'Branded skin-safe studio cosmetics flatlay',
  },
  {
    src: services03PinkFlatlay,
    alt: 'Clean cosmetic tools prepared for bridal sessions',
  },
  {
    src: home07Satin,
    alt: 'Warm champagne silk ambiance backdrop',
  },
];

// Utility helper to build a pre-filled WhatsApp inquiry link
export function buildWhatsAppBookingUrl(details?: {
  name?: string;
  phone?: string;
  eventDate?: string;
  service?: string;
  location?: string;
  notes?: string;
}): string {
  if (!details || (!details.name && !details.service)) {
    return `${STUDIO_INFO.whatsappUrl}?text=${encodeURIComponent(
      'Namaste Deepika Sharma Makeup Studio & Academy! Mujhe appointment / bridal makeup inquiry karni hai.'
    )}`;
  }

  const lines = [
    'Namaste Deepika Sharma Makeup Studio & Academy,',
    'Mujhe appointment booking ki inquiry karni hai:',
    details.name ? `• Name: ${details.name}` : '',
    details.phone ? `• Mobile: ${details.phone}` : '',
    details.service ? `• Service: ${details.service}` : '',
    details.eventDate ? `• Event Date: ${details.eventDate}` : '',
    details.location ? `• Event Location: ${details.location}` : '',
    details.notes ? `• Additional Notes: ${details.notes}` : '',
  ].filter(Boolean);

  return `${STUDIO_INFO.whatsappUrl}?text=${encodeURIComponent(lines.join('\n'))}`;
}

export const DEFAULT_STUDIO_TEAM: StudioTeamCMS = {
  heading: 'Our Team',
  subheading:
    'Meet the founder and certified makeup professionals behind every bridal transformation and academy batch in Lakhpedabagh, Barabanki.',
  owner: {
    name: 'Deepika Sharma',
    designation: 'Founder, Owner & Director',
    credentials: 'Lakmé Certified Professional Makeup Artist & Cosmetologist',
    experience: '10+ Years Experience',
    location: 'Lakhpedabagh, Barabanki, Uttar Pradesh',
    bio: 'Lakmé-qualified professional makeup artist and cosmetologist with over 10 years of hands-on experience in skin-harmonized HD & Airbrush bridal artistry, engagement glam, and career-focused beauty education.',
    photoUrl: gallery06DeepikaArtist,
  },
  members: [
    {
      id: 'emp-sneha-singh',
      name: 'Sneha Singh',
      designation: 'Lead Trainer & Senior Makeup Artist',
      dateOfJoining: '2022-03-15',
      photoUrl: '',
      specialty: 'Bridal Eye Artistry & Academy Practical Training',
    },
  ],
};
