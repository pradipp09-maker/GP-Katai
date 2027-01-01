interface SectionCardHeaderProps {
  title: string;
  subtitle?: string;
  meta?: string;
}

export function SectionCardHeader({ title, subtitle, meta }: SectionCardHeaderProps) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <h2 className="text-[15px] font-semibold text-light-primary leading-snug">{title}</h2>
        {subtitle && (
          <p className="text-[12px] text-light-on-surface-variant mt-0.5 leading-relaxed">
            {subtitle}
          </p>
        )}
      </div>
      {meta && (
        <span className="font-mono text-[12px] text-light-outline tabular-nums shrink-0">
          {meta}
        </span>
      )}
    </div>
  );
}
