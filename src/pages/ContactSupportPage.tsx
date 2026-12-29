import { FormEvent, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Send,
} from 'lucide-react';
import { GrievanceDeskTab } from '../components/services/GrievanceDeskTab';
import { ContactTab, LanguageMode, PortalState } from '../data/types';
import { submitCitizenGrievance } from '../utils/api';

interface ContactSupportPageProps {
  state: PortalState;
  lang: LanguageMode;
  activeTab: ContactTab;
  onChangeTab: (tab: ContactTab) => void;
  onNotify: (msg: string) => void;
}

export function ContactSupportPage({
  state,
  lang,
  activeTab,
  onChangeTab,
  onNotify,
}: ContactSupportPageProps) {
  const { content, wards, members, employees } = state;

  // Feedback form state (persisted via /api/grievances under 'General' category)
  const [fbName, setFbName] = useState('');
  const [fbMobile, setFbMobile] = useState('');
  const [fbWard, setFbWard] = useState(wards[0]?.wardNo || 'Ward 01');
  const [fbTopic, setFbTopic] = useState('Portal Experience');
  const [fbRating, setFbRating] = useState<'Good' | 'Average' | 'Needs Improvement'>('Good');
  const [fbMessage, setFbMessage] = useState('');
  const [fbSubmitting, setFbSubmitting] = useState(false);
  const [fbError, setFbError] = useState('');
  const [fbRefId, setFbRefId] = useState<string | null>(null);

  const tabs: { id: ContactTab; label: string }[] = [
    { id: 'grievances', label: lang === 'mr' ? 'तक्रार निवारण' : 'Grievances' },
    { id: 'feedback', label: lang === 'mr' ? 'अभिप्राय' : 'Feedback' },
    { id: 'contact', label: lang === 'mr' ? 'संपर्क माहिती' : 'Contact Office' },
  ];

  const handleFeedbackSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFbError('');
    setFbSubmitting(true);
    try {
      const description = `[Feedback · ${fbTopic} · Rating: ${fbRating}] ${fbMessage.trim()}`;
      const res = await submitCitizenGrievance({
        category: 'General',
        wardNo: fbWard,
        citizenName: fbName.trim(),
        mobile: fbMobile.trim(),
        description,
      });
      setFbRefId(res.grievance.id);
      setFbName('');
      setFbMobile('');
      setFbMessage('');
      onNotify(`Feedback received (${res.grievance.id}). Thank you!`);
    } catch (err) {
      setFbError(err instanceof Error ? err.message : 'Unable to submit feedback.');
    } finally {
      setFbSubmitting(false);
    }
  };

  const sarpanch = members.find((m) => m.role === 'Sarpanch');
  const deputy = members.find((m) => m.role === 'Deputy Sarpanch');
  const gramsevak = employees.find((e) => e.designation.toLowerCase().includes('gramsevak'));

  return (
    <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 flex flex-col gap-5">
      {/* Compact Page Banner */}
      <section className="bg-light-primary text-light-on-primary rounded-[12px] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold text-accent uppercase tracking-wide">
            {lang === 'mr' ? 'नागरी मदत केंद्र' : 'Citizen Helpdesk'}
          </p>
          <h1 className="font-headline text-[20px] sm:text-[22px] font-bold leading-snug mt-0.5">
            {lang === 'mr'
              ? 'तक्रार निवारण, अभिप्राय व संपर्क'
              : 'Grievances, Feedback & Contact'}
          </h1>
          <p className="text-[13px] text-light-primary-container mt-0.5">
            All citizen complaints, service feedback, and Gram Panchayat contact details in one place.
          </p>
        </div>
        <span className="text-[12px] font-mono text-accent shrink-0 tabular-nums">
          PIN {content.pinCode}
        </span>
      </section>

      {/* Unified Tabs */}
      <div
        className="flex flex-wrap items-center gap-2 border-b border-light-outline-variant pb-3"
        role="tablist"
        aria-label="Helpdesk Sections"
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
              className={`px-4 py-1.5 rounded-[7px] text-[12px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                active
                  ? 'bg-light-primary text-light-on-primary'
                  : 'bg-light-surface border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab 1: Grievances */}
      {activeTab === 'grievances' && (
        <GrievanceDeskTab wards={wards} onNotify={onNotify} />
      )}

      {/* Tab 2: Citizen Feedback */}
      {activeTab === 'feedback' && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form
            onSubmit={handleFeedbackSubmit}
            className="lg:col-span-7 bg-light-surface border border-light-outline-variant rounded-[10px] p-5 flex flex-col gap-4"
          >
            <div>
              <h2 className="font-headline text-[16px] font-semibold text-light-primary">
                {lang === 'mr' ? 'अभिप्राय व सूचना नोंदवा' : 'Share Your Feedback'}
              </h2>
              <p className="text-[12px] text-light-on-surface-variant mt-0.5">
                Help Katai Gram Panchayat improve civic services, website usability, and village facilities.
              </p>
            </div>

            {fbError && (
              <div className="p-3 rounded-[7px] bg-light-error-container text-on-error-container text-[12px]">
                {fbError}
              </div>
            )}

            {fbRefId && (
              <div className="p-3.5 rounded-[7px] bg-success-container border border-success/30 text-on-success-container flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <div className="text-[12px]">
                  <p className="font-semibold">Feedback submitted successfully.</p>
                  <p className="mt-0.5">
                    Reference ID: <span className="font-mono font-bold">{fbRefId}</span>
                  </p>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <label className="flex flex-col gap-1 text-[12px] font-semibold text-light-primary">
                Full Name
                <input
                  type="text"
                  required
                  value={fbName}
                  onChange={(e) => setFbName(e.target.value)}
                  placeholder="Enter your name"
                  className="px-3 py-2 rounded-[7px] border border-light-outline-variant text-[13px] font-normal text-light-on-surface"
                />
              </label>

              <label className="flex flex-col gap-1 text-[12px] font-semibold text-light-primary">
                Mobile Number
                <input
                  type="tel"
                  required
                  value={fbMobile}
                  onChange={(e) => setFbMobile(e.target.value)}
                  placeholder="+91 ..."
                  className="px-3 py-2 rounded-[7px] border border-light-outline-variant text-[13px] font-normal text-light-on-surface"
                />
              </label>

              <label className="flex flex-col gap-1 text-[12px] font-semibold text-light-primary">
                Ward
                <select
                  value={fbWard}
                  onChange={(e) => setFbWard(e.target.value)}
                  className="px-3 py-2 rounded-[7px] border border-light-outline-variant bg-light-surface text-[13px] font-normal text-light-on-surface"
                >
                  {(wards.length > 0
                    ? wards.map((w) => w.wardNo)
                    : ['Ward 01', 'Ward 02', 'Ward 03', 'Other']
                  ).map((w) => (
                    <option key={w} value={w}>
                      {w}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1 text-[12px] font-semibold text-light-primary">
                Topic
                <select
                  value={fbTopic}
                  onChange={(e) => setFbTopic(e.target.value)}
                  className="px-3 py-2 rounded-[7px] border border-light-outline-variant bg-light-surface text-[13px] font-normal text-light-on-surface"
                >
                  <option value="Portal Experience">Portal Experience</option>
                  <option value="Water & Sanitation">Water &amp; Sanitation</option>
                  <option value="Roads & Streetlights">Roads &amp; Streetlights</option>
                  <option value="Certificate Services">Certificate Services</option>
                  <option value="Suggestion">Suggestion / Idea</option>
                </select>
              </label>
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-[12px] font-semibold text-light-primary">Overall Rating</span>
              <div className="flex flex-wrap gap-2">
                {(['Good', 'Average', 'Needs Improvement'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setFbRating(r)}
                    className={`px-3 py-1.5 rounded-[7px] text-[12px] font-medium border cursor-pointer ${
                      fbRating === r
                        ? 'bg-light-primary text-light-on-primary border-light-primary'
                        : 'bg-light-surface-container-low border-light-outline-variant text-light-on-surface'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex flex-col gap-1 text-[12px] font-semibold text-light-primary">
              Your Feedback / Suggestion
              <textarea
                rows={4}
                required
                minLength={10}
                value={fbMessage}
                onChange={(e) => setFbMessage(e.target.value)}
                placeholder="Write your feedback or suggestion (minimum 10 characters)..."
                className="px-3 py-2 rounded-[7px] border border-light-outline-variant text-[13px] font-normal text-light-on-surface"
              />
            </label>

            <button
              type="submit"
              disabled={fbSubmitting}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-[7px] bg-light-primary text-light-on-primary text-[13px] font-semibold hover:opacity-90 disabled:opacity-60 w-fit cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{fbSubmitting ? 'Sending...' : 'Submit Feedback'}</span>
            </button>
          </form>

          <aside className="lg:col-span-5 bg-light-surface border border-light-outline-variant rounded-[10px] p-5 flex flex-col gap-3">
            <div className="flex items-center gap-2 text-light-primary">
              <MessageSquare className="w-4 h-4 shrink-0" aria-hidden="true" />
              <h3 className="font-headline text-[15px] font-semibold">How Feedback Is Used</h3>
            </div>
            <p className="text-[13px] text-light-on-surface-variant leading-relaxed">
              Every submission is recorded directly in the Gram Panchayat database and reviewed by
              authorized staff inside Admin under Notices &amp; Inbox.
            </p>
            <div className="p-3 rounded-[8px] bg-light-surface-container-low border border-light-outline-variant text-[12px] text-light-on-surface-variant leading-relaxed">
              Need action on an urgent civic issue (water supply, drainage, streetlight outage)?
              Switch to the{' '}
              <button
                type="button"
                onClick={() => onChangeTab('grievances')}
                className="font-semibold text-light-secondary hover:underline cursor-pointer"
              >
                Grievances tab
              </button>{' '}
              to file a trackable complaint.
            </div>
          </aside>
        </section>
      )}

      {/* Tab 3: Office Contact Directory */}
      {activeTab === 'contact' && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-6 bg-light-surface border border-light-outline-variant rounded-[10px] p-5 flex flex-col gap-4">
            <h2 className="font-headline text-[16px] font-semibold text-light-primary">
              Gram Panchayat Office Details
            </h2>
            <div className="flex flex-col gap-3 text-[13px]">
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-light-secondary shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-light-on-surface">Office Address</p>
                  <p className="text-light-on-surface-variant">{content.locationEn}</p>
                  <p className="text-[12px] text-light-outline font-mono mt-0.5">
                    PIN {content.pinCode} · GP LGD {content.gpCode} · Village LGD {content.lgdCode}
                  </p>
                  <p className="text-[11px] text-light-outline mt-0.5">
                    Coordinates: 19.3055° N, 73.0519° E
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Phone className="w-4 h-4 text-light-secondary shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-light-on-surface">Office Phone</p>
                  <p className="text-light-on-surface-variant tabular-nums">{content.phone}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Mail className="w-4 h-4 text-light-secondary shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-light-on-surface">Official Email</p>
                  <p className="text-light-on-surface-variant break-all">{content.email}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Clock className="w-4 h-4 text-light-secondary shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-light-on-surface">Office Hours</p>
                  <p className="text-light-on-surface-variant tabular-nums">{content.officeHours}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 bg-light-surface border border-light-outline-variant rounded-[10px] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-light-outline-variant">
              <h2 className="font-headline text-[16px] font-semibold text-light-primary">
                Key Officials &amp; Helpdesk Contacts
              </h2>
            </div>
            <div className="divide-y divide-light-outline-variant text-[13px]">
              {[
                {
                  role: 'Hon. Sarpanch • सरपंच',
                  name: sarpanch?.name || '[Pending Entry]',
                  contact: sarpanch?.contact || '[Pending]',
                },
                {
                  role: 'Deputy Sarpanch • उपसरपंच',
                  name: deputy?.name || '[Pending Entry]',
                  contact: deputy?.contact || '[Pending]',
                },
                {
                  role: 'Gramsevak • ग्रामसेवक',
                  name: gramsevak?.name || '[Pending Entry]',
                  contact: gramsevak?.mobile || '[Pending]',
                },
                {
                  role: 'Block Office',
                  name: 'Panchayat Samiti, Bhiwandi',
                  contact: 'District Thane, Maharashtra',
                },
              ].map((row) => (
                <div
                  key={row.role}
                  className="px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1"
                >
                  <div>
                    <p className="text-[11px] font-semibold text-light-secondary">{row.role}</p>
                    <p className="font-medium text-light-on-surface">{row.name}</p>
                  </div>
                  <span className="text-[12px] font-mono text-light-on-surface-variant tabular-nums">
                    {row.contact}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
