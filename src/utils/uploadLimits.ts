export const MAX_IMAGE_SIZE_MB = 2;
export const MAX_IMAGE_SIZE_BYTES = MAX_IMAGE_SIZE_MB * 1024 * 1024;

export const MAX_DOCUMENT_SIZE_MB = 5;
export const MAX_DOCUMENT_SIZE_BYTES = MAX_DOCUMENT_SIZE_MB * 1024 * 1024;

export const ALLOWED_IMAGE_ACCEPT = 'image/jpeg,image/png,image/webp,image/gif';
export const ALLOWED_DOCUMENT_ACCEPT = '.pdf,.doc,.docx,.txt,image/jpeg,image/png,image/webp';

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
