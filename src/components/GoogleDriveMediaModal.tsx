import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Check,
  Cloud,
  FileVideo,
  Folder,
  FolderPlus,
  Image as ImageIcon,
  Link2,
  Loader2,
  LogIn,
  LogOut,
  RefreshCw,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { STUDIO_CONFIG } from '../config';
import { handleStudioImageError, resolveStudioImageUrl } from '../lib/assetUrl';
import {
  buildDrivePreviewUrl,
  createDriveFolder,
  deleteDriveFile,
  DriveFolderItem,
  DriveMediaItem,
  ensureDriveFilePublicRead,
  extractDriveFileId,
  getStoredDriveToken,
  listDriveFolders,
  listDriveMediaFiles,
  signInWithGoogleDrive,
  signOutGoogleDrive,
  uploadFileToDrive,
} from '../lib/googleDrive';
import {
  deleteSupabaseGalleryMediaByDriveId,
  saveSupabaseGalleryMedia,
} from '../lib/supabaseClient';
import { SupabaseGalleryMediaRecord } from '../types/studio';

export interface SelectedDriveMediaResult {
  driveFileId: string;
  previewUrl: string;
  title: string;
  category: string;
  mediaType: 'image' | 'video';
  folderName?: string;
  supabaseRecord?: SupabaseGalleryMediaRecord;
}

export interface SelectedDrivePairResult {
  before: SelectedDriveMediaResult;
  after: SelectedDriveMediaResult;
  title: string;
}

interface GoogleDriveMediaModalProps {
  open: boolean;
  onClose: () => void;
  categories: string[];
  defaultCategory?: string;
  targetLabel?: string;
  allowVideo?: boolean;
  onSelectMedia: (media: SelectedDriveMediaResult) => void;
  onSelectPair?: (pair: SelectedDrivePairResult) => void;
}

export const GoogleDriveMediaModal: React.FC<GoogleDriveMediaModalProps> = ({
  open,
  onClose,
  categories,
  defaultCategory = 'Bridal Makeup',
  targetLabel = 'Studio Media',
  allowVideo = true,
  onSelectMedia,
  onSelectPair,
}) => {
  const [driveConnected, setDriveConnected] = useState<boolean>(() => Boolean(getStoredDriveToken()));
  const [connecting, setConnecting] = useState(false);
  const [loadingDrive, setLoadingDrive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [savingSelection, setSavingSelection] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteFile, setConfirmDeleteFile] = useState<DriveMediaItem | null>(null);

  const [allFolders, setAllFolders] = useState<DriveFolderItem[]>([]);
  const [selectedFolderId, setSelectedFolderId] = useState<string>('ALL');
  const [mediaFiles, setMediaFiles] = useState<DriveMediaItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [newFolderName, setNewFolderName] = useState('');
  const [creatingFolder, setCreatingFolder] = useState(false);

  const [selectedCategory, setSelectedCategory] = useState<string>(defaultCategory);
  const [customTitle, setCustomTitle] = useState('');

  // Manual Paste Fallback state
  const [activeMode, setActiveMode] = useState<'drive' | 'manual'>('drive');
  const [manualInput, setManualInput] = useState('');
  const [manualTitle, setManualTitle] = useState('');
  const [manualMediaType, setManualMediaType] = useState<'image' | 'video'>('image');
  const [manualSaving, setManualSaving] = useState(false);

  // 2-Step Before & After Pair Mode state
  const [pairBefore, setPairBefore] = useState<SelectedDriveMediaResult | null>(null);
  const [pairAfter, setPairAfter] = useState<SelectedDriveMediaResult | null>(null);
  const [savingPair, setSavingPair] = useState(false);

  const isBeforeAfterPairMode =
    Boolean(onSelectPair) && selectedCategory.trim().toLowerCase() === 'before & after';

  const [statusNotice, setStatusNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  useEffect(() => {
    if (open) {
      setSelectedCategory(defaultCategory || categories[0] || 'Bridal Makeup');
      setDriveConnected(Boolean(getStoredDriveToken()));
      setPairBefore(null);
      setPairAfter(null);
      setStatusNotice(null);
    }
  }, [open, defaultCategory, categories]);

  const loadDriveContents = useCallback(async (folderId: string) => {
    if (!getStoredDriveToken()) return;
    setLoadingDrive(true);
    setStatusNotice(null);
    try {
      const [folders, files] = await Promise.all([
        listDriveFolders(),
        listDriveMediaFiles(folderId),
      ]);
      setAllFolders(folders);
      setMediaFiles(files);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to fetch Google Drive files.';
      setStatusNotice({ type: 'err', text: msg });
      if (/401|unauthorized|invalid credentials|connect google drive/i.test(msg)) {
        setDriveConnected(false);
      }
    } finally {
      setLoadingDrive(false);
    }
  }, []);

  useEffect(() => {
    if (open && driveConnected && activeMode === 'drive') {
      loadDriveContents(selectedFolderId);
    }
  }, [open, driveConnected, activeMode, selectedFolderId, loadDriveContents]);

  const handleConnectDrive = async (forceAccountSelect = false) => {
    setConnecting(true);
    setStatusNotice(null);
    try {
      await signInWithGoogleDrive(forceAccountSelect);
      setDriveConnected(true);
      await loadDriveContents(selectedFolderId);
    } catch (err) {
      setStatusNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Google Drive OAuth sign-in failed.',
      });
    } finally {
      setConnecting(false);
    }
  };

  const handleDisconnectDrive = () => {
    signOutGoogleDrive();
    setDriveConnected(false);
    setMediaFiles([]);
    setAllFolders([]);
    setStatusNotice({ type: 'ok', text: 'Disconnected Google Drive session.' });
  };

  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newFolderName.trim();
    if (!clean) return;
    setCreatingFolder(true);
    setStatusNotice(null);
    try {
      const parent =
        selectedFolderId !== 'ALL' && selectedFolderId !== 'root' ? selectedFolderId : undefined;
      const folder = await createDriveFolder(clean, parent);
      setAllFolders((prev) => [...prev, folder].sort((a, b) => a.name.localeCompare(b.name)));
      setSelectedFolderId(folder.id);
      setNewFolderName('');
      setStatusNotice({ type: 'ok', text: `Folder "${folder.name}" created in Google Drive.` });
    } catch (err) {
      setStatusNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to create folder.',
      });
    } finally {
      setCreatingFolder(false);
    }
  };

  const handleUploadToDrive = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    setStatusNotice(null);
    try {
      const targetFolder =
        selectedFolderId !== 'ALL' && selectedFolderId !== 'root' ? selectedFolderId : undefined;
      const uploadedItems: DriveMediaItem[] = [];
      for (let i = 0; i < files.length; i++) {
        const created = await uploadFileToDrive(files[i], targetFolder);
        uploadedItems.push(created);
      }
      setMediaFiles((prev) => [...uploadedItems, ...prev]);
      setStatusNotice({
        type: 'ok',
        text: `${uploadedItems.length} file(s) uploaded to Google Drive (${STUDIO_CONFIG.ADMIN_GDRIVE_EMAIL}). Click any item to use & sync to Supabase.`,
      });
    } catch (err) {
      setStatusNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed uploading file to Google Drive.',
      });
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteDriveItem = async (file: DriveMediaItem) => {
    setDeletingId(file.id);
    setStatusNotice(null);
    try {
      await deleteDriveFile(file.id);
      try {
        await deleteSupabaseGalleryMediaByDriveId(file.id);
      } catch {
        // Ignore if not yet in Supabase
      }
      setMediaFiles((prev) => prev.filter((f) => f.id !== file.id));
      setConfirmDeleteFile(null);
      setStatusNotice({ type: 'ok', text: `Deleted "${file.name}" from Google Drive.` });
    } catch (err) {
      setStatusNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Could not delete Drive file.',
      });
    } finally {
      setDeletingId(null);
    }
  };

  const currentFolderName = useMemo(() => {
    if (selectedFolderId === 'ALL') return 'All Drive Media';
    if (selectedFolderId === 'root') return 'My Drive (Root)';
    return allFolders.find((f) => f.id === selectedFolderId)?.name || 'Selected Folder';
  }, [selectedFolderId, allFolders]);

  const handleSaveSelectedPair = async () => {
    if (!pairBefore || !pairAfter || !onSelectPair) return;
    setSavingPair(true);
    setStatusNotice(null);
    try {
      const resolvedPairTitle =
        customTitle.trim() ||
        pairAfter.title ||
        pairBefore.title ||
        'Bridal Transformation';

      try {
        await saveSupabaseGalleryMedia({
          drive_file_id: pairAfter.driveFileId,
          preview_url: pairAfter.previewUrl,
          category: 'Before & After',
          title: resolvedPairTitle,
          media_type: 'image',
          folder_name: pairAfter.folderName || currentFolderName,
        });
      } catch {
        // Pair is still saved inside CMS draft/publish snapshot
      }

      onSelectPair({
        before: pairBefore,
        after: pairAfter,
        title: resolvedPairTitle,
      });
      setPairBefore(null);
      setPairAfter(null);
      setCustomTitle('');
      onClose();
    } catch (err) {
      setStatusNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed saving Before & After pair.',
      });
    } finally {
      setSavingPair(false);
    }
  };

  const handlePickDriveFile = async (file: DriveMediaItem) => {
    if ((!allowVideo || isBeforeAfterPairMode) && file.mediaType === 'video') {
      setStatusNotice({
        type: 'err',
        text: isBeforeAfterPairMode
          ? 'Please choose an image file for Before & After comparison pairs.'
          : 'Please choose an image file for this slot (videos are supported in Image Gallery).',
      });
      return;
    }

    setSavingSelection(file.id);
    setStatusNotice(null);
    try {
      await ensureDriveFilePublicRead(file.id);
      const previewUrl = buildDrivePreviewUrl(file.id, file.mediaType);
      const resolvedTitle =
        customTitle.trim() ||
        file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim() ||
        'Studio Look';

      // In 2-Step Before & After Pair Mode, stage Step 1 (BEFORE) -> Step 2 (AFTER)
      if (isBeforeAfterPairMode && onSelectPair) {
        const picked: SelectedDriveMediaResult = {
          driveFileId: file.id,
          previewUrl,
          title: resolvedTitle,
          category: 'Before & After',
          mediaType: 'image',
          folderName: currentFolderName,
        };
        if (!pairBefore) {
          setPairBefore(picked);
          setStatusNotice({
            type: 'ok',
            text: `Step 1 complete! BEFORE photo selected ("${resolvedTitle}"). Now click the AFTER photo.`,
          });
        } else if (!pairAfter) {
          setPairAfter(picked);
          setStatusNotice({
            type: 'ok',
            text: `Step 2 complete! Both photos ready. Tap "✓ Save Pair to Before & After" above.`,
          });
        } else {
          setPairAfter(picked);
          setStatusNotice({
            type: 'ok',
            text: `AFTER photo replaced ("${resolvedTitle}"). Tap "✓ Save Pair to Before & After" above.`,
          });
        }
        return;
      }

      let supabaseRecord: SupabaseGalleryMediaRecord | undefined;
      try {
        supabaseRecord = await saveSupabaseGalleryMedia({
          drive_file_id: file.id,
          preview_url: previewUrl,
          category: selectedCategory || 'Bridal Makeup',
          title: resolvedTitle,
          media_type: file.mediaType,
          folder_name: currentFolderName,
        });
      } catch (sbErr) {
        // Still allow selecting even if Supabase RLS blocks, but notify clearly
        setStatusNotice({
          type: 'err',
          text: `Selected from Drive, but Supabase sync reported: ${
            sbErr instanceof Error ? sbErr.message : 'error'
          }`,
        });
      }

      onSelectMedia({
        driveFileId: file.id,
        previewUrl,
        title: resolvedTitle,
        category: selectedCategory || 'Bridal Makeup',
        mediaType: file.mediaType,
        folderName: currentFolderName,
        supabaseRecord,
      });
      setCustomTitle('');
      onClose();
    } catch (err) {
      setStatusNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed selecting Drive media.',
      });
    } finally {
      setSavingSelection(null);
    }
  };

  const handleManualPasteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const fileId = extractDriveFileId(manualInput);
    if (!fileId) {
      setStatusNotice({
        type: 'err',
        text: 'Could not extract a valid Google Drive File ID from that link.',
      });
      return;
    }
    if (!allowVideo && manualMediaType === 'video') {
      setStatusNotice({
        type: 'err',
        text: 'Please choose an Image link for this slot.',
      });
      return;
    }

    setManualSaving(true);
    setStatusNotice(null);
    try {
      await ensureDriveFilePublicRead(fileId);
      const previewUrl = buildDrivePreviewUrl(fileId, manualMediaType);
      const cleanTitle =
        manualTitle.trim() ||
        (manualMediaType === 'video' ? 'Studio Video Showcase' : 'Studio Makeup Portrait');

      if (isBeforeAfterPairMode && onSelectPair) {
        const picked: SelectedDriveMediaResult = {
          driveFileId: fileId,
          previewUrl,
          title: cleanTitle,
          category: 'Before & After',
          mediaType: 'image',
          folderName: 'Manual Link',
        };
        if (!pairBefore) {
          setPairBefore(picked);
          setStatusNotice({
            type: 'ok',
            text: 'Step 1 complete! BEFORE photo linked. Now paste or select the AFTER photo.',
          });
        } else {
          setPairAfter(picked);
          setStatusNotice({
            type: 'ok',
            text: 'Step 2 complete! Tap "✓ Save Pair to Before & After" above.',
          });
        }
        setManualInput('');
        setManualTitle('');
        return;
      }

      let supabaseRecord: SupabaseGalleryMediaRecord | undefined;
      try {
        supabaseRecord = await saveSupabaseGalleryMedia({
          drive_file_id: fileId,
          preview_url: previewUrl,
          category: selectedCategory || 'Bridal Makeup',
          title: cleanTitle,
          media_type: manualMediaType,
          folder_name: 'Manual Link',
        });
      } catch (sbErr) {
        setStatusNotice({
          type: 'err',
          text: `Linked Drive ID, but Supabase sync reported: ${
            sbErr instanceof Error ? sbErr.message : 'error'
          }`,
        });
      }

      onSelectMedia({
        driveFileId: fileId,
        previewUrl,
        title: cleanTitle,
        category: selectedCategory || 'Bridal Makeup',
        mediaType: manualMediaType,
        folderName: 'Manual Link',
        supabaseRecord,
      });
      setManualInput('');
      setManualTitle('');
      onClose();
    } finally {
      setManualSaving(false);
    }
  };

  const filteredFiles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return mediaFiles.filter((f) => {
      if (!allowVideo && f.mediaType === 'video') return false;
      if (!q) return true;
      return f.name.toLowerCase().includes(q);
    });
  }, [mediaFiles, searchQuery, allowVideo]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Google Drive Media Manager"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 sm:p-5 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-[#D4AF37]/40 bg-[#141210] text-[#FAF7F2] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D4AF37]/25 bg-[#0A0A0A] px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#D4AF37]/15 text-[#E6C86E]">
              <Cloud className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#FAF7F2]">
                Google Drive Media Manager
              </h2>
              <p className="text-[11px] text-[#E6C86E]">
                Target: <span className="font-semibold">{targetLabel}</span> · Account:{' '}
                {STUDIO_CONFIG.ADMIN_GDRIVE_EMAIL}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-xl border border-[#D4AF37]/30 bg-[#141210] p-1 text-xs">
              <button
                type="button"
                onClick={() => setActiveMode('drive')}
                className={`rounded-lg px-3 py-1.5 font-medium cursor-pointer transition-colors ${
                  activeMode === 'drive'
                    ? 'bg-[#D4AF37] text-[#141210] font-semibold'
                    : 'text-[#FAF7F2]/75 hover:text-[#FAF7F2]'
                }`}
              >
                Browse Drive
              </button>
              <button
                type="button"
                onClick={() => setActiveMode('manual')}
                className={`rounded-lg px-3 py-1.5 font-medium cursor-pointer transition-colors ${
                  activeMode === 'manual'
                    ? 'bg-[#D4AF37] text-[#141210] font-semibold'
                    : 'text-[#FAF7F2]/75 hover:text-[#FAF7F2]'
                }`}
              >
                Paste Drive Link / ID
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Google Drive Media Manager"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 hover:border-[#D4AF37] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Category + Title Selection Strip */}
        <div className="grid grid-cols-1 gap-3 border-b border-[#D4AF37]/15 bg-[#191612] px-5 py-3 sm:grid-cols-12 sm:items-center">
          <div className="sm:col-span-5 flex items-center gap-2">
            <label className="text-[11px] font-semibold uppercase tracking-wider text-[#FAF7F2]/70 shrink-0">
              Supabase Category:
            </label>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="flex-1 rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3 py-1.5 text-xs"
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-7 flex items-center gap-2">
            <label className="text-[11px] font-semibold uppercase tracking-wider text-[#FAF7F2]/70 shrink-0">
              {isBeforeAfterPairMode ? 'Look Title:' : 'Optional Title:'}
            </label>
            <input
              type="text"
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              placeholder={
                isBeforeAfterPairMode
                  ? 'e.g. HD Bridal Transformation'
                  : 'Leave blank to use file name automatically'
              }
              className="flex-1 rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A] px-3 py-1.5 text-xs"
            />
          </div>
        </div>

        {/* 2-Step Before & After Pair Mode Banner */}
        {isBeforeAfterPairMode && (
          <div className="border-b border-[#D4AF37]/30 bg-gradient-to-r from-[#1A1610] via-[#221C11] to-[#1A1610] px-5 py-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => pairBefore && setPairBefore(null)}
                  title={pairBefore ? 'Click to change BEFORE photo' : undefined}
                  className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 font-semibold transition-colors cursor-pointer ${
                    pairBefore
                      ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-300'
                      : 'border-[#E6C86E] bg-[#D4AF37]/20 text-[#E6C86E]'
                  }`}
                >
                  {pairBefore ? (
                    <img
                      src={resolveStudioImageUrl(pairBefore.previewUrl)}
                      alt="Selected BEFORE"
                      referrerPolicy="no-referrer"
                      className="h-6 w-6 rounded object-cover object-top"
                    />
                  ) : (
                    <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#D4AF37] text-[10px] font-bold text-[#141210]">
                      1
                    </span>
                  )}
                  <span>
                    {pairBefore ? '✓ BEFORE Selected' : 'Step 1: Select BEFORE Photo'}
                  </span>
                </button>

                <span className="text-[#D4AF37]/70 font-bold">→</span>

                <button
                  type="button"
                  onClick={() => pairAfter && setPairAfter(null)}
                  title={pairAfter ? 'Click to change AFTER photo' : undefined}
                  className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 font-semibold transition-colors cursor-pointer ${
                    pairAfter
                      ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-300'
                      : pairBefore
                      ? 'border-[#E6C86E] bg-[#D4AF37]/20 text-[#E6C86E]'
                      : 'border-white/15 bg-white/5 text-[#FAF7F2]/55'
                  }`}
                >
                  {pairAfter ? (
                    <img
                      src={resolveStudioImageUrl(pairAfter.previewUrl)}
                      alt="Selected AFTER"
                      referrerPolicy="no-referrer"
                      className="h-6 w-6 rounded object-cover object-top"
                    />
                  ) : (
                    <span className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-current text-[10px] font-bold">
                      2
                    </span>
                  )}
                  <span>
                    {pairAfter ? '✓ AFTER Selected' : 'Step 2: Select AFTER Photo'}
                  </span>
                </button>
              </div>

              <button
                type="button"
                disabled={!pairBefore || !pairAfter || savingPair}
                onClick={handleSaveSelectedPair}
                className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold btn-champagne cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {savingPair ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Check className="h-3.5 w-3.5" />
                )}
                <span>{savingPair ? 'Saving Pair...' : '✓ Save Pair to Before & After'}</span>
              </button>
            </div>
          </div>
        )}

        {statusNotice && (
          <div
            className={`mx-5 mt-3 flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs ${
              statusNotice.type === 'ok'
                ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
                : 'border-rose-500/35 bg-rose-500/10 text-rose-300'
            }`}
          >
            <span>{statusNotice.text}</span>
            <button type="button" onClick={() => setStatusNotice(null)} className="cursor-pointer">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {activeMode === 'manual' ? (
            <form
              onSubmit={handleManualPasteSubmit}
              className="mx-auto max-w-2xl rounded-2xl border border-[#D4AF37]/25 bg-[#0A0A0A] p-6 space-y-4"
            >
              <div>
                <h3 className="font-display text-xl font-semibold text-[#FAF7F2]">
                  Paste Google Drive Share Link or File ID
                </h3>
                <p className="mt-1 text-xs text-[#FAF7F2]/65">
                  Ensure the file in Google Drive ({STUDIO_CONFIG.ADMIN_GDRIVE_EMAIL}) has &ldquo;Anyone with the link can view&rdquo; enabled. Selecting saves directly to Supabase <code className="font-mono text-[#E6C86E]">gallery_media</code>.
                </p>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#FAF7F2]/75">
                  Google Drive Share URL or File ID *
                </label>
                <input
                  type="text"
                  required
                  value={manualInput}
                  onChange={(e) => setManualInput(e.target.value)}
                  placeholder="https://drive.google.com/file/d/FILE_ID/view or FILE_ID"
                  className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#141210] px-3.5 py-2.5 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#FAF7F2]/75">
                    Media Title
                  </label>
                  <input
                    type="text"
                    value={manualTitle}
                    onChange={(e) => setManualTitle(e.target.value)}
                    placeholder="e.g. Royal Bridal Look"
                    className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#141210] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#FAF7F2]/75">
                    Media Type
                  </label>
                  <select
                    value={manualMediaType}
                    onChange={(e) => setManualMediaType(e.target.value as 'image' | 'video')}
                    className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#141210] px-3.5 py-2.5 text-sm"
                  >
                    <option value="image">Image (Photo)</option>
                    {allowVideo && <option value="video">Video (Drive Embed)</option>}
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-white/15 px-4 py-2.5 text-xs font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={manualSaving}
                  className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-semibold btn-champagne cursor-pointer disabled:opacity-60"
                >
                  <Link2 className="h-4 w-4" />
                  <span>{manualSaving ? 'Syncing...' : 'Save & Use Drive Media'}</span>
                </button>
              </div>
            </form>
          ) : !driveConnected ? (
            <div className="mx-auto max-w-lg rounded-2xl border border-[#D4AF37]/30 bg-[#0A0A0A] p-8 text-center space-y-4">
              <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-[#D4AF37]/15 text-[#E6C86E]">
                <Cloud className="h-7 w-7" />
              </div>
              <h3 className="font-display text-2xl font-semibold text-[#FAF7F2]">
                Connect Studio Google Drive
              </h3>
              <p className="text-sm leading-relaxed text-[#FAF7F2]/75">
                Sign in with <strong className="text-[#E6C86E]">{STUDIO_CONFIG.ADMIN_GDRIVE_EMAIL}</strong> to browse all folders, create folders, upload photos/videos, delete files, and sync directly to Supabase.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  disabled={connecting}
                  onClick={() => handleConnectDrive(false)}
                  className="inline-flex items-center gap-2 rounded-full px-6 py-3 text-xs font-semibold uppercase tracking-wider btn-champagne cursor-pointer disabled:opacity-60"
                >
                  {connecting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <LogIn className="h-4 w-4" />
                  )}
                  <span>
                    {connecting ? 'Connecting...' : `Sign in as ${STUDIO_CONFIG.ADMIN_GDRIVE_EMAIL}`}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveMode('manual')}
                  className="inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/35 px-4 py-3 text-xs font-medium text-[#FAF7F2]/85 hover:border-[#D4AF37] cursor-pointer"
                >
                  <Link2 className="h-3.5 w-3.5" />
                  <span>Or Paste Link Manually</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              {/* Left Sidebar: Folders & Create Folder */}
              <div className="lg:col-span-4 space-y-4">
                <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#0A0A0A] p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[#E6C86E]">
                      Google Drive Folders
                    </h3>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => loadDriveContents(selectedFolderId)}
                        title="Refresh Drive"
                        className="rounded-lg border border-[#D4AF37]/30 p-1.5 text-xs hover:border-[#D4AF37] cursor-pointer"
                      >
                        <RefreshCw className={`h-3.5 w-3.5 ${loadingDrive ? 'animate-spin' : ''}`} />
                      </button>
                      <button
                        type="button"
                        onClick={handleDisconnectDrive}
                        title="Sign out Google Drive"
                        className="rounded-lg border border-rose-500/30 p-1.5 text-xs text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Create New Folder */}
                  <form onSubmit={handleCreateFolder} className="flex gap-1.5">
                    <input
                      type="text"
                      value={newFolderName}
                      onChange={(e) => setNewFolderName(e.target.value)}
                      placeholder="New folder name..."
                      className="flex-1 rounded-lg border border-[#D4AF37]/30 bg-[#141210] px-2.5 py-1.5 text-xs"
                    />
                    <button
                      type="submit"
                      disabled={creatingFolder || !newFolderName.trim()}
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold btn-champagne cursor-pointer disabled:opacity-50"
                    >
                      <FolderPlus className="h-3.5 w-3.5" />
                      <span>Create</span>
                    </button>
                  </form>

                  <div className="max-h-[340px] space-y-1 overflow-y-auto pr-1">
                    <button
                      type="button"
                      onClick={() => setSelectedFolderId('ALL')}
                      className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium cursor-pointer ${
                        selectedFolderId === 'ALL'
                          ? 'bg-[#D4AF37]/20 text-[#E6C86E] font-semibold'
                          : 'text-[#FAF7F2]/80 hover:bg-[#191612]'
                      }`}
                    >
                      <Cloud className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">All Media Files</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedFolderId('root')}
                      className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium cursor-pointer ${
                        selectedFolderId === 'root'
                          ? 'bg-[#D4AF37]/20 text-[#E6C86E] font-semibold'
                          : 'text-[#FAF7F2]/80 hover:bg-[#191612]'
                      }`}
                    >
                      <Folder className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">My Drive (Root)</span>
                    </button>

                    {allFolders.map((folder) => (
                      <button
                        key={folder.id}
                        type="button"
                        onClick={() => setSelectedFolderId(folder.id)}
                        className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium cursor-pointer ${
                          selectedFolderId === folder.id
                            ? 'bg-[#D4AF37]/20 text-[#E6C86E] font-semibold'
                            : 'text-[#FAF7F2]/80 hover:bg-[#191612]'
                        }`}
                      >
                        <Folder className="h-3.5 w-3.5 shrink-0 text-[#D4AF37]" />
                        <span className="truncate">{folder.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right Panel: Upload + Media Grid */}
              <div className="lg:col-span-8 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#D4AF37]/25 bg-[#0A0A0A] p-3.5">
                  <div className="relative flex-1 min-w-[180px]">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#FAF7F2]/50" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={`Search in ${currentFolderName}...`}
                      className="w-full rounded-xl border border-[#D4AF37]/25 bg-[#141210] pl-8 pr-3 py-2 text-xs"
                    />
                  </div>

                  <label className="inline-flex min-h-[44px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold btn-champagne cursor-pointer">
                    {uploading ? (
                      <Loader2 className="h-4 w-4 animate-spin shrink-0" />
                    ) : (
                      <Upload className="h-4 w-4 shrink-0" />
                    )}
                    <span>
                      {uploading ? 'Uploading to Drive...' : 'Upload Photo / Video'}
                    </span>
                    <input
                      type="file"
                      multiple
                      accept={allowVideo ? 'image/*,video/*' : 'image/*'}
                      className="hidden"
                      onChange={(e) => {
                        handleUploadToDrive(e.target.files);
                        e.target.value = '';
                      }}
                    />
                  </label>
                </div>

                {loadingDrive ? (
                  <div className="flex flex-col items-center justify-center rounded-2xl border border-[#D4AF37]/20 bg-[#0A0A0A] py-16 text-center">
                    <Loader2 className="h-7 w-7 animate-spin text-[#E6C86E]" />
                    <p className="mt-3 text-xs text-[#FAF7F2]/70">
                      Loading media from {currentFolderName}...
                    </p>
                  </div>
                ) : filteredFiles.length === 0 ? (
                  <div className="rounded-2xl border border-[#D4AF37]/20 bg-[#0A0A0A] py-14 text-center px-4">
                    <ImageIcon className="mx-auto h-8 w-8 text-[#D4AF37]/60" />
                    <p className="mt-3 text-sm font-medium text-[#FAF7F2]">
                      No matching media in {currentFolderName}
                    </p>
                    <p className="mt-1 text-xs text-[#FAF7F2]/60">
                      Upload new photos or videos above, or pick another folder on the left.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
                    {filteredFiles.map((file) => {
                      const isSelecting = savingSelection === file.id;
                      const isConfirmingDel = confirmDeleteFile?.id === file.id;
                      return (
                        <div
                          key={file.id}
                          className="flex flex-col overflow-hidden rounded-2xl border border-[#D4AF37]/25 bg-[#0A0A0A]"
                        >
                          <div className="relative aspect-[4/3] w-full bg-[#1B1814] overflow-hidden">
                            {file.thumbnailLink || file.mediaType === 'image' ? (
                              <img
                                src={
                                  file.thumbnailLink
                                    ? file.thumbnailLink.replace(/=s\d+$/, '=s600')
                                    : resolveStudioImageUrl(file.id)
                                }
                                alt={file.name}
                                referrerPolicy="no-referrer"
                                onError={(e) =>
                                  handleStudioImageError(
                                    e,
                                    file.id,
                                    buildDrivePreviewUrl(file.id, 'image'),
                                    file.id
                                  )
                                }
                                className="h-full w-full object-cover object-top"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center text-[#E6C86E]">
                                {file.mediaType === 'video' ? (
                                  <FileVideo className="h-8 w-8" />
                                ) : (
                                  <ImageIcon className="h-8 w-8" />
                                )}
                              </div>
                            )}
                            <span className="absolute left-2 top-2 rounded-md bg-black/75 px-2 py-0.5 text-[10px] font-semibold uppercase text-[#E6C86E]">
                              {file.mediaType}
                            </span>
                          </div>

                          <div className="flex flex-1 flex-col p-3 space-y-2.5">
                            <p className="truncate text-xs font-medium text-[#FAF7F2]" title={file.name}>
                              {file.name}
                            </p>

                            {isConfirmingDel ? (
                              <div className="flex items-center gap-1.5 pt-1">
                                <button
                                  type="button"
                                  disabled={deletingId === file.id}
                                  onClick={() => handleDeleteDriveItem(file)}
                                  className="flex-1 rounded-lg bg-rose-600 px-2 py-1.5 text-[11px] font-semibold text-white cursor-pointer"
                                >
                                  {deletingId === file.id ? 'Deleting...' : 'Confirm Delete'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteFile(null)}
                                  className="rounded-lg border border-white/15 px-2 py-1.5 text-[11px] cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <div className="mt-auto flex items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={isSelecting}
                                  onClick={() => handlePickDriveFile(file)}
                                  className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold btn-champagne cursor-pointer disabled:opacity-60"
                                >
                                  {isSelecting ? (
                                    <Loader2 className="h-3 w-3 animate-spin" />
                                  ) : (
                                    <Check className="h-3 w-3" />
                                  )}
                                  <span>
                                    {isSelecting
                                      ? 'Syncing...'
                                      : isBeforeAfterPairMode
                                      ? pairBefore?.driveFileId === file.id
                                        ? '✓ BEFORE'
                                        : pairAfter?.driveFileId === file.id
                                        ? '✓ AFTER'
                                        : !pairBefore
                                        ? 'Pick as BEFORE'
                                        : 'Pick as AFTER'
                                      : 'Select & Sync'}
                                  </span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteFile(file)}
                                  title="Delete from Google Drive"
                                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-rose-500/35 text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
