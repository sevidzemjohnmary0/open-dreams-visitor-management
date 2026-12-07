import { useCallback, useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { CheckCircle2 } from 'lucide-react';
import {
  INITIAL_ACTIVITY,
  INITIAL_REPORT_HISTORY,
  INITIAL_SETTINGS,
  INITIAL_STAFF_USERS,
  INITIAL_VISITORS,
} from './data/mockData';
import {
  ActivityEvent,
  OrganizationSettings,
  ReportHistoryItem,
  StaffMember,
  VisitPurpose,
  VisitorRecord,
} from './types/visitor';
import { computeEffectiveVisitorStatus } from './utils/formatters';
import { supabase } from './supabaseClient.js';
import {
  clearVisitorLogsFromDb,
  createAdminVisitorSignIn,
  createReportHistoryToDb,
  createStaffMemberToDb,
  deleteStaffMemberFromDb,
  ensureAdminBootstrap,
  loadAdminDashboardData,
  loadAdminLoginProfiles,
  loadPublicSettings,
  publicFindActiveVisitsByPhone,
  publicVisitorSignIn,
  publicVisitorSignOut,
  saveOrganizationSettingsToDb,
  updateVisitorSignOut,
} from './services/supabaseDb';
import { AdminLayout, AdminPage } from './components/admin/AdminLayout';
import { DashboardPage } from './components/admin/DashboardPage';
import { VisitorsPage } from './components/admin/VisitorsPage';
import { CurrentlyInsidePage } from './components/admin/CurrentlyInsidePage';
import { ReportsPage } from './components/admin/ReportsPage';
import { SettingsPage } from './components/admin/SettingsPage';
import { VisitorDetailDrawer } from './components/admin/VisitorDetailDrawer';
import { AdminAuthScreen } from './components/admin/AdminAuthScreen';
import { AdminCheckInModal, SignInResult } from './components/admin/AdminCheckInModal';
import { ActiveVisitMatch, VisitorPortal } from './components/visitor/VisitorPortal';

type PortalMode = 'admin' | 'visitor';

const ADMIN_INACTIVITY_MS = 15 * 60 * 1000;

export default function App() {
  const [portalMode, setPortalMode] = useState<PortalMode>(() => {
    if (typeof window !== 'undefined' && window.location.hash === '#admin') {
      return 'admin';
    }
    return 'visitor';
  });
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authenticatedStaff, setAuthenticatedStaff] = useState<StaffMember | null>(null);
  const [activeAdminPage, setActiveAdminPage] = useState<AdminPage>('dashboard');

  const [visitors, setVisitors] = useState<VisitorRecord[]>(INITIAL_VISITORS);
  const [activity, setActivity] = useState<ActivityEvent[]>(INITIAL_ACTIVITY);
  const [unreadNotifications, setUnreadNotifications] = useState<number>(0);
  const [reportHistory, setReportHistory] = useState<ReportHistoryItem[]>(INITIAL_REPORT_HISTORY);
  const [staffUsers, setStaffUsers] = useState<StaffMember[]>(INITIAL_STAFF_USERS);
  const [settings, setSettings] = useState<OrganizationSettings>(INITIAL_SETTINGS);

  const [nowTick, setNowTick] = useState<Date>(() => new Date());
  const [selectedVisitor, setSelectedVisitor] = useState<VisitorRecord | null>(null);
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((current) => (current === msg ? null : current));
    }, 3200);
  }, []);

  const refreshAdminData = useCallback(async () => {
    try {
      const data = await loadAdminDashboardData();
      setVisitors(data.visitors);
      setActivity(data.activity);
      setReportHistory(data.reportHistory);
      setSettings(data.settings);
      setStaffUsers(data.staffUsers);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to refresh records from Supabase.');
    }
  }, [showToast]);

  // Initial load: public settings, login profiles, and existing Supabase Auth session
  useEffect(() => {
    let active = true;

    void (async () => {
      try {
        const [pubSettings, loginProfiles, sessionRes] = await Promise.all([
          loadPublicSettings(),
          loadAdminLoginProfiles(),
          supabase.auth.getSession(),
        ]);

        if (!active) return;
        setSettings(pubSettings);
        setStaffUsers(loginProfiles);

        const sessionUser = sessionRes.data.session?.user ?? null;
        if (sessionUser) {
          const staffProfile = await ensureAdminBootstrap(sessionUser);
          if (!active) return;
          setAuthUser(sessionUser);
          setAuthenticatedStaff(staffProfile);
          await refreshAdminData();
        }
      } catch {
        // Keep defaults until Supabase schema is applied
      }
    })();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session?.user) {
        setAuthUser(null);
        setAuthenticatedStaff(null);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [refreshAdminData]);

  // Load admin data & subscribe to live visitor changes while authenticated
  useEffect(() => {
    if (!authUser || !authenticatedStaff) return;

    void refreshAdminData();

    const channel = supabase
      .channel('open-dreams-vms-live')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'visitors' },
        () => {
          void refreshAdminData();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'activity_events' },
        () => {
          void refreshAdminData();
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [authUser, authenticatedStaff, refreshAdminData]);

  // Refresh clock every 30s so Pending Sign-Outs update automatically after closing cutoff
  useEffect(() => {
    const interval = window.setInterval(() => {
      setNowTick(new Date());
    }, 30000);
    return () => window.clearInterval(interval);
  }, []);

  // Support opening #admin via URL hash anytime
  useEffect(() => {
    const handleHashChange = () => {
      if (window.location.hash === '#admin') {
        setPortalMode('admin');
      }
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  // Auto-lock Admin session after 15 minutes of inactivity
  useEffect(() => {
    if (portalMode !== 'admin' || !authenticatedStaff) return;

    const lockSession = () => {
      void supabase.auth.signOut();
      setAuthUser(null);
      setAuthenticatedStaff(null);
      setToastMessage('Admin session locked due to inactivity.');
    };

    let timer = window.setTimeout(lockSession, ADMIN_INACTIVITY_MS);

    const resetInactivityTimer = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(lockSession, ADMIN_INACTIVITY_MS);
    };

    const events: Array<keyof WindowEventMap> = ['mousedown', 'keydown', 'touchstart'];
    events.forEach((ev) => window.addEventListener(ev, resetInactivityTimer));
    return () => {
      window.clearTimeout(timer);
      events.forEach((ev) => window.removeEventListener(ev, resetInactivityTimer));
    };
  }, [portalMode, authenticatedStaff]);

  // Public Visitor Portal Sign-In (Supabase RPC)
  const handleVisitorSignIn = async (payload: {
    fullName: string;
    email?: string;
    phoneNumber: string;
    purpose: VisitPurpose;
    customPurpose?: string;
  }): Promise<SignInResult> => {
    const result = await publicVisitorSignIn(payload);
    setNowTick(new Date());
    return result;
  };

  // Admin-Assisted Visitor Sign-In (Supabase Table Insert)
  const handleAdminRegisterVisitor = async (payload: {
    fullName: string;
    email?: string;
    phoneNumber: string;
    purpose: VisitPurpose;
    customPurpose?: string;
  }): Promise<SignInResult> => {
    if (!authUser || !authenticatedStaff) {
      throw new Error('Admin authentication required.');
    }

    const { result, visitor, activityEvent } = await createAdminVisitorSignIn(
      payload,
      authenticatedStaff.name,
      authUser.id
    );

    if (result.ok && visitor) {
      setNowTick(new Date());
      setVisitors((prev) => [visitor, ...prev]);
      if (activityEvent) {
        setActivity((prev) => [activityEvent, ...prev]);
      }
      setUnreadNotifications((c) => c + 1);
      showToast(`${payload.fullName} signed in.`);
    }

    return result;
  };

  // Public Visitor Portal Phone Lookup (Supabase RPC)
  const handleFindActiveVisitsByPhone = async (
    phoneInput: string
  ): Promise<ActiveVisitMatch[]> => {
    return publicFindActiveVisitsByPhone(phoneInput);
  };

  // Public Visitor Portal Self Sign-Out (Supabase RPC)
  const handlePublicSignOut = async (recordKey: string) => {
    const completed = await publicVisitorSignOut(recordKey);
    if (completed) {
      setNowTick(new Date());
    }
    return completed;
  };

  // Admin Portal Sign-Out (Supabase Table Update)
  const handleAdminSignOutVisitor = async (visitorId: string) => {
    if (!authUser || !authenticatedStaff) return;
    const target = visitors.find((v) => v.id === visitorId);
    if (!target || target.checkOutTime || target.status === 'Completed') return;

    try {
      const { updatedVisitor, activityEvent } = await updateVisitorSignOut(
        target,
        authenticatedStaff.name,
        authUser.id
      );

      setNowTick(new Date());
      setVisitors((prev) => prev.map((v) => (v.id === visitorId ? updatedVisitor : v)));
      if (activityEvent) {
        setActivity((prev) => [activityEvent, ...prev]);
      }
      if (selectedVisitor?.id === visitorId) {
        setSelectedVisitor(updatedVisitor);
      }
      showToast(`${target.fullName} signed out.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to sign out visitor.');
    }
  };

  const handleClearVisitorData = async () => {
    try {
      await clearVisitorLogsFromDb();
      setVisitors([]);
      setActivity([]);
      setReportHistory([]);
      setUnreadNotifications(0);
      setSelectedVisitor(null);
      showToast('Visitor log cleared.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to clear visitor logs.');
    }
  };

  const handleLockAdmin = () => {
    void supabase.auth.signOut();
    setAuthUser(null);
    setAuthenticatedStaff(null);
  };

  const handleOpenVisitorPortal = () => {
    void supabase.auth.signOut();
    setAuthUser(null);
    setAuthenticatedStaff(null);
    setPortalMode('visitor');
    if (window.location.hash === '#admin') {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleExitToAdmin = () => {
    setPortalMode('admin');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (portalMode === 'visitor') {
    return (
      <VisitorPortal
        settings={settings}
        onExitToAdmin={handleExitToAdmin}
        onSignInVisitor={handleVisitorSignIn}
        onFindActiveVisitsByPhone={handleFindActiveVisitsByPhone}
        onConfirmSignOut={handlePublicSignOut}
      />
    );
  }

  if (!authenticatedStaff) {
    return (
      <AdminAuthScreen
        staffUsers={staffUsers}
        onSuccess={(member, user) => {
          setAuthUser(user);
          setAuthenticatedStaff(member);
          void refreshAdminData();
        }}
        onOpenVisitorPortal={handleOpenVisitorPortal}
      />
    );
  }

  const insideCount = visitors.filter(
    (v) => computeEffectiveVisitorStatus(v, settings, nowTick) !== 'Completed'
  ).length;

  return (
    <>
      <AdminLayout
        activePage={activeAdminPage}
        onNavigate={setActiveAdminPage}
        onOpenVisitorPortal={handleOpenVisitorPortal}
        onLockAdmin={handleLockAdmin}
        onClearVisitorData={() => {
          void handleClearVisitorData();
        }}
        notifications={activity}
        unreadCount={unreadNotifications}
        onMarkNotificationsRead={() => setUnreadNotifications(0)}
        insideCount={insideCount}
        orgName={settings.orgName}
        currentAdmin={authenticatedStaff}
      >
        {activeAdminPage === 'dashboard' && (
          <DashboardPage
            visitors={visitors}
            activity={activity}
            settings={settings}
            nowTick={nowTick}
            onSelectVisitor={setSelectedVisitor}
            onNavigate={setActiveAdminPage}
            onOpenVisitorPortal={handleOpenVisitorPortal}
            onOpenRegisterVisitor={() => setIsRegisterModalOpen(true)}
            onSignOutVisitor={(id) => {
              void handleAdminSignOutVisitor(id);
            }}
          />
        )}

        {activeAdminPage === 'visitors' && (
          <VisitorsPage
            visitors={visitors}
            settings={settings}
            nowTick={nowTick}
            onSelectVisitor={setSelectedVisitor}
            onOpenRegisterVisitor={() => setIsRegisterModalOpen(true)}
          />
        )}

        {activeAdminPage === 'inside' && (
          <CurrentlyInsidePage
            visitors={visitors}
            settings={settings}
            nowTick={nowTick}
            onSelectVisitor={setSelectedVisitor}
            onSignOutVisitor={(id) => {
              void handleAdminSignOutVisitor(id);
            }}
            onOpenRegisterVisitor={() => setIsRegisterModalOpen(true)}
          />
        )}

        {activeAdminPage === 'reports' && (
          <ReportsPage
            visitors={visitors}
            reportHistory={reportHistory}
            onAddReportHistory={(item) => {
              setReportHistory((prev) => [item, ...prev]);
              if (authUser) {
                void createReportHistoryToDb(item, authUser.id).catch((err) => {
                  showToast(
                    err instanceof Error ? err.message : 'Unable to save report record.'
                  );
                });
              }
            }}
          />
        )}

        {activeAdminPage === 'settings' && (
          <SettingsPage
            settings={settings}
            currentAdminRole={authenticatedStaff.role}
            onUpdateSettings={async (next) => {
              if (!authUser) return;
              try {
                const saved = await saveOrganizationSettingsToDb(next, authUser.id);
                setSettings(saved);
                showToast('Settings saved.');
              } catch (err) {
                showToast(
                  err instanceof Error ? err.message : 'Unable to save settings to Supabase.'
                );
              }
            }}
            staffUsers={staffUsers}
            onAddStaffMember={async (member) => {
              if (!authUser) return;
              try {
                const saved = await createStaffMemberToDb(member, authUser.id);
                setStaffUsers((prev) => [...prev, saved]);
                showToast(
                  `Added ${saved.name} to staff directory. Create their login in Supabase Auth to activate.`
                );
              } catch (err) {
                showToast(
                  err instanceof Error ? err.message : 'Unable to add staff member.'
                );
              }
            }}
            onUpdateStaffCode={async (staffId, newPassword) => {
              const target = staffUsers.find((u) => u.id === staffId);
              if (
                !authUser ||
                !target ||
                target.email.toLowerCase() !== (authUser.email ?? '').toLowerCase()
              ) {
                showToast(
                  'To change another staff member’s password, send a reset from Supabase Authentication.'
                );
                return;
              }
              const { error } = await supabase.auth.updateUser({ password: newPassword });
              if (error) {
                showToast(error.message || 'Unable to update password.');
                return;
              }
              showToast('Your admin password has been updated.');
            }}
            onRemoveStaffMember={async (id) => {
              try {
                await deleteStaffMemberFromDb(id);
                setStaffUsers((prev) => prev.filter((u) => u.id !== id));
                showToast('Staff member removed.');
              } catch (err) {
                showToast(
                  err instanceof Error ? err.message : 'Unable to remove staff member.'
                );
              }
            }}
            onOpenVisitorPortal={handleOpenVisitorPortal}
          />
        )}
      </AdminLayout>

      <VisitorDetailDrawer
        visitor={selectedVisitor}
        settings={settings}
        nowTick={nowTick}
        onClose={() => setSelectedVisitor(null)}
        onSignOutVisitor={(id) => {
          void handleAdminSignOutVisitor(id);
        }}
      />

      <AdminCheckInModal
        isOpen={isRegisterModalOpen}
        onClose={() => setIsRegisterModalOpen(false)}
        onRegisterVisitor={handleAdminRegisterVisitor}
        onSignOutActiveVisit={handleAdminSignOutVisitor}
        enabledPurposes={settings.enabledPurposes}
      />

      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 bg-[#10234F] text-white text-sm px-4 py-3 rounded-xl shadow-lg flex items-center gap-2.5 max-w-sm"
        >
          <CheckCircle2 className="w-4 h-4 text-[#F5C400] shrink-0" aria-hidden="true" />
          <span>{toastMessage}</span>
        </div>
      )}
    </>
  );
}
