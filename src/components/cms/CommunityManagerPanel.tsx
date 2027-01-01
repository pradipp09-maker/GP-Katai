import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Check, CloudUpload, Pencil, Plus, Trash2, X } from 'lucide-react';
import { GalleryCategory, GalleryItem, PortalState } from '../../data/types';
import {
  fetchAdminStorageStatus,
  migrateImagesToCloudinary,
  StorageStatusResponse,
} from '../../utils/api';
import { SafeImage } from '../SafeImage';
import { EmptyState } from '../ui/EmptyState';
import { FileUploadButton, UploadedFileResult } from '../ui/FileUploadButton';
import { SectionCardHeader } from '../ui/SectionCardHeader';

interface CommunityManagerPanelProps {
  state: PortalState;
  adminToken: string;
  onAddGalleryItem: (item: Omit<GalleryItem, 'id'>) => void;
  onUpdateGalleryItem: (item: GalleryItem) => void;
  onDeleteGalleryItem: (id: string) => void;
  onNotify?: (msg: string, type?: 'success' | 'info') => void;
  onMigrated?: () => Promise<void> | void;
}

const GALLERY_CATEGORIES: GalleryCategory[] = [
  'GP Office',
  'Gram Sabha',
  'Mahila Sabha',
  'Tree Plantation',
  'National Days',
  'Works',
];

export function CommunityManagerPanel({
  state,
  adminToken,
  onAddGalleryItem,
  onUpdateGalleryItem,
  onDeleteGalleryItem,
  onNotify,
  onMigrated,
}: CommunityManagerPanelProps) {
  const [galTitleEn, setGalTitleEn] = useState('');
  const [galCategory, setGalCategory] = useState<GalleryCategory>('Gram Sabha');
  const [galUrl, setGalUrl] = useState('');
  const [galCaption, setGalCaption] = useState('');
  const [uploadError, setUploadError] = useState('');
  const [editingPhoto, setEditingPhoto] = useState<GalleryItem | null>(null);
  const [storageStatus, setStorageStatus] = useState<StorageStatusResponse | null>(null);
  const [migrating, setMigrating] = useState(false);

  const loadStorageStatus = useCallback(async () => {
    try {
      const status = await fetchAdminStorageStatus(adminToken);
      setStorageStatus(status);
    } catch {
      // Non-blocking status check
    }
  }, [adminToken]);

  useEffect(() => {
    void loadStorageStatus();
  }, [loadStorageStatus, state.gallery.length]);

  const handleMigrateImages = async () => {
    setMigrating(true);
    setUploadError('');
    try {
      const result = await migrateImagesToCloudinary(adminToken);
      const summary = `Migrated ${result.uploadedCount} image(s) to Cloudinary (${result.updatedGalleryCount} gallery, ${result.updatedWorksCount} works updated).`;
      onNotify?.(
        result.failed.length > 0 ? `${summary} ${result.failed.length} failed.` : summary,
        result.failed.length > 0 ? 'info' : 'success'
      );
      await loadStorageStatus();
      await onMigrated?.();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Migration failed.';
      setUploadError(message);
      onNotify?.(message, 'info');
    } finally {
      setMigrating(false);
    }
  };

  const handleUploaded = (uploaded: UploadedFileResult, target: 'new' | 'edit') => {
    setUploadError('');
    if (target === 'new') {
      setGalUrl(uploaded.url);
      if (!galTitleEn.trim()) {
        setGalTitleEn(uploaded.filename.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '));
      }
    } else {
      setEditingPhoto((prev) => (prev ? { ...prev, imageUrl: uploaded.url } : null));
    }
    const folderLabel = uploaded.folder
      ? `Cloudinary (${uploaded.folder})`
      : uploaded.provider === 'cloudinary'
        ? 'Cloudinary'
        : 'local storage';
    onNotify?.(`Uploaded to ${folderLabel}: ${uploaded.filename}`);
    void loadStorageStatus();
  };

  const handleUploadError = (message: string) => {
    setUploadError(message);
    onNotify?.(message, 'info');
  };

  const handleGallerySubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!galTitleEn.trim() || !galUrl.trim()) return;
    onAddGalleryItem({
      titleEn: galTitleEn.trim(),
      titleMr: galTitleEn.trim(),
      category: galCategory,
      imageUrl: galUrl.trim(),
      caption: galCaption.trim() || 'Uploaded by Admin.',
      eventDate: new Date().toLocaleDateString('en-GB'),
    });
    setGalTitleEn('');
    setGalUrl('');
    setGalCaption('');
    setUploadError('');
  };

  const handleSavePhotoEdit = () => {
    if (!editingPhoto || !editingPhoto.titleEn.trim() || !editingPhoto.imageUrl.trim()) return;
    onUpdateGalleryItem({
      ...editingPhoto,
      titleEn: editingPhoto.titleEn.trim(),
      titleMr: editingPhoto.titleEn.trim(),
      imageUrl: editingPhoto.imageUrl.trim(),
      caption: editingPhoto.caption.trim(),
    });
    setEditingPhoto(null);
  };

  return (
    <section className="bg-light-surface border border-light-outline-variant rounded-[10px] p-5 flex flex-col gap-4">
      <SectionCardHeader
        title="Photo Gallery"
        subtitle="Upload image files directly (max 2 MB each) or paste an image URL to display on the public Gallery page."
        meta={`${state.gallery.length} Photos`}
      />

      {storageStatus && (
        <div className="px-3.5 py-2.5 rounded-[8px] bg-light-surface-container-low border border-light-outline-variant flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="text-[12px] text-light-on-surface-variant leading-relaxed">
            <span className="font-semibold text-light-primary">
              Images:{' '}
              {storageStatus.cloudinaryConfigured
                ? `Cloudinary (${storageStatus.cloudinaryProjectFolder || 'project'}/gallery)`
                : 'Local storage'}
            </span>
            {' · '}
            <span className="font-semibold text-light-primary">
              Database:{' '}
              {storageStatus.mongoDbConfigured
                ? 'MongoDB Atlas'
                : storageStatus.supabaseDbConfigured
                  ? 'Supabase'
                  : 'Preview mode'}
            </span>
            {storageStatus.cloudinaryConfigured &&
              (storageStatus.unmigratedDbCount > 0 || storageStatus.localUploadCount > 0) && (
                <span className="block mt-0.5">
                  {storageStatus.unmigratedDbCount} portal image(s) and{' '}
                  {storageStatus.localUploadCount} uploaded file(s) ready to move to Cloudinary
                  (sorted into <span className="font-mono">gallery/</span> and{' '}
                  <span className="font-mono">development-works/</span>).
                </span>
              )}
          </div>
          {storageStatus.cloudinaryConfigured &&
            (storageStatus.unmigratedDbCount > 0 || storageStatus.localUploadCount > 0) && (
              <button
                type="button"
                disabled={migrating}
                onClick={() => void handleMigrateImages()}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-[7px] bg-light-primary text-light-on-primary text-[12px] font-semibold cursor-pointer shrink-0 disabled:opacity-60"
              >
                <CloudUpload className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{migrating ? 'Migrating...' : 'Send Existing Images to Cloudinary'}</span>
              </button>
            )}
        </div>
      )}

      {uploadError && (
        <div className="p-3 rounded-[8px] bg-light-error-container text-on-error-container text-[12px]">
          {uploadError}
        </div>
      )}

      {state.gallery.length === 0 ? (
        <EmptyState
          compact
          message="No photos added yet. Use the form below to upload or add your first photo."
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {state.gallery.map((g) => {
            const isEditing = editingPhoto?.id === g.id;
            if (isEditing && editingPhoto) {
              return (
                <div
                  key={g.id}
                  className="p-3 rounded-[8px] bg-light-surface-container-low border border-light-primary flex flex-col gap-2"
                >
                  <input
                    type="text"
                    aria-label="Edit photo title"
                    value={editingPhoto.titleEn}
                    onChange={(e) =>
                      setEditingPhoto({ ...editingPhoto, titleEn: e.target.value })
                    }
                    className="px-2.5 py-1.5 rounded-[6px] border border-light-outline-variant bg-light-surface text-[12px]"
                  />
                  <select
                    aria-label="Edit photo category"
                    value={editingPhoto.category}
                    onChange={(e) =>
                      setEditingPhoto({
                        ...editingPhoto,
                        category: e.target.value as GalleryCategory,
                      })
                    }
                    className="px-2.5 py-1.5 rounded-[6px] border border-light-outline-variant bg-light-surface text-[12px]"
                  >
                    {GALLERY_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      aria-label="Edit photo URL"
                      value={editingPhoto.imageUrl}
                      onChange={(e) =>
                        setEditingPhoto({ ...editingPhoto, imageUrl: e.target.value })
                      }
                      className="flex-1 min-w-0 px-2.5 py-1.5 rounded-[6px] border border-light-outline-variant bg-light-surface text-[12px]"
                    />
                    <FileUploadButton
                      adminToken={adminToken}
                      kind="image"
                      folder="gallery"
                      label="File"
                      uploadingLabel="..."
                      compact
                      onUploaded={(res) => handleUploaded(res, 'edit')}
                      onError={handleUploadError}
                    />
                  </div>
                  <input
                    type="text"
                    aria-label="Edit photo caption"
                    value={editingPhoto.caption}
                    onChange={(e) =>
                      setEditingPhoto({ ...editingPhoto, caption: e.target.value })
                    }
                    placeholder="Caption"
                    className="px-2.5 py-1.5 rounded-[6px] border border-light-outline-variant bg-light-surface text-[12px]"
                  />
                  <div className="flex justify-end gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={handleSavePhotoEdit}
                      aria-label="Save photo changes"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[6px] bg-light-primary text-light-on-primary text-[11px] font-semibold cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingPhoto(null)}
                      aria-label="Cancel editing photo"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[6px] border border-light-outline-variant text-light-on-surface text-[11px] font-medium cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                      Cancel
                    </button>
                  </div>
                </div>
              );
            }
            return (
              <div
                key={g.id}
                className="p-3 rounded-[8px] bg-light-surface-container-low border border-light-outline-variant flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <SafeImage
                    src={g.imageUrl}
                    alt={g.titleEn}
                    className="w-10 h-10 rounded-[6px] object-cover border border-light-outline-variant shrink-0 bg-light-surface-container"
                    fallbackLabel=""
                  />
                  <div className="min-w-0">
                    <p className="text-[13px] font-semibold text-light-on-surface truncate">
                      {g.titleEn}
                    </p>
                    <p className="text-[11px] text-light-outline">
                      {g.category} · {g.eventDate}
                    </p>
                  </div>
                </div>
                <div className="inline-flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => setEditingPhoto({ ...g })}
                    aria-label={`Edit photo ${g.titleEn}`}
                    className="p-1.5 rounded-[6px] text-light-primary hover:bg-light-surface-container cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteGalleryItem(g.id)}
                    aria-label={`Remove photo ${g.titleEn}`}
                    className="p-1.5 rounded-[6px] text-light-error hover:bg-light-error-container/40 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <form
        onSubmit={handleGallerySubmit}
        className="p-4 rounded-[8px] bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[13px] font-semibold text-light-primary">Add New Photo</p>
          <FileUploadButton
            adminToken={adminToken}
            kind="image"
            folder="gallery"
            label="Upload Image File"
            showHint
            onUploaded={(res) => handleUploaded(res, 'new')}
            onError={handleUploadError}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          <input
            type="text"
            required
            value={galTitleEn}
            onChange={(e) => setGalTitleEn(e.target.value)}
            placeholder="Photo title"
            className="px-3 py-2 rounded-[7px] border border-light-outline-variant bg-light-surface text-[12px]"
          />
          <select
            value={galCategory}
            onChange={(e) => setGalCategory(e.target.value as GalleryCategory)}
            className="px-3 py-2 rounded-[7px] border border-light-outline-variant bg-light-surface text-[12px]"
          >
            {GALLERY_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <input
            type="text"
            required
            value={galUrl}
            onChange={(e) => setGalUrl(e.target.value)}
            placeholder="Uploaded path or https://..."
            className="px-3 py-2 rounded-[7px] border border-light-outline-variant bg-light-surface text-[12px]"
          />
          <input
            type="text"
            value={galCaption}
            onChange={(e) => setGalCaption(e.target.value)}
            placeholder="Short caption (optional)"
            className="px-3 py-2 rounded-[7px] border border-light-outline-variant bg-light-surface text-[12px]"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-[7px] bg-light-primary text-light-on-primary text-[12px] font-semibold cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            Add Photo
          </button>
        </div>

        {galUrl && (
          <div className="flex items-center gap-3 pt-1">
            <SafeImage
              src={galUrl}
              alt="Preview"
              className="w-16 h-12 rounded-[6px] object-cover border border-light-outline-variant bg-light-surface"
              fallbackLabel=""
            />
            <span className="text-[11px] font-mono text-light-on-surface-variant truncate">
              {galUrl}
            </span>
          </div>
        )}
      </form>
    </section>
  );
}
