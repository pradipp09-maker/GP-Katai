import { ChangeEvent, FormEvent, useEffect, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  Briefcase,
  Database,
  Download,
  ExternalLink,
  Images,
  Inbox,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Phone,
  ShieldCheck,
  Upload,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { CommunityManagerPanel } from '../components/cms/CommunityManagerPanel';
import { NoticesApplicationsPanel } from '../components/cms/NoticesApplicationsPanel';
import { RecordsEditor } from '../components/cms/RecordsEditor';
import { SITE_CONFIG } from '../config/site.config';
import { BackendMode, exportPortalBackup, importPortalBackup } from '../utils/api';
import {
  AdminUser,
  ApplicationStatus,
  DevelopmentWork,
  EmployeeRecord,
  GalleryItem,
  GrievanceStatus,
  MemberRecord,
  NoticeRecord,
  PortalState,
  SiteContent,
  VillageStats,
  WardRecord,
} from '../data/types';

type AdminSection =
  | 'overview'
  | 'info'
  | 'wards'
  | 'members'
  | 'employees'
  | 'budget'
  | 'gallery'
  | 'inbox';

interface AdminCmsPageProps {
  state: PortalState;
  adminUser: AdminUser;
  adminToken: string;
  backendMode: BackendMode;
  onExitToPortal: () => void;
  onSignOut: () => void;
  onNotify: (msg: string, type?: 'success' | 'info') => void;
  onUpdateContent: (content: SiteContent) => void;
  onUpdateStats: (stats: VillageStats) => void;
  onAddWard: (ward: WardRecord) => void;
  onUpdateWard: (ward: WardRecord) => void;
  onDeleteWard: (id: string) => void;
  onAddMember: (member: MemberRecord) => void;
  onUpdateMember: (member: MemberRecord) => void;
  onDeleteMember: (id: string) => void;
  onAddEmployee: (employee: EmployeeRecord) => void;
  onUpdateEmployee: (employee: EmployeeRecord) => void;
  onDeleteEmployee: (id: string) => void;
  onUpdateWork: (work: DevelopmentWork) => void;
  onAddNotice: (notice: NoticeRecord) => void;
  onUpdateNotice: (notice: NoticeRecord) => void;
  onDeleteNotice: (id: string) => void;
  onUpdateApplicationStatus: (id: string, status: ApplicationStatus) => void;
  onUpdateGrievance: (id: string, status: GrievanceStatus, adminRemark: string) => void;
  onAddGalleryItem: (item: Omit<GalleryItem, 'id'>) => void;
  onUpdateGalleryItem: (item: GalleryItem) => void;
  onDeleteGalleryItem: (id: string) => void;
  onRefreshData?: () => Promise<void>;
}

const SECTION_META: Record<AdminSection, { title: string; subtitle: string }> = {
  overview: {
    title: 'Admin Overview',
    subtitle: `Quick summary and direct links to manage ${SITE_CONFIG.name.en} records.`,
  },
  info: {
    title: 'Office Info',
    subtitle: 'Update office phone, email, hours, next Gram Sabha date, and basic codes.',
  },
  wards: {
    title: 'Wards',
    subtitle: 'Add, edit, or remove village wards and ward member details.',
  },
  members: {
    title: 'Elected Members',
    subtitle: 'Manage Sarpanch, Deputy Sarpanch, and elected ward representatives.',
  },
  employees: {
    title: 'Staff / Employees',
    subtitle: 'Manage Gramsevak, clerks, operators, and Gram Panchayat staff.',
  },
  budget: {
    title: 'Stats & Works',
    subtitle: 'Update village population figures and development works.',
  },
  gallery: {
    title: 'Gallery',
    subtitle: 'Add, edit, or remove village photos displayed on the Gallery page.',
  },
  inbox: {
    title: 'Notices & Inbox',
    subtitle: 'Publish or edit public notices and respond to requests, grievances, and feedback.',
  },
};

export function AdminCmsPage({
  state,
  adminUser,
  adminToken,
  backendMode,
  onExitToPortal,
  onSignOut,
  onNotify,
  onUpdateContent,
  onUpdateStats,
  onAddWard,
  onUpdateWard,
  onDeleteWard,
  onAddMember,
  onUpdateMember,
  onDeleteMember,
  onAddEmployee,
  onUpdateEmployee,
  onDeleteEmployee,
  onUpdateWork,
  onAddNotice,
  onUpdateNotice,
  onDeleteNotice,
  onUpdateApplicationStatus,
  onUpdateGrievance,
  onAddGalleryItem,
  onUpdateGalleryItem,
  onDeleteGalleryItem,
  onRefreshData,
}: AdminCmsPageProps) {
  const [activeSection, setActiveSection] = useState<AdminSection>('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [contentDraft, setContentDraft] = useState<SiteContent>(state.content);
  const [exportingBackup, setExportingBackup] = useState(false);
  const [importingBackup, setImportingBackup] = useState(false);

  useEffect(() => {
    setContentDraft(state.content);
  }, [state.content]);

  const handleExportBackup = async () => {
    setExportingBackup(true);
    try {
      const backup = await exportPortalBackup(adminToken);
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${SITE_CONFIG.backupFilePrefix}-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      onNotify('Backup downloaded as JSON.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Backup export failed.', 'info');
    } finally {
      setExportingBackup(false);
    }
  };

  const handleImportBackupFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setImportingBackup(true);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as unknown;
      const result = await importPortalBackup(adminToken, parsed);
      const totalImported = Object.values(result.counts || {}).reduce((sum, n) => sum + n, 0);
      await onRefreshData?.();
      onNotify(`Backup imported (${totalImported} records updated).`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Backup import failed.', 'info');
    } finally {
      setImportingBackup(false);
    }
  };

  const openRequestsCount = state.applications.filter(
    (a) => a.status === 'Submitted' || a.status === 'Under Review'
  ).length;
  const openGrievancesCount = state.grievances.filter((g) => g.status !== 'Resolved').length;
  const totalInboxOpen = openRequestsCount + openGrievancesCount;

  const navGroups: {
    label: string;
    items: {
      id: AdminSection;
      label: string;
      icon: typeof LayoutDashboard;
      count?: number;
    }[];
  }[] = [
    {
      label: 'General',
      items: [
        { id: 'overview', label: 'Overview', icon: LayoutDashboard },
        { id: 'info', label: 'Office Info', icon: Phone },
      ],
    },
    {
      label: 'Village & Team',
      items: [
        { id: 'wards', label: 'Wards', icon: MapPin },
        { id: 'members', label: 'Elected Members', icon: UserCheck },
        { id: 'employees', label: 'Staff / Employees', icon: Briefcase },
        { id: 'budget', label: 'Stats & Works', icon: BarChart3 },
      ],
    },
    {
      label: 'Portal',
      items: [
        { id: 'gallery', label: 'Gallery', icon: Images },
        {
          id: 'inbox',
          label: 'Notices & Inbox',
          icon: Inbox,
          count: totalInboxOpen > 0 ? totalInboxOpen : undefined,
        },
      ],
    },
  ];

  const handleInfoSubmit = (e: FormEvent) => {
    e.preventDefault();
    onUpdateContent(contentDraft);
  };

  const quickActions: {
    id: AdminSection;
    title: string;
    description: string;
    icon: typeof Users;
  }[] = [
    {
      id: 'info',
      title: 'Office Info',
      description: 'Update office phone, email, hours, and next Gram Sabha date.',
      icon: Phone,
    },
    {
      id: 'wards',
      title: 'Wards',
      description: 'Add or edit ward numbers, localities, population, and contact details.',
      icon: MapPin,
    },
    {
      id: 'members',
      title: 'Elected Members',
      description: 'Update Sarpanch, Deputy Sarpanch, and ward member names.',
      icon: UserCheck,
    },
    {
      id: 'employees',
      title: 'Staff / Employees',
      description: 'Add or edit Gramsevak, clerks, and office staff contact details.',
      icon: Briefcase,
    },
    {
      id: 'gallery',
      title: 'Gallery',
      description: 'Add, edit, or delete village photos on the Gallery page.',
      icon: Images,
    },
    {
      id: 'inbox',
      title: 'Notices & Inbox',
      description: 'Publish notices and reply to citizen requests, grievances, or feedback.',
      icon: Inbox,
    },
  ];

  const sidebarContent = (
    <div className="flex flex-col justify-between h-full">
      <div className="p-4 flex flex-col gap-4 overflow-y-auto">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-light-secondary">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-[8px] bg-accent text-on-accent flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <p className="font-headline text-[15px] font-bold text-light-on-primary leading-tight">
                {SITE_CONFIG.admin.title}
              </p>
              <p className="text-[11px] font-medium text-accent">{SITE_CONFIG.admin.subtitleMr}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            aria-label="Close Admin Menu"
            className="lg:hidden text-light-on-primary cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <nav aria-label="Admin Navigation" className="flex flex-col gap-4">
          {navGroups.map((group) => (
            <div key={group.label} className="flex flex-col gap-1">
              <p className="px-3 text-[10px] font-semibold uppercase tracking-wider text-light-primary-container/70">
                {group.label}
              </p>
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveSection(item.id);
                      setMobileNavOpen(false);
                    }}
                    className={`w-full text-left px-3 py-2 rounded-[8px] text-[13px] font-medium flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                      active
                        ? 'bg-accent text-on-accent font-semibold'
                        : 'text-light-primary-container hover:bg-light-secondary'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.count !== undefined && (
                      <span
                        className={`text-[11px] font-mono font-semibold px-1.5 py-0.5 rounded-[5px] tabular-nums ${
                          active
                            ? 'bg-light-primary/20 text-on-accent'
                            : 'bg-light-secondary text-accent'
                        }`}
                      >
                        {item.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>
      </div>

      <div className="p-4 border-t border-light-secondary flex flex-col gap-2">
        <div className="px-3 py-2 rounded-[8px] bg-light-secondary">
          <p className="text-[12px] font-semibold text-light-on-primary truncate">
            {adminUser.displayName}
          </p>
          <p className="text-[11px] text-light-primary-container truncate">{adminUser.email}</p>
        </div>
        <button
          type="button"
          onClick={onExitToPortal}
          className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-[8px] border border-accent/80 text-accent text-[12px] font-semibold hover:bg-accent hover:text-on-accent transition-colors cursor-pointer"
        >
          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          <span>View Website</span>
        </button>
        <button
          type="button"
          onClick={onSignOut}
          className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-[8px] text-light-primary-container hover:bg-light-secondary text-[12px] font-medium transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  const meta = SECTION_META[activeSection];

  return (
    <div className="min-h-screen flex bg-light-background text-light-on-background">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-60 shrink-0 min-h-screen bg-light-primary text-light-on-primary border-r border-light-secondary sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 flex bg-light-on-background/60"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileNavOpen(false);
          }}
        >
          <aside className="w-60 max-w-[82vw] h-full bg-light-primary text-light-on-primary shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-light-surface border-b border-light-outline-variant px-4 sm:px-7 py-3.5 flex items-center justify-between gap-3 sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open Admin Menu"
              className="lg:hidden p-2 rounded-[7px] border border-light-outline-variant text-light-primary shrink-0 cursor-pointer"
            >
              <Menu className="w-4 h-4" aria-hidden="true" />
            </button>
            <div className="min-w-0">
              <h1 className="font-headline text-[17px] sm:text-[18px] font-bold text-light-primary leading-tight truncate">
                {meta.title}
              </h1>
              <p className="text-[12px] text-light-on-surface-variant truncate">{meta.subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onExitToPortal}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[7px] border border-light-outline-variant text-[12px] font-semibold text-light-primary hover:bg-light-surface-container shrink-0 cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Open Site</span>
          </button>
        </header>

        <main className="flex-1 p-4 sm:p-7 max-w-5xl w-full flex flex-col gap-5">
          {backendMode === 'preview' && (
            <div className="p-3.5 rounded-[10px] bg-accent-container border border-accent/60 text-on-accent-container text-[12px] leading-relaxed">
              Preview storage mode is active. Add <span className="font-mono font-semibold">MONGODB_URI</span>{' '}
              (for MongoDB Atlas free tier) or <span className="font-mono font-semibold">SUPABASE_URL</span> &amp;{' '}
              <span className="font-mono font-semibold">SUPABASE_ANON_KEY</span> to save records permanently.
            </div>
          )}

          {/* Overview */}
          {activeSection === 'overview' && (
            <div className="flex flex-col gap-5">
              <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                <article className="bg-light-surface border border-light-outline-variant rounded-[10px] p-3.5">
                  <p className="text-[11px] font-medium text-light-on-surface-variant">Wards</p>
                  <p className="font-headline text-[20px] font-bold text-light-primary mt-0.5 tabular-nums">
                    {state.wards.length}
                  </p>
                </article>
                <article className="bg-light-surface border border-light-outline-variant rounded-[10px] p-3.5">
                  <p className="text-[11px] font-medium text-light-on-surface-variant">Members</p>
                  <p className="font-headline text-[20px] font-bold text-light-primary mt-0.5 tabular-nums">
                    {state.members.length}
                  </p>
                </article>
                <article className="bg-light-surface border border-light-outline-variant rounded-[10px] p-3.5">
                  <p className="text-[11px] font-medium text-light-on-surface-variant">Staff</p>
                  <p className="font-headline text-[20px] font-bold text-light-primary mt-0.5 tabular-nums">
                    {state.employees.length}
                  </p>
                </article>
                <article className="bg-light-surface border border-light-outline-variant rounded-[10px] p-3.5">
                  <p className="text-[11px] font-medium text-light-on-surface-variant">Photos</p>
                  <p className="font-headline text-[20px] font-bold text-light-primary mt-0.5 tabular-nums">
                    {state.gallery.length}
                  </p>
                </article>
                <article className="bg-light-surface border border-light-outline-variant rounded-[10px] p-3.5">
                  <p className="text-[11px] font-medium text-light-on-surface-variant">Notices</p>
                  <p className="font-headline text-[20px] font-bold text-light-primary mt-0.5 tabular-nums">
                    {state.notices.length}
                  </p>
                </article>
                <article className="bg-light-surface border border-light-outline-variant rounded-[10px] p-3.5">
                  <p className="text-[11px] font-medium text-light-on-surface-variant">
                    Open Inbox
                  </p>
                  <p className="font-headline text-[20px] font-bold text-warning mt-0.5 tabular-nums">
                    {totalInboxOpen}
                  </p>
                </article>
              </section>

              <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {quickActions.map((card) => {
                  const Icon = card.icon;
                  return (
                    <button
                      key={card.id}
                      type="button"
                      onClick={() => setActiveSection(card.id)}
                      className="text-left bg-light-surface border border-light-outline-variant hover:border-light-primary rounded-[10px] p-4 flex items-start gap-3 transition-colors cursor-pointer group"
                    >
                      <div className="w-9 h-9 rounded-[8px] bg-light-surface-container text-light-primary flex items-center justify-center shrink-0">
                        <Icon className="w-4 h-4" aria-hidden="true" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <h2 className="text-[13px] font-semibold text-light-primary">
                            {card.title}
                          </h2>
                          <ArrowRight
                            className="w-3.5 h-3.5 text-light-outline group-hover:text-light-primary shrink-0 transition-colors"
                            aria-hidden="true"
                          />
                        </div>
                        <p className="text-[12px] text-light-on-surface-variant mt-1 leading-relaxed">
                          {card.description}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </section>

              <section className="bg-light-surface border border-light-outline-variant rounded-[10px] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-[8px] bg-light-surface-container text-light-primary flex items-center justify-center shrink-0">
                    <Database className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div>
                    <h2 className="text-[13px] font-semibold text-light-primary">
                      Database Backup
                      <span className="ml-2 text-[11px] font-normal text-light-on-surface-variant">
                        •{' '}
                        {backendMode === 'mongodb'
                          ? 'MongoDB Atlas'
                          : backendMode === 'supabase'
                            ? 'Supabase'
                            : 'Preview mode'}
                      </span>
                    </h2>
                    <p className="text-[12px] text-light-on-surface-variant mt-0.5 leading-relaxed">
                      Download or restore a full JSON backup of portal records and Cloudinary image links.
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={exportingBackup}
                    onClick={() => void handleExportBackup()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[7px] border border-light-primary text-light-primary text-[12px] font-semibold hover:bg-light-surface-container cursor-pointer disabled:opacity-60"
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{exportingBackup ? 'Exporting...' : 'Export Backup (JSON)'}</span>
                  </button>
                  {backendMode !== 'supabase' && (
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[7px] bg-light-primary text-light-on-primary text-[12px] font-semibold hover:opacity-90 cursor-pointer">
                      <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{importingBackup ? 'Importing...' : 'Import Backup (JSON)'}</span>
                      <input
                        type="file"
                        accept="application/json,.json"
                        disabled={importingBackup}
                        onChange={(e) => void handleImportBackupFile(e)}
                        className="sr-only"
                      />
                    </label>
                  )}
                </div>
              </section>
            </div>
          )}

          {/* Office Info */}
          {activeSection === 'info' && (
            <form
              onSubmit={handleInfoSubmit}
              className="bg-light-surface border border-light-outline-variant rounded-[10px] p-5 flex flex-col gap-4"
            >
              <div>
                <h2 className="text-[15px] font-semibold text-light-primary">
                  Office Contact Details
                </h2>
                <p className="text-[12px] text-light-on-surface-variant mt-0.5">
                  These details are displayed in the website footer and Contact page.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <label className="flex flex-col gap-1 text-[12px] font-medium text-light-on-surface">
                  Office Phone
                  <input
                    type="text"
                    value={contentDraft.phone}
                    onChange={(e) => setContentDraft((p) => ({ ...p, phone: e.target.value }))}
                    className="px-3 py-2 rounded-[7px] border border-light-outline-variant text-[13px] font-mono"
                  />
                </label>
                <label className="flex flex-col gap-1 text-[12px] font-medium text-light-on-surface">
                  Official Email
                  <input
                    type="text"
                    value={contentDraft.email}
                    onChange={(e) => setContentDraft((p) => ({ ...p, email: e.target.value }))}
                    className="px-3 py-2 rounded-[7px] border border-light-outline-variant text-[13px]"
                  />
                </label>
                <label className="flex flex-col gap-1 text-[12px] font-medium text-light-on-surface">
                  Office Hours
                  <input
                    type="text"
                    value={contentDraft.officeHours}
                    onChange={(e) =>
                      setContentDraft((p) => ({ ...p, officeHours: e.target.value }))
                    }
                    className="px-3 py-2 rounded-[7px] border border-light-outline-variant text-[13px]"
                  />
                </label>
                <label className="flex flex-col gap-1 text-[12px] font-medium text-light-on-surface">
                  Next Gram Sabha
                  <input
                    type="text"
                    value={contentDraft.nextGramSabha}
                    onChange={(e) =>
                      setContentDraft((p) => ({ ...p, nextGramSabha: e.target.value }))
                    }
                    className="px-3 py-2 rounded-[7px] border border-light-outline-variant text-[13px]"
                  />
                </label>
                <label className="flex flex-col gap-1 text-[12px] font-medium text-light-on-surface">
                  Established Year
                  <input
                    type="text"
                    value={contentDraft.estYear}
                    onChange={(e) => setContentDraft((p) => ({ ...p, estYear: e.target.value }))}
                    className="px-3 py-2 rounded-[7px] border border-light-outline-variant text-[13px]"
                  />
                </label>
                <label className="flex flex-col gap-1 text-[12px] font-medium text-light-on-surface">
                  GP LGD Code
                  <input
                    type="text"
                    value={contentDraft.gpCode}
                    onChange={(e) => setContentDraft((p) => ({ ...p, gpCode: e.target.value }))}
                    className="px-3 py-2 rounded-[7px] border border-light-outline-variant text-[13px] font-mono"
                  />
                </label>
              </div>
              <div className="flex justify-end pt-3 border-t border-light-outline-variant">
                <button
                  type="submit"
                  className="px-5 py-2 rounded-[7px] bg-light-primary text-light-on-primary text-[13px] font-semibold hover:opacity-90 cursor-pointer"
                >
                  Save Changes
                </button>
              </div>
            </form>
          )}

          {/* Separated Village & Team Sections */}
          {(activeSection === 'wards' ||
            activeSection === 'members' ||
            activeSection === 'employees' ||
            activeSection === 'budget') && (
            <RecordsEditor
              section={activeSection}
              state={state}
              adminToken={adminToken}
              onNotify={onNotify}
              onUpdateStats={onUpdateStats}
              onAddWard={onAddWard}
              onUpdateWard={onUpdateWard}
              onDeleteWard={onDeleteWard}
              onAddMember={onAddMember}
              onUpdateMember={onUpdateMember}
              onDeleteMember={onDeleteMember}
              onAddEmployee={onAddEmployee}
              onUpdateEmployee={onUpdateEmployee}
              onDeleteEmployee={onDeleteEmployee}
              onUpdateWork={onUpdateWork}
            />
          )}

          {/* Photo Gallery */}
          {activeSection === 'gallery' && (
            <CommunityManagerPanel
              state={state}
              adminToken={adminToken}
              onAddGalleryItem={onAddGalleryItem}
              onUpdateGalleryItem={onUpdateGalleryItem}
              onDeleteGalleryItem={onDeleteGalleryItem}
              onNotify={onNotify}
              onMigrated={onRefreshData}
            />
          )}

          {/* Notices, Certificate Requests & Grievances/Feedback */}
          {activeSection === 'inbox' && (
            <NoticesApplicationsPanel
              state={state}
              adminToken={adminToken}
              onAddNotice={onAddNotice}
              onUpdateNotice={onUpdateNotice}
              onDeleteNotice={onDeleteNotice}
              onUpdateApplicationStatus={onUpdateApplicationStatus}
              onUpdateGrievance={onUpdateGrievance}
              onNotify={onNotify}
            />
          )}
        </main>
      </div>
    </div>
  );
}
