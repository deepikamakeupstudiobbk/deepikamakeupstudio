import { createClient } from '@supabase/supabase-js';
import { STUDIO_CONFIG } from '../config';
import { DEFAULT_ACADEMY_COURSES } from '../data/academyCoursesData';
import {
  AcademyCourseRecord,
  GeneratedCertificateRecord,
  SupabaseGalleryMediaRecord,
} from '../types/studio';

export const supabase = createClient(
  STUDIO_CONFIG.VITE_SUPABASE_URL,
  STUDIO_CONFIG.VITE_SUPABASE_ANON_KEY
);

// ---------------- GALLERY MEDIA (Supabase: gallery_media) ----------------

export async function fetchSupabaseGalleryMedia(): Promise<SupabaseGalleryMediaRecord[]> {
  const { data, error } = await supabase
    .from('gallery_media')
    .select('id, drive_file_id, preview_url, category, title, media_type, folder_name, created_at')
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(error.message);
  }
  return (data || []) as SupabaseGalleryMediaRecord[];
}

export async function saveSupabaseGalleryMedia(payload: {
  drive_file_id: string;
  preview_url: string;
  category: string;
  title: string;
  media_type: 'image' | 'video';
  folder_name?: string | null;
}): Promise<SupabaseGalleryMediaRecord> {
  // Check if record with this drive_file_id + category already exists to avoid duplicate clutter
  const { data: existing } = await supabase
    .from('gallery_media')
    .select('id')
    .eq('drive_file_id', payload.drive_file_id)
    .maybeSingle();

  if (existing?.id) {
    const { data, error } = await supabase
      .from('gallery_media')
      .update({
        preview_url: payload.preview_url,
        category: payload.category,
        title: payload.title,
        media_type: payload.media_type,
        folder_name: payload.folder_name || null,
      })
      .eq('id', existing.id)
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data as SupabaseGalleryMediaRecord;
  }

  const { data, error } = await supabase
    .from('gallery_media')
    .insert({
      drive_file_id: payload.drive_file_id,
      preview_url: payload.preview_url,
      category: payload.category,
      title: payload.title,
      media_type: payload.media_type,
      folder_name: payload.folder_name || null,
    })
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }
  return data as SupabaseGalleryMediaRecord;
}

export async function deleteSupabaseGalleryMediaByDriveId(driveFileId: string): Promise<void> {
  const { error } = await supabase
    .from('gallery_media')
    .delete()
    .eq('drive_file_id', driveFileId);
  if (error) throw new Error(error.message);
}

export async function deleteSupabaseGalleryMediaById(id: string): Promise<void> {
  const { error } = await supabase.from('gallery_media').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

// ---------------- CERTIFICATES (Supabase: certificates) ----------------

export async function fetchSupabaseCertificates(): Promise<GeneratedCertificateRecord[]> {
  const { data, error } = await supabase
    .from('certificates')
    .select(
      'id, certificate_no, student_name, course_name, duration, training_hours, completion_date, lead_trainer, issued_by, created_at'
    )
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(error.message);
  }
  return (data || []) as GeneratedCertificateRecord[];
}

export async function getNextCertificateNumber(year = 2026): Promise<string> {
  const prefix = `DSA-${year}-`;
  const { data, error } = await supabase
    .from('certificates')
    .select('certificate_no')
    .ilike('certificate_no', `${prefix}%`);

  if (error || !data || data.length === 0) {
    return `${prefix}001`;
  }

  let maxNum = 0;
  for (const row of data) {
    const raw = String((row as { certificate_no?: string }).certificate_no || '');
    const match = raw.match(/DSA-\d{4}-(\d+)/i);
    if (match && match[1]) {
      const parsed = parseInt(match[1], 10);
      if (Number.isFinite(parsed) && parsed > maxNum) {
        maxNum = parsed;
      }
    }
  }
  const nextNum = String(maxNum + 1).padStart(3, '0');
  return `${prefix}${nextNum}`;
}

export async function saveSupabaseCertificate(payload: {
  certificate_no: string;
  student_name: string;
  course_name: string;
  duration: string;
  training_hours: number;
  completion_date: string;
  lead_trainer: string;
  issued_by: string;
}): Promise<GeneratedCertificateRecord> {
  const cleanNo = payload.certificate_no.trim().toUpperCase();

  const { data: existing } = await supabase
    .from('certificates')
    .select('id')
    .eq('certificate_no', cleanNo)
    .maybeSingle();

  if (existing?.id) {
    const { data, error } = await supabase
      .from('certificates')
      .update({
        ...payload,
        certificate_no: cleanNo,
      })
      .eq('id', existing.id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as GeneratedCertificateRecord;
  }

  const { data, error } = await supabase
    .from('certificates')
    .insert({
      ...payload,
      certificate_no: cleanNo,
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as GeneratedCertificateRecord;
}

export async function fetchCertificateByNumber(
  certNo: string
): Promise<GeneratedCertificateRecord | null> {
  const cleanNo = decodeURIComponent(certNo).trim();
  if (!cleanNo) return null;

  const { data, error } = await supabase
    .from('certificates')
    .select(
      'id, certificate_no, student_name, course_name, duration, training_hours, completion_date, lead_trainer, issued_by, created_at'
    )
    .ilike('certificate_no', cleanNo)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return (data as GeneratedCertificateRecord | null) || null;
}

export async function deleteSupabaseCertificate(id: string): Promise<void> {
  const { error } = await supabase.from('certificates').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

// ---------------- ACADEMY COURSES (Supabase: academy_courses) ----------------

export async function fetchAcademyCoursesFromSupabase(): Promise<AcademyCourseRecord[]> {
  const { data, error } = await supabase
    .from('academy_courses')
    .select('id, title, duration_weeks, training_hours, fee_inr, modules, updated_at')
    .order('duration_weeks', { ascending: true });

  if (error) {
    throw new Error(error.message);
  }

  if (!data || data.length === 0) {
    // Seed default Barabanki courses if empty (best-effort)
    try {
      const seeded = await seedDefaultAcademyCoursesInSupabase();
      return seeded;
    } catch {
      return DEFAULT_ACADEMY_COURSES;
    }
  }

  return data.map((row) => ({
    id: String(row.id),
    title: String(row.title),
    duration_weeks: Number(row.duration_weeks) || 4,
    training_hours: Number(row.training_hours) || 60,
    fee_inr: Number(row.fee_inr) || 15000,
    modules: Array.isArray(row.modules) ? row.modules : [],
    updated_at: row.updated_at ? String(row.updated_at) : undefined,
  }));
}

export async function seedDefaultAcademyCoursesInSupabase(): Promise<AcademyCourseRecord[]> {
  const now = new Date().toISOString();
  const rows = DEFAULT_ACADEMY_COURSES.map((c) => ({
    id: c.id,
    title: c.title,
    duration_weeks: c.duration_weeks,
    training_hours: c.training_hours,
    fee_inr: c.fee_inr,
    modules: c.modules,
    updated_at: now,
  }));

  const { data, error } = await supabase
    .from('academy_courses')
    .upsert(rows, { onConflict: 'id' })
    .select();

  if (error) throw new Error(error.message);
  return (data || rows) as AcademyCourseRecord[];
}

export async function saveAcademyCourseToSupabase(
  course: AcademyCourseRecord
): Promise<AcademyCourseRecord> {
  const payload = {
    id: course.id,
    title: course.title,
    duration_weeks: Number(course.duration_weeks) || 1,
    training_hours: Number(course.training_hours) || 10,
    fee_inr: Number(course.fee_inr) || 0,
    modules: course.modules,
    updated_at: new Date().toISOString(),
  };

  const { data, error } = await supabase
    .from('academy_courses')
    .upsert(payload, { onConflict: 'id' })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as AcademyCourseRecord;
}

export async function saveAllAcademyCoursesToSupabase(
  courses: AcademyCourseRecord[]
): Promise<AcademyCourseRecord[]> {
  const now = new Date().toISOString();
  const rows = courses.map((c) => ({
    id: c.id,
    title: c.title,
    duration_weeks: Number(c.duration_weeks) || 1,
    training_hours: Number(courseHoursSafe(c.training_hours)),
    fee_inr: Number(c.fee_inr) || 0,
    modules: c.modules,
    updated_at: now,
  }));

  const { data, error } = await supabase
    .from('academy_courses')
    .upsert(rows, { onConflict: 'id' })
    .select();

  if (error) throw new Error(error.message);
  return ((data || rows) as AcademyCourseRecord[]).sort(
    (a, b) => a.duration_weeks - b.duration_weeks
  );
}

function courseHoursSafe(val: unknown): number {
  const n = Number(val);
  return Number.isFinite(n) && n > 0 ? n : 60;
}

export async function deleteAcademyCourseFromSupabase(id: string): Promise<void> {
  const { error } = await supabase.from('academy_courses').delete().eq('id', id);
  if (error) throw new Error(error.message);
}
