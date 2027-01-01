interface EmptyStateProps {
  message: string;
  compact?: boolean;
}

export function EmptyState({ message, compact = false }: EmptyStateProps) {
  return (
    <p
      className={`${
        compact ? 'p-6' : 'p-8'
      } text-center text-[13px] text-light-on-surface-variant rounded-[8px] bg-light-surface-container-low border border-light-outline-variant`}
    >
      {message}
    </p>
  );
}
