import { LanguageMode, PageRoute, SiteContent } from '../data/types';

interface PortalFooterProps {
  content: SiteContent;
  lang: LanguageMode;
  onNavigate: (page: PageRoute) => void;
}

export function PortalFooter({ content, lang, onNavigate }: PortalFooterProps) {
  const isMr = lang === 'mr';

  const pages: { label: string; page: PageRoute }[] = [
    { label: isMr ? 'गाव व प्रभाग' : 'Village & Wards', page: 'profile' },
    { label: isMr ? 'नागरी सेवा' : 'Citizen Services', page: 'services' },
    { label: isMr ? 'विकास कामे' : 'Development Works', page: 'finances' },
    { label: isMr ? 'छायाचित्रे' : 'Photo Gallery', page: 'gallery' },
    { label: isMr ? 'सूचना' : 'Notices', page: 'notices' },
    { label: isMr ? 'तक्रार व संपर्क' : 'Grievances & Contact', page: 'contact' },
    { label: isMr ? 'प्रशासन' : 'Admin', page: 'admin' },
  ];

  return (
    <footer
      id="contact-footer"
      className="bg-light-primary text-light-on-primary border-t-2 border-accent"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 grid grid-cols-1 md:grid-cols-12 gap-6">
        <div className="md:col-span-5 flex flex-col gap-2">
          <p className="font-headline text-[15px] font-semibold text-accent">
            {isMr ? 'ग्रामपंचायत कटाई' : 'Katai Gram Panchayat'}
          </p>
          <p className="text-[12px] text-light-primary-container tabular-nums">
            {isMr ? content.locationMr : content.locationEn} ·{' '}
            {isMr ? 'पिन' : 'PIN'} {content.pinCode} · LGD {content.gpCode}
          </p>
          <p className="text-[12px] text-light-primary-container/90 tabular-nums">
            {isMr ? 'ईमेल' : 'Email'}: {content.email} · {isMr ? 'दूरध्वनी' : 'Phone'}:{' '}
            {content.phone}
          </p>
        </div>

        <div className="md:col-span-3 flex flex-col gap-1.5">
          <p className="text-[12px] font-semibold text-accent tracking-wide">
            {isMr ? 'विभाग' : 'Pages'}
          </p>
          <div className="grid grid-cols-2 gap-x-4 gap-y-1">
            {pages.map((item) => (
              <button
                key={item.page}
                type="button"
                onClick={() => onNavigate(item.page)}
                className="text-left text-[12px] text-light-primary-container/90 hover:text-accent transition-colors duration-150 cursor-pointer w-fit"
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="md:col-span-4 flex flex-col gap-1.5">
          <p className="text-[12px] font-semibold text-accent tracking-wide">
            {isMr ? 'अधिकृत नोंदी' : 'Official Records'}
          </p>
          <p className="text-[12px] text-light-primary-container leading-relaxed">
            {isMr
              ? 'जनगणना २०११ ची आकडेवारी व LGD/UDISE सांकेतांक अधिकृत नोंदींवर आधारित आहेत. कर्मचारी, निधी आणि सूचना अधिकृत ग्रामपंचायत प्रशासकांकडून अद्ययावत केल्या जातात.'
              : 'Census 2011 demographics and LGD/UDISE codes are verified public records. Staff rosters, works, and notices are updated by authorized Katai GP administrators.'}
          </p>
        </div>
      </div>

      <div className="border-t border-light-secondary">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-light-primary-container">
          <span>
            {isMr
              ? '© २०२६ ग्रामपंचायत कटाई, तालुका भिवंडी, जिल्हा ठाणे.'
              : '© 2026 Katai Gram Panchayat, Taluka Bhiwandi, District Thane.'}
          </span>
          <span>{isMr ? 'अधिकृत डिजिटल पोर्टल' : 'Official Digital Portal'}</span>
        </div>
      </div>
    </footer>
  );
}
