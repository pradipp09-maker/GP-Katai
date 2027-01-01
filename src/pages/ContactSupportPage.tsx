import { FormEvent, useEffect, useState } from 'react';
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

const RATING_LABELS_MR: Record<'Good' | 'Average' | 'Needs Improvement', string> = {
  Good: 'चांगले',
  Average: 'सरासरी',
  'Needs Improvement': 'सुधारणेची गरज',
};

export function ContactSupportPage({
  state,
  lang,
  activeTab,
  onChangeTab,
  onNotify,
}: ContactSupportPageProps) {
  const isMr = lang === 'mr';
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

  useEffect(() => {
    if (wards.length > 0 && !wards.some((w) => w.wardNo === fbWard)) {
      setFbWard(wards[0].wardNo);
    }
  }, [wards, fbWard]);

  const tabs: { id: ContactTab; label: string }[] = [
    { id: 'grievances', label: isMr ? 'तक्रार निवारण' : 'Grievances' },
    { id: 'feedback', label: isMr ? 'अभिप्राय' : 'Feedback' },
    { id: 'contact', label: isMr ? 'संपर्क माहिती' : 'Contact Office' },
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
      onNotify(
        isMr
          ? `अभिप्राय प्राप्त झाला (${res.grievance.id}). धन्यवाद!`
          : `Feedback received (${res.grievance.id}). Thank you!`
      );
    } catch (err) {
      setFbError(
        err instanceof Error
          ? err.message
          : isMr
            ? 'अभिप्राय नोंदवता आला नाही.'
            : 'Unable to submit feedback.'
      );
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
      <section className="hero-canvas relative overflow-hidden text-light-on-primary rounded-[12px] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div
          className="hero-grid-overlay pointer-events-none absolute inset-0"
          aria-hidden="true"
        />
        <div className="relative">
          <p className="text-[11px] font-semibold text-accent tracking-wide">
            {isMr ? 'नागरी मदत केंद्र' : 'Citizen Helpdesk'}
          </p>
          <h1 className="font-headline text-[22px] sm:text-[24px] font-bold leading-snug mt-0.5">
            {isMr ? 'तक्रार निवारण, अभिप्राय व संपर्क' : 'Grievances, Feedback & Contact'}
          </h1>
          <p className="text-[13px] text-light-primary-container/90 mt-1">
            {isMr
              ? 'अधिकृत तक्रार पोर्टल दुवे, नागरी अभिप्राय व ग्रामपंचायत संपर्क माहिती.'
              : 'Official grievance portal links, citizen feedback, and Gram Panchayat contact details.'}
          </p>
        </div>
        <span className="relative text-[12px] font-mono text-accent shrink-0 tabular-nums">
          {isMr ? `पिन ${content.pinCode}` : `PIN ${content.pinCode}`}
        </span>
      </section>

      {/* Unified Tabs */}
      <div
        className="flex flex-wrap items-center gap-2 border-b border-light-outline-variant pb-3"
        role="tablist"
        aria-label={isMr ? 'मदत केंद्र विभाग' : 'Helpdesk Sections'}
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
        <div key="grievances" className="tab-enter">
          <GrievanceDeskTab wards={wards} lang={lang} onNotify={onNotify} />
        </div>
      )}

      {/* Tab 2: Citizen Feedback */}
      {activeTab === 'feedback' && (
        <section key="feedback" className="tab-enter grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form
            onSubmit={handleFeedbackSubmit}
            className="lg:col-span-7 bg-light-surface border border-light-outline-variant rounded-[10px] p-5 flex flex-col gap-4"
          >
            <div>
              <h2 className="font-headline text-[16px] font-semibold text-light-primary">
                {isMr ? 'अभिप्राय व सूचना नोंदवा' : 'Share Your Feedback'}
              </h2>
              <p className="text-[12px] text-light-on-surface-variant mt-0.5">
                {isMr
                  ? 'नागरी सेवा, संकेतस्थळाचा अनुभव व ग्राम सुविधा सुधारण्यासाठी आपला अभिप्राय नोंदवा.'
                  : 'Help Katai Gram Panchayat improve civic services, website usability, and village facilities.'}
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
                  <p className="font-semibold">
                    {isMr ? 'अभिप्राय यशस्वीरित्या नोंदवला गेला.' : 'Feedback submitted successfully.'}
                  </p>
                  <p className="mt-0.5">
                    {isMr ? 'संदर्भ क्रमांक: ' : 'Reference ID: '}
                    <span className="font-mono font-bold">{fbRefId}</span>
                  </p>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <label className="flex flex-col gap-1 text-[12px] font-semibold text-light-primary">
                {isMr ? 'पूर्ण नाव' : 'Full Name'}
                <input
                  type="text"
                  required
                  value={fbName}
                  onChange={(e) => setFbName(e.target.value)}
                  placeholder={isMr ? 'तुमचे नाव लिहा' : 'Enter your name'}
                  className="px-3 py-2 rounded-[7px] border border-light-outline-variant text-[13px] font-normal text-light-on-surface"
                />
              </label>

              <label className="flex flex-col gap-1 text-[12px] font-semibold text-light-primary">
                {isMr ? 'मोबाईल क्रमांक' : 'Mobile Number'}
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
                {isMr ? 'प्रभाग' : 'Ward'}
                <select
                  value={fbWard}
                  onChange={(e) => setFbWard(e.target.value)}
                  className="px-3 py-2 rounded-[7px] border border-light-outline-variant bg-light-surface text-[13px] font-normal text-light-on-surface"
                >
                  {wards.length > 0
                    ? wards.map((w) => (
                        <option key={w.id} value={w.wardNo}>
                          {isMr ? w.wardNoMr : w.wardNo}
                        </option>
                      ))
                    : [
                        { value: 'Ward 01', mr: 'प्रभाग ०१' },
                        { value: 'Ward 02', mr: 'प्रभाग ०२' },
                        { value: 'Ward 03', mr: 'प्रभाग ०३' },
                        { value: 'Other', mr: 'इतर' },
                      ].map((w) => (
                        <option key={w.value} value={w.value}>
                          {isMr ? w.mr : w.value}
                        </option>
                      ))}
                </select>
              </label>

              <label className="flex flex-col gap-1 text-[12px] font-semibold text-light-primary">
                {isMr ? 'विषय' : 'Topic'}
                <select
                  value={fbTopic}
                  onChange={(e) => setFbTopic(e.target.value)}
                  className="px-3 py-2 rounded-[7px] border border-light-outline-variant bg-light-surface text-[13px] font-normal text-light-on-surface"
                >
                  <option value="Portal Experience">
                    {isMr ? 'पोर्टल अनुभव' : 'Portal Experience'}
                  </option>
                  <option value="Water & Sanitation">
                    {isMr ? 'पाणीपुरवठा व स्वच्छता' : 'Water & Sanitation'}
                  </option>
                  <option value="Roads & Streetlights">
                    {isMr ? 'रस्ते व पथदिवे' : 'Roads & Streetlights'}
                  </option>
                  <option value="Certificate Services">
                    {isMr ? 'दाखला सेवा' : 'Certificate Services'}
                  </option>
                  <option value="Suggestion">
                    {isMr ? 'सूचना / कल्पना' : 'Suggestion / Idea'}
                  </option>
                </select>
              </label>
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-[12px] font-semibold text-light-primary">
                {isMr ? 'एकूण अनुभव' : 'Overall Rating'}
              </span>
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
                    {isMr ? RATING_LABELS_MR[r] : r}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex flex-col gap-1 text-[12px] font-semibold text-light-primary">
              {isMr ? 'तुमचा अभिप्राय / सूचना' : 'Your Feedback / Suggestion'}
              <textarea
                rows={4}
                required
                minLength={10}
                value={fbMessage}
                onChange={(e) => setFbMessage(e.target.value)}
                placeholder={
                  isMr
                    ? 'तुमचा अभिप्राय किंवा सूचना लिहा (किमान १० अक्षरे)...'
                    : 'Write your feedback or suggestion (minimum 10 characters)...'
                }
                className="px-3 py-2 rounded-[7px] border border-light-outline-variant text-[13px] font-normal text-light-on-surface"
              />
            </label>

            <button
              type="submit"
              disabled={fbSubmitting}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-[7px] bg-light-primary text-light-on-primary text-[13px] font-semibold hover:opacity-90 disabled:opacity-60 w-fit cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {fbSubmitting
                  ? isMr
                    ? 'पाठवत आहे...'
                    : 'Sending...'
                  : isMr
                    ? 'अभिप्राय पाठवा'
                    : 'Submit Feedback'}
              </span>
            </button>
          </form>

          <aside className="lg:col-span-5 bg-light-surface border border-light-outline-variant rounded-[10px] p-5 flex flex-col gap-3">
            <div className="flex items-center gap-2 text-light-primary">
              <MessageSquare className="w-4 h-4 shrink-0" aria-hidden="true" />
              <h3 className="font-headline text-[15px] font-semibold">
                {isMr ? 'अभिप्रायाचा वापर कसा केला जातो' : 'How Feedback Is Used'}
              </h3>
            </div>
            <p className="text-[13px] text-light-on-surface-variant leading-relaxed">
              {isMr
                ? 'प्रत्येक नोंद ग्रामपंचायत डेटाबेसमध्ये जतन केली जाते व अधिकृत कर्मचारी प्रशासन विभागातील सूचना व इनबॉक्समध्ये तिची समीक्षा करतात.'
                : 'Every submission is recorded directly in the Gram Panchayat database and reviewed by authorized staff inside Admin under Notices & Inbox.'}
            </p>
            <div className="p-3 rounded-[8px] bg-light-surface-container-low border border-light-outline-variant text-[12px] text-light-on-surface-variant leading-relaxed">
              {isMr ? (
                <>
                  पाणीपुरवठा, गटार किंवा पथदिव्यांबाबत तातडीची तक्रार नोंदवायची असल्यास अधिकृत
                  आपले सरकार तक्रार पोर्टलसाठी{' '}
                  <button
                    type="button"
                    onClick={() => onChangeTab('grievances')}
                    className="font-semibold text-light-secondary hover:underline cursor-pointer"
                  >
                    तक्रार निवारण विभाग
                  </button>{' '}
                  वापरा.
                </>
              ) : (
                <>
                  Need action on an urgent civic issue (water supply, drainage, streetlight outage)?
                  Switch to the{' '}
                  <button
                    type="button"
                    onClick={() => onChangeTab('grievances')}
                    className="font-semibold text-light-secondary hover:underline cursor-pointer"
                  >
                    Grievances tab
                  </button>{' '}
                  for the official Aaple Sarkar Grievance Portal.
                </>
              )}
            </div>
          </aside>
        </section>
      )}

      {/* Tab 3: Office Contact Directory */}
      {activeTab === 'contact' && (
        <section key="contact" className="tab-enter grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-6 bg-light-surface border border-light-outline-variant rounded-[10px] p-5 flex flex-col gap-4">
            <h2 className="font-headline text-[16px] font-semibold text-light-primary">
              {isMr ? 'ग्रामपंचायत कार्यालय तपशील' : 'Gram Panchayat Office Details'}
            </h2>
            <div className="flex flex-col gap-3 text-[13px]">
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-light-secondary shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-light-on-surface">
                    {isMr ? 'कार्यालयाचा पत्ता' : 'Office Address'}
                  </p>
                  <p className="text-light-on-surface-variant">
                    {isMr ? content.locationMr : content.locationEn}
                  </p>
                  <p className="text-[12px] text-light-outline font-mono mt-0.5">
                    {isMr
                      ? `पिन ${content.pinCode} · ग्रामपंचायत LGD ${content.gpCode} · गाव LGD ${content.lgdCode}`
                      : `PIN ${content.pinCode} · GP LGD ${content.gpCode} · Village LGD ${content.lgdCode}`}
                  </p>
                  <p className="text-[11px] text-light-outline mt-0.5">
                    {isMr ? 'निर्देशांक: 19.3055° N, 73.0519° E' : 'Coordinates: 19.3055° N, 73.0519° E'}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Phone className="w-4 h-4 text-light-secondary shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-light-on-surface">
                    {isMr ? 'कार्यालयीन दूरध्वनी' : 'Office Phone'}
                  </p>
                  <p className="text-light-on-surface-variant tabular-nums">{content.phone}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Mail className="w-4 h-4 text-light-secondary shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-light-on-surface">
                    {isMr ? 'अधिकृत ईमेल' : 'Official Email'}
                  </p>
                  <p className="text-light-on-surface-variant break-all">{content.email}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Clock className="w-4 h-4 text-light-secondary shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-light-on-surface">
                    {isMr ? 'कार्यालयीन वेळ' : 'Office Hours'}
                  </p>
                  <p className="text-light-on-surface-variant tabular-nums">{content.officeHours}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 bg-light-surface border border-light-outline-variant rounded-[10px] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-light-outline-variant">
              <h2 className="font-headline text-[16px] font-semibold text-light-primary">
                {isMr ? 'प्रमुख अधिकारी व संपर्क' : 'Key Officials & Helpdesk Contacts'}
              </h2>
            </div>
            <div className="divide-y divide-light-outline-variant text-[13px]">
              {[
                {
                  role: isMr ? 'माननीय सरपंच' : 'Hon. Sarpanch',
                  name: sarpanch?.name || (isMr ? 'नोंद प्रलंबित' : 'Pending Entry'),
                  contact: sarpanch?.contact || (isMr ? 'प्रलंबित' : 'Pending'),
                },
                {
                  role: isMr ? 'उपसरपंच' : 'Deputy Sarpanch',
                  name: deputy?.name || (isMr ? 'नोंद प्रलंबित' : 'Pending Entry'),
                  contact: deputy?.contact || (isMr ? 'प्रलंबित' : 'Pending'),
                },
                {
                  role: isMr ? 'ग्रामसेवक' : 'Gramsevak',
                  name: gramsevak?.name || (isMr ? 'नोंद प्रलंबित' : 'Pending Entry'),
                  contact: gramsevak?.mobile || (isMr ? 'प्रलंबित' : 'Pending'),
                },
                {
                  role: isMr ? 'तालुका कार्यालय' : 'Block Office',
                  name: isMr ? 'पंचायत समिती, भिवंडी' : 'Panchayat Samiti, Bhiwandi',
                  contact: isMr ? 'जिल्हा ठाणे, महाराष्ट्र' : 'District Thane, Maharashtra',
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
