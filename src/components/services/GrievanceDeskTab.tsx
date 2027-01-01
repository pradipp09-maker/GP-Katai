import { ExternalLink, MessageSquareWarning, Phone } from 'lucide-react';
import { LanguageMode, WardRecord } from '../../data/types';

interface GrievanceDeskTabProps {
  wards: WardRecord[];
  lang: LanguageMode;
  onNotify: (msg: string) => void;
}

export function GrievanceDeskTab({ lang }: GrievanceDeskTabProps) {
  const isMr = lang === 'mr';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <section className="lg:col-span-7 bg-light-surface border border-light-outline-variant rounded-[12px] p-6 flex flex-col gap-4">
        <div className="flex items-start gap-3 border-b border-light-outline-variant pb-3">
          <MessageSquareWarning
            className="w-6 h-6 text-light-primary shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div>
            <h2 className="font-headline text-[20px] font-semibold text-light-primary">
              {isMr ? 'अधिकृत तक्रार निवारण' : 'Official Grievance Redressal'}
            </h2>
            <p className="text-[13px] text-light-on-surface-variant">
              {isMr
                ? 'पाणीपुरवठा, रस्ते, पथदिवे, स्वच्छता किंवा सार्वजनिक सेवांबाबतच्या तक्रारी महाराष्ट्र शासनाच्या अधिकृत पोर्टलवर नोंदवा व ट्रॅक करा.'
                : 'Submit and track grievances regarding water supply, roads, streetlights, sanitation, or public services on the official Government of Maharashtra portal.'}
            </p>
          </div>
        </div>

        <p className="text-[13px] text-light-on-surface leading-relaxed">
          {isMr ? (
            <>
              तक्रारीची अधिकृत नोंद व वेळेत निराकरण होण्यासाठी सर्व नागरी तक्रारी थेट{' '}
              <strong>आपले सरकार तक्रार निवारण पोर्टल</strong> वर नोंदवण्यात येतात.
            </>
          ) : (
            <>
              To ensure official tracking and timely resolution across departments, citizen
              complaints are filed and tracked directly through the{' '}
              <strong>Aaple Sarkar Grievance Redressal Portal</strong>.
            </>
          )}
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <a
            href="https://grievances.maharashtra.gov.in"
            target="_blank"
            rel="noopener noreferrer"
            className="btn-tactile inline-flex items-center gap-1.5 px-5 py-2.5 rounded-[8px] bg-light-primary text-light-on-primary text-[13px] font-semibold hover:opacity-90 whitespace-nowrap"
          >
            <span>
              {isMr ? 'आपले सरकार तक्रार पोर्टल उघडा' : 'Open Aaple Sarkar Grievance Portal'}
            </span>
            <ExternalLink className="w-4 h-4" aria-hidden="true" />
          </a>
        </div>
      </section>

      <section className="lg:col-span-5 bg-light-surface border border-light-outline-variant rounded-[12px] p-6 flex flex-col gap-3">
        <h3 className="font-headline text-[18px] font-semibold text-light-primary">
          {isMr ? 'हेल्पलाइन व स्थिती तपासणी' : 'Helpline & Tracking'}
        </h3>
        <p className="text-[13px] text-light-on-surface-variant leading-relaxed">
          {isMr
            ? 'तुमच्या तक्रारीची सद्यस्थिती व विभागाचे उत्तर पाहण्यासाठी अधिकृत पोर्टलवर ट्रॅकिंग आयडी वापरा.'
            : 'Use your Aaple Sarkar Grievance tracking ID on the official portal to check real-time progress and department responses.'}
        </p>
        <div className="p-3.5 rounded-[8px] bg-light-surface-container-low border border-light-outline-variant flex items-center gap-2.5">
          <Phone className="w-4 h-4 text-light-secondary shrink-0" aria-hidden="true" />
          <div className="text-[13px]">
            <p className="font-semibold text-light-on-surface">
              {isMr ? 'टोल-फ्री मदत क्रमांक' : 'Toll-Free Support Helpline'}
            </p>
            <p className="font-mono text-light-secondary tabular-nums">1800 120 8040</p>
          </div>
        </div>
        <p className="text-[12px] text-light-outline font-mono break-all">
          https://grievances.maharashtra.gov.in
        </p>
      </section>
    </div>
  );
}
