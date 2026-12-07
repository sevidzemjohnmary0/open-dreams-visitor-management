import React, { useState, useRef, useEffect } from 'react';
import {
  LayoutDashboard,
  Users,
  UserCheck,
  BarChart3,
  Settings,
  Bell,
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
  QrCode,
  ChevronDown,
  LogOut,
  Trash2,
} from 'lucide-react';
import { ActivityEvent, StaffMember } from '../../types/visitor';
import { BrandLogo } from '../common/BrandLogo';
import { formatRelativeTime } from '../../utils/formatters';

export type AdminPage = 'dashboard' | 'visitors' | 'inside' | 'reports' | 'settings';

interface AdminLayoutProps {
  activePage: AdminPage;
  onNavigate: (page: AdminPage) => void;
  onOpenVisitorPortal: () => void;
  onLockAdmin: () => void;
  onClearVisitorData: () => void;
  notifications: ActivityEvent[];
  unreadCount: number;
  onMarkNotificationsRead: () => void;
  insideCount: number;
  orgName: string;
  currentAdmin: StaffMember;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{
  id: AdminPage;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'visitors', label: 'Visitors', icon: Users },
  { id: 'inside', label: 'Currently Inside', icon: UserCheck },
  { id: 'reports', label: 'Reports', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const PAGE_TITLES: Record<AdminPage, { title: string; subtitle: string }> = {
  dashboard: {
    title: 'Dashboard',
    subtitle: 'Daily visitor overview, active occupancy, and reception activity',
  },
  visitors: {
    title: 'Visitors',
    subtitle: 'Complete visitor log with search, filtering, and record details',
  },
  inside: {
    title: 'Currently Inside',
    subtitle: 'Active guests on-site awaiting sign-out confirmation',
  },
  reports: {
    title: 'Reports',
    subtitle: 'Weekly and monthly traffic analytics and downloadable summaries',
  },
  settings: {
    title: 'Settings',
    subtitle: 'Organization profile, QR check-in preferences, and team access',
  },
};

function getInitials(name: string): string {
  const cleaned = name.replace(/^Open Dreams\s+/i, '').trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'OD';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function AdminLayout({
  activePage,
  onNavigate,
  onOpenVisitorPortal,
  onLockAdmin,
  onClearVisitorData,
  notifications,
  unreadCount,
  onMarkNotificationsRead,
  insideCount,
  orgName,
  currentAdmin,
  children,
}: AdminLayoutProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
        setConfirmClearOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const currentMeta = PAGE_TITLES[activePage];
  const adminInitials = getInitials(currentAdmin.name);
  const isTechTeam = currentAdmin.role.trim().toLowerCase() === 'tech team';

  const handleSelectNav = (page: AdminPage) => {
    onNavigate(page);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#F5F8FC] text-[#10234F] flex">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 bg-white border-r border-[#E2E8F0] transition-all duration-200 sticky top-0 h-screen ${
          sidebarCollapsed ? 'w-[76px]' : 'w-64'
        }`}
        aria-label="Admin Navigation"
      >
        <div className="h-16 px-4 border-b border-[#E2E8F0] flex items-center justify-between">
          <BrandLogo compact={sidebarCollapsed} showSubtitle={!sidebarCollapsed} />
          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            className="p-1.5 rounded-lg text-[#64748B] hover:text-[#10234F] hover:bg-[#F5F8FC] focus-visible:outline-2 focus-visible:outline-[#1E5D9F] transition-colors"
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {sidebarCollapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <ChevronLeft className="w-4 h-4" />
            )}
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectNav(item.id)}
                title={sidebarCollapsed ? item.label : undefined}
                aria-current={isActive ? 'page' : undefined}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-[#1E5D9F] ${
                  isActive
                    ? 'bg-[#1E5D9F] text-white'
                    : 'text-[#475569] hover:text-[#10234F] hover:bg-[#F5F8FC]'
                } ${sidebarCollapsed ? 'justify-center' : 'justify-between'}`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon
                    className={`w-[18px] h-[18px] shrink-0 ${
                      isActive ? 'text-[#F5C400]' : 'text-[#64748B]'
                    }`}
                  />
                  {!sidebarCollapsed && (
                    <span className="whitespace-nowrap truncate">{item.label}</span>
                  )}
                </span>
                {!sidebarCollapsed && item.id === 'inside' && (
                  <span
                    className={`text-xs font-mono tabular-nums px-1.5 py-0.5 rounded ${
                      isActive ? 'bg-white/20 text-white' : 'bg-[#F5F8FC] text-[#10234F]'
                    }`}
                  >
                    {insideCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[#E2E8F0]">
          <button
            type="button"
            onClick={onOpenVisitorPortal}
            title="Switch to public QR Visitor Portal"
            className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium border border-[#E2E8F0] bg-[#F5F8FC] text-[#10234F] hover:border-[#1E5D9F] hover:bg-white focus-visible:outline-2 focus-visible:outline-[#1E5D9F] transition-colors ${
              sidebarCollapsed ? 'justify-center' : ''
            }`}
          >
            <QrCode className="w-4 h-4 text-[#1E5D9F] shrink-0" />
            {!sidebarCollapsed && (
              <span className="whitespace-nowrap truncate">Open Visitor Portal</span>
            )}
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#10234F]/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-white h-full border-r border-[#E2E8F0] flex flex-col">
            <div className="h-16 px-4 border-b border-[#E2E8F0] flex items-center justify-between">
              <BrandLogo showSubtitle />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 rounded-lg text-[#64748B] hover:text-[#10234F] hover:bg-[#F5F8FC]"
                aria-label="Close navigation menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 px-3 py-4 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activePage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectNav(item.id)}
                    className={`w-full flex items-center justify-between gap-3 px-3 py-3 rounded-lg text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-[#1E5D9F] text-white'
                        : 'text-[#475569] hover:text-[#10234F] hover:bg-[#F5F8FC]'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon
                        className={`w-[18px] h-[18px] ${
                          isActive ? 'text-[#F5C400]' : 'text-[#64748B]'
                        }`}
                      />
                      <span>{item.label}</span>
                    </span>
                    {item.id === 'inside' && (
                      <span
                        className={`text-xs font-mono tabular-nums px-1.5 py-0.5 rounded ${
                          isActive ? 'bg-white/20 text-white' : 'bg-[#F5F8FC] text-[#10234F]'
                        }`}
                      >
                        {insideCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-[#E2E8F0]">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenVisitorPortal();
                }}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium border border-[#E2E8F0] bg-[#F5F8FC] text-[#10234F] hover:border-[#1E5D9F]"
              >
                <QrCode className="w-4 h-4 text-[#1E5D9F]" />
                <span>Open Visitor Portal</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-[#E2E8F0] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-1 rounded-lg text-[#475569] hover:text-[#10234F] hover:bg-[#F5F8FC] focus-visible:outline-2 focus-visible:outline-[#1E5D9F]"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-semibold text-[#10234F] truncate">
                {currentMeta.title}
              </h1>
              <p className="hidden sm:block text-xs text-[#64748B] truncate">
                {currentMeta.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Notification Bell */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((o) => !o);
                  setProfileOpen(false);
                }}
                aria-label="Toggle notifications"
                aria-expanded={notifOpen}
                className="relative p-2 rounded-lg text-[#475569] hover:text-[#10234F] hover:bg-[#F5F8FC] border border-transparent hover:border-[#E2E8F0] focus-visible:outline-2 focus-visible:outline-[#1E5D9F] transition-colors"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 rounded bg-[#F5C400] text-[#10234F] text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white border border-[#E2E8F0] rounded-xl shadow-lg z-40 overflow-hidden">
                  <div className="px-4 py-3 border-b border-[#E2E8F0] flex items-center justify-between">
                    <span className="text-sm font-semibold text-[#10234F]">Notifications</span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={onMarkNotificationsRead}
                        className="text-xs font-medium text-[#1E5D9F] hover:underline"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="divide-y divide-[#E2E8F0] max-h-72 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <div className="px-4 py-6 text-center text-xs text-[#64748B]">
                        No activity recorded yet.
                      </div>
                    ) : (
                      notifications.slice(0, 5).map((item) => (
                        <div key={item.id} className="px-4 py-3 hover:bg-[#F5F8FC] transition-colors">
                          <div className="flex items-center justify-between gap-2 text-xs text-[#64748B]">
                            <span className="font-mono tabular-nums">{item.phoneNumber}</span>
                            <span className="tabular-nums">{formatRelativeTime(item.timestamp)}</span>
                          </div>
                          <p className="text-sm text-[#10234F] mt-0.5">
                            <span className="font-medium">{item.visitorName}</span>{' '}
                            {item.action === 'check_in'
                              ? `checked in for ${item.purpose}`
                              : item.action === 'check_out'
                                ? 'signed out'
                                : 'has a pending sign-out'}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Profile / Account Menu */}
            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((o) => !o);
                  setNotifOpen(false);
                  setConfirmClearOpen(false);
                }}
                aria-expanded={profileOpen}
                className="flex items-center gap-2.5 pl-2 pr-2.5 py-1.5 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F5F8FC] focus-visible:outline-2 focus-visible:outline-[#1E5D9F] transition-colors"
              >
                <div className="w-7 h-7 rounded-md bg-[#10234F] text-white text-xs font-semibold flex items-center justify-center shrink-0">
                  {adminInitials}
                </div>
                <div className="hidden sm:block text-left">
                  <div className="text-xs font-semibold text-[#10234F] leading-tight whitespace-nowrap">
                    {currentAdmin.name}
                  </div>
                  <div className="text-[11px] text-[#64748B] leading-tight whitespace-nowrap">
                    {orgName} Reception
                  </div>
                </div>
                <ChevronDown className="w-4 h-4 text-[#64748B] shrink-0" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-64 bg-white border border-[#E2E8F0] rounded-xl shadow-lg z-40 overflow-hidden">
                  <div className="px-4 py-3 border-b border-[#E2E8F0]">
                    <div className="text-sm font-semibold text-[#10234F] truncate">
                      {currentAdmin.name}
                    </div>
                    <div className="text-xs text-[#64748B] truncate">{currentAdmin.email}</div>
                  </div>
                  <div className="p-1.5 space-y-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        onNavigate('settings');
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-[#10234F] rounded-lg hover:bg-[#F5F8FC] text-left"
                    >
                      <Settings className="w-4 h-4 text-[#64748B]" />
                      <span>Organization Settings</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        onOpenVisitorPortal();
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-[#10234F] rounded-lg hover:bg-[#F5F8FC] text-left"
                    >
                      <QrCode className="w-4 h-4 text-[#1E5D9F]" />
                      <span>Switch to Visitor Portal</span>
                    </button>

                    {isTechTeam && (
                      !confirmClearOpen ? (
                        <button
                          type="button"
                          onClick={() => setConfirmClearOpen(true)}
                          className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-[#475569] rounded-lg hover:bg-[#F5F8FC] text-left"
                        >
                          <Trash2 className="w-4 h-4 text-[#64748B]" />
                          <span>Clear Visitor Log</span>
                        </button>
                      ) : (
                        <div className="px-3 py-2 bg-[#FEF2F2] border border-[#FECACA] rounded-lg space-y-2">
                          <p className="text-xs text-[#991B1B] font-medium">
                            Clear all stored visitor records on this device?
                          </p>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setConfirmClearOpen(false);
                                setProfileOpen(false);
                                onClearVisitorData();
                              }}
                              className="px-2.5 py-1 text-xs font-semibold text-white bg-[#DC2626] rounded hover:bg-[#B91C1C]"
                            >
                              Yes, Clear
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmClearOpen(false)}
                              className="px-2.5 py-1 text-xs font-medium text-[#475569] bg-white border border-[#E2E8F0] rounded"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      )
                    )}

                    <div className="my-1 border-t border-[#E2E8F0]" />
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        onLockAdmin();
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-[#64748B] rounded-lg hover:bg-[#F5F8FC] text-left"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Lock Admin Panel</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
