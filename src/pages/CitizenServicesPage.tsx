import {
  Baby,
  ExternalLink,
  FileCheck2,
  Home,
  ShieldCheck,
} from 'lucide-react';
import { LanguageMode, PortalState, ServicesTab } from '../data/types';

interface CitizenServicesPageProps {
  state: PortalState;
  lang: LanguageMode;
  activeTab: ServicesTab;
  onChangeTab: (tab: ServicesTab) => void;
  onNotify: (msg: string) => void;
}

interface OfficialLink {
  labelMr: string;
  labelEn: string;
  url: string;
}

interface CertificateService {
  id: string;
  icon: typeof Baby;
  titleMr: string;
  titleEn: string;
  subtitleMr: string;
  subtitleEn: string;
  requirementsMr: string;
  requirementsEn: string;
  metaMr?: string;
  metaEn?: string;
  links: OfficialLink[];
}

const CERTIFICATE_SERVICES: CertificateService[] = [
  {
    id: 'birth',
    icon: Baby,
    titleMr: 'जन्म प्रमाणपत्र',
    titleEn: 'Birth Certificate',
    subtitleMr: 'नागरी नोंदणी प्रणाली (CRS)',
    subtitleEn: 'Civil Registration System (CRS)',
    requirementsMr: 'आवश्यक कागदपत्रे: रुग्णालयाचा डिस्चार्ज स्लिप, पालकांचे आधार कार्ड व प्रभाग क्रमांक.',
    requirementsEn: 'Required: Hospital discharge slip, parents Aadhaar & ward number.',
    links: [
      {
        labelMr: 'CRS पोर्टलवर अर्ज करा',
        labelEn: 'Apply on CRS Portal',
        url: 'https://dc.crsorgi.gov.in/crs/',
      },
    ],
  },
  {
    id: 'residence',
    icon: Home,
    titleMr: 'रहिवासी दाखला',
    titleEn: 'Residence Certificate',
    subtitleMr: 'आपले सरकार (महाराष्ट्र शासन)',
    subtitleEn: 'Aaple Sarkar (Govt. of Maharashtra)',
    requirementsMr: 'आवश्यक कागदपत्रे: रेशन कार्ड, आधार कार्ड व स्वयंघोषणापत्र.',
    requirementsEn: 'Required: Ration card, Aadhaar & self-declaration.',
    metaMr: 'कालावधी: ७ कामकाजाचे दिवस',
    metaEn: 'SLA: 7 Working Days',
    links: [
      {
        labelMr: 'आपले सरकारवर अर्ज करा',
        labelEn: 'Apply on Aaple Sarkar',
        url: 'https://aaplesarkar.mahaonline.gov.in',
      },
    ],
  },
  {
    id: 'marriage-death',
    icon: ShieldCheck,
    titleMr: 'विवाह व मृत्यू नोंद',
    titleEn: 'Marriage / Death Certificate',
    subtitleMr: 'CRS आणि आपले सरकार पोर्टल',
    subtitleEn: 'CRS & Aaple Sarkar Portals',
    requirementsMr:
      'मृत्यू प्रमाणपत्राची नोंद CRS वर केली जाते. विवाह नोंदणी आपले सरकार किंवा आपल्या जवळील आपले सरकार सेवा केंद्र / ग्रामपंचायत कार्यालयातून होते.',
    requirementsEn:
      'Death certificates are registered via CRS. Marriage registration is handled via Aaple Sarkar or your local Aaple Sarkar Seva Kendra / Gram Panchayat office.',
    links: [
      {
        labelMr: 'मृत्यू प्रमाणपत्र (CRS)',
        labelEn: 'Death Certificate (CRS)',
        url: 'https://dc.crsorgi.gov.in/crs/',
      },
      {
        labelMr: 'विवाह नोंदणी (आपले सरकार)',
        labelEn: 'Marriage Reg. (Aaple Sarkar)',
        url: 'https://aaplesarkar.mahaonline.gov.in',
      },
    ],
  },
];

const DECLARATION_OFFICIAL_LINKS: Record<
  string,
  OfficialLink & { descMr: string; noteMr: string; noteEn: string }
> = {
  'dec-1': {
    labelMr: 'आपले सरकार उघडा',
    labelEn: 'Open Aaple Sarkar',
    url: 'https://aaplesarkar.mahaonline.gov.in',
    descMr: 'रहिवासी पुरावा, रेशन कार्ड अद्ययावतीकरण, शाळा प्रवेश व आपले सरकार सेवांसाठी प्रमाणित स्वयंघोषणापत्र.',
    noteMr: 'ऑनलाइन रहिवासी सेवा व मार्गदर्शन आपले सरकारवर उपलब्ध आहे. छापील नमुना ग्रामपंचायत कार्यालयात उपलब्ध आहे.',
    noteEn: 'Online residence services and guidance are available on Aaple Sarkar. Physical declaration formats are available at the Gram Panchayat office.',
  },
  'dec-2': {
    labelMr: 'स्वच्छ भारत मिशन पोर्टल उघडा',
    labelEn: 'Open SBM-Grameen Portal',
    url: 'https://sbm.gov.in',
    descMr: 'ग्रामपंचायत पडताळणी नियमांनुसार कुटुंबातील शौचालयाच्या नियमित वापराबाबत प्रमाणित स्वयंघोषणापत्र.',
    noteMr: 'या स्वयंघोषणापत्रासाठी स्वतंत्र ऑनलाइन अर्ज लिंक उपलब्ध नाही. IHHL सेवांसाठी SBM-ग्रामीण वापरा किंवा ग्रामपंचायत कार्यालयात भेट द्या.',
    noteEn: 'No standalone online submission link is available for this declaration format. Use SBM-Grameen for IHHL sanitation services or visit the Gram Panchayat office.',
  },
};

export function CitizenServicesPage({
  state,
  lang,
  activeTab,
  onChangeTab,
}: CitizenServicesPageProps) {
  const isMr = lang === 'mr';

  const tabs: { id: ServicesTab; label: string }[] = [
    { id: 'certificates', label: isMr ? 'दाखले' : 'Certificates' },
    { id: 'declarations', label: isMr ? 'स्वयंघोषणापत्र' : 'Self Declarations' },
    { id: 'rti', label: isMr ? 'माहिती अधिकार' : 'RTI Information' },
  ];

  const gramsevak = state.employees.find((e) =>
    e.designation.toLowerCase().includes('gramsevak')
  );

  return (
    <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 flex flex-col gap-5">
      {/* Page Banner */}
      <section className="hero-canvas relative overflow-hidden text-light-on-primary rounded-[12px] p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="relative">
          <p className="text-[11px] font-semibold text-accent tracking-wide">
            {isMr ? 'डिजिटल सेवा केंद्र' : 'Official Citizen Portals'}
          </p>
          <h1 className="font-headline text-[22px] sm:text-[24px] font-bold leading-snug mt-0.5">
            {isMr ? 'नागरी सेवा' : 'Citizen Services'}
          </h1>
          <p className="text-[13px] text-light-primary-container/90 mt-1">
            {isMr
              ? 'दाखले, स्वयंघोषणापत्र आणि माहिती अधिकारासाठी अधिकृत शासकीय पोर्टल्सचे थेट दुवे.'
              : 'Direct links to official government platforms for certificates, declarations, and RTI.'}
          </p>
        </div>
      </section>

      {/* Tabs */}
      <div
        className="flex flex-wrap items-center gap-2 border-b border-light-outline-variant pb-3"
        role="tablist"
        aria-label={isMr ? 'नागरी सेवा विभाग' : 'Citizen Service Categories'}
      >
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChangeTab(tab.id)}
              className={`btn-tactile px-3.5 py-2 rounded-[8px] text-[12px] font-semibold whitespace-nowrap cursor-pointer ${
                active
                  ? 'bg-light-primary text-light-on-primary shadow-sm'
                  : 'bg-light-surface border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab 1: Certificates */}
      {activeTab === 'certificates' && (
        <section
          key="certificates"
          className="tab-enter grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch"
        >
          {CERTIFICATE_SERVICES.map((srv) => {
            const Icon = srv.icon;
            const metaText = isMr ? srv.metaMr : srv.metaEn;
            return (
              <article
                key={srv.id}
                className="card-lift bg-light-surface border border-light-outline-variant hover:border-light-secondary rounded-[12px] p-6 flex flex-col justify-between gap-4 h-full"
              >
                <div className="flex flex-col gap-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="text-[17px] font-semibold text-light-on-surface">
                        {isMr ? srv.titleMr : srv.titleEn}
                      </h2>
                      <p className="text-[12px] font-semibold text-light-secondary mt-0.5">
                        {isMr ? srv.subtitleMr : srv.subtitleEn}
                      </p>
                    </div>
                    <Icon className="w-6 h-6 text-light-primary shrink-0" aria-hidden="true" />
                  </div>
                  <p className="text-[13px] text-light-on-surface-variant leading-relaxed">
                    {isMr ? srv.requirementsMr : srv.requirementsEn}
                  </p>
                </div>
                <div className="pt-3 border-t border-light-outline-variant flex flex-col gap-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    {srv.links.map((link) => (
                      <a
                        key={link.url + link.labelEn}
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-tactile inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[8px] bg-light-primary text-light-on-primary text-[12px] font-semibold hover:opacity-90 whitespace-nowrap"
                      >
                        <span>{isMr ? link.labelMr : link.labelEn}</span>
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      </a>
                    ))}
                  </div>
                  {metaText && (
                    <span className="font-mono text-[12px] text-light-outline tabular-nums">
                      {metaText}
                    </span>
                  )}
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* Tab 2: Self Declarations */}
      {activeTab === 'declarations' && (
        <section
          key="declarations"
          className="tab-enter bg-light-surface border border-light-outline-variant rounded-[12px] p-6 flex flex-col gap-4"
        >
          <div>
            <h2 className="font-headline text-[18px] font-semibold text-light-primary">
              {isMr ? 'स्वयंघोषणापत्रे' : 'Self Declarations'}
            </h2>
            <p className="text-[13px] text-light-on-surface-variant mt-0.5">
              {isMr
                ? 'या स्वयंघोषणापत्रांशी संबंधित अधिकृत शासकीय पोर्टल्स. प्रत्यक्ष नमुने ग्रामपंचायत कार्यालयात उपलब्ध आहेत.'
                : 'Official government portals related to these declarations. Physical forms can be obtained at the Gram Panchayat office.'}
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {state.declarations.map((form) => {
              const official = DECLARATION_OFFICIAL_LINKS[form.id];
              return (
                <div
                  key={form.id}
                  className="card-lift p-5 rounded-[10px] border border-light-outline-variant bg-light-surface-container-low flex flex-col justify-between gap-4"
                >
                  <div>
                    <p className="text-[15px] font-semibold text-light-on-surface">
                      {isMr ? form.titleMr : form.titleEn}
                    </p>
                    <p className="text-[13px] text-light-on-surface-variant mt-1.5 leading-relaxed">
                      {isMr && official ? official.descMr : form.description}
                    </p>
                    {official && (
                      <p className="text-[12px] text-light-outline mt-2 leading-relaxed">
                        {isMr ? official.noteMr : official.noteEn}
                      </p>
                    )}
                  </div>
                  {official && (
                    <a
                      href={official.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-tactile inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-[8px] bg-light-secondary text-light-on-secondary text-[12px] font-semibold hover:opacity-90 whitespace-nowrap shrink-0 self-start"
                    >
                      <span>{isMr ? official.labelMr : official.labelEn}</span>
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Tab 3: RTI Information */}
      {activeTab === 'rti' && (
        <section
          key="rti"
          className="tab-enter bg-light-surface border border-light-outline-variant rounded-[12px] p-6 flex flex-col gap-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="font-headline text-[18px] font-semibold text-light-primary">
              {isMr ? 'माहितीचा अधिकार २००५ (RTI)' : 'Right to Information (RTI) Act, 2005'}
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <a
                href="https://rtionline.maharashtra.gov.in"
                target="_blank"
                rel="noopener noreferrer"
                className="btn-tactile inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[8px] bg-light-primary text-light-on-primary text-[12px] font-semibold hover:opacity-90 whitespace-nowrap"
              >
                <span>{isMr ? 'ऑनलाइन RTI अर्ज करा' : 'File RTI Online'}</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
              <a
                href="https://rti.maharashtra.gov.in"
                target="_blank"
                rel="noopener noreferrer"
                className="btn-tactile inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[8px] border border-light-outline-variant bg-light-surface-container-low text-light-primary text-[12px] font-semibold hover:bg-light-surface-container whitespace-nowrap"
              >
                <span>{isMr ? 'RTI माहिती पोर्टल' : 'RTI Info Portal'}</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-[10px] bg-light-surface-container-low border border-light-outline-variant">
              <p className="text-[12px] font-semibold text-light-secondary">
                {isMr ? 'जन माहिती अधिकारी (PIO)' : 'Public Information Officer (PIO)'}
              </p>
              <p className="text-[15px] font-semibold text-light-on-surface mt-1">
                {gramsevak
                  ? gramsevak.name
                  : isMr
                  ? 'ग्रामसेवक, ग्रामपंचायत कटाई'
                  : 'Gramsevak, Katai GP'}
              </p>
              <p className="text-[13px] text-light-on-surface-variant mt-1 tabular-nums">
                {isMr ? 'कार्यालय: ग्रामपंचायत कटाई · संपर्क: ' : 'Office: Katai Gram Panchayat · Contact: '}
                {gramsevak ? gramsevak.mobile : state.content.phone}
              </p>
            </div>
            <div className="p-4 rounded-[10px] bg-light-surface-container-low border border-light-outline-variant">
              <p className="text-[12px] font-semibold text-light-secondary">
                {isMr ? 'प्रथम अपिलीय अधिकारी' : 'First Appellate Authority'}
              </p>
              <p className="text-[15px] font-semibold text-light-on-surface mt-1">
                {isMr
                  ? 'गट विकास अधिकारी (BDO) / विस्तार अधिकारी'
                  : 'Block Development Officer (BDO) / Extension Officer'}
              </p>
              <p className="text-[13px] text-light-on-surface-variant mt-1">
                {isMr
                  ? 'पंचायत समिती भिवंडी · जिल्हा ठाणे'
                  : 'Panchayat Samiti Bhiwandi · District Thane'}
              </p>
            </div>
          </div>
          <div className="border-t border-light-outline-variant pt-4">
            <h3 className="text-[14px] font-semibold text-light-primary mb-2">
              {isMr
                ? 'कलम ४(१)(ब) स्वयं-प्रकटीकरण यादी'
                : 'Section 4(1)(b) Proactive Disclosure Checklist'}
            </h3>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[13px] text-light-on-surface-variant">
              <li className="flex items-center gap-2">
                <FileCheck2 className="w-4 h-4 text-success shrink-0" aria-hidden="true" />
                {isMr
                  ? 'अधिकृत विकास कामे व ग्रामसभा नोंदी'
                  : 'Official village development works & Gram Sabha records'}
              </li>
              <li className="flex items-center gap-2">
                <FileCheck2 className="w-4 h-4 text-success shrink-0" aria-hidden="true" />
                {isMr
                  ? 'निवडून आलेल्या सदस्यांची व प्रभागांची यादी'
                  : 'Elected member directory & ward contact roster'}
              </li>
              <li className="flex items-center gap-2">
                <FileCheck2 className="w-4 h-4 text-success shrink-0" aria-hidden="true" />
                {isMr
                  ? 'चालू सार्वजनिक कामे, अंदाजपत्रक व निधी स्रोत'
                  : 'Ongoing public works, cost estimates & funding source'}
              </li>
              <li className="flex items-center gap-2">
                <FileCheck2 className="w-4 h-4 text-success shrink-0" aria-hidden="true" />
                {isMr
                  ? 'ग्रामसभा वेळापत्रक व ठरावांचा संग्रह'
                  : 'Gram Sabha meeting schedule & resolutions archive'}
              </li>
            </ul>
          </div>
        </section>
      )}
    </div>
  );
}
