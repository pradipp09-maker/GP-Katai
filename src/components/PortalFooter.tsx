import { PageRoute, SiteContent } from '../data/types';

interface PortalFooterProps {
  content: SiteContent;
  onNavigate: (page: PageRoute) => void;
}

export function PortalFooter({ content, onNavigate }: PortalFooterProps) {
  return (
    <footer
      id="contact-footer"
      className="bg-light-primary text-light-on-primary border-t-2 border-accent"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 grid grid-cols-1 md:grid-cols-12 gap-6">
        <div className="md:col-span-5 flex flex-col gap-2">
          <p className="font-headline text-[15px] font-semibold text-accent">
            ग्रामपंचायत कटाई · Katai Gram Panchayat
          </p>
          <p className="text-[12px] text-light-primary-container">
            {content.locationEn} · PIN {content.pinCode} · GP LGD {content.gpCode}
          </p>
          <p className="text-[12px] text-light-primary-container/90 tabular-nums">
            Email: {content.email} · Phone: {content.phone}
          </p>
        </div>

        <div className="md:col-span-3 flex flex-col gap-1.5">
          <p className="text-[12px] font-semibold text-accent uppercase tracking-wide">Pages</p>
          <div className="grid grid-cols-2 gap-x-4 gap-y-1">
            {(
              [
                { label: 'Village & Wards', page: 'profile' },
                { label: 'Citizen Services', page: 'services' },
                { label: 'Development Works', page: 'finances' },
                { label: 'Photo Gallery', page: 'gallery' },
                { label: 'Notices', page: 'notices' },
                { label: 'Grievances & Contact', page: 'contact' },
                { label: 'Admin', page: 'admin' },
              ] as { label: string; page: PageRoute }[]
            ).map((item) => (
              <button
                key={item.page}
                type="button"
                onClick={() => onNavigate(item.page)}
                className="text-left text-[12px] text-light-primary-container hover:underline cursor-pointer w-fit"
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="md:col-span-4 flex flex-col gap-1.5">
          <p className="text-[12px] font-semibold text-accent uppercase tracking-wide">
            Official Records
          </p>
          <p className="text-[12px] text-light-primary-container leading-relaxed">
            Census 2011 demographics and LGD/UDISE codes are verified public records. Staff rosters,
            finances, and notices are updated by authorized Katai GP administrators.
          </p>
        </div>
      </div>

      <div className="border-t border-light-secondary">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-light-primary-container">
          <span>© 2026 Katai Gram Panchayat, Taluka Bhiwandi, District Thane.</span>
          <span>Bilingual Portal (मराठी + English)</span>
        </div>
      </div>
    </footer>
  );
}
