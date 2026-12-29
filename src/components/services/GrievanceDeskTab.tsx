import { FormEvent, useState } from 'react';
import { MessageSquarePlus, Search } from 'lucide-react';
import { GrievanceCategory, WardRecord } from '../../data/types';
import { submitCitizenGrievance, trackRequestById } from '../../utils/api';

interface GrievanceDeskTabProps {
  wards: WardRecord[];
  onNotify: (msg: string) => void;
}

const CATEGORIES: GrievanceCategory[] = [
  'Water Supply',
  'Roads & Drainage',
  'Streetlights',
  'Sanitation',
  'Tax / Certificate',
  'General',
];

export function GrievanceDeskTab({ wards, onNotify }: GrievanceDeskTabProps) {
  const [category, setCategory] = useState<GrievanceCategory>('Water Supply');
  const [wardNo, setWardNo] = useState(wards[0]?.wardNo || 'Ward 01');
  const [citizenName, setCitizenName] = useState('');
  const [mobile, setMobile] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [lastCreatedId, setLastCreatedId] = useState('');

  const [trackId, setTrackId] = useState('');
  const [trackError, setTrackError] = useState('');
  const [trackLoading, setTrackLoading] = useState(false);
  const [tracked, setTracked] = useState<Record<string, string> | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError('');
    setSubmitting(true);
    try {
      const res = await submitCitizenGrievance({
        category,
        wardNo,
        citizenName: citizenName.trim(),
        mobile: mobile.trim(),
        description: description.trim(),
      });
      setLastCreatedId(res.grievance.id);
      setTrackId(res.grievance.id);
      setTracked(res.grievance);
      setCitizenName('');
      setMobile('');
      setDescription('');
      onNotify(`Grievance registered with ID ${res.grievance.id}.`);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to submit grievance.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleTrack = async (e: FormEvent) => {
    e.preventDefault();
    if (!trackId.trim()) return;
    setTrackError('');
    setTrackLoading(true);
    try {
      const res = await trackRequestById(trackId.trim());
      if (res.kind !== 'grievance') {
        setTracked(null);
        setTrackError('That ID belongs to a certificate application. Use Track Application at the top.');
      } else {
        setTracked(res.record);
      }
    } catch (err) {
      setTracked(null);
      setTrackError(err instanceof Error ? err.message : 'Grievance not found.');
    } finally {
      setTrackLoading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Submit Grievance Form */}
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-7 bg-light-surface border border-light-outline-variant rounded-[12px] p-6 flex flex-col gap-4"
      >
        <div className="flex items-start gap-3 border-b border-light-outline-variant pb-3">
          <MessageSquarePlus className="w-6 h-6 text-light-primary shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <h2 className="font-headline text-[20px] font-semibold text-light-primary">
              Citizen Grievance &amp; Feedback Desk • तक्रार व अभिप्राय
            </h2>
            <p className="text-[13px] text-light-on-surface-variant">
              Report water, road, streetlight, or sanitation issues directly to the Gram Panchayat office.
            </p>
          </div>
        </div>

        {submitError && (
          <div className="p-3 rounded-[8px] bg-light-error-container text-on-error-container text-[13px]">
            {submitError}
          </div>
        )}

        {lastCreatedId && (
          <div className="p-3 rounded-[8px] bg-success-container text-on-success-container text-[13px]">
            Registered successfully. Tracking ID:{' '}
            <strong className="font-mono">{lastCreatedId}</strong>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1 text-[12px] font-semibold text-light-primary">
            Issue Category • विषय
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as GrievanceCategory)}
              className="px-3 py-2 rounded-[8px] border border-light-outline-variant bg-light-surface text-[14px] font-normal"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-[12px] font-semibold text-light-primary">
            Ward • प्रभाग क्र.
            <select
              value={wardNo}
              onChange={(e) => setWardNo(e.target.value)}
              className="px-3 py-2 rounded-[8px] border border-light-outline-variant bg-light-surface text-[14px] font-normal"
            >
              {wards.map((w) => (
                <option key={w.id} value={w.wardNo}>
                  {w.wardNo} ({w.wardNoMr})
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1 text-[12px] font-semibold text-light-primary">
            Your Name • नाव
            <input
              type="text"
              required
              value={citizenName}
              onChange={(e) => setCitizenName(e.target.value)}
              placeholder="Full Name"
              className="px-3.5 py-2 rounded-[8px] border border-light-outline-variant text-[14px] font-normal"
            />
          </label>
          <label className="flex flex-col gap-1 text-[12px] font-semibold text-light-primary">
            Mobile Number • मोबाईल
            <input
              type="tel"
              required
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              placeholder="+91 98XXXXXXXX"
              className="px-3.5 py-2 rounded-[8px] border border-light-outline-variant text-[14px] font-mono font-normal"
            />
          </label>
        </div>

        <label className="flex flex-col gap-1 text-[12px] font-semibold text-light-primary">
          Complaint or Feedback Details • सविस्तर वर्णन
          <textarea
            rows={4}
            required
            minLength={10}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe the location (lane/landmark) and issue clearly..."
            className="px-3.5 py-2 rounded-[8px] border border-light-outline-variant text-[14px] font-normal"
          />
        </label>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="px-5 py-2.5 rounded-[8px] bg-light-primary text-light-on-primary text-[13px] font-semibold hover:opacity-90 disabled:opacity-60 cursor-pointer"
          >
            {submitting ? 'Submitting...' : 'Submit Grievance'}
          </button>
        </div>
      </form>

      {/* Track Grievance Status */}
      <section className="lg:col-span-5 bg-light-surface border border-light-outline-variant rounded-[12px] p-6 flex flex-col gap-4">
        <h3 className="font-headline text-[18px] font-semibold text-light-primary">
          Track Grievance Status • तक्रार स्थिती
        </h3>
        <p className="text-[13px] text-light-on-surface-variant">
          Enter the tracking ID received upon submission (e.g. <span className="font-mono">GRV-2026-XXXX</span>) to view progress and official remarks.
        </p>

        <form onSubmit={handleTrack} className="flex gap-2">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-light-outline absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="text"
              value={trackId}
              onChange={(e) => setTrackId(e.target.value)}
              placeholder="GRV-2026-XXXX"
              className="w-full pl-9 pr-3 py-2 rounded-[8px] border border-light-outline-variant text-[13px] font-mono"
            />
          </div>
          <button
            type="submit"
            disabled={trackLoading}
            className="px-4 py-2 rounded-[8px] bg-light-secondary text-light-on-secondary text-[12px] font-semibold cursor-pointer whitespace-nowrap"
          >
            {trackLoading ? 'Checking...' : 'Check'}
          </button>
        </form>

        {trackError && (
          <div className="p-3 rounded-[8px] bg-light-error-container text-on-error-container text-[13px]">
            {trackError}
          </div>
        )}

        {tracked && (
          <div className="p-4 rounded-[8px] bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[13px] font-semibold text-light-primary">
                {tracked.id}
              </span>
              <span
                className={`text-[12px] font-semibold ${
                  tracked.status === 'Resolved'
                    ? 'text-success'
                    : tracked.status === 'In Progress'
                    ? 'text-warning'
                    : 'text-light-secondary'
                }`}
              >
                {tracked.status}
              </span>
            </div>
            <p className="text-[13px] font-semibold text-light-on-surface">
              {tracked.category} · {tracked.wardNo}
            </p>
            <p className="text-[13px] text-light-on-surface-variant">{tracked.description}</p>
            <div className="pt-2 border-t border-light-outline-variant text-[12px]">
              <span className="font-semibold text-light-primary">Official Remark: </span>
              <span className="text-light-on-surface-variant">
                {tracked.adminRemark || 'Awaiting review by Gram Panchayat staff.'}
              </span>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
