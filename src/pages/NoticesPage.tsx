import { useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { Modal } from '../components/Modal';
import { LanguageMode, NoticeRecord, PortalState } from '../data/types';
import { downloadNoticeSummary } from '../utils/downloads';

interface NoticesPageProps {
  state: PortalState;
  lang: LanguageMode;
  onNotify: (msg: string) => void;
}

const GOV_LINKS = [
  {
    name: 'Aaple Sarkar',
    url: 'https://aaplesarkar.mahaonline.gov.in',
    description: 'Maharashtra State online citizen services, income, caste, and residence certificates.',
  },
  {
    name: 'eGramSwaraj',
    url: 'https://egramswaraj.gov.in',
    description: 'Ministry of Panchayati Raj portal for Gram Panchayat development plans and work accounting.',
  },
  {
    name: 'Mahabhulekh 7/12',
    url: 'https://bhulekh.mahabhumi.gov.in',
    description: 'View digital 7/12 land extracts, 8A records, and property cards across Thane District.',
  },
  {
    name: 'Thane ZP Portal',
    url: 'https://zpthane.gov.in',
    description: 'Zilla Parishad Thane circulars, rural health schemes, primary school and Gramsevak updates.',
  },
];

export function NoticesPage({ state, lang, onNotify }: NoticesPageProps) {
  const [selectedNotice, setSelectedNotice] = useState<NoticeRecord | null>(null);
  const [selectedGovLink, setSelectedGovLink] = useState<(typeof GOV_LINKS)[number] | null>(null);
  const [filter, setFilter] = useState<'All' | NoticeRecord['type']>('All');

  const filteredNotices =
    filter === 'All' ? state.notices : state.notices.filter((n) => n.type === filter);

  return (
    <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 flex flex-col gap-5">
      <section className="bg-light-primary text-light-on-primary rounded-[12px] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold text-accent uppercase tracking-wide">
            {lang === 'mr' ? 'सूचना व ग्रामसभा' : 'Public Announcements'}
          </p>
          <h1 className="font-headline text-[20px] sm:text-[22px] font-bold leading-snug mt-0.5">
            {lang === 'mr' ? 'सूचना, ग्रामसभा व शासकीय दुवे' : 'Notices, Gram Sabha & Gov Links'}
          </h1>
          <p className="text-[13px] text-light-primary-container mt-0.5">
            Official circulars, Gram Sabha schedules, public notices, and state portal links.
          </p>
        </div>
        <span className="text-[12px] font-mono text-accent shrink-0 tabular-nums">
          {state.notices.length} Notices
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
                  {tab}
                </button>
              );
            })}
          </div>

          <div className="bg-light-surface border border-light-outline-variant rounded-[10px] divide-y divide-light-outline-variant">
            {filteredNotices.length === 0 ? (
              <div className="p-10 text-center text-[13px] text-light-on-surface-variant">
                {state.notices.length === 0
                  ? 'No official Gram Sabha notices or circulars published yet. Authorized staff can add notices in Admin.'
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
                      <span>{notice.type} · {notice.typeMr}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono text-light-outline tabular-nums">{notice.date}</span>
                    </div>
                    <p className="text-[14px] font-semibold text-light-on-surface mt-1">
                      {lang === 'mr' ? notice.titleMr : notice.titleEn}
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
                    {notice.actionLabel}
                  </button>
                </div>
              ))
            )}
          </div>
        </section>

        <aside className="lg:col-span-4 flex flex-col gap-3">
          <h2 className="font-headline text-[16px] font-semibold text-light-primary">
            {lang === 'mr' ? 'महत्त्वाची संकेतस्थळे' : 'Important Gov Links'}
          </h2>
          <div className="flex flex-col gap-2">
            {GOV_LINKS.map((link) => (
              <button
                key={link.name}
                type="button"
                onClick={() => setSelectedGovLink(link)}
                className="p-3 rounded-[10px] border border-light-outline-variant bg-light-surface hover:border-light-secondary text-left flex items-center justify-between gap-2 transition-colors cursor-pointer"
              >
                <div>
                  <p className="text-[13px] font-semibold text-light-primary">{link.name}</p>
                  <p className="text-[11px] text-light-on-surface-variant line-clamp-1">
                    {link.description}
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
        title={selectedNotice?.titleEn || ''}
        subtitle={selectedNotice ? `${selectedNotice.type} · ${selectedNotice.date}` : ''}
      >
        {selectedNotice && (
          <div className="flex flex-col gap-3">
            <p className="text-[14px] font-semibold text-light-primary">{selectedNotice.titleMr}</p>
            <p className="text-[12px] text-light-secondary font-medium">{selectedNotice.venueOrRef}</p>
            <p className="text-[13px] leading-relaxed text-light-on-surface">{selectedNotice.summary}</p>
            <div className="pt-2 flex flex-wrap justify-end gap-2">
              {selectedNotice.documentUrl && (
                <a
                  href={selectedNotice.documentUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[8px] border border-light-primary text-light-primary text-[12px] font-semibold hover:bg-light-surface-container"
                >
                  <span>{selectedNotice.documentName || 'View Document'}</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              )}
              <button
                type="button"
                onClick={() => {
                  downloadNoticeSummary(selectedNotice, state);
                  onNotify(`Downloaded notice summary: ${selectedNotice.titleEn}`);
                }}
                className="px-4 py-2 rounded-[8px] bg-light-primary text-light-on-primary text-[12px] font-semibold cursor-pointer"
              >
                Download Summary
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* External Link Preview Modal */}
      <Modal
        isOpen={Boolean(selectedGovLink)}
        onClose={() => setSelectedGovLink(null)}
        title={selectedGovLink?.name || ''}
        subtitle="Official Maharashtra / Central Government Portal"
      >
        {selectedGovLink && (
          <div className="flex flex-col gap-3">
            <p className="text-[13px] text-light-on-surface leading-relaxed">
              {selectedGovLink.description}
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
              <span>Visit Official Portal</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>
        )}
      </Modal>
    </div>
  );
}
