import type { ReactNode } from 'react';

interface PageBannerProps {
  eyebrow: string;
  title: string;
  subtitle: string;
  rightSlot?: ReactNode;
  showGridOverlay?: boolean;
}

export function PageBanner({
  eyebrow,
  title,
  subtitle,
  rightSlot,
  showGridOverlay = false,
}: PageBannerProps) {
  return (
    <section className="hero-canvas relative overflow-hidden text-light-on-primary rounded-[12px] p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
      {showGridOverlay && (
        <div
          className="hero-grid-overlay pointer-events-none absolute inset-0"
          aria-hidden="true"
        />
      )}
      <div className="relative max-w-2xl">
        <p className="text-[11px] font-semibold text-accent tracking-wide">{eyebrow}</p>
        <h1 className="font-headline text-[22px] sm:text-[24px] font-bold leading-snug mt-0.5">
          {title}
        </h1>
        <p className="text-[13px] text-light-primary-container/90 mt-1">{subtitle}</p>
      </div>
      {rightSlot && <div className="relative shrink-0">{rightSlot}</div>}
    </section>
  );
}
