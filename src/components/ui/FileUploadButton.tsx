import { ChangeEvent, useState } from 'react';
import { Upload } from 'lucide-react';
import { adminUploadFile } from '../../utils/api';
import {
  CloudinarySubfolder,
  UPLOAD_LIMITS,
  validateClientUpload,
} from '../../utils/uploadLimits';

export interface UploadedFileResult {
  url: string;
  filename: string;
  provider?: 'cloudinary' | 'supabase' | 'local';
  folder?: string;
  size: number;
}

interface FileUploadButtonProps {
  adminToken: string;
  kind: 'image' | 'document';
  folder?: CloudinarySubfolder;
  label: string;
  uploadingLabel?: string;
  compact?: boolean;
  showHint?: boolean;
  onUploaded: (result: UploadedFileResult) => void;
  onError?: (message: string) => void;
}

export function FileUploadButton({
  adminToken,
  kind,
  folder,
  label,
  uploadingLabel = 'Uploading...',
  compact = false,
  showHint = false,
  onUploaded,
  onError,
}: FileUploadButtonProps) {
  const [uploading, setUploading] = useState(false);
  const spec = UPLOAD_LIMITS[kind];

  const handleChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const validationError = validateClientUpload(kind, file);
    if (validationError) {
      onError?.(validationError);
      return;
    }

    setUploading(true);
    try {
      const uploaded = await adminUploadFile(adminToken, kind, file, folder);
      onUploaded({
        url: uploaded.url,
        filename: uploaded.filename,
        provider: uploaded.provider,
        folder: uploaded.folder,
        size: uploaded.size,
      });
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : kind === 'image'
            ? 'Image upload failed.'
            : 'Document upload failed.';
      onError?.(message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="inline-flex flex-wrap items-center gap-2">
      <label
        className={`inline-flex items-center gap-1.5 border bg-light-surface text-light-primary font-semibold cursor-pointer shrink-0 transition-colors hover:bg-light-surface-container ${
          compact
            ? 'px-2.5 py-1.5 rounded-[6px] border-light-outline-variant text-[11px]'
            : 'px-3 py-1.5 rounded-[7px] border-light-primary text-[12px]'
        } ${uploading ? 'opacity-60 pointer-events-none' : ''}`}
      >
        <Upload className="w-3.5 h-3.5" aria-hidden="true" />
        <span>{uploading ? uploadingLabel : label}</span>
        <input
          type="file"
          accept={spec.accept}
          disabled={uploading}
          onChange={(e) => void handleChange(e)}
          className="sr-only"
        />
      </label>
      {showHint && (
        <span className="text-[11px] text-light-on-surface-variant">{spec.label}</span>
      )}
    </div>
  );
}
