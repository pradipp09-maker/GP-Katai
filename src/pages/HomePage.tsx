import {
  ArrowRight,
  Baby,
  BadgeCheck,
  BarChart3,
  Bell,
  Building2,
  ChevronRight,
  ClipboardCheck,
  FileText,
  GraduationCap,
  Image as ImageIcon,
  Map as MapIcon,
  Scale,
  Users,
  Wallet,
} from 'lucide-react';
import { SafeImage } from '../components/SafeImage';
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
  const { content, stats, members, gallery, notices, works } = state;
  const sarpanch = members.find((m) => m.role === 'Sarpanch') || members[0];
  const deputy = members.find((m) => m.role === 'Deputy Sarpanch');
  const gramsevak = state.employees.find((e) => e.designation.toLowerCase().includes('gramsevak'));

  const showMr = lang === 'both' || lang === 'mr';
  const showEn = lang === 'both' || lang === 'en';

  const serviceCards: {
    id: string;
    icon: typeof Baby;
    title: string;
    desc: string;
    tab: ServicesTab;
  }[] = [
    {
      id: 'srv-crs',
      icon: Baby,
      title: lang === 'mr' ? 'जन्म / मृत्यू प्रमाणपत्र' : 'Certificates',
      desc: 'Birth, death, and residence requests.',
      tab: 'certificates',
    },
    {
      id: 'srv-forms',
      icon: ClipboardCheck,
      title: lang === 'mr' ? 'स्वयंघोषणापत्रे' : 'Declarations',
      desc: 'Printable Marathi + English blank forms.',
      tab: 'declarations',
    },
    {
      id: 'srv-rti',
      icon: Scale,
      title: lang === 'mr' ? 'माहिती अधिकार' : 'RTI Information',
      desc: 'PIO disclosures and proactive checklists.',
      tab: 'rti',
    },
  ];

  const portalSections: {
    page: PageRoute;
    icon: typeof Wallet;
    title: string;
    meta: string;
    desc: string;
  }[] = [
    {
      page: 'finances',
      icon: Wallet,
      title: lang === 'mr' ? 'विकास कामे' : 'Development Works',
      meta: `${works.length} Works`,
      desc: 'Public village infrastructure projects and status updates.',
    },
    {
      page: 'gallery',
      icon: ImageIcon,
      title: lang === 'mr' ? 'छायाचित्र दालन' : 'Photo Gallery',
      meta: `${gallery.length} Photos`,
      desc: 'Categorized archive of Gram Sabha, Mahila Sabha, drives, and works.',
    },
    {
      page: 'notices',
      icon: Bell,
      title: lang === 'mr' ? 'सूचना व ग्रामसभा' : 'Notices & Gram Sabha',
      meta: `${notices.length} Notices`,
      desc: 'Public circulars, meeting schedules, and official government links.',
    },
  ];

  return (
    <div className="flex flex-col">
      {/* Compact Hero Banner */}
      <section className="bg-light-primary text-light-on-primary">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-7 sm:py-10 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
          <div className="lg:col-span-7 flex flex-col gap-3.5">
            <div className="inline-flex items-center gap-1.5 self-start px-2.5 py-0.5 rounded-full bg-accent text-on-accent text-[11px] font-semibold">
              <BadgeCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>
                {lang === 'mr' ? 'अधिकृत ग्रामपंचायत संकेतस्थळ' : 'Official Gram Panchayat Portal'}
              </span>
            </div>

            <h1 className="font-display text-[22px] sm:text-[26px] lg:text-[30px] leading-[1.3] font-bold tracking-[-0.01em] text-light-on-primary text-balance">
              {lang === 'en' ? content.heroHeadingEn : content.heroHeadingMr}
            </h1>

            <div className="flex flex-col gap-1.5 max-w-[62ch]">
              {showMr && (
                <p className="text-[13px] sm:text-[14px] leading-relaxed text-light-primary-container">
                  {content.heroSubtitleMr}
                </p>
              )}
              {showEn && (
                <p className="text-[13px] leading-relaxed text-light-primary-container/90">
                  {content.heroSubtitleEn}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => onOpenServicesTab('certificates')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[7px] bg-accent text-on-accent text-[13px] font-semibold hover:opacity-90 transition-opacity cursor-pointer"
              >
                <FileText className="w-4 h-4" aria-hidden="true" />
                <span>{lang === 'mr' ? 'नागरी सेवा' : 'Citizen Services'}</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('profile')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[7px] bg-light-secondary text-light-on-secondary border border-light-primary-container/50 text-[13px] font-semibold hover:opacity-90 transition-opacity cursor-pointer"
              >
                <BarChart3 className="w-4 h-4" aria-hidden="true" />
                <span>{lang === 'mr' ? 'गाव माहिती' : 'Village Profile'}</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-[12px] overflow-hidden border border-accent/80 bg-light-surface shadow-md">
              <SafeImage
                src={VILLAGE_IMAGES.hero}
                alt="Katai Gram Panchayat Office Building"
                className="w-full h-44 sm:h-52 lg:h-56 object-cover"
                fallbackLabel="Katai Gram Panchayat Office"
              />
              <div className="px-3.5 py-2.5 bg-light-surface text-light-on-surface flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold text-light-primary truncate">
                    ग्रामपंचायत कार्यालय, कटाई
                  </p>
                  <p className="text-[11px] text-light-on-surface-variant tabular-nums">
                    Tal. Bhiwandi, Dist. Thane · PIN {content.pinCode}
                  </p>
                </div>
                <span className="text-[11px] font-mono font-medium text-light-primary shrink-0">
                  LGD {content.gpCode}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Compact Quick Statistics Strip */}
      <section className="max-w-7xl w-full mx-auto px-4 sm:px-6 mt-4 lg:-mt-5 relative z-10">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 items-stretch">
          <article className="bg-light-surface border border-light-outline-variant rounded-[10px] p-3.5 flex flex-col gap-1 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-light-on-surface-variant">
                Population (2011)
              </span>
              <Users className="w-4 h-4 text-light-secondary shrink-0" aria-hidden="true" />
            </div>
            <p className="font-headline text-[16px] sm:text-[17px] font-bold text-light-primary tabular-nums">
              {stats.totalPopulation}
            </p>
            <p className="text-[11px] text-light-outline tabular-nums">
              M: {stats.maleCount} · F: {stats.femaleCount}
            </p>
          </article>

          <article className="bg-light-surface border border-light-outline-variant rounded-[10px] p-3.5 flex flex-col gap-1 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-light-on-surface-variant">
                Households &amp; Wards
              </span>
              <Building2 className="w-4 h-4 text-light-secondary shrink-0" aria-hidden="true" />
            </div>
            <p className="font-headline text-[15px] sm:text-[16px] font-bold text-light-primary tabular-nums">
              {stats.householdsAndWards}
            </p>
            <p className="text-[11px] text-light-outline">Census 2011 baseline</p>
          </article>

          <article className="bg-light-surface border border-light-outline-variant rounded-[10px] p-3.5 flex flex-col gap-1 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-light-on-surface-variant">
                Public Schools
              </span>
              <GraduationCap className="w-4 h-4 text-light-secondary shrink-0" aria-hidden="true" />
            </div>
            <p className="font-headline text-[15px] sm:text-[16px] font-bold text-light-primary">
              {stats.schoolsAndAnganwadi}
            </p>
            <p className="text-[11px] text-light-outline">UDISE 27210107601</p>
          </article>

          <article className="bg-light-surface border border-light-outline-variant rounded-[10px] p-3.5 flex flex-col gap-1 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-light-on-surface-variant">
                Total Area
              </span>
              <MapIcon className="w-4 h-4 text-light-secondary shrink-0" aria-hidden="true" />
            </div>
            <p className="font-headline text-[15px] sm:text-[16px] font-bold text-light-primary tabular-nums">
              {stats.totalArea}
            </p>
            <p className="text-[11px] text-light-outline">Literacy: 77.11%</p>
          </article>
        </div>
      </section>

      {/* Welcome & Leadership */}
      <section className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-7 sm:py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <div className="lg:col-span-7 bg-light-surface border border-light-outline-variant rounded-[10px] p-5 flex flex-col justify-between gap-3">
            <div className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-2 border-b border-light-outline-variant pb-2.5">
                <h2 className="font-headline text-[17px] font-bold text-light-primary">
                  {lang === 'mr' ? content.welcomeHeadingMr : content.welcomeHeadingEn}
                </h2>
                <span className="text-[11px] font-mono text-light-secondary">
                  FY {content.financialYear}
                </span>
              </div>
              {showMr && (
                <p className="text-[13px] leading-relaxed text-light-on-surface">
                  {content.welcomeBodyMr}
                </p>
              )}
              {showEn && (
                <p className="text-[13px] leading-relaxed text-light-on-surface-variant">
                  {content.welcomeBodyEn}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              <div className="px-3 py-2 rounded-[7px] bg-light-surface-container-low border border-light-outline-variant">
                <p className="text-[11px] text-light-on-surface-variant">Gram Sabha</p>
                <p className="text-[12px] font-semibold text-light-primary mt-0.5 tabular-nums">
                  {content.nextGramSabha}
                </p>
              </div>
              <div className="px-3 py-2 rounded-[7px] bg-light-surface-container-low border border-light-outline-variant">
                <p className="text-[11px] text-light-on-surface-variant">Office Hours</p>
                <p className="text-[12px] font-semibold text-light-primary mt-0.5 tabular-nums">
                  {content.officeHours}
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 bg-light-surface border border-light-outline-variant rounded-[10px] p-5 flex flex-col justify-between gap-3">
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between border-b border-light-outline-variant pb-2.5">
                <h2 className="font-headline text-[17px] font-bold text-light-primary">
                  {lang === 'mr' ? 'पदाधिकारी' : 'Leadership'}
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate('profile')}
                  className="text-[12px] font-semibold text-light-secondary hover:underline cursor-pointer"
                >
                  View All
                </button>
              </div>

              {sarpanch && (
                <div className="flex items-center gap-3.5">
                  {sarpanch.hasPortrait ? (
                    <SafeImage
                      src={VILLAGE_IMAGES.sarpanch}
                      alt={`${sarpanch.name} — Hon. Sarpanch`}
                      className="w-16 h-16 rounded-[10px] object-cover border border-light-outline-variant shrink-0"
                      fallbackLabel="Sarpanch"
                    />
                  ) : (
                    <div
                      className="w-16 h-16 rounded-[10px] bg-light-surface-container border border-dashed border-light-outline flex items-center justify-center shrink-0 text-[10px] font-semibold text-light-on-surface-variant text-center px-1"
                      aria-label="Official Sarpanch photo pending"
                    >
                      Photo Pending
                    </div>
                  )}
                  <div className="min-w-0">
                    <span className="text-[11px] font-semibold text-light-secondary">
                      Hon. Sarpanch • सरपंच
                    </span>
                    <p className="text-[14px] font-semibold text-light-on-surface truncate">
                      {sarpanch.name}
                    </p>
                    <p className="text-[12px] text-light-on-surface-variant tabular-nums">
                      {sarpanch.contact}
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-light-outline-variant">
              <div className="px-3 py-2 rounded-[7px] bg-light-surface-container-low">
                <p className="text-[11px] text-light-secondary">Deputy Sarpanch</p>
                <p className="text-[12px] font-semibold text-light-on-surface mt-0.5 truncate">
                  {deputy ? deputy.name : '—'}
                </p>
              </div>
              <div className="px-3 py-2 rounded-[7px] bg-light-surface-container-low">
                <p className="text-[11px] text-light-secondary">Gramsevak</p>
                <p className="text-[12px] font-semibold text-light-on-surface mt-0.5 truncate">
                  {gramsevak ? gramsevak.name : '—'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Citizen Services Shortcuts */}
      <section className="bg-light-surface border-y border-light-outline-variant py-7 sm:py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-headline text-[17px] font-bold text-light-primary">
                {lang === 'mr' ? 'नागरी सेवा' : 'Citizen Services'}
              </h2>
              <p className="text-[12px] text-light-on-surface-variant mt-0.5">
                Quick access to certificates, blank forms, and RTI information.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenServicesTab('certificates')}
              className="inline-flex items-center gap-1 text-[12px] font-semibold text-light-secondary hover:underline whitespace-nowrap cursor-pointer"
            >
              <span>All Services</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-stretch">
            {serviceCards.map((card) => {
              const Icon = card.icon;
              return (
                <article
                  key={card.id}
                  onClick={() => onOpenServicesTab(card.tab)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onOpenServicesTab(card.tab);
                    }
                  }}
                  className="bg-light-surface-container-low border border-light-outline-variant rounded-[10px] p-4 flex flex-col justify-between gap-3 hover:border-light-secondary transition-colors cursor-pointer group"
                >
                  <Icon className="w-5 h-5 text-light-primary" aria-hidden="true" />
                  <div>
                    <h3 className="text-[14px] font-semibold text-light-on-surface group-hover:text-light-primary">
                      {card.title}
                    </h3>
                    <p className="text-[12px] text-light-on-surface-variant mt-0.5">{card.desc}</p>
                  </div>
                  <span className="text-[11px] font-semibold text-light-secondary inline-flex items-center gap-0.5">
                    Open
                    <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Explore Dedicated Portal Pages */}
      <section className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-7 sm:py-8 flex flex-col gap-4">
        <h2 className="font-headline text-[17px] font-bold text-light-primary">
          {lang === 'mr' ? 'इतर विभाग' : 'Explore Portal Sections'}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
          {portalSections.map((sec) => {
            const Icon = sec.icon;
            return (
              <article
                key={sec.page}
                onClick={() => onNavigate(sec.page)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onNavigate(sec.page);
                  }
                }}
                className="bg-light-surface border border-light-outline-variant rounded-[10px] p-4 flex flex-col justify-between gap-3 hover:border-light-secondary transition-colors cursor-pointer group"
              >
                <div className="flex items-center justify-between gap-2">
                  <Icon className="w-5 h-5 text-light-primary" aria-hidden="true" />
                  <span className="font-mono text-[11px] text-light-outline tabular-nums">
                    {sec.meta}
                  </span>
                </div>
                <div>
                  <h3 className="text-[14px] font-semibold text-light-on-surface group-hover:text-light-primary">
                    {sec.title}
                  </h3>
                  <p className="text-[12px] text-light-on-surface-variant mt-0.5 leading-relaxed">
                    {sec.desc}
                  </p>
                </div>
                <span className="text-[11px] font-semibold text-light-secondary inline-flex items-center gap-0.5">
                  View Page
                  <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
