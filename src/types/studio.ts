export type PageRoute =
  | '/'
  | '/about'
  | '/services'
  | '/bridal-makeup'
  | '/party-makeup'
  | '/gallery'
  | '/transformations'
  | '/certificates'
  | '/academy'
  | '/reviews'
  | '/contact'
  | '/book'
  | '/admin'
  | '/verify';

export type GalleryCategory = string;

export interface OriginalGalleryItem {
  id: string;
  src: string;
  title: string;
  caption: string;
  category: string;
  secondaryCategories?: string[];
  alt: string;
  framing?: 'top' | 'center';
  sortOrder?: number;
  mediaType?: 'image' | 'video';
  driveFileId?: string;
}

export interface SupabaseGalleryMediaRecord {
  id: string;
  drive_file_id: string;
  preview_url: string;
  category: string;
  title: string;
  media_type: 'image' | 'video';
  folder_name?: string | null;
  created_at?: string;
}

export interface TransformationPair {
  id: string;
  title: string;
  lookType: string;
  description: string;
  beforeSrc: string;
  beforeAlt: string;
  afterSrc: string;
  afterAlt: string;
}

export interface ServiceTierItem {
  id: string;
  name: string;
  priceLabel: string;
}

export interface VerifiedServiceItem {
  id: string;
  slug: string;
  route: PageRoute;
  category?: string;
  title: string;
  subtitle: string;
  description: string;
  priceLabel?: string;
  tiers?: ServiceTierItem[];
  highlights: string[];
  image: string;
  imageAlt: string;
  enabled: boolean;
  sortOrder: number;
}

export interface AcademyModule {
  id: string;
  title: string;
  description: string;
  topics: string[];
}

export interface AcademyCourseWeekModule {
  weekLabel: string;
  summary: string;
}

export interface AcademyCourseRecord {
  id: string;
  title: string;
  duration_weeks: number;
  training_hours: number;
  fee_inr: number;
  modules: AcademyCourseWeekModule[];
  updated_at?: string;
}

export interface StudioCertificate {
  id: string;
  name: string;
  issuingOrganization: string;
  issueDate: string;
  description: string;
  fileUrl: string;
  fileType: 'image' | 'pdf';
  fileName: string;
  driveFileId?: string;
  createdAt: string;
}

export interface GeneratedCertificateRecord {
  id: string;
  certificate_no: string;
  student_name: string;
  course_name: string;
  duration: string;
  training_hours: number;
  completion_date: string;
  lead_trainer: string;
  issued_by: string;
  created_at?: string;
}

export interface GoogleReviewItem {
  id: string;
  reviewerName: string;
  rating: number;
  reviewText: string;
  reviewDate: string;
  sourceLabel?: string;
}

export interface FAQItem {
  id: string;
  question: string;
  answer: string;
}

export interface ChatbotFAQPair {
  id: string;
  question: string;
  answer: string;
}

export type BookingWorkflowStatus =
  | 'New Booking'
  | 'Pending Confirmation'
  | 'Confirmed'
  | 'Completed'
  | 'Cancelled';

export interface StudioBookingRecord {
  id: string;
  client: string;
  mobile: string;
  eventDate: string;
  package: string;
  workflowStatus: BookingWorkflowStatus;
  eventLocation?: string;
  notes?: string;
  source?: 'website' | 'chatbot' | 'admin';
  createdAt?: string;
}

export interface WebsiteContentCMS {
  businessName: string;
  heroHeadline: string;
  heroSubheading: string;
  heroImage: string;
  offerBannerText: string;
  offerBannerActive: boolean;
  aboutHeading: string;
  aboutParagraph1: string;
  aboutParagraph2: string;
  aboutImage: string;
  address: string;
  phoneDisplay: string;
  whatsappNumber: string;
  openingHours: string;
  instagramHandle: string;
  instagramUrl: string;
  facebookUrl: string;
  youtubeUrl: string;
  bookingNoteBilingual: string;
}

export interface GoogleMapsCMS {
  studioAddress: string;
  googleMapsUrl: string;
  googleMapsEmbedUrl: string;
  directionsUrl: string;
  hasCustomApiKey: boolean;
}

export interface GoogleReviewsCMS {
  heading: string;
  googleReviewWriteUrl: string;
  googleReviewAllUrl: string;
  overallRatingText: string;
  totalReviewsText: string;
  reviews: GoogleReviewItem[];
}

export interface ChatbotCMS {
  enabled: boolean;
  assistantName: string;
  welcomeMessage: string;
  languagePreference: 'Hinglish / Hindi / English' | 'Hindi Primary' | 'English Primary';
  bookingInstructions: string;
  customQaPairs: ChatbotFAQPair[];
  hasCustomProviderKey: boolean;
  aiProviderConfigured?: boolean;
}

export interface StudioAppearanceCMS {
  defaultTheme: 'dark';
  showAnnouncementBar: boolean;
}

export interface StudioOwnerProfile {
  name: string;
  designation: string;
  credentials: string;
  experience: string;
  location: string;
  bio: string;
  photoUrl: string;
}

export interface StudioTeamMember {
  id: string;
  name: string;
  designation: string;
  dateOfJoining: string;
  photoUrl: string;
  specialty?: string;
}

export interface StudioTeamCMS {
  heading: string;
  subheading: string;
  owner: StudioOwnerProfile;
  members: StudioTeamMember[];
}

export interface StudioCMSData {
  version: number;
  updatedAt: string;
  publishedAt: string;
  content: WebsiteContentCMS;
  galleryCategories: string[];
  gallery: OriginalGalleryItem[];
  deletedGalleryIds?: string[];
  transformations: TransformationPair[];
  services: VerifiedServiceItem[];
  certificates: StudioCertificate[];
  academyModules: AcademyModule[];
  academyBenefits: string[];
  faqs: FAQItem[];
  maps: GoogleMapsCMS;
  reviews: GoogleReviewsCMS;
  chatbot: ChatbotCMS;
  appearance: StudioAppearanceCMS;
  team?: StudioTeamCMS;
}

export interface ChatConversationMessage {
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
}

export interface ChatConversationLog {
  id: string;
  sessionId: string;
  startedAt: string;
  updatedAt: string;
  languageHint?: string;
  unanswered?: boolean;
  bookingRef?: string;
  messages: ChatConversationMessage[];
}

export interface AdminNotification {
  id: string;
  type: 'booking' | 'chatbot' | 'system';
  title: string;
  message: string;
  bookingId?: string;
  createdAt: string;
  read: boolean;
}

export interface ServerErrorLog {
  id: string;
  timestamp: string;
  scope: string;
  message: string;
}

export interface AdminProfileInfo {
  displayName: string;
  roleTitle: string;
  email: string;
  phone: string;
  bio: string;
  studioBranch: string;
}
