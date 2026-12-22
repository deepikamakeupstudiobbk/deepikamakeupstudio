import React, { useState } from 'react';
import {
  Calendar,
  Cloud,
  Plus,
  Save,
  Trash2,
  Upload,
  UserPlus,
  Users,
} from 'lucide-react';
import { DEFAULT_STUDIO_TEAM } from '../data/originalStudioData';
import { StudioTeamCMS, StudioTeamMember } from '../types/studio';

interface OurTeamAdminTabProps {
  team: StudioTeamCMS;
  onChange: (nextTeam: StudioTeamCMS) => void;
  onSaveAndPublishTeam: (nextTeam: StudioTeamCMS) => Promise<void>;
  onOpenDrivePicker: (opts: {
    targetLabel: string;
    onSelectedUrl: (url: string) => void;
  }) => void;
  onUploadLocalFile: (file: File, onUrlReady: (url: string) => void) => void;
  onSuccess: (msg: string) => void;
  onError: (msg: string) => void;
}

export const OurTeamAdminTab: React.FC<OurTeamAdminTabProps> = ({
  team,
  onChange,
  onSaveAndPublishTeam,
  onOpenDrivePicker,
  onUploadLocalFile,
  onSuccess,
  onError,
}) => {
  const safeTeam: StudioTeamCMS = team && team.owner ? team : DEFAULT_STUDIO_TEAM;
  const [saving, setSaving] = useState(false);

  // Add New Employee form state
  const [newName, setNewName] = useState('');
  const [newDesignation, setNewDesignation] = useState('');
  const [newJoiningDate, setNewJoiningDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [newSpecialty, setNewSpecialty] = useState('');
  const [newPhotoUrl, setNewPhotoUrl] = useState('');

  const updateOwner = (patch: Partial<StudioTeamCMS['owner']>) => {
    onChange({
      ...safeTeam,
      owner: {
        ...safeTeam.owner,
        ...patch,
      },
    });
  };

  const updateMember = (id: string, patch: Partial<StudioTeamMember>) => {
    onChange({
      ...safeTeam,
      members: safeTeam.members.map((m) => (m.id === id ? { ...m, ...patch } : m)),
    });
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newDesignation.trim()) {
      onError('Please enter Employee Name and Designation.');
      return;
    }
    const member: StudioTeamMember = {
      id: `emp-${Date.now()}`,
      name: newName.trim(),
      designation: newDesignation.trim(),
      dateOfJoining: newJoiningDate || new Date().toISOString().slice(0, 10),
      photoUrl: newPhotoUrl.trim(),
      specialty: newSpecialty.trim() || undefined,
    };
    const nextTeam: StudioTeamCMS = {
      ...safeTeam,
      members: [...safeTeam.members, member],
    };
    onChange(nextTeam);
    setSaving(true);
    try {
      await onSaveAndPublishTeam(nextTeam);
      setNewName('');
      setNewDesignation('');
      setNewSpecialty('');
      setNewPhotoUrl('');
      onSuccess(`Added "${member.name}" to Our Team and published live.`);
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveMember = async (id: string, name: string) => {
    const nextTeam: StudioTeamCMS = {
      ...safeTeam,
      members: safeTeam.members.filter((m) => m.id !== id),
    };
    onChange(nextTeam);
    setSaving(true);
    try {
      await onSaveAndPublishTeam(nextTeam);
      onSuccess(`Removed "${name}" from Our Team and updated live website.`);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveClick = async () => {
    setSaving(true);
    try {
      await onSaveAndPublishTeam(safeTeam);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header & Save Action */}
      <div className="rounded-2xl border border-[#D4AF37]/30 bg-[#141210] p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.2em] text-[#E6C86E] font-semibold">
            <Users className="h-3.5 w-3.5" />
            <span>Studio Owner &amp; Staff Directory</span>
          </p>
          <h2 className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-[#FAF7F2]">
            Our Team Management
          </h2>
          <p className="mt-1 text-xs text-[#FAF7F2]/65">
            Update the Owner&apos;s passport photo and details, and manage employees with photo, designation, and date of joining.
          </p>
        </div>

        <button
          type="button"
          disabled={saving}
          onClick={handleSaveClick}
          className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-semibold btn-champagne cursor-pointer disabled:opacity-60"
        >
          <Save className="h-4 w-4" />
          <span>{saving ? 'Saving...' : 'Save & Publish Our Team'}</span>
        </button>
      </div>

      {/* Section Title & Subheading */}
      <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#141210] p-6 grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#FAF7F2]/75">
            Section Heading
          </label>
          <input
            type="text"
            value={safeTeam.heading}
            onChange={(e) => onChange({ ...safeTeam, heading: e.target.value })}
            className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3.5 py-2.5 text-sm"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#FAF7F2]/75">
            Section Subtitle
          </label>
          <input
            type="text"
            value={safeTeam.subheading}
            onChange={(e) => onChange({ ...safeTeam, subheading: e.target.value })}
            className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3.5 py-2.5 text-sm"
          />
        </div>
      </div>

      {/* Owner Details & Passport-Size Photo */}
      <div className="rounded-2xl border border-[#D4AF37]/30 bg-[#141210] p-6 space-y-5">
        <h3 className="font-display text-2xl font-semibold text-[#FAF7F2] border-b border-[#D4AF37]/15 pb-3">
          Studio Owner Profile &amp; Passport Photo
        </h3>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* Passport Photo Preview & Uploader */}
          <div className="lg:col-span-3 space-y-3">
            <div className="mx-auto w-36 aspect-[3.5/4.5] overflow-hidden rounded-xl border-2 border-[#D4AF37]/60 bg-[#0A0A0A] p-1">
              {safeTeam.owner.photoUrl ? (
                <img
                  src={safeTeam.owner.photoUrl}
                  alt={safeTeam.owner.name}
                  referrerPolicy="no-referrer"
                  className="h-full w-full rounded-lg object-cover object-top"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-xs text-[#FAF7F2]/50">
                  Passport Photo
                </div>
              )}
            </div>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() =>
                  onOpenDrivePicker({
                    targetLabel: 'Owner Passport Photo',
                    onSelectedUrl: (url) => updateOwner({ photoUrl: url }),
                  })
                }
                className="inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold btn-champagne cursor-pointer"
              >
                <Cloud className="h-3.5 w-3.5" />
                <span>Pick from Google Drive</span>
              </button>
              <label className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#D4AF37]/40 px-3 py-2 text-xs font-semibold cursor-pointer hover:border-[#D4AF37]">
                <Upload className="h-3.5 w-3.5" />
                <span>Upload Passport Photo</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      onUploadLocalFile(file, (url) => updateOwner({ photoUrl: url }));
                    }
                  }}
                />
              </label>
              {safeTeam.owner.photoUrl && (
                <button
                  type="button"
                  onClick={() => updateOwner({ photoUrl: '' })}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-rose-500/30 px-3 py-1.5 text-[11px] font-medium text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                >
                  <Trash2 className="h-3 w-3" />
                  <span>Remove Photo</span>
                </button>
              )}
            </div>
          </div>

          {/* Owner Text Details */}
          <div className="lg:col-span-9 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#FAF7F2]/75">
                Owner Name
              </label>
              <input
                type="text"
                value={safeTeam.owner.name}
                onChange={(e) => updateOwner({ name: e.target.value })}
                className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#FAF7F2]/75">
                Designation
              </label>
              <input
                type="text"
                value={safeTeam.owner.designation}
                onChange={(e) => updateOwner({ designation: e.target.value })}
                className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#FAF7F2]/75">
                Qualification / Certification
              </label>
              <input
                type="text"
                value={safeTeam.owner.credentials}
                onChange={(e) => updateOwner({ credentials: e.target.value })}
                className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#FAF7F2]/75">
                Experience
              </label>
              <input
                type="text"
                value={safeTeam.owner.experience}
                onChange={(e) => updateOwner({ experience: e.target.value })}
                className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3.5 py-2.5 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#FAF7F2]/75">
                Studio Location
              </label>
              <input
                type="text"
                value={safeTeam.owner.location}
                onChange={(e) => updateOwner({ location: e.target.value })}
                className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3.5 py-2.5 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#FAF7F2]/75">
                Owner Bio
              </label>
              <textarea
                rows={3}
                value={safeTeam.owner.bio}
                onChange={(e) => updateOwner({ bio: e.target.value })}
                className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Add New Team Employee */}
      <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#141210] p-6 space-y-4">
        <h3 className="inline-flex items-center gap-2 font-display text-2xl font-semibold text-[#FAF7F2]">
          <UserPlus className="h-5 w-5 text-[#E6C86E]" />
          <span>Add New Team Member / Employee</span>
        </h3>

        <form onSubmit={handleAddMember} className="grid grid-cols-1 gap-4 md:grid-cols-12">
          <div className="md:col-span-3">
            <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#FAF7F2]/75">
              Employee Name *
            </label>
            <input
              type="text"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g. Priya Verma"
              className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3.5 py-2.5 text-sm"
            />
          </div>
          <div className="md:col-span-3">
            <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#FAF7F2]/75">
              Designation *
            </label>
            <input
              type="text"
              required
              value={newDesignation}
              onChange={(e) => setNewDesignation(e.target.value)}
              placeholder="e.g. Senior Makeup Artist"
              className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3.5 py-2.5 text-sm"
            />
          </div>
          <div className="md:col-span-3">
            <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#FAF7F2]/75">
              Date of Joining *
            </label>
            <input
              type="date"
              required
              value={newJoiningDate}
              onChange={(e) => setNewJoiningDate(e.target.value)}
              className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3.5 py-2.5 text-sm"
            />
          </div>
          <div className="md:col-span-3">
            <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#FAF7F2]/75">
              Specialty (Optional)
            </label>
            <input
              type="text"
              value={newSpecialty}
              onChange={(e) => setNewSpecialty(e.target.value)}
              placeholder="e.g. Hair & Saree Draping"
              className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="md:col-span-12 flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-2.5">
              {newPhotoUrl && (
                <img
                  src={newPhotoUrl}
                  alt="New team member"
                  referrerPolicy="no-referrer"
                  className="h-12 w-10 rounded-lg object-cover border border-[#D4AF37]/40"
                />
              )}
              <button
                type="button"
                onClick={() =>
                  onOpenDrivePicker({
                    targetLabel: 'Employee Portrait Photo',
                    onSelectedUrl: (url) => setNewPhotoUrl(url),
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/40 px-3 py-2 text-xs font-semibold text-[#E6C86E] cursor-pointer hover:border-[#D4AF37]"
              >
                <Cloud className="h-3.5 w-3.5" />
                <span>Photo from Google Drive</span>
              </button>
              <label className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/40 px-3 py-2 text-xs font-semibold cursor-pointer hover:border-[#D4AF37]">
                <Upload className="h-3.5 w-3.5" />
                <span>Upload Local Photo</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      onUploadLocalFile(file, (url) => setNewPhotoUrl(url));
                    }
                  }}
                />
              </label>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-xs font-semibold btn-champagne cursor-pointer disabled:opacity-60"
            >
              <Plus className="h-4 w-4" />
              <span>{saving ? 'Adding...' : 'Add & Publish Team Profile'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Existing Team Members List */}
      <div className="space-y-4">
        <h3 className="font-display text-2xl font-semibold text-[#FAF7F2]">
          Current Team Members ({safeTeam.members.length})
        </h3>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {safeTeam.members.map((member) => (
            <div
              key={member.id}
              className="rounded-2xl border border-[#D4AF37]/25 bg-[#141210] p-5 flex flex-col gap-4 sm:flex-row sm:items-start"
            >
              <div className="shrink-0 space-y-2 text-center">
                <div className="mx-auto w-24 aspect-[3.5/4.5] overflow-hidden rounded-xl border border-[#D4AF37]/45 bg-[#0A0A0A]">
                  {member.photoUrl ? (
                    <img
                      src={member.photoUrl}
                      alt={member.name}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover object-top"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-xs text-[#FAF7F2]/45">
                      No Photo
                    </div>
                  )}
                </div>
                <div className="flex flex-col gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      onOpenDrivePicker({
                        targetLabel: `${member.name} Photo`,
                        onSelectedUrl: (url) => updateMember(member.id, { photoUrl: url }),
                      })
                    }
                    className="rounded-md border border-[#D4AF37]/35 px-2 py-1 text-[10px] font-semibold text-[#E6C86E] cursor-pointer"
                  >
                    Drive Photo
                  </button>
                  <label className="rounded-md border border-[#D4AF37]/25 px-2 py-1 text-[10px] font-medium cursor-pointer">
                    <span>Upload</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          onUploadLocalFile(file, (url) =>
                            updateMember(member.id, { photoUrl: url })
                          );
                        }
                      }}
                    />
                  </label>
                </div>
              </div>

              <div className="flex-1 space-y-2.5">
                <input
                  type="text"
                  value={member.name}
                  onChange={(e) => updateMember(member.id, { name: e.target.value })}
                  placeholder="Employee Name"
                  className="w-full rounded-lg border border-[#D4AF37]/25 bg-[#0A0A0A] px-3 py-1.5 text-sm font-semibold"
                />
                <input
                  type="text"
                  value={member.designation}
                  onChange={(e) => updateMember(member.id, { designation: e.target.value })}
                  placeholder="Designation"
                  className="w-full rounded-lg border border-[#D4AF37]/25 bg-[#0A0A0A] px-3 py-1.5 text-xs"
                />
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <label className="flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/25 bg-[#0A0A0A] px-2.5 py-1.5 text-xs">
                    <Calendar className="h-3.5 w-3.5 text-[#D4AF37] shrink-0" />
                    <input
                      type="date"
                      value={member.dateOfJoining}
                      onChange={(e) =>
                        updateMember(member.id, { dateOfJoining: e.target.value })
                      }
                      className="w-full bg-transparent text-xs focus:outline-none"
                    />
                  </label>
                  <input
                    type="text"
                    value={member.specialty || ''}
                    onChange={(e) => updateMember(member.id, { specialty: e.target.value })}
                    placeholder="Specialty"
                    className="w-full rounded-lg border border-[#D4AF37]/25 bg-[#0A0A0A] px-3 py-1.5 text-xs"
                  />
                </div>
                <div className="flex items-center justify-between pt-1">
                  {member.photoUrl ? (
                    <button
                      type="button"
                      onClick={() => updateMember(member.id, { photoUrl: '' })}
                      className="text-[11px] font-medium text-[#FAF7F2]/60 hover:text-rose-300 cursor-pointer"
                    >
                      Clear Photo
                    </button>
                  ) : (
                    <span />
                  )}
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleRemoveMember(member.id, member.name)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/35 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 cursor-pointer disabled:opacity-60"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Remove Profile</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
