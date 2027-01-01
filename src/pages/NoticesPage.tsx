import { useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { Modal } from '../components/Modal';
import { LanguageMode, NoticeRecord, PortalState } from '../data/types';

interface NoticesPageProps {
  state: PortalState;
  lang: LanguageMode;
  onNotify: (msg: string) => void;
}

const GOV_LINKS = [
  {
    name: 'Aaple Sarkar',
    nameMr: 'आपले सरकार',
    url: 'https://aaplesarkar.mahaonline.gov.in',
    description: 'Maharashtra State online citizen services, income, caste, and residence certificates.',
    descriptionMr: 'महाराष्ट्र शासनाच्या ऑनलाइन नागरी सेवा, उत्पन्न, जात व रहिवासी दाखले.',
  },
  {
    name: 'eGramSwaraj',
    nameMr: 'ई-ग्रामस्वराज',
    url: 'https://egramswaraj.gov.in',
    description: 'Ministry of Panchayati Raj portal for Gram Panchayat development plans and work accounting.',
    descriptionMr: 'ग्रामपंचायत विकास आराखडा व कामांचा हिशोब पाहण्यासाठी पंचायती राज पोर्टल.',
  },
  {
    name: 'Mahabhulekh 7/12',
    nameMr: 'महाभूलेख ७/१२',
    url: 'https://bhulekh.mahabhumi.gov.in',
    description: 'View digital 7/12 land extracts, 8A records, and property cards across Thane District.',
    descriptionMr: 'ठाणे जिल्ह्यातील डिजिटल ७/१२ उतारे, ८अ नोंदी व मालमत्ता पत्रक पहा.',
  },
  {
    name: 'Thane ZP Portal',
    nameMr: 'ठाणे जिल्हा परिषद पोर्टल',
    url: 'https://zpthane.gov.in',
    description: 'Zilla Parishad Thane circulars, rural health schemes, primary school and Gramsevak updates.',
    descriptionMr: 'जिल्हा परिषद ठाणे परिपत्रके, ग्रामीण आरोग्य योजना, प्राथमिक शाळा व ग्रामसेवक अद्यतने.',
  },
];

const FILTER_LABELS_MR: Record<'All' | NoticeRecord['type'], string> = {
  All: 'सर्व',
  'Gram Sabha': 'ग्रामसभा',
  Tender: 'निविदा',
  General: 'सर्वसाधारण',
};

export function NoticesPage({ state, lang }: NoticesPageProps) {
  const isMr = lang === 'mr';
  const [selectedNotice, setSelectedNotice] = useState<NoticeRecord | null>(null);
  const [selectedGovLink, setSelectedGovLink] = useState<(typeof GOV_LINKS)[number] | null>(null);
  const [filter, setFilter] = useState<'All' | NoticeRecord['type']>('All');

  const filteredNotices =
    filter === 'All' ? state.notices : state.notices.filter((n) => n.type === filter);

  return (
    <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 flex flex-col gap-5">
      <section className="hero-canvas relative overflow-hidden text-light-on-primary rounded-[12px] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div
          className="hero-grid-overlay pointer-events-none absolute inset-0"
          aria-hidden="true"
        />
        <div className="relative">
          <p className="text-[11px] font-semibold text-accent tracking-wide">
            {isMr ? 'सूचना व ग्रामसभा' : 'Public Announcements'}
          </p>
          <h1 className="font-headline text-[22px] sm:text-[24px] font-bold leading-snug mt-0.5">
            {isMr ? 'सूचना, ग्रामसभा व शासकीय दुवे' : 'Notices, Gram Sabha & Gov Links'}
          </h1>
          <p className="text-[13px] text-light-primary-container/90 mt-1">
            {isMr
              ? 'अधिकृत परिपत्रके, ग्रामसभेचे वेळापत्रक, जाहीर सूचना व राज्य शासकीय पोर्टल दुवे.'
              : 'Official circulars, Gram Sabha schedules, public notices, and state portal links.'}
          </p>
        </div>
        <span className="relative text-[12px] font-mono text-accent shrink-0 tabular-nums">
          {isMr ? `${state.notices.length} सूचना` : `${state.notices.length} Notices`}
        </span>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <section className="lg:col-span-8 flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(['All', 'Gram Sabha', 'General'] as const).map((tab) => {
              const active = filter === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFilter(tab)}
                  className={`px-3 py-1.5 rounded-[8px] text-[12px] font-semibold cursor-pointer ${
                    active
                      ? 'bg-light-primary text-light-on-primary'
                      : 'bg-light-surface border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container'
                  }`}
                >
                  {isMr ? FILTER_LABELS_MR[tab] : tab}
                </button>
              );
            })}
          </div>

          <div
            key={filter}
            className="tab-enter bg-light-surface border border-light-outline-variant rounded-[12px] divide-y divide-light-outline-variant"
          >
            {filteredNotices.length === 0 ? (
              <div className="p-10 text-center text-[13px] text-light-on-surface-variant">
                {state.notices.length === 0
                  ? isMr
                    ? 'अद्याप कोणत्याही अधिकृत ग्रामसभा सूचना किंवा परिपत्रके प्रसिद्ध केलेली नाहीत. अधिकृत कर्मचारी प्रशासन विभागातून सूचना जोडू शकतात.'
                    : 'No official Gram Sabha notices or circulars published yet. Authorized staff can add notices in Admin.'
                  : isMr
                    ? `“${FILTER_LABELS_MR[filter]}” श्रेणीत कोणतीही सूचना उपलब्ध नाही.`
                    : `No notices under “${filter}”.`}
              </div>
            ) : (
              filteredNotices.map((notice) => (
                <div
                  key={notice.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-[11px] font-medium text-light-secondary">
                      <span>{isMr ? notice.typeMr : notice.type}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono text-light-outline tabular-nums">{notice.date}</span>
                    </div>
                    <p className="text-[14px] font-semibold text-light-on-surface mt-1">
                      {isMr ? notice.titleMr : notice.titleEn}
                    </p>
                    <p className="text-[12px] text-light-on-surface-variant mt-0.5">
                      {notice.venueOrRef}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedNotice(notice)}
                    className="px-3 py-1.5 rounded-[8px] border border-light-outline-variant bg-light-surface-container-low text-[12px] font-semibold text-light-primary hover:bg-light-surface-container shrink-0 self-start sm:self-center cursor-pointer"
                  >
                    {isMr ? 'तपशील' : 'Details'}
                  </button>
                </div>
              ))
            )}
          </div>
        </section>

        <aside className="lg:col-span-4 flex flex-col gap-3">
          <h2 className="font-headline text-[16px] font-semibold text-light-primary">
            {isMr ? 'महत्त्वाची संकेतस्थळे' : 'Important Gov Links'}
          </h2>
          <div className="flex flex-col gap-2">
            {GOV_LINKS.map((link) => (
              <button
                key={link.name}
                type="button"
                onClick={() => setSelectedGovLink(link)}
                className="card-lift btn-tactile p-3.5 rounded-[10px] border border-light-outline-variant bg-light-surface hover:border-light-secondary text-left flex items-center justify-between gap-2 cursor-pointer"
              >
                <div>
                  <p className="text-[13px] font-semibold text-light-primary">
                    {isMr ? link.nameMr : link.name}
                  </p>
                  <p className="text-[11px] text-light-on-surface-variant line-clamp-1">
                    {isMr ? link.descriptionMr : link.description}
                  </p>
                </div>
                <ExternalLink className="w-4 h-4 text-light-secondary shrink-0" aria-hidden="true" />
              </button>
            ))}
          </div>
        </aside>
      </div>

      {/* Notice Details Modal */}
      <Modal
        isOpen={Boolean(selectedNotice)}
        onClose={() => setSelectedNotice(null)}
        title={selectedNotice ? (isMr ? selectedNotice.titleMr : selectedNotice.titleEn) : ''}
        subtitle={
          selectedNotice
            ? `${isMr ? selectedNotice.typeMr : selectedNotice.type} · ${selectedNotice.date}`
            : ''
        }
      >
        {selectedNotice && (
          <div className="flex flex-col gap-3">
            <p className="text-[12px] text-light-secondary font-medium">{selectedNotice.venueOrRef}</p>
            <p className="text-[13px] leading-relaxed text-light-on-surface">{selectedNotice.summary}</p>
          </div>
        )}
      </Modal>

      {/* External Link Preview Modal */}
      <Modal
        isOpen={Boolean(selectedGovLink)}
        onClose={() => setSelectedGovLink(null)}
        title={selectedGovLink ? (isMr ? selectedGovLink.nameMr : selectedGovLink.name) : ''}
        subtitle={
          isMr
            ? 'अधिकृत महाराष्ट्र / केंद्र शासन पोर्टल'
            : 'Official Maharashtra / Central Government Portal'
        }
      >
        {selectedGovLink && (
          <div className="flex flex-col gap-3">
            <p className="text-[13px] text-light-on-surface leading-relaxed">
              {isMr ? selectedGovLink.descriptionMr : selectedGovLink.description}
            </p>
            <p className="font-mono text-[12px] text-light-secondary bg-light-surface-container p-2.5 rounded-[8px] break-all">
              {selectedGovLink.url}
            </p>
            <a
              href={selectedGovLink.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-[8px] bg-light-primary text-light-on-primary text-[12px] font-semibold w-fit"
            >
              <span>{isMr ? 'अधिकृत पोर्टल उघडा' : 'Visit Official Portal'}</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>
        )}
      </Modal>
    </div>
  );
}
