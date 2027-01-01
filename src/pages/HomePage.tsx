import { ArrowRight } from 'lucide-react';
import { Reveal } from '../components/Reveal';
import { SafeImage } from '../components/SafeImage';
import { SITE_CONFIG } from '../config/site.config';
import { VILLAGE_IMAGES } from '../data/defaultState';
import { LanguageMode, PageRoute, PortalState, ServicesTab } from '../data/types';

interface HomePageProps {
  state: PortalState;
  lang: LanguageMode;
  onNavigate: (page: PageRoute, sectionId?: string) => void;
  onOpenServicesTab: (tab: ServicesTab) => void;
  onNotify: (msg: string) => void;
}

export function HomePage({ state, lang, onNavigate, onOpenServicesTab }: HomePageProps) {
  const { content, stats, members, works } = state;
  const sarpanch = members.find((m) => m.role === 'Sarpanch') || members[0];
  const gramsevak = state.employees.find((e) => e.designation.toLowerCase().includes('gramsevak'));

  const isMr = lang === 'mr';
  const featuredWorks = works.slice(0, 3);

  const keyFacts = [
    {
      label: isMr ? 'लोकसंख्या (२०११)' : 'Population (2011)',
      value: stats.totalPopulation,
    },
    {
      label: isMr ? 'कुटुंबे व प्रभाग' : 'Households & Wards',
      value: stats.householdsAndWards,
    },
    {
      label: isMr ? 'जिल्हा परिषद शाळा' : 'Public Schools',
      value: stats.schoolsAndAnganwadi,
    },
    {
      label: isMr ? 'एकूण क्षेत्रफळ' : 'Total Area',
      value: stats.totalArea,
    },
  ];

  const services: {
    id: string;
    title: string;
    desc: string;
    tab: ServicesTab;
  }[] = [
    {
      id: 'certificates',
      title: isMr ? 'जन्म, मृत्यू व रहिवासी दाखले' : 'Birth, Death & Residence Certificates',
      desc: isMr
        ? 'सीआरएस आणि आपले सरकार या अधिकृत संकेतस्थळांवर थेट अर्ज करा.'
        : 'Official CRS and Aaple Sarkar portals for digital certificates.',
      tab: 'certificates',
    },
    {
      id: 'declarations',
      title: isMr ? 'स्वयंघोषणापत्रे' : 'Self Declarations',
      desc: isMr
        ? 'रहिवासी व शौचालय स्वयंघोषणापत्र संबंधित अधिकृत पोर्टल व कार्यालयीन माहिती.'
        : 'Related government portals and Gram Panchayat office guidance.',
      tab: 'declarations',
    },
    {
      id: 'rti',
      title: isMr ? 'माहितीचा अधिकार (RTI)' : 'Right to Information (RTI)',
      desc: isMr
        ? 'जन माहिती अधिकारी तपशील आणि महाराष्ट्र ऑनलाइन RTI पोर्टल.'
        : 'PIO details and official Maharashtra RTI Online portal.',
      tab: 'rti',
    },
  ];

  return (
    <div className="bg-light-surface text-light-on-surface">
      {/* 1. Open Editorial Hero */}
      <section className="max-w-6xl mx-auto px-5 sm:px-8 pt-12 pb-12 lg:pt-20 lg:pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-6 flex flex-col gap-5">
            <p className="hero-stagger-1 text-[13px] font-medium text-light-secondary">
              {isMr ? SITE_CONFIG.fullRegion.mr : SITE_CONFIG.fullRegion.en}
            </p>

            <h1 className="hero-stagger-2 font-display text-[32px] sm:text-[40px] lg:text-[46px] leading-[1.16] font-bold tracking-[-0.025em] text-light-primary text-balance">
              {isMr ? content.heroHeadingMr : content.heroHeadingEn}
            </h1>

            <p className="hero-stagger-3 text-[16px] leading-[1.68] text-light-on-surface-variant max-w-[46ch]">
              {isMr ? content.heroSubtitleMr : content.heroSubtitleEn}
            </p>

            <div className="hero-stagger-4 flex flex-wrap items-center gap-5 pt-2">
              <button
                type="button"
                onClick={() => onOpenServicesTab('certificates')}
                className="btn-tactile inline-flex items-center gap-2 px-5 py-3 rounded-[7px] bg-light-primary text-light-on-primary text-[14px] font-semibold hover:bg-light-secondary cursor-pointer whitespace-nowrap"
              >
                <span>{isMr ? 'नागरी सेवा पहा' : 'Citizen Services'}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('profile')}
                className="btn-tactile text-[14px] font-semibold text-light-primary underline underline-offset-4 decoration-light-outline-variant hover:decoration-light-primary cursor-pointer whitespace-nowrap"
              >
                {isMr ? 'गाव माहिती' : 'Village Profile'}
              </button>
            </div>
          </div>

          <figure className="lg:col-span-6 hero-media-enter flex flex-col gap-3">
            <div className="group overflow-hidden rounded-[8px] bg-light-surface-container aspect-[4/3]">
              <SafeImage
                src={VILLAGE_IMAGES.hero}
                alt={`${SITE_CONFIG.officeBuildingLabel.en} Building`}
                className="img-zoom w-full h-full object-cover"
                fallbackLabel={SITE_CONFIG.officeBuildingLabel.en}
              />
            </div>
            <figcaption className="flex items-center justify-between gap-4 text-[13px] text-light-outline">
              <span>
                {isMr
                  ? SITE_CONFIG.officeBuildingLabel.mr
                  : SITE_CONFIG.officeBuildingLabel.en}
              </span>
              <span className="font-mono text-[12px] tabular-nums shrink-0">
                PIN {content.pinCode}
              </span>
            </figcaption>
          </figure>
        </div>

        {/* Quiet Unboxed Key Figures Row */}
        <dl className="mt-12 lg:mt-16 pt-8 border-t border-light-outline-variant grid grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-6">
          {keyFacts.map((fact) => (
            <div key={fact.label} className="flex flex-col gap-1">
              <dt className="text-[13px] text-light-outline">{fact.label}</dt>
              <dd className="text-[20px] sm:text-[22px] font-semibold text-light-primary tabular-nums leading-snug">
                {fact.value}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {/* 2. Welcome & Key Office Info (No Nested Cards) */}
      <section className="border-t border-light-outline-variant bg-light-surface-container-low">
        <Reveal className="max-w-6xl mx-auto px-5 sm:px-8 py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
          <div className="lg:col-span-7 flex flex-col gap-4">
            <h2 className="font-headline text-[24px] sm:text-[28px] font-bold text-light-primary tracking-[-0.015em]">
              {isMr ? content.welcomeHeadingMr : content.welcomeHeadingEn}
            </h2>
            <p className="text-[16px] leading-[1.75] text-light-on-surface-variant max-w-[58ch]">
              {isMr ? content.welcomeBodyMr : content.welcomeBodyEn}
            </p>
          </div>

          <div className="lg:col-span-5 flex flex-col">
            <dl className="divide-y divide-light-outline-variant border-y border-light-outline-variant">
              <div className="py-3.5 flex items-baseline justify-between gap-4">
                <dt className="text-[13px] text-light-outline shrink-0">
                  {isMr ? 'सरपंच' : 'Sarpanch'}
                </dt>
                <dd className="text-[14px] font-medium text-light-on-surface text-right truncate">
                  {sarpanch?.name || '—'}
                </dd>
              </div>
              <div className="py-3.5 flex items-baseline justify-between gap-4">
                <dt className="text-[13px] text-light-outline shrink-0">
                  {isMr ? 'ग्रामसेवक' : 'Gramsevak'}
                </dt>
                <dd className="text-[14px] font-medium text-light-on-surface text-right truncate">
                  {gramsevak?.name || '—'}
                </dd>
              </div>
              <div className="py-3.5 flex items-baseline justify-between gap-4">
                <dt className="text-[13px] text-light-outline shrink-0">
                  {isMr ? 'पुढील ग्रामसभा' : 'Gram Sabha'}
                </dt>
                <dd className="text-[14px] font-medium text-light-on-surface text-right tabular-nums">
                  {content.nextGramSabha}
                </dd>
              </div>
              <div className="py-3.5 flex items-baseline justify-between gap-4">
                <dt className="text-[13px] text-light-outline shrink-0">
                  {isMr ? 'कार्यालय वेळ' : 'Office Hours'}
                </dt>
                <dd className="text-[14px] font-medium text-light-on-surface text-right tabular-nums">
                  {content.officeHours}
                </dd>
              </div>
            </dl>
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              className="btn-tactile mt-4 inline-flex items-center gap-1.5 text-[14px] font-semibold text-light-secondary hover:text-light-primary self-start cursor-pointer group"
            >
              <span>{isMr ? 'सर्व सदस्य व प्रभाग पहा' : 'View Members & Wards'}</span>
              <ArrowRight
                className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </button>
          </div>
        </Reveal>
      </section>

      {/* 3. Citizen Services — Clean Hairline Rows */}
      <section className="border-t border-light-outline-variant bg-light-surface">
        <Reveal className="max-w-6xl mx-auto px-5 sm:px-8 py-14 lg:py-20">
          <div className="flex items-end justify-between gap-4 mb-8">
            <h2 className="font-headline text-[24px] sm:text-[28px] font-bold text-light-primary tracking-[-0.015em]">
              {isMr ? 'नागरी सेवा' : 'Citizen Services'}
            </h2>
            <button
              type="button"
              onClick={() => onOpenServicesTab('certificates')}
              className="btn-tactile inline-flex items-center gap-1.5 text-[14px] font-semibold text-light-secondary hover:text-light-primary cursor-pointer group whitespace-nowrap"
            >
              <span>{isMr ? 'सर्व सेवा' : 'All Services'}</span>
              <ArrowRight
                className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </button>
          </div>

          <div className="divide-y divide-light-outline-variant border-y border-light-outline-variant">
            {services.map((srv) => (
              <button
                key={srv.id}
                type="button"
                onClick={() => onOpenServicesTab(srv.tab)}
                className="group w-full py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-left transition-colors hover:bg-light-surface-container-low/70 px-2 -mx-2 rounded-[6px] cursor-pointer"
              >
                <div className="flex flex-col gap-1">
                  <span className="text-[18px] font-semibold text-light-on-surface group-hover:text-light-primary transition-colors">
                    {srv.title}
                  </span>
                  <span className="text-[15px] text-light-on-surface-variant">{srv.desc}</span>
                </div>
                <span className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-light-secondary group-hover:text-light-primary shrink-0">
                  <span>{isMr ? 'उघडा' : 'Open'}</span>
                  <ArrowRight
                    className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </span>
              </button>
            ))}
          </div>
        </Reveal>
      </section>

      {/* 4. Village Works — Clean Photography Grid */}
      {featuredWorks.length > 0 && (
        <section className="border-t border-light-outline-variant bg-light-surface-container-low">
          <Reveal className="max-w-6xl mx-auto px-5 sm:px-8 py-14 lg:py-20">
            <div className="flex items-end justify-between gap-4 mb-8">
              <h2 className="font-headline text-[24px] sm:text-[28px] font-bold text-light-primary tracking-[-0.015em]">
                {isMr ? 'विकास कामे' : 'Village Works'}
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('finances')}
                className="btn-tactile inline-flex items-center gap-1.5 text-[14px] font-semibold text-light-secondary hover:text-light-primary cursor-pointer group whitespace-nowrap"
              >
                <span>{isMr ? 'सर्व कामे पहा' : 'View All Works'}</span>
                <ArrowRight
                  className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
              {featuredWorks.map((work) => (
                <figure
                  key={work.id}
                  onClick={() => onNavigate('finances')}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onNavigate('finances');
                    }
                  }}
                  className="group flex flex-col gap-3 cursor-pointer"
                >
                  <div className="overflow-hidden rounded-[8px] aspect-[16/10] bg-light-surface-container">
                    <SafeImage
                      src={work.imageUrl}
                      alt={work.imageAlt}
                      className="img-zoom w-full h-full object-cover"
                      fallbackLabel={work.titleEn}
                    />
                  </div>
                  <figcaption className="flex flex-col gap-1">
                    <p className="text-[16px] font-semibold text-light-on-surface group-hover:text-light-primary transition-colors leading-snug">
                      {isMr ? work.titleMr : work.titleEn}
                    </p>
                    <p className="text-[13px] text-light-outline">
                      {work.status} · {work.category}
                    </p>
                  </figcaption>
                </figure>
              ))}
            </div>
          </Reveal>
        </section>
      )}
    </div>
  );
}
