interface EmptyStateProps {
  message: string;
  description?: string;
  compact?: boolean;
}

export function EmptyState({ message, description, compact = false }: EmptyStateProps) {
  return (
    <div
      className={`${
        compact ? 'p-6' : 'p-8'
      } text-center rounded-[8px] bg-light-surface-container-low border border-light-outline-variant flex flex-col items-center gap-1`}
    >
      <p className="text-[13px] font-medium text-light-on-surface-variant">{message}</p>
      {description && (
        <p className="text-[12px] text-light-outline max-w-md">{description}</p>
      )}
    </div>
  );
}
