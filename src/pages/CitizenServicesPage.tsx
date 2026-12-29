import { FormEvent, useState } from 'react';
import {
  Baby,
  Download,
  FileCheck2,
  Home,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { Modal } from '../components/Modal';
import { PortalState, ServicesTab } from '../data/types';
import { submitCitizenApplication, trackRequestById } from '../utils/api';
import { downloadDeclarationDocument } from '../utils/downloads';

interface CitizenServicesPageProps {
  state: PortalState;
  activeTab: ServicesTab;
  onChangeTab: (tab: ServicesTab) => void;
  onNotify: (msg: string) => void;
}

const CERTIFICATE_SERVICES = [
  {
    id: 'birth',
    icon: Baby,
    title: 'Birth Certificate • जन्म प्रमाणपत्र',
    subtitle: 'Civil Registration System',
    requirements: 'Required: Hospital discharge slip, parents Aadhaar & ward number.',
    meta: 'Fee: ₹ 20 (Editable)',
  },
  {
    id: 'residence',
    icon: Home,
    title: 'Residence Certificate • रहिवासी दाखला',
    subtitle: 'Aaple Sarkar Integration',
    requirements: 'Required: Ration card, Aadhaar & self-declaration.',
    meta: 'SLA: 7 Working Days',
  },
  {
    id: 'marriage-death',
    icon: ShieldCheck,
    title: 'Marriage / Death • विवाह व मृत्यू नोंद',
    subtitle: 'Gram Panchayat Registry',
    requirements: 'Submit witness details and supporting documents for digital certificate.',
    meta: 'Fee: ₹ 25 (Editable)',
  },
];

export function CitizenServicesPage({
  state,
  activeTab,
  onChangeTab,
  onNotify,
}: CitizenServicesPageProps) {
  const [applyService, setApplyService] = useState<string | null>(null);
  const [applicantName, setApplicantName] = useState('');
  const [mobile, setMobile] = useState('');
  const [wardNo, setWardNo] = useState(state.wards[0]?.wardNo || 'Ward 01');
  const [notes, setNotes] = useState('');
  const [submittingApp, setSubmittingApp] = useState(false);
  const [appError, setAppError] = useState('');

  const [trackOpen, setTrackOpen] = useState(false);
  const [trackQuery, setTrackQuery] = useState('');
  const [trackLoading, setTrackLoading] = useState(false);
  const [trackError, setTrackError] = useState('');
  const [trackedResult, setTrackedResult] = useState<{
    kind: 'application' | 'grievance';
    record: Record<string, string>;
  } | null>(null);

  const tabs: { id: ServicesTab; label: string }[] = [
    { id: 'certificates', label: 'Certificates • दाखले' },
    { id: 'declarations', label: 'Self Declarations • स्वयंघोषणापत्र' },
    { id: 'rti', label: 'RTI Information • माहिती अधिकार' },
  ];

  const gramsevak = state.employees.find((e) =>
    e.designation.toLowerCase().includes('gramsevak')
  );

  const handleApplySubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!applyService || !applicantName.trim() || !mobile.trim()) return;
    setAppError('');
    setSubmittingApp(true);
    try {
      const res = await submitCitizenApplication({
        serviceName: applyService,
        applicantName: applicantName.trim(),
        mobile: mobile.trim(),
        wardNo,
        notes: notes.trim() || 'Online portal request submitted.',
      });
      setApplyService(null);
      setApplicantName('');
      setMobile('');
      setNotes('');
      setTrackQuery(res.application.id);
      setTrackedResult({ kind: 'application', record: res.application });
      setTrackError('');
      setTrackOpen(true);
      onNotify(`Application ${res.application.id} submitted successfully.`);
    } catch (err) {
      setAppError(err instanceof Error ? err.message : 'Unable to submit application.');
    } finally {
      setSubmittingApp(false);
    }
  };

  const handleTrackSearch = async (e: FormEvent) => {
    e.preventDefault();
    const cleaned = trackQuery.trim();
    if (!cleaned) return;
    setTrackError('');
    setTrackLoading(true);
    try {
      const res = await trackRequestById(cleaned);
      setTrackedResult(res);
    } catch (err) {
      setTrackedResult(null);
      setTrackError(err instanceof Error ? err.message : 'No matching record found.');
    } finally {
      setTrackLoading(false);
    }
  };

  return (
    <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 flex flex-col gap-5">
      {/* Compact Page Banner */}
      <section className="bg-light-primary text-light-on-primary rounded-[12px] p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold text-accent uppercase tracking-wide">
            Online Citizen Desk · डिजिटल सेवा केंद्र
          </p>
          <h1 className="font-headline text-[20px] sm:text-[22px] font-bold leading-snug mt-0.5">
            Citizen Services
          </h1>
          <p className="text-[13px] text-light-primary-container mt-0.5">
            Online certificates, self-declaration forms, and RTI disclosures.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setTrackedResult(null);
            setTrackError('');
            setTrackOpen(true);
          }}
          className="px-3.5 py-2 rounded-[7px] bg-accent text-on-accent text-[12px] font-semibold hover:opacity-90 transition-opacity whitespace-nowrap self-start md:self-center cursor-pointer"
        >
          Track Request
        </button>
      </section>

      {/* Tabs */}
      <div
        className="flex flex-wrap items-center gap-2 border-b border-light-outline-variant pb-3"
        role="tablist"
        aria-label="Citizen Service Categories"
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
              className={`px-3.5 py-2 rounded-[8px] text-[12px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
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

      {/* Tab 1: Certificates */}
      {activeTab === 'certificates' && (
        <section className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
          {CERTIFICATE_SERVICES.map((srv) => {
            const Icon = srv.icon;
            return (
              <article
                key={srv.id}
                className="bg-light-surface border border-light-outline-variant rounded-[12px] p-6 flex flex-col justify-between gap-4 h-full"
              >
                <div className="flex flex-col gap-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="text-[17px] font-semibold text-light-on-surface">
                        {srv.title}
                      </h2>
                      <p className="text-[12px] font-semibold text-light-secondary mt-0.5">
                        {srv.subtitle}
                      </p>
                    </div>
                    <Icon className="w-6 h-6 text-light-primary shrink-0" aria-hidden="true" />
                  </div>
                  <p className="text-[13px] text-light-on-surface-variant leading-relaxed">
                    {srv.requirements}
                  </p>
                </div>
                <div className="pt-3 border-t border-light-outline-variant flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setAppError('');
                      setApplyService(srv.title);
                    }}
                    className="px-4 py-2 rounded-[8px] bg-light-primary text-light-on-primary text-[12px] font-semibold hover:opacity-90 cursor-pointer whitespace-nowrap"
                  >
                    Apply Online
                  </button>
                  <span className="font-mono text-[12px] text-light-outline text-right tabular-nums">
                    {srv.meta}
                  </span>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* Tab 2: Self Declarations */}
      {activeTab === 'declarations' && (
        <section className="bg-light-surface border border-light-outline-variant rounded-[12px] p-6 flex flex-col gap-4">
          <h2 className="font-headline text-[18px] font-semibold text-light-primary">
            Self Declaration Forms • स्वयंघोषणापत्र नमुने
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {state.declarations.map((form) => (
              <div
                key={form.id}
                className="p-4 rounded-[8px] border border-light-outline-variant bg-light-surface-container-low flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div>
                  <p className="text-[15px] font-semibold text-light-on-surface">
                    {form.titleEn} • {form.titleMr}
                  </p>
                  <p className="text-[12px] text-light-on-surface-variant mt-0.5">
                    {form.format}
                  </p>
                  <p className="text-[13px] text-light-on-surface-variant mt-1.5">
                    {form.description}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    downloadDeclarationDocument(form, state);
                    onNotify(`Downloaded printable form: ${form.titleEn}`);
                  }}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-[8px] bg-light-secondary text-light-on-secondary text-[12px] font-semibold hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-center"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  <span>Download Form</span>
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Tab 3: RTI Information */}
      {activeTab === 'rti' && (
        <section className="bg-light-surface border border-light-outline-variant rounded-[12px] p-6 flex flex-col gap-5">
          <h2 className="font-headline text-[18px] font-semibold text-light-primary">
            Right to Information (RTI) • माहितीचा अधिकार २००५
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-[8px] bg-light-surface-container-low border border-light-outline-variant">
              <p className="text-[12px] font-semibold text-light-secondary">
                Public Information Officer (PIO) • जन माहिती अधिकारी
              </p>
              <p className="text-[15px] font-semibold text-light-on-surface mt-1">
                {gramsevak ? gramsevak.name : 'Gramsevak, Katai GP'}
              </p>
              <p className="text-[13px] text-light-on-surface-variant mt-1 tabular-nums">
                Office: Katai Gram Panchayat · Contact:{' '}
                {gramsevak ? gramsevak.mobile : state.content.phone}
              </p>
            </div>
            <div className="p-4 rounded-[8px] bg-light-surface-container-low border border-light-outline-variant">
              <p className="text-[12px] font-semibold text-light-secondary">
                First Appellate Authority • प्रथम अपिलीय अधिकारी
              </p>
              <p className="text-[15px] font-semibold text-light-on-surface mt-1">
                Block Development Officer (BDO) / Extension Officer
              </p>
              <p className="text-[13px] text-light-on-surface-variant mt-1">
                Panchayat Samiti Bhiwandi · District Thane
              </p>
            </div>
          </div>
          <div className="border-t border-light-outline-variant pt-4">
            <h3 className="text-[14px] font-semibold text-light-primary mb-2">
              Section 4(1)(b) Proactive Disclosure Checklist
            </h3>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[13px] text-light-on-surface-variant">
              <li className="flex items-center gap-2">
                <FileCheck2 className="w-4 h-4 text-success shrink-0" aria-hidden="true" />
                Official village development works &amp; Gram Sabha records
              </li>
              <li className="flex items-center gap-2">
                <FileCheck2 className="w-4 h-4 text-success shrink-0" aria-hidden="true" />
                Elected member directory &amp; ward contact roster
              </li>
              <li className="flex items-center gap-2">
                <FileCheck2 className="w-4 h-4 text-success shrink-0" aria-hidden="true" />
                Ongoing public works, cost estimates &amp; funding source
              </li>
              <li className="flex items-center gap-2">
                <FileCheck2 className="w-4 h-4 text-success shrink-0" aria-hidden="true" />
                Gram Sabha meeting schedule &amp; resolutions archive
              </li>
            </ul>
          </div>
        </section>
      )}

      {/* Online Certificate Application Modal */}
      <Modal
        isOpen={Boolean(applyService)}
        onClose={() => setApplyService(null)}
        title="Online Certificate Application"
        subtitle={applyService || undefined}
      >
        <form onSubmit={handleApplySubmit} className="flex flex-col gap-4">
          {appError && (
            <div className="p-3 rounded-[8px] bg-light-error-container text-on-error-container text-[13px]">
              {appError}
            </div>
          )}
          <label className="flex flex-col gap-1.5 text-[13px] font-semibold text-light-primary">
            Applicant Full Name • अर्जदाराचे पूर्ण नाव
            <input
              type="text"
              required
              value={applicantName}
              onChange={(e) => setApplicantName(e.target.value)}
              placeholder="Enter full name"
              className="px-3.5 py-2 rounded-[8px] border border-light-outline-variant text-[14px] font-normal text-light-on-surface"
            />
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="flex flex-col gap-1.5 text-[13px] font-semibold text-light-primary">
              Mobile Number • मोबाईल क्रमांक
              <input
                type="tel"
                required
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                placeholder="+91 98XXXXXXXX"
                className="px-3.5 py-2 rounded-[8px] border border-light-outline-variant text-[14px] font-mono font-normal text-light-on-surface"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-[13px] font-semibold text-light-primary">
              Ward Number • प्रभाग क्र.
              <select
                value={wardNo}
                onChange={(e) => setWardNo(e.target.value)}
                className="px-3.5 py-2 rounded-[8px] border border-light-outline-variant text-[14px] font-normal text-light-on-surface bg-light-surface"
              >
                {(state.wards.length > 0
                  ? state.wards.map((w) => ({ value: w.wardNo, label: `${w.wardNo} (${w.wardNoMr})` }))
                  : [{ value: 'Ward 01', label: 'Ward 01' }]
                ).map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="flex flex-col gap-1.5 text-[13px] font-semibold text-light-primary">
            Supporting Document Reference / Notes
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Hospital slip / Ration card / supporting details"
              className="px-3.5 py-2 rounded-[8px] border border-light-outline-variant text-[14px] font-normal text-light-on-surface"
            />
          </label>
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setApplyService(null)}
              className="px-4 py-2 rounded-[8px] border border-light-outline-variant text-[13px] font-semibold text-light-on-surface cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submittingApp}
              className="px-4 py-2 rounded-[8px] bg-light-primary text-light-on-primary text-[13px] font-semibold hover:opacity-90 disabled:opacity-60 cursor-pointer"
            >
              {submittingApp ? 'Submitting...' : 'Submit Application'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Track Application / Grievance Modal */}
      <Modal
        isOpen={trackOpen}
        onClose={() => setTrackOpen(false)}
        title="Track Request Status • अर्जाची स्थिती"
        subtitle="Enter your Certificate ID (KGP-...) or Grievance ID (GRV-...) received upon submission."
      >
        <div className="flex flex-col gap-4">
          <form onSubmit={handleTrackSearch} className="flex gap-2">
            <div className="relative flex-1">
              <Search
                className="w-4 h-4 text-light-outline absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="text"
                value={trackQuery}
                onChange={(e) => setTrackQuery(e.target.value)}
                placeholder="Enter tracking ID (e.g. KGP-2026-...)"
                className="w-full pl-9 pr-3 py-2 rounded-[8px] border border-light-outline-variant text-[14px] font-mono"
              />
            </div>
            <button
              type="submit"
              disabled={trackLoading}
              className="px-4 py-2 rounded-[8px] bg-light-primary text-light-on-primary text-[13px] font-semibold cursor-pointer whitespace-nowrap"
            >
              {trackLoading ? 'Checking...' : 'Check Status'}
            </button>
          </form>

          {trackError && (
            <div className="p-4 rounded-[8px] bg-light-error-container text-on-error-container text-[13px]">
              {trackError}
            </div>
          )}

          {trackedResult && (
            <div className="p-4 rounded-[8px] bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[14px] font-semibold text-light-primary">
                  {trackedResult.record.id}
                </span>
                <span className="text-[12px] font-semibold text-success">
                  {trackedResult.record.status}
                </span>
              </div>
              <p className="text-[15px] font-semibold text-light-on-surface">
                {trackedResult.kind === 'application'
                  ? trackedResult.record.serviceName
                  : `${trackedResult.record.category} Grievance`}
              </p>
              <p className="text-[13px] text-light-on-surface-variant">
                {trackedResult.kind === 'application'
                  ? `Applicant: ${trackedResult.record.applicantName}`
                  : `Citizen: ${trackedResult.record.citizenName}`}{' '}
                · {trackedResult.record.wardNo} · Submitted {trackedResult.record.submittedDate}
              </p>
              <p className="text-[12px] text-light-outline">
                {trackedResult.kind === 'application'
                  ? trackedResult.record.notes
                  : trackedResult.record.adminRemark || trackedResult.record.description}
              </p>
            </div>
          )}

          <p className="border-t border-light-outline-variant pt-3 text-[12px] text-light-on-surface-variant">
            Your unique tracking ID is shown immediately after submitting a certificate request or grievance.
          </p>
        </div>
      </Modal>
    </div>
  );
}
