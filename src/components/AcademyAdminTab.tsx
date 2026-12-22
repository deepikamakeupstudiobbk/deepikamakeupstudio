import React, { useEffect, useState } from 'react';
import { GraduationCap, Loader2, Plus, RefreshCw, RotateCcw, Save, Trash2 } from 'lucide-react';
import { DEFAULT_ACADEMY_COURSES } from '../data/academyCoursesData';
import {
  deleteAcademyCourseFromSupabase,
  fetchAcademyCoursesFromSupabase,
  saveAllAcademyCoursesToSupabase,
  seedDefaultAcademyCoursesInSupabase,
} from '../lib/supabaseClient';
import { AcademyCourseRecord } from '../types/studio';

interface AcademyAdminTabProps {
  courses: AcademyCourseRecord[];
  onCoursesUpdated: (courses: AcademyCourseRecord[]) => void;
  onSuccess: (msg: string) => void;
  onError: (msg: string) => void;
}

export const AcademyAdminTab: React.FC<AcademyAdminTabProps> = ({
  courses,
  onCoursesUpdated,
  onSuccess,
  onError,
}) => {
  const [localCourses, setLocalCourses] = useState<AcademyCourseRecord[]>(() =>
    courses.length > 0 ? courses : DEFAULT_ACADEMY_COURSES
  );
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (courses.length > 0) {
      setLocalCourses(courses);
    }
  }, [courses]);

  const handleRefreshFromSupabase = async () => {
    setLoading(true);
    try {
      const fetched = await fetchAcademyCoursesFromSupabase();
      setLocalCourses(fetched);
      onCoursesUpdated(fetched);
      onSuccess('Loaded latest Academy courses from Supabase.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to load Academy courses.');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveAll = async () => {
    setSaving(true);
    try {
      const saved = await saveAllAcademyCoursesToSupabase(localCourses);
      setLocalCourses(saved);
      onCoursesUpdated(saved);
      onSuccess('Academy courses, pricing & weekly modules synced to Supabase!');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed saving Academy courses to Supabase.');
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefaults = async () => {
    setSaving(true);
    try {
      const seeded = await seedDefaultAcademyCoursesInSupabase();
      setLocalCourses(seeded);
      onCoursesUpdated(seeded);
      onSuccess('Restored default Barabanki Academy pricing & weekly modules in Supabase.');
    } catch (err) {
      setLocalCourses(DEFAULT_ACADEMY_COURSES);
      onCoursesUpdated(DEFAULT_ACADEMY_COURSES);
      onError(err instanceof Error ? err.message : 'Supabase reset failed; loaded local defaults.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddCourse = () => {
    const newCourse: AcademyCourseRecord = {
      id: `course-${Date.now()}`,
      title: 'New Makeup Academy Course',
      duration_weeks: 4,
      training_hours: 60,
      fee_inr: 15000,
      modules: [
        { weekLabel: 'Week 1', summary: 'Skin prep, product knowledge, and hygiene basics.' },
      ],
    };
    setLocalCourses((prev) => [...prev, newCourse]);
  };

  const handleDeleteCourse = async (courseId: string) => {
    try {
      await deleteAcademyCourseFromSupabase(courseId);
    } catch {
      // Proceed removing locally if not yet stored
    }
    const next = localCourses.filter((c) => c.id !== courseId);
    setLocalCourses(next);
    onCoursesUpdated(next);
    onSuccess('Course removed.');
  };

  const updateCourse = (id: string, patch: Partial<AcademyCourseRecord>) => {
    setLocalCourses((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-2xl border border-[#D4AF37]/25 bg-[#141210] p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.2em] text-[#E6C86E] font-semibold">
            <GraduationCap className="h-3.5 w-3.5" />
            <span>Supabase Cloud Synced · Barabanki Pricing</span>
          </p>
          <h2 className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-[#FAF7F2]">
            Academy Courses &amp; Weekly Modules
          </h2>
          <p className="text-xs text-[#FAF7F2]/65">
            Edit course names, durations, training hours, INR prices, and weekly curriculum modules. Saves directly to Supabase <code className="font-mono text-[#E6C86E]">academy_courses</code>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleRefreshFromSupabase}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#D4AF37]/30 px-3 py-2 text-xs font-medium hover:border-[#D4AF37] cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Reload</span>
          </button>

          <button
            type="button"
            onClick={handleResetDefaults}
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#D4AF37]/30 px-3 py-2 text-xs font-medium hover:border-[#D4AF37] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Seed Barabanki Defaults</span>
          </button>

          <button
            type="button"
            onClick={handleAddCourse}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#D4AF37]/40 px-3.5 py-2 text-xs font-semibold text-[#E6C86E] hover:border-[#D4AF37] cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Course</span>
          </button>

          <button
            type="button"
            onClick={handleSaveAll}
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold btn-champagne cursor-pointer disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            <span>{saving ? 'Saving...' : 'Save Courses to Supabase'}</span>
          </button>
        </div>
      </div>

      <div className="space-y-6">
        {localCourses.map((course) => (
          <div
            key={course.id}
            className="rounded-2xl border border-[#D4AF37]/25 bg-[#141210] p-6 space-y-4"
          >
            <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
              <div className="md:col-span-6">
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#FAF7F2]/70">
                  Course Title
                </label>
                <input
                  type="text"
                  value={course.title}
                  onChange={(e) => updateCourse(course.id, { title: e.target.value })}
                  className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3.5 py-2 text-sm font-semibold"
                />
              </div>

              <div className="md:col-span-2">
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#FAF7F2]/70">
                  Duration (Weeks)
                </label>
                <input
                  type="number"
                  min={1}
                  value={course.duration_weeks}
                  onChange={(e) =>
                    updateCourse(course.id, { duration_weeks: Number(e.target.value) || 1 })
                  }
                  className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3 py-2 text-sm tabular-nums"
                />
              </div>

              <div className="md:col-span-2">
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#FAF7F2]/70">
                  Hours
                </label>
                <input
                  type="number"
                  min={1}
                  value={course.training_hours}
                  onChange={(e) =>
                    updateCourse(course.id, { training_hours: Number(e.target.value) || 1 })
                  }
                  className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3 py-2 text-sm tabular-nums"
                />
              </div>

              <div className="md:col-span-2">
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#FAF7F2]/70">
                  Fee (₹ INR)
                </label>
                <input
                  type="number"
                  min={0}
                  step={500}
                  value={course.fee_inr}
                  onChange={(e) =>
                    updateCourse(course.id, { fee_inr: Number(e.target.value) || 0 })
                  }
                  className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3 py-2 text-sm font-semibold text-[#E6C86E] tabular-nums"
                />
              </div>
            </div>

            {/* Weekly Modules */}
            <div className="rounded-xl border border-[#D4AF37]/20 bg-[#0A0A0A]/70 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#E6C86E]">
                  Weekly Modules ({course.modules.length})
                </span>
                <button
                  type="button"
                  onClick={() =>
                    updateCourse(course.id, {
                      modules: [
                        ...course.modules,
                        { weekLabel: `Week ${course.modules.length + 1}`, summary: '' },
                      ],
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-[#D4AF37]/35 px-2.5 py-1 text-[11px] font-medium hover:border-[#D4AF37] cursor-pointer"
                >
                  <Plus className="h-3 w-3" />
                  <span>Add Week Module</span>
                </button>
              </div>

              <div className="space-y-2.5">
                {course.modules.map((mod, mIdx) => (
                  <div key={mIdx} className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                    <input
                      type="text"
                      value={mod.weekLabel}
                      onChange={(e) => {
                        const nextMods = [...course.modules];
                        nextMods[mIdx] = { ...mod, weekLabel: e.target.value };
                        updateCourse(course.id, { modules: nextMods });
                      }}
                      placeholder="Week 1"
                      className="sm:col-span-3 rounded-lg border border-[#D4AF37]/25 bg-[#141210] px-3 py-2 text-xs font-semibold text-[#E6C86E]"
                    />
                    <input
                      type="text"
                      value={mod.summary}
                      onChange={(e) => {
                        const nextMods = [...course.modules];
                        nextMods[mIdx] = { ...mod, summary: e.target.value };
                        updateCourse(course.id, { modules: nextMods });
                      }}
                      placeholder="Curriculum topics for this week..."
                      className="sm:col-span-8 rounded-lg border border-[#D4AF37]/25 bg-[#141210] px-3 py-2 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const nextMods = course.modules.filter((_, i) => i !== mIdx);
                        updateCourse(course.id, { modules: nextMods });
                      }}
                      className="sm:col-span-1 inline-flex h-8 items-center justify-center rounded-lg border border-rose-500/30 text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                      aria-label="Remove module"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {localCourses.length > 1 && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => handleDeleteCourse(course.id)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-rose-400 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Delete Course</span>
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
