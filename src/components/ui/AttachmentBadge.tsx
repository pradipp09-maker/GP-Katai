import { FileText, X } from 'lucide-react';

interface AttachmentBadgeProps {
  url: string;
  name?: string;
  onRemove?: () => void;
  compact?: boolean;
}

export function AttachmentBadge({
  url,
  name = 'Attached Document',
  onRemove,
  compact = false,
}: AttachmentBadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-[6px] bg-light-surface border border-light-outline-variant text-light-on-surface ${
        compact ? 'px-2 py-1 text-[11px]' : 'px-2.5 py-1 text-[12px]'
      }`}
    >
      <FileText className="w-3.5 h-3.5 text-light-secondary shrink-0" aria-hidden="true" />
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className={`hover:underline truncate ${compact ? 'max-w-[160px]' : 'max-w-[200px]'}`}
      >
        {name}
      </a>
      {onRemove && (
        <button
          type="button"
          aria-label="Remove attached document"
          onClick={onRemove}
          className="text-light-error cursor-pointer"
        >
          <X className={compact ? 'w-3 h-3' : 'w-3.5 h-3.5'} aria-hidden="true" />
        </button>
      )}
    </span>
  );
}
