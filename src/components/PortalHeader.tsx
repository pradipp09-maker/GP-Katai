import { useState } from 'react';
import { Landmark, MapPin, Menu, ShieldCheck, X } from 'lucide-react';
import { ContactTab, LanguageMode, PageRoute, SiteContent } from '../data/types';

interface PortalHeaderProps {
  currentPage: PageRoute;
  contactTab: ContactTab;
  lang: LanguageMode;
  content: SiteContent;
  onChangeLang: (mode: LanguageMode) => void;
  onNavigate: (page: PageRoute, sectionId?: string) => void;
  onOpenContactTab: (tab: ContactTab) => void;
}

interface NavItem {
  key: string;
  label: string;
  page: PageRoute;
  contactTab?: ContactTab;
}

export function PortalHeader({
  currentPage,
  contactTab,
  lang,
  content,
  onChangeLang,
  onNavigate,
  onOpenContactTab,
}: PortalHeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: NavItem[] = [
    { key: 'home', label: lang === 'mr' ? 'मुख्यपृष्ठ' : 'Home', page: 'home' },
    { key: 'profile', label: lang === 'mr' ? 'गाव' : 'Village', page: 'profile' },
    { key: 'services', label: lang === 'mr' ? 'सेवा' : 'Services', page: 'services' },
    { key: 'finances', label: lang === 'mr' ? 'विकास कामे' : 'Works', page: 'finances' },
    { key: 'gallery', label: lang === 'mr' ? 'छायाचित्रे' : 'Gallery', page: 'gallery' },
    { key: 'notices', label: lang === 'mr' ? 'सूचना' : 'Notices', page: 'notices' },
    {
      key: 'grievances',
      label: lang === 'mr' ? 'तक्रार' : 'Grievances',
      page: 'contact',
      contactTab: 'grievances',
    },
    {
      key: 'feedback',
      label: lang === 'mr' ? 'अभिप्राय' : 'Feedback',
      page: 'contact',
      contactTab: 'feedback',
    },
    {
      key: 'contact',
      label: lang === 'mr' ? 'संपर्क' : 'Contact',
      page: 'contact',
      contactTab: 'contact',
    },
  ];

  const handleItemClick = (item: NavItem) => {
    setMobileMenuOpen(false);
    if (item.contactTab) {
      onOpenContactTab(item.contactTab);
    } else {
      onNavigate(item.page);
    }
  };

  const isItemActive = (item: NavItem) => {
    if (item.contactTab) {
      return currentPage === 'contact' && contactTab === item.contactTab;
    }
    return currentPage === item.page;
  };

  return (
    <>
      {/* Top Utility Bar */}
      <div className="bg-light-primary text-light-on-primary border-b border-light-secondary">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-1.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 min-w-0">
            <MapPin className="w-3.5 h-3.5 text-accent shrink-0" aria-hidden="true" />
            <span className="text-[11px] font-medium truncate">
              {lang === 'mr' ? content.locationMr : content.locationEn}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <div
              className="inline-flex items-center rounded-full bg-light-secondary p-0.5"
              role="group"
              aria-label="Language Switcher"
            >
              {(
                [
                  { id: 'mr', label: 'मराठी' },
                  { id: 'en', label: 'EN' },
                ] as { id: LanguageMode; label: string }[]
              ).map((option) => {
                const active = lang === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => onChangeLang(option.id)}
                    className={`px-2 py-0.5 rounded-full text-[11px] font-medium whitespace-nowrap transition-colors duration-150 cursor-pointer ${
                      active
                        ? 'bg-accent text-on-accent'
                        : 'text-light-on-secondary hover:bg-light-primary/40'
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onNavigate('admin');
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[6px] bg-accent text-on-accent text-[11px] font-semibold hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Admin</span>
            </button>
          </div>
        </div>
      </div>

      {/* Sticky Primary Header & Clean Single-Row Menubar */}
      <header className="sticky top-0 z-30 bg-light-surface border-b border-light-outline-variant shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onNavigate('home');
            }}
            className="flex items-center gap-2.5 text-left shrink-0 cursor-pointer"
          >
            <div className="w-9 h-9 rounded-[8px] bg-light-primary text-accent flex items-center justify-center border border-accent shrink-0">
              <Landmark className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" />
            </div>
            <div className="leading-tight">
              <p className="font-headline text-[14px] sm:text-[15px] font-bold text-light-primary whitespace-nowrap">
                {lang === 'en' ? 'Katai Gram Panchayat' : 'ग्रामपंचायत कटाई'}
              </p>
              <p className="text-[10px] sm:text-[11px] font-medium text-light-secondary whitespace-nowrap">
                {lang === 'en' ? 'Tal. Bhiwandi, Dist. Thane' : 'Katai GP · Bhiwandi'}
              </p>
            </div>
          </button>

          {/* Desktop Navigation — all 9 items fit neatly on one row at lg (1024px+) */}
          <nav aria-label="Primary Navigation" className="hidden lg:flex items-center gap-0.5">
            {navItems.map((item) => {
              const isActive = isItemActive(item);
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => handleItemClick(item)}
                  className={`px-2.5 py-1.5 rounded-[7px] text-[12px] font-medium whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer ${
                    isActive
                      ? 'bg-light-primary text-light-on-primary'
                      : 'text-light-on-surface hover:bg-light-surface-container'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Mobile/Tablet Menu Button */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label="Toggle Menu"
            aria-expanded={mobileMenuOpen}
            className="lg:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[7px] border border-light-outline-variant bg-light-surface-container-low text-light-primary text-[12px] font-semibold cursor-pointer shrink-0"
          >
            {mobileMenuOpen ? (
              <X className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Menu className="w-4 h-4" aria-hidden="true" />
            )}
            <span>Menu</span>
          </button>
        </div>

        {/* Collapsible Navigation Drawer for Tablet & Mobile */}
        {mobileMenuOpen && (
          <nav
            aria-label="Mobile Navigation"
            className="lg:hidden px-4 sm:px-6 pb-3 pt-2 border-t border-light-outline-variant grid grid-cols-2 sm:grid-cols-3 gap-2 bg-light-surface"
          >
            {navItems.map((item) => {
              const isActive = isItemActive(item);
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => handleItemClick(item)}
                  className={`px-3 py-2 rounded-[7px] text-left text-[12px] font-medium transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-light-primary text-light-on-primary'
                      : 'bg-light-surface-container text-light-on-surface hover:bg-light-surface-container-high'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onNavigate('admin');
              }}
              className="sm:hidden px-3 py-2 rounded-[7px] text-left text-[12px] font-semibold bg-accent text-on-accent cursor-pointer"
            >
              Admin
            </button>
          </nav>
        )}
      </header>
    </>
  );
}
