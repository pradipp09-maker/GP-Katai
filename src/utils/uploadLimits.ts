export const MAX_IMAGE_SIZE_MB = 2;
export const MAX_IMAGE_SIZE_BYTES = MAX_IMAGE_SIZE_MB * 1024 * 1024;

export const MAX_DOCUMENT_SIZE_MB = 5;
export const MAX_DOCUMENT_SIZE_BYTES = MAX_DOCUMENT_SIZE_MB * 1024 * 1024;

export const ALLOWED_IMAGE_ACCEPT = 'image/jpeg,image/png,image/webp,image/gif';
export const ALLOWED_DOCUMENT_ACCEPT = '.pdf,.doc,.docx,.txt,image/jpeg,image/png,image/webp';

/**
 * Per-project Cloudinary subfolders.
 * Strict allow-list prevents arbitrary paths or directory traversal.
 * Every project uses:
 *   <CLOUDINARY_FOLDER>/gallery
 *   <CLOUDINARY_FOLDER>/development-works
 */
export type CloudinarySubfolder = 'gallery' | 'development-works';

export const ALLOWED_CLOUDINARY_SUBFOLDERS: readonly CloudinarySubfolder[] = [
  'gallery',
  'development-works',
];

export const DEFAULT_CLOUDINARY_PROJECT_FOLDER = 'katai-gp';

export function isAllowedCloudinarySubfolder(value: unknown): value is CloudinarySubfolder {
  return (
    typeof value === 'string' &&
    ALLOWED_CLOUDINARY_SUBFOLDERS.includes(value as CloudinarySubfolder)
  );
}

export function sanitizeCloudinaryProjectFolder(
  raw: string,
  fallback = DEFAULT_CLOUDINARY_PROJECT_FOLDER
): string {
  const cleaned = String(raw || '')
    .trim()
    .split('/')
    .map((segment) =>
      segment
        .replace(/[^a-zA-Z0-9_-]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 48)
    )
    .filter((segment) => segment.length > 0 && segment !== '.' && segment !== '..')
    .slice(0, 2)
    .join('/');
  return cleaned || fallback;
}

export function resolveCloudinaryFolder(
  baseProjectFolder: string,
  subfolder: CloudinarySubfolder = 'gallery'
): string {
  const safeBase = sanitizeCloudinaryProjectFolder(baseProjectFolder);
  const safeSub: CloudinarySubfolder = isAllowedCloudinarySubfolder(subfolder)
    ? subfolder
    : 'gallery';
  return `${safeBase}/${safeSub}`;
}

export const IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
] as const;

export const DOCUMENT_MIME_TYPES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain',
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
] as const;

export const UPLOAD_LIMITS = {
  image: {
    maxMb: MAX_IMAGE_SIZE_MB,
    maxBytes: MAX_IMAGE_SIZE_BYTES,
    accept: ALLOWED_IMAGE_ACCEPT,
    label: `JPG, PNG, WebP, GIF · Max ${MAX_IMAGE_SIZE_MB} MB`,
    allowedExtensions: ['.jpg', '.jpeg', '.png', '.webp', '.gif'],
  },
  document: {
    maxMb: MAX_DOCUMENT_SIZE_MB,
    maxBytes: MAX_DOCUMENT_SIZE_BYTES,
    accept: ALLOWED_DOCUMENT_ACCEPT,
    label: `PDF, DOC, DOCX, TXT, JPG, PNG · Max ${MAX_DOCUMENT_SIZE_MB} MB`,
    allowedExtensions: ['.pdf', '.doc', '.docx', '.txt', '.jpg', '.jpeg', '.png', '.webp'],
  },
} as const;

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function validateClientUpload(
  kind: 'image' | 'document',
  file: { name: string; size: number; type: string }
): string | null {
  const spec = UPLOAD_LIMITS[kind];
  if (file.size <= 0) {
    return 'Selected file is empty.';
  }
  if (file.size > spec.maxBytes) {
    return `${kind === 'image' ? 'Image' : 'Document'} is too large (${formatFileSize(file.size)}). Maximum allowed size is ${spec.maxMb} MB.`;
  }
  const lowerName = file.name.toLowerCase();
  const hasValidExt = spec.allowedExtensions.some((ext) => lowerName.endsWith(ext));
  const mimeList: readonly string[] = kind === 'image' ? IMAGE_MIME_TYPES : DOCUMENT_MIME_TYPES;
  const hasValidMime = file.type ? mimeList.includes(file.type.toLowerCase()) : false;
  if (!hasValidExt && !hasValidMime) {
    return kind === 'image'
      ? 'Unsupported image format. Please choose JPG, PNG, WebP, or GIF.'
      : 'Unsupported document format. Please choose PDF, DOC, DOCX, TXT, JPG, or PNG.';
  }
  return null;
}
