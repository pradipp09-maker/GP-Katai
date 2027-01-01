import { Reveal } from '../components/Reveal';
import { SafeImage } from '../components/SafeImage';
import { EmptyState } from '../components/ui/EmptyState';
import { PageBanner } from '../components/ui/PageBanner';
import { SITE_CONFIG } from '../config/site.config';
import { LanguageMode, PortalState } from '../data/types';

interface FinancesWorksPageProps {
  state: PortalState;
  lang: LanguageMode;
}

const STATUS_MR: Record<string, string> = {
  Completed: 'पूर्ण',
  'In Progress': 'चालू',
  Planned: 'नियोजित',
  Tendered: 'निविदा प्रक्रिया',
};

const CATEGORY_MR: Record<string, string> = {
  'Water Supply': 'पाणीपुरवठा',
  'Water & Sanitation': 'पाणी व स्वच्छता',
  Infrastructure: 'पायाभूत सुविधा',
  'Water Conservation': 'जलसंधारण',
  Sanitation: 'स्वच्छता',
  Environment: 'पर्यावरण',
  Roads: 'रस्ते',
};

export function FinancesWorksPage({ state, lang }: FinancesWorksPageProps) {
  const { content, works } = state;
  const isMr = lang === 'mr';

  return (
    <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 flex flex-col gap-5">
      <PageBanner
        eyebrow={isMr ? 'ग्रामविकास प्रकल्प' : 'Village Development'}
        title={isMr ? 'विकास कामे' : 'Development Works'}
        subtitle={
          isMr
            ? `${SITE_CONFIG.name.mr} मधील सार्वजनिक पायाभूत सुविधा प्रकल्प व सद्यस्थिती.`
            : `Public infrastructure projects and status updates across ${SITE_CONFIG.name.en}.`
        }
        rightSlot={
          <span className="text-[12px] font-mono text-accent tabular-nums">
            GP LGD: {content.gpCode}
          </span>
        }
      />

      <div className="flex items-center justify-between">
        <h2 className="font-headline text-[16px] font-semibold text-light-primary">
          {isMr ? 'चालू व पूर्ण कामे' : 'Active & Completed Works'}
        </h2>
        <span className="text-[12px] font-mono text-light-outline tabular-nums">
          {isMr ? `${works.length} कामे` : `${works.length} Works`}
        </span>
      </div>

      {works.length === 0 ? (
        <EmptyState
          message={
            isMr
              ? 'प्रशासक विभागात नोंद केल्यानंतर विकास कामे येथे दिसतील.'
              : 'Development works will appear here once added in Admin.'
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-stretch">
          {works.map((work, idx) => (
            <Reveal key={work.id} delayMs={Math.min(idx * 45, 220)} className="h-full">
              <article className="card-lift group bg-light-surface border border-light-outline-variant hover:border-light-secondary rounded-[12px] overflow-hidden flex flex-col h-full">
                <div className="overflow-hidden bg-light-surface-container">
                  <SafeImage
                    src={work.imageUrl}
                    alt={isMr ? work.titleMr : work.imageAlt}
                    className="img-zoom w-full h-44 object-cover"
                    fallbackLabel={isMr ? work.titleMr : work.titleEn}
                  />
                </div>
                <div className="p-4 flex flex-col gap-1.5 flex-1">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-semibold text-success">
                      {isMr ? STATUS_MR[work.status] || work.status : work.status}
                    </span>
                    <span className="text-light-outline">
                      {isMr ? CATEGORY_MR[work.category] || work.category : work.category}
                    </span>
                  </div>
                  <h3 className="text-[15px] font-semibold text-light-on-surface">
                    {isMr ? work.titleMr : work.titleEn}
                  </h3>
                  <p className="text-[12px] text-light-on-surface-variant tabular-nums">
                    {work.detailLine}
                  </p>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      )}

      <p className="text-[12px] text-light-outline pt-2 border-t border-light-outline-variant">
        {isMr ? SITE_CONFIG.schoolFootnote.mr : SITE_CONFIG.schoolFootnote.en}
      </p>
    </div>
  );
}
