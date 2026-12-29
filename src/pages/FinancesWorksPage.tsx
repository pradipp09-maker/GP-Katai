import { SafeImage } from '../components/SafeImage';
import { LanguageMode, PortalState } from '../data/types';

interface FinancesWorksPageProps {
  state: PortalState;
  lang: LanguageMode;
}

export function FinancesWorksPage({ state, lang }: FinancesWorksPageProps) {
  const { content, works } = state;

  return (
    <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 flex flex-col gap-5">
      {/* Compact Page Banner */}
      <section className="bg-light-primary text-light-on-primary rounded-[12px] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold text-accent uppercase tracking-wide">
            {lang === 'mr' ? 'ग्रामविकास प्रकल्प' : 'Village Development'}
          </p>
          <h1 className="font-headline text-[20px] sm:text-[22px] font-bold leading-snug mt-0.5">
            {lang === 'mr' ? 'विकास कामे' : 'Development Works'}
          </h1>
          <p className="text-[13px] text-light-primary-container mt-0.5">
            Public infrastructure projects and status updates across Katai Gram Panchayat.
          </p>
        </div>
        <span className="text-[12px] font-mono text-accent shrink-0 tabular-nums">
          GP LGD: {content.gpCode}
        </span>
      </section>

      <div className="flex items-center justify-between">
        <h2 className="font-headline text-[16px] font-semibold text-light-primary">
          {lang === 'mr' ? 'चालू व पूर्ण कामे' : 'Active & Completed Works'}
        </h2>
        <span className="text-[12px] font-mono text-light-outline tabular-nums">
          {works.length} Works
        </span>
      </div>

      {works.length === 0 ? (
        <div className="bg-light-surface border border-light-outline-variant rounded-[10px] p-10 text-center text-[13px] text-light-on-surface-variant">
          Development works will appear here once added in Admin.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-stretch">
          {works.map((work) => (
            <article
              key={work.id}
              className="bg-light-surface border border-light-outline-variant rounded-[10px] overflow-hidden flex flex-col h-full"
            >
              <SafeImage
                src={work.imageUrl}
                alt={work.imageAlt}
                className="w-full h-40 object-cover"
                fallbackLabel={work.titleEn}
              />
              <div className="p-3.5 flex flex-col gap-1.5 flex-1">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-semibold text-success">{work.status}</span>
                  <span className="font-mono text-light-outline">{work.category}</span>
                </div>
                <h3 className="text-[14px] font-semibold text-light-on-surface">
                  {lang === 'mr' ? work.titleMr : work.titleEn}
                </h3>
                <p className="text-[12px] text-light-on-surface-variant tabular-nums">
                  {work.detailLine}
                </p>
              </div>
            </article>
          ))}
        </div>
      )}

      <p className="text-[12px] text-light-outline pt-2 border-t border-light-outline-variant">
        Verified Public School: Z. P. School, Katai (Est. 1954, UDISE 27210107601).
      </p>
    </div>
  );
}
