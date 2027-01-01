/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { AdminLoginGate } from './components/cms/AdminLoginGate';
import { PortalFooter } from './components/PortalFooter';
import { PortalHeader } from './components/PortalHeader';
import { Toast } from './components/Toast';
import { DEFAULT_PORTAL_STATE } from './data/defaultState';
import {
  AdminUser,
  ApplicationStatus,
  ContactTab,
  DevelopmentWork,
  EmployeeRecord,
  GalleryItem,
  GrievanceStatus,
  LanguageMode,
  MemberRecord,
  NoticeRecord,
  PageRoute,
  PortalState,
  ServicesTab,
  SiteContent,
  VillageStats,
  WardRecord,
} from './data/types';
import { AdminCmsPage } from './pages/AdminCmsPage';
import { CitizenServicesPage } from './pages/CitizenServicesPage';
import { ContactSupportPage } from './pages/ContactSupportPage';
import { FinancesWorksPage } from './pages/FinancesWorksPage';
import { GalleryPage } from './pages/GalleryPage';
import { HomePage } from './pages/HomePage';
import { NoticesPage } from './pages/NoticesPage';
import { ProfileWardsPage } from './pages/ProfileWardsPage';
import {
  adminCreateRecord,
  adminDeleteRecord,
  adminPatchRecord,
  adminSaveSite,
  BackendMode,
  fetchAdminOverview,
  fetchAuthStatus,
  fetchPublicPortal,
  logoutAdmin,
} from './utils/api';

function parseHashRoute(): { page: PageRoute; contactTab?: ContactTab } {
  const hash = window.location.hash.replace(/^#/, '');
  if (hash === 'grievances') return { page: 'contact', contactTab: 'grievances' };
  if (hash === 'feedback') return { page: 'contact', contactTab: 'feedback' };
  if (hash === 'contact') return { page: 'contact', contactTab: 'contact' };
  if (
    hash === 'profile' ||
    hash === 'services' ||
    hash === 'finances' ||
    hash === 'gallery' ||
    hash === 'notices' ||
    hash === 'admin'
  ) {
    return { page: hash };
  }
  return { page: 'home' };
}

export default function App() {
  const [state, setState] = useState<PortalState>(DEFAULT_PORTAL_STATE);
  const [backendMode, setBackendMode] = useState<BackendMode>('preview');
  const [previewClaimed, setPreviewClaimed] = useState(false);
  const [apiReachable, setApiReachable] = useState<boolean>(true);

  // Admin auth token stays strictly in React memory (never localStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null);

  const [currentPage, setCurrentPage] = useState<PageRoute>(() => parseHashRoute().page);
  const [lang, setLang] = useState<LanguageMode>('en');
  const [servicesTab, setServicesTab] = useState<ServicesTab>('certificates');
  const [contactTab, setContactTab] = useState<ContactTab>(
    () => parseHashRoute().contactTab || 'grievances'
  );
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'info' } | null>(null);

  const notify = useCallback((message: string, type: 'success' | 'info' = 'success') => {
    setToast({ message, type });
  }, []);

  const refreshPublicPortal = useCallback(async () => {
    try {
      const res = await fetchPublicPortal();
      setBackendMode(res.mode);
      setState(res.data);
    } catch {
      // Keep default seeded view if server is still warming up
    }
  }, []);

  const refreshAdminOverview = useCallback(
    async (token: string) => {
      try {
        const res = await fetchAdminOverview(token);
        setBackendMode(res.mode);
        setAdminUser(res.user);
        setState(res.data);
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Unable to load admin records.', 'info');
        setAdminToken(null);
        setAdminUser(null);
      }
    },
    [notify]
  );

  const refreshAuthStatus = useCallback(async () => {
    try {
      const status = await fetchAuthStatus();
      setBackendMode(status.mode);
      setPreviewClaimed(status.previewClaimed);
      setApiReachable(true);
    } catch {
      setApiReachable(false);
    }
  }, []);

  useEffect(() => {
    void refreshPublicPortal();
    void refreshAuthStatus();
  }, [refreshPublicPortal, refreshAuthStatus]);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    const onHashChange = () => {
      const parsed = parseHashRoute();
      setCurrentPage(parsed.page);
      if (parsed.contactTab) setContactTab(parsed.contactTab);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const handleNavigate = useCallback(
    (page: PageRoute, sectionId?: string) => {
      setCurrentPage(page);
      if (page === 'contact') {
        setContactTab('contact');
      }
      if (window.location.hash !== `#${page}`) {
        window.history.pushState(null, '', `#${page}`);
      }
      if (page === 'admin') {
        void refreshAuthStatus();
        if (adminToken) void refreshAdminOverview(adminToken);
      } else {
        void refreshPublicPortal();
      }
      if (sectionId) {
        window.setTimeout(() => {
          const el = document.getElementById(sectionId);
          if (el) el.scrollIntoView({ behavior: 'smooth' });
        }, 60);
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    [adminToken, refreshAdminOverview, refreshAuthStatus, refreshPublicPortal]
  );

  const handleOpenServicesTab = useCallback(
    (tab: ServicesTab) => {
      setServicesTab(tab);
      handleNavigate('services');
    },
    [handleNavigate]
  );

  const handleOpenContactTab = useCallback(
    (tab: ContactTab) => {
      setContactTab(tab);
      setCurrentPage('contact');
      if (window.location.hash !== `#${tab}`) {
        window.history.pushState(null, '', `#${tab}`);
      }
      void refreshPublicPortal();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [refreshPublicPortal]
  );

  const handleAuthenticated = async (
    token: string,
    user: AdminUser,
    mode: BackendMode
  ) => {
    setAdminToken(token);
    setAdminUser(user);
    setBackendMode(mode);
    setPreviewClaimed(true);
    await refreshAdminOverview(token);
    notify(`Signed in as ${user.displayName}.`);
  };

  const handleSignOut = async () => {
    if (adminToken) {
      await logoutAdmin(adminToken);
    }
    setAdminToken(null);
    setAdminUser(null);
    await refreshPublicPortal();
    handleNavigate('home');
    notify('Signed out of Admin.', 'info');
  };

  const runAdminMutation = async (fn: (token: string) => Promise<void>, successMessage?: string) => {
    if (!adminToken) return;
    try {
      await fn(adminToken);
      await refreshAdminOverview(adminToken);
      if (successMessage) notify(successMessage);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Operation failed.', 'info');
    }
  };

  const handleUpdateContent = (content: SiteContent) => {
    void runAdminMutation(
      async (token) => {
        await adminSaveSite(token, {
          content,
          hasUnpublishedDraft: false,
          actionLabel: 'Updated Info',
          detail: 'Saved village info and contact details.',
        });
      },
      'Village info saved.'
    );
  };

  const handleUpdateStats = (stats: VillageStats) => {
    void runAdminMutation(
      async (token) => {
        await adminSaveSite(token, {
          stats,
          hasUnpublishedDraft: false,
          actionLabel: 'Updated Stats',
          detail: 'Updated village population figures.',
        });
      },
      'Village figures saved.'
    );
  };

  const handleAddWard = (ward: WardRecord) => {
    void runAdminMutation(
      async (token) => {
        await adminCreateRecord(token, 'wards', { ...ward });
      },
      `${ward.wardNo} added to Ward Directory.`
    );
  };

  const handleUpdateWard = (ward: WardRecord) => {
    void runAdminMutation(
      async (token) => {
        await adminPatchRecord(token, 'wards', ward.id, { ...ward });
      },
      `${ward.wardNo} updated.`
    );
  };

  const handleDeleteWard = (id: string) => {
    void runAdminMutation(
      async (token) => {
        await adminDeleteRecord(token, 'wards', id);
      },
      'Ward removed from directory.'
    );
  };

  const handleAddMember = (member: MemberRecord) => {
    void runAdminMutation(
      async (token) => {
        await adminCreateRecord(token, 'members', { ...member });
      },
      `${member.name} added to Elected Members.`
    );
  };

  const handleUpdateMember = (member: MemberRecord) => {
    void runAdminMutation(
      async (token) => {
        await adminPatchRecord(token, 'members', member.id, { ...member });
      },
      `${member.name} updated.`
    );
  };

  const handleDeleteMember = (id: string) => {
    void runAdminMutation(
      async (token) => {
        await adminDeleteRecord(token, 'members', id);
      },
      'Member record removed.'
    );
  };

  const handleAddEmployee = (employee: EmployeeRecord) => {
    void runAdminMutation(
      async (token) => {
        await adminCreateRecord(token, 'employees', { ...employee });
      },
      `${employee.name} added to Staff.`
    );
  };

  const handleUpdateEmployee = (employee: EmployeeRecord) => {
    void runAdminMutation(
      async (token) => {
        await adminPatchRecord(token, 'employees', employee.id, { ...employee });
      },
      `${employee.name} updated.`
    );
  };

  const handleDeleteEmployee = (id: string) => {
    void runAdminMutation(
      async (token) => {
        await adminDeleteRecord(token, 'employees', id);
      },
      'Staff record removed.'
    );
  };

  const handleUpdateWork = (work: DevelopmentWork) => {
    void runAdminMutation(
      async (token) => {
        await adminPatchRecord(token, 'works', work.id, {
          status: work.status,
          detailLine: work.detailLine,
          imageUrl: work.imageUrl,
        });
      },
      'Work updated.'
    );
  };

  const handleAddNotice = (notice: NoticeRecord) => {
    void runAdminMutation(
      async (token) => {
        await adminCreateRecord(token, 'notices', { ...notice });
      },
      'Notice published to public homepage.'
    );
  };

  const handleUpdateNotice = (notice: NoticeRecord) => {
    void runAdminMutation(
      async (token) => {
        await adminPatchRecord(token, 'notices', notice.id, { ...notice });
      },
      'Notice updated.'
    );
  };

  const handleDeleteNotice = (id: string) => {
    void runAdminMutation(
      async (token) => {
        await adminDeleteRecord(token, 'notices', id);
      },
      'Notice removed.'
    );
  };

  const handleUpdateApplicationStatus = (id: string, status: ApplicationStatus) => {
    void runAdminMutation(
      async (token) => {
        await adminPatchRecord(token, 'applications', id, { status });
      },
      `Application ${id} updated to ${status}.`
    );
  };

  const handleUpdateGrievance = (id: string, status: GrievanceStatus, adminRemark: string) => {
    void runAdminMutation(
      async (token) => {
        await adminPatchRecord(token, 'grievances', id, { status, adminRemark });
      },
      `Grievance ${id} updated.`
    );
  };

  const handleAddGalleryItem = (item: Omit<GalleryItem, 'id'>) => {
    void runAdminMutation(
      async (token) => {
        await adminCreateRecord(token, 'gallery', { ...item });
      },
      'Photo added to gallery.'
    );
  };

  const handleUpdateGalleryItem = (item: GalleryItem) => {
    void runAdminMutation(
      async (token) => {
        await adminPatchRecord(token, 'gallery', item.id, { ...item });
      },
      'Photo updated.'
    );
  };

  const handleDeleteGalleryItem = (id: string) => {
    void runAdminMutation(
      async (token) => {
        await adminDeleteRecord(token, 'gallery', id);
      },
      'Photo removed from gallery.'
    );
  };

  return (
    <div className="min-h-screen flex flex-col">
      {currentPage === 'admin' ? (
        !adminToken || !adminUser ? (
          <AdminLoginGate
            authMode={backendMode}
            previewClaimed={previewClaimed}
            apiReachable={apiReachable}
            onAuthenticated={handleAuthenticated}
            onBackToPortal={() => handleNavigate('home')}
          />
        ) : (
          <AdminCmsPage
            state={state}
            adminUser={adminUser}
            adminToken={adminToken}
            backendMode={backendMode}
            onExitToPortal={() => handleNavigate('home')}
            onSignOut={handleSignOut}
            onNotify={notify}
            onUpdateContent={handleUpdateContent}
            onUpdateStats={handleUpdateStats}
            onAddWard={handleAddWard}
            onUpdateWard={handleUpdateWard}
            onDeleteWard={handleDeleteWard}
            onAddMember={handleAddMember}
            onUpdateMember={handleUpdateMember}
            onDeleteMember={handleDeleteMember}
            onAddEmployee={handleAddEmployee}
            onUpdateEmployee={handleUpdateEmployee}
            onDeleteEmployee={handleDeleteEmployee}
            onUpdateWork={handleUpdateWork}
            onAddNotice={handleAddNotice}
            onUpdateNotice={handleUpdateNotice}
            onDeleteNotice={handleDeleteNotice}
            onUpdateApplicationStatus={handleUpdateApplicationStatus}
            onUpdateGrievance={handleUpdateGrievance}
            onAddGalleryItem={handleAddGalleryItem}
            onUpdateGalleryItem={handleUpdateGalleryItem}
            onDeleteGalleryItem={handleDeleteGalleryItem}
            onRefreshData={() => refreshAdminOverview(adminToken)}
          />
        )
      ) : (
        <>
          <PortalHeader
            currentPage={currentPage}
            contactTab={contactTab}
            lang={lang}
            content={state.content}
            onChangeLang={setLang}
            onNavigate={handleNavigate}
            onOpenContactTab={handleOpenContactTab}
          />
          <main className="flex-1">
            <div key={currentPage} className="page-enter">
              {currentPage === 'home' && (
                <HomePage
                  state={state}
                  lang={lang}
                  onNavigate={handleNavigate}
                  onOpenServicesTab={handleOpenServicesTab}
                  onNotify={notify}
                />
              )}
              {currentPage === 'profile' && <ProfileWardsPage state={state} lang={lang} />}
              {currentPage === 'services' && (
                <CitizenServicesPage
                  state={state}
                  lang={lang}
                  activeTab={servicesTab}
                  onChangeTab={setServicesTab}
                  onNotify={notify}
                />
              )}
              {currentPage === 'finances' && <FinancesWorksPage state={state} lang={lang} />}
              {currentPage === 'gallery' && <GalleryPage gallery={state.gallery} lang={lang} />}
              {currentPage === 'notices' && (
                <NoticesPage state={state} lang={lang} onNotify={notify} />
              )}
              {currentPage === 'contact' && (
                <ContactSupportPage
                  state={state}
                  lang={lang}
                  activeTab={contactTab}
                  onChangeTab={(tab) => handleOpenContactTab(tab)}
                  onNotify={notify}
                />
              )}
            </div>
          </main>
          <PortalFooter content={state.content} lang={lang} onNavigate={handleNavigate} />
        </>
      )}

      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onDismiss={() => setToast(null)}
        />
      )}
    </div>
  );
}
