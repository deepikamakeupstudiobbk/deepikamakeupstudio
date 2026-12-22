import { AcademyCourseRecord } from '../types/studio';

export const DEFAULT_ACADEMY_COURSES: AcademyCourseRecord[] = [
  {
    id: 'course-basic-foundation',
    title: 'Basic Professional Makeup Artist Course (Foundation)',
    duration_weeks: 4,
    training_hours: 60,
    fee_inr: 15000,
    modules: [
      {
        weekLabel: 'Week 1',
        summary: 'Skin analysis, CTM prep, color theory, undertones, tool hygiene.',
      },
      {
        weekLabel: 'Week 2',
        summary: 'Flawless base, concealing, contouring, highlighting, natural/day makeup.',
      },
      {
        weekLabel: 'Week 3',
        summary: 'Party makeup, basic eye makeup (smokey, shimmer, soft glam), brows & liner.',
      },
      {
        weekLabel: 'Week 4',
        summary: 'Saree/dupatta draping basics, simple hairstyling (curls, blowout, basic buns) & assessment.',
      },
    ],
  },
  {
    id: 'course-advanced-bridal',
    title: 'Advanced Bridal Makeup Course',
    duration_weeks: 8,
    training_hours: 120,
    fee_inr: 32000,
    modules: [
      {
        weekLabel: 'Week 1–2',
        summary: 'HD & Dewy skin finish, sweat-proof bridal base, advanced color correction.',
      },
      {
        weekLabel: 'Week 3–4',
        summary: 'Traditional Bridal, Haldi, Mehndi, Engagement & Reception looks.',
      },
      {
        weekLabel: 'Week 5–6',
        summary: 'Advanced eye artistry (cut crease, halo eyes, glitter, arabic glam) & custom lashes.',
      },
      {
        weekLabel: 'Week 7',
        summary: 'Bridal hairstyling (traditional juda, floral buns, messy buns, waves) & veil/jewelry setting.',
      },
      {
        weekLabel: 'Week 8',
        summary: 'Complete bridal portfolio shoot (2 looks), client pricing & Instagram reels.',
      },
    ],
  },
  {
    id: 'course-pro-master',
    title: 'Pro Master Makeup & Hair Artist Course (Complete Career)',
    duration_weeks: 12,
    training_hours: 180,
    fee_inr: 50000,
    modules: [
      {
        weekLabel: 'Week 1–3',
        summary: 'Complete Foundation + skin science, product knowledge (drugstore to luxury), sanitation & vanity setup.',
      },
      {
        weekLabel: 'Week 4–6',
        summary: 'HD, Ultra-HD & Airbrush Bridal Mastery, mature & textured skin.',
      },
      {
        weekLabel: 'Week 7–9',
        summary: 'Editorial, cocktail glam, fantasy/fashion eye makeup, waterproofing.',
      },
      {
        weekLabel: 'Week 10–11',
        summary: 'Master hairstyling, regional saree draping (Gujarati, Bengali, South Indian, double-dupatta), salon management.',
      },
      {
        weekLabel: 'Week 12',
        summary: 'Live full bridal shoot, portfolio building, Instagram marketing, business setup & Certification Exam.',
      },
    ],
  },
];
