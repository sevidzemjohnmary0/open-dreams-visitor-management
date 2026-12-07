import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Palette,
  ListChecks,
  Bell,
  QrCode,
  Users,
  CheckCircle2,
  Plus,
  Trash2,
  ExternalLink,
  Copy,
  Check,
  KeyRound,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { OPEN_DREAMS_LOGO_URL, PURPOSE_OPTIONS } from '../../constants/brand';
import {
  OrganizationSettings,
  StaffMember,
  StaffRole,
  VisitPurpose,
} from '../../types/visitor';
import { formatTime24To12, getCutoffLabel } from '../../utils/formatters';
import { getEmailValidationError, sanitizeTextInput } from '../../utils/security';

interface SettingsPageProps {
  settings: OrganizationSettings;
  currentAdminRole: StaffRole;
  onUpdateSettings: (next: OrganizationSettings) => Promise<void> | void;
  staffUsers: StaffMember[];
  onAddStaffMember: (member: StaffMember) => Promise<void> | void;
  onUpdateStaffCode: (staffId: string, newPassword: string) => Promise<void> | void;
  onRemoveStaffMember: (id: string) => Promise<void> | void;
  onOpenVisitorPortal: () => void;
}

type SettingsSection =
  | 'organization'
  | 'branding'
  | 'purposes'
  | 'notifications'
  | 'qrcode'
  | 'users';

const ALL_SECTIONS: Array<{
  id: SettingsSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  allowedRoles: StaffRole[];
}> = [
  {
    id: 'organization',
    label: 'Organization Info',
    icon: Building2,
    allowedRoles: [
      'Tech Team',
      'National Coordinator',
      'Regional Coordinator',
      'Logistics Coordinator',
    ],
  },
  {
    id: 'branding',
    label: 'Logo & Branding',
    icon: Palette,
    allowedRoles: ['Tech Team'],
  },
  {
    id: 'purposes',
    label: 'Visitor Purposes',
    icon: ListChecks,
    allowedRoles: [
      'Tech Team',
      'National Coordinator',
      'Regional Coordinator',
      'Logistics Coordinator',
    ],
  },
  {
    id: 'notifications',
    label: 'Notifications & Hours',
    icon: Bell,
    allowedRoles: [
      'Tech Team',
      'National Coordinator',
      'Regional Coordinator',
      'Logistics Coordinator',
    ],
  },
  {
    id: 'qrcode',
    label: 'QR Code Settings',
    icon: QrCode,
    allowedRoles: ['Tech Team', 'Logistics Coordinator'],
  },
  {
    id: 'users',
    label: 'User Management',
    icon: Users,
    allowedRoles: ['Tech Team'],
  },
];

export function SettingsPage({
  settings,
  currentAdminRole,
  onUpdateSettings,
  staffUsers,
  onAddStaffMember,
  onUpdateStaffCode,
  onRemoveStaffMember,
  onOpenVisitorPortal,
}: SettingsPageProps) {
  const visibleSections = useMemo(() => {
    const normalized = currentAdminRole.trim().toLowerCase();
    return ALL_SECTIONS.filter((sec) => {
      if (normalized === 'tech team') return true;
      if (sec.id === 'branding' || sec.id === 'users') return false;
      if (sec.id === 'qrcode') return normalized === 'logistics coordinator';
      return true;
    });
  }, [currentAdminRole]);

  const [activeSection, setActiveSection] = useState<SettingsSection>('organization');
  const [draft, setDraft] = useState<OrganizationSettings>(settings);

  useEffect(() => {
    setDraft(settings);
  }, [settings]);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const [inviteName, setInviteName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [inviteError, setInviteError] = useState<string | null>(null);

  const [editingStaffId, setEditingStaffId] = useState<string | null>(null);
  const [newStaffCode, setNewStaffCode] = useState('');
  const [codeError, setCodeError] = useState<string | null>(null);

  const effectiveActiveSection = visibleSections.some((s) => s.id === activeSection)
    ? activeSection
    : visibleSections[0]?.id ?? 'organization';

  const portalUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}`
      : 'https://opendreams.org';

  const cutoffPreview = getCutoffLabel(
    draft.closingTime,
    draft.pendingSignOutGraceMinutes
  );

  const handleSave = () => {
    setSaving(true);
    setSavedNotice(false);
    const formattedHours = `Mon – Fri · ${formatTime24To12(draft.dayStartTime)} – ${formatTime24To12(draft.closingTime)}`;
    void Promise.resolve(
      onUpdateSettings({
        ...draft,
        orgName: sanitizeTextInput(draft.orgName, 80) || 'Open Dreams',
        address: sanitizeTextInput(draft.address, 140),
        contactPhone: sanitizeTextInput(draft.contactPhone, 30),
        welcomeMessage: sanitizeTextInput(draft.welcomeMessage, 240),
        operatingHours: formattedHours,
      })
    ).finally(() => {
      setSaving(false);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 3000);
    });
  };

  const togglePurpose = (purpose: VisitPurpose) => {
    const exists = draft.enabledPurposes.includes(purpose);
    if (exists && draft.enabledPurposes.length <= 1) return;
    setDraft({
      ...draft,
      enabledPurposes: exists
        ? draft.enabledPurposes.filter((p) => p !== purpose)
        : [...draft.enabledPurposes, purpose],
    });
  };

  const handleAddStaff = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = sanitizeTextInput(inviteName, 60);
    const cleanEmail = sanitizeTextInput(inviteEmail, 120);
    const cleanRole = sanitizeTextInput(inviteRole, 50);

    if (cleanName.length < 2) {
      setInviteError('Enter a valid staff name.');
      return;
    }

    const emailErr = getEmailValidationError(cleanEmail, true);
    if (emailErr) {
      setInviteError(emailErr);
      return;
    }

    if (cleanRole.length < 2) {
      setInviteError('Enter a role title.');
      return;
    }

    if (inviteCode.trim().length < 6) {
      setInviteError('Access code must be at least 6 characters.');
      return;
    }

    setInviteError(null);
    void onAddStaffMember({
      id: `staff-${Date.now()}`,
      name: cleanName,
      email: cleanEmail,
      role: cleanRole,
      status: 'Active',
      accessCodeHash: '',
      lastActive: 'Active',
    });
    setInviteName('');
    setInviteEmail('');
    setInviteRole('');
    setInviteCode('');
  };

  const handleSaveStaffCode = (staffId: string) => {
    if (newStaffCode.trim().length < 6) {
      setCodeError('New password must be at least 6 characters.');
      return;
    }
    setCodeError(null);
    void onUpdateStaffCode(staffId, newStaffCode.trim());
    setEditingStaffId(null);
    setNewStaffCode('');
  };

  const handleCopyPortalUrl = async () => {
    try {
      await navigator.clipboard.writeText(portalUrl);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 1800);
    } catch {
      setCopiedUrl(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Settings Section Sidebar */}
      <aside className="lg:col-span-3 bg-white border border-[#E2E8F0] rounded-xl p-2">
        <nav aria-label="Settings sections" className="space-y-1">
          {visibleSections.map((sec) => {
            const Icon = sec.icon;
            const active = effectiveActiveSection === sec.id;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => setActiveSection(sec.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors text-left ${
                  active
                    ? 'bg-[#1E5D9F] text-white'
                    : 'text-[#475569] hover:text-[#10234F] hover:bg-[#F5F8FC]'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${active ? 'text-[#F5C400]' : 'text-[#64748B]'}`}
                  aria-hidden="true"
                />
                <span className="truncate">{sec.label}</span>
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Settings Content Panel */}
      <div className="lg:col-span-9 bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
        <div className="p-6 space-y-6">
          {/* 1. Organization Info */}
          {effectiveActiveSection === 'organization' && (
            <div className="space-y-5">
              <div>
                <h2 className="text-lg font-semibold text-[#10234F]">Organization Information</h2>
                <p className="text-sm text-[#64748B] mt-0.5">
                  Office details and daily operating schedule.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#10234F] mb-1.5">
                    Organization Name
                  </label>
                  <input
                    type="text"
                    maxLength={80}
                    value={draft.orgName}
                    onChange={(e) => setDraft({ ...draft, orgName: e.target.value })}
                    className="w-full h-10 px-3 text-sm bg-white border border-[#E2E8F0] rounded-lg focus:outline-none focus:border-[#1E5D9F]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#10234F] mb-1.5">
                    Contact Email
                  </label>
                  <input
                    type="email"
                    maxLength={120}
                    value={draft.contactEmail}
                    onChange={(e) => setDraft({ ...draft, contactEmail: e.target.value })}
                    className="w-full h-10 px-3 text-sm bg-white border border-[#E2E8F0] rounded-lg focus:outline-none focus:border-[#1E5D9F]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#10234F] mb-1.5">
                    Front Desk Phone
                  </label>
                  <input
                    type="text"
                    maxLength={30}
                    value={draft.contactPhone}
                    onChange={(e) => setDraft({ ...draft, contactPhone: e.target.value })}
                    className="w-full h-10 px-3 text-sm bg-white border border-[#E2E8F0] rounded-lg focus:outline-none focus:border-[#1E5D9F]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#10234F] mb-1.5">
                    Timezone
                  </label>
                  <select
                    value={draft.timezone}
                    onChange={(e) => setDraft({ ...draft, timezone: e.target.value })}
                    className="w-full h-10 px-3 text-sm bg-white border border-[#E2E8F0] rounded-lg focus:outline-none focus:border-[#1E5D9F]"
                  >
                    <option value="Africa/Douala (WAT)">Africa/Douala (WAT)</option>
                    <option value="Europe/London (GMT)">Europe/London (GMT)</option>
                    <option value="America/New_York (EST)">America/New_York (EST)</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#10234F] mb-1.5">
                    Office Address
                  </label>
                  <input
                    type="text"
                    maxLength={140}
                    value={draft.address}
                    onChange={(e) => setDraft({ ...draft, address: e.target.value })}
                    className="w-full h-10 px-3 text-sm bg-white border border-[#E2E8F0] rounded-lg focus:outline-none focus:border-[#1E5D9F]"
                  />
                </div>
              </div>
            </div>
          )}

          {/* 2. Logo & Branding (Tech Team only) */}
          {effectiveActiveSection === 'branding' && (
            <div className="space-y-5">
              <div>
                <h2 className="text-lg font-semibold text-[#10234F]">Logo &amp; Branding</h2>
                <p className="text-sm text-[#64748B] mt-0.5">
                  Official Open Dreams identity and visitor portal greeting.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-5 p-4 bg-[#F5F8FC] border border-[#E2E8F0] rounded-xl">
                <div className="w-20 h-20 rounded-xl bg-white border border-[#E2E8F0] p-2 flex items-center justify-center shrink-0">
                  <img
                    src={OPEN_DREAMS_LOGO_URL}
                    alt="Open Dreams official logo"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="space-y-1">
                  <div className="text-sm font-semibold text-[#10234F]">Official Brand Logo</div>
                  <p className="text-xs text-[#64748B]">
                    Displayed across the Admin Portal navigation and public Visitor Portal.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-3.5 border border-[#E2E8F0] rounded-xl flex items-center gap-3">
                  <span className="w-8 h-8 rounded-lg bg-[#1E5D9F] shrink-0" />
                  <div>
                    <div className="text-xs font-semibold text-[#10234F]">Primary Blue</div>
                    <div className="text-xs font-mono text-[#64748B]">#1E5D9F</div>
                  </div>
                </div>
                <div className="p-3.5 border border-[#E2E8F0] rounded-xl flex items-center gap-3">
                  <span className="w-8 h-8 rounded-lg bg-[#10234F] shrink-0" />
                  <div>
                    <div className="text-xs font-semibold text-[#10234F]">Dark Navy</div>
                    <div className="text-xs font-mono text-[#64748B]">#10234F</div>
                  </div>
                </div>
                <div className="p-3.5 border border-[#E2E8F0] rounded-xl flex items-center gap-3">
                  <span className="w-8 h-8 rounded-lg bg-[#F5C400] shrink-0" />
                  <div>
                    <div className="text-xs font-semibold text-[#10234F]">Brand Yellow</div>
                    <div className="text-xs font-mono text-[#64748B]">#F5C400</div>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#10234F] mb-1.5">
                  Visitor Portal Welcome Message
                </label>
                <textarea
                  rows={3}
                  maxLength={240}
                  value={draft.welcomeMessage}
                  onChange={(e) => setDraft({ ...draft, welcomeMessage: e.target.value })}
                  className="w-full p-3 text-sm bg-white border border-[#E2E8F0] rounded-lg focus:outline-none focus:border-[#1E5D9F]"
                />
              </div>
            </div>
          )}

          {/* 3. Visitor Purposes */}
          {effectiveActiveSection === 'purposes' && (
            <div className="space-y-5">
              <div>
                <h2 className="text-lg font-semibold text-[#10234F]">Visitor Purposes</h2>
                <p className="text-sm text-[#64748B] mt-0.5">
                  Configure the visit categories shown in the check-in dropdown.
                </p>
              </div>

              <div className="divide-y divide-[#E2E8F0] border border-[#E2E8F0] rounded-xl">
                {PURPOSE_OPTIONS.map((purpose) => {
                  const enabled = draft.enabledPurposes.includes(purpose);
                  return (
                    <label
                      key={purpose}
                      className="flex items-center justify-between px-4 py-3.5 cursor-pointer hover:bg-[#F5F8FC]/60"
                    >
                      <div>
                        <div className="text-sm font-medium text-[#10234F]">{purpose}</div>
                        <div className="text-xs text-[#64748B]">
                          Available on Visitor Sign-In form
                        </div>
                      </div>
                      <input
                        type="checkbox"
                        checked={enabled}
                        onChange={() => togglePurpose(purpose)}
                        className="w-4 h-4 accent-[#1E5D9F] rounded"
                      />
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          {/* 4. Notifications & Operating Hours */}
          {effectiveActiveSection === 'notifications' && (
            <div className="space-y-5">
              <div>
                <h2 className="text-lg font-semibold text-[#10234F]">
                  Notifications &amp; Operating Hours
                </h2>
                <p className="text-sm text-[#64748B] mt-0.5">
                  Set your opening and closing hours to trigger Pending Sign-Out alerts automatically.
                </p>
              </div>

              <div className="p-4 bg-[#F5F8FC] border border-[#E2E8F0] rounded-xl space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#10234F] mb-1.5">
                      Day Starts At
                    </label>
                    <input
                      type="time"
                      value={draft.dayStartTime}
                      onChange={(e) => setDraft({ ...draft, dayStartTime: e.target.value })}
                      className="w-full h-10 px-3 text-sm bg-white border border-[#E2E8F0] rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#10234F] mb-1.5">
                      Closing Time
                    </label>
                    <input
                      type="time"
                      value={draft.closingTime}
                      onChange={(e) => setDraft({ ...draft, closingTime: e.target.value })}
                      className="w-full h-10 px-3 text-sm bg-white border border-[#E2E8F0] rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#10234F] mb-1.5">
                      Grace After Closing
                    </label>
                    <select
                      value={draft.pendingSignOutGraceMinutes}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          pendingSignOutGraceMinutes: Number(e.target.value),
                        })
                      }
                      className="w-full h-10 px-3 text-sm bg-white border border-[#E2E8F0] rounded-lg"
                    >
                      <option value={0}>0 minutes (at closing)</option>
                      <option value={5}>5 minutes</option>
                      <option value={10}>10 minutes</option>
                      <option value={15}>15 minutes</option>
                      <option value={30}>30 minutes</option>
                    </select>
                  </div>
                </div>
                <p className="text-xs text-[#475569]">
                  Visitors still signed in at{' '}
                  <span className="font-semibold text-[#10234F]">{cutoffPreview}</span> will show as
                  Pending Sign-Out. Exact departure times are still recorded whenever they sign out.
                </p>
              </div>

              <div className="divide-y divide-[#E2E8F0] border border-[#E2E8F0] rounded-xl">
                <label className="flex items-center justify-between px-4 py-4 cursor-pointer">
                  <div>
                    <div className="text-sm font-medium text-[#10234F]">New Check-In Alerts</div>
                    <div className="text-xs text-[#64748B]">
                      Notify front desk when a visitor completes check-in
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={draft.notifyOnCheckIn}
                    onChange={(e) =>
                      setDraft({ ...draft, notifyOnCheckIn: e.target.checked })
                    }
                    className="w-4 h-4 accent-[#1E5D9F]"
                  />
                </label>

                <label className="flex items-center justify-between px-4 py-4 cursor-pointer">
                  <div>
                    <div className="text-sm font-medium text-[#10234F]">
                      Pending Sign-Out Reminders
                    </div>
                    <div className="text-xs text-[#64748B]">
                      Flag active visits past {cutoffPreview}
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={draft.notifyOnOverstay}
                    onChange={(e) =>
                      setDraft({ ...draft, notifyOnOverstay: e.target.checked })
                    }
                    className="w-4 h-4 accent-[#1E5D9F]"
                  />
                </label>
              </div>
            </div>
          )}

          {/* 5. QR Code Settings (Tech Team & Logistics Coordinator only) */}
          {effectiveActiveSection === 'qrcode' && (
            <div className="space-y-5">
              <div>
                <h2 className="text-lg font-semibold text-[#10234F]">QR Code Settings</h2>
                <p className="text-sm text-[#64748B] mt-0.5">
                  Reception QR code configuration for smartphone check-in and sign-out.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-start gap-6 p-5 bg-[#F5F8FC] border border-[#E2E8F0] rounded-xl">
                <div className="p-3 bg-white border border-[#E2E8F0] rounded-xl shrink-0">
                  <QRCodeSVG
                    value={portalUrl}
                    size={120}
                    fgColor="#10234F"
                    bgColor="#FFFFFF"
                    level="M"
                  />
                </div>

                <div className="space-y-3 flex-1 min-w-0">
                  <div className="text-sm font-semibold text-[#10234F]">
                    Reception Desk Check-In QR
                  </div>
                  <p className="text-xs text-[#64748B] leading-relaxed">
                    Visitors scan this code at the entrance to open the mobile-first Open Dreams Visitor Portal.
                  </p>
                  <div className="text-xs font-mono text-[#475569] bg-white border border-[#E2E8F0] rounded-lg px-3 py-2 truncate">
                    {portalUrl}
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={handleCopyPortalUrl}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#10234F] bg-white border border-[#E2E8F0] hover:border-[#1E5D9F] rounded-lg transition-colors"
                    >
                      {copiedUrl ? (
                        <Check className="w-3.5 h-3.5 text-[#15803D]" aria-hidden="true" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      <span>{copiedUrl ? 'Copied Link' : 'Copy Portal Link'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={onOpenVisitorPortal}
                      className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-white bg-[#1E5D9F] rounded-lg hover:bg-[#174B82] transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Open Visitor Portal</span>
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#10234F] mb-1.5">
                    Confirmation Screen Reset (Seconds)
                  </label>
                  <select
                    value={draft.qrAutoResetSeconds}
                    onChange={(e) =>
                      setDraft({ ...draft, qrAutoResetSeconds: Number(e.target.value) })
                    }
                    className="w-full h-10 px-3 text-sm bg-white border border-[#E2E8F0] rounded-lg"
                  >
                    <option value={15}>15 seconds</option>
                    <option value={20}>20 seconds</option>
                    <option value={30}>30 seconds</option>
                    <option value={60}>60 seconds</option>
                  </select>
                </div>

                <label className="flex items-center justify-between px-4 py-2.5 border border-[#E2E8F0] rounded-lg cursor-pointer self-end h-10">
                  <span className="text-sm text-[#10234F]">Require Phone Number</span>
                  <input
                    type="checkbox"
                    checked={draft.qrRequirePhone}
                    onChange={(e) =>
                      setDraft({ ...draft, qrRequirePhone: e.target.checked })
                    }
                    className="w-4 h-4 accent-[#1E5D9F]"
                  />
                </label>
              </div>
            </div>
          )}

          {/* 6. User Management (Tech Team only) */}
          {effectiveActiveSection === 'users' && (
            <div className="space-y-5">
              <div>
                <h2 className="text-lg font-semibold text-[#10234F]">User Management</h2>
                <p className="text-sm text-[#64748B] mt-0.5">
                  Manage Open Dreams coordinator roles and personal access passwords.
                </p>
              </div>

              <form
                onSubmit={handleAddStaff}
                className="p-4 bg-[#F5F8FC] border border-[#E2E8F0] rounded-xl space-y-3"
              >
                <div className="text-xs font-semibold text-[#10234F]">
                  Add Staff Member
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                  <input
                    type="text"
                    maxLength={60}
                    placeholder="Full name"
                    value={inviteName}
                    onChange={(e) => setInviteName(e.target.value)}
                    className="h-9 px-3 text-sm bg-white border border-[#E2E8F0] rounded-lg"
                  />
                  <input
                    type="email"
                    maxLength={120}
                    placeholder="staff@opendreams.org"
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    className="h-9 px-3 text-sm bg-white border border-[#E2E8F0] rounded-lg"
                  />
                  <input
                    type="text"
                    maxLength={50}
                    placeholder="Role (e.g. Coordinator)"
                    value={inviteRole}
                    onChange={(e) => setInviteRole(e.target.value)}
                    className="h-9 px-3 text-sm bg-white border border-[#E2E8F0] rounded-lg"
                  />
                  <input
                    type="password"
                    maxLength={64}
                    placeholder="Password (min 6)"
                    value={inviteCode}
                    onChange={(e) => setInviteCode(e.target.value)}
                    className="h-9 px-3 text-sm bg-white border border-[#E2E8F0] rounded-lg"
                  />
                  <button
                    type="submit"
                    className="h-9 px-3 inline-flex items-center justify-center gap-1.5 text-xs font-medium text-white bg-[#1E5D9F] rounded-lg hover:bg-[#174B82] whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Add Staff</span>
                  </button>
                </div>
                {inviteError && <p className="text-xs text-[#DC2626]">{inviteError}</p>}
              </form>

              <div className="overflow-x-auto border border-[#E2E8F0] rounded-xl">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] bg-[#F5F8FC]/70 text-xs font-medium text-[#64748B]">
                      <th className="py-3 px-4">Name</th>
                      <th className="py-3 px-4">Email</th>
                      <th className="py-3 px-4">Role</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0] text-sm">
                    {staffUsers.map((member) => (
                      <tr key={member.id}>
                        <td className="py-3 px-4 font-medium text-[#10234F] whitespace-nowrap">
                          {member.name}
                        </td>
                        <td className="py-3 px-4 text-[#475569] whitespace-nowrap">
                          {member.email}
                        </td>
                        <td className="py-3 px-4 text-[#475569] whitespace-nowrap">
                          {member.role}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          {editingStaffId === member.id ? (
                            <div className="inline-flex items-center gap-1.5">
                              <input
                                type="password"
                                maxLength={64}
                                value={newStaffCode}
                                onChange={(e) => {
                                  setNewStaffCode(e.target.value);
                                  if (codeError) setCodeError(null);
                                }}
                                placeholder="New password"
                                className="h-8 w-32 px-2.5 text-xs bg-white border border-[#1E5D9F] rounded"
                              />
                              <button
                                type="button"
                                onClick={() => handleSaveStaffCode(member.id)}
                                className="h-8 px-2.5 text-xs font-medium text-white bg-[#1E5D9F] rounded"
                              >
                                Save
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingStaffId(null);
                                  setNewStaffCode('');
                                  setCodeError(null);
                                }}
                                className="h-8 px-2 text-xs text-[#64748B]"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingStaffId(member.id);
                                  setNewStaffCode('');
                                  setCodeError(null);
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[#1E5D9F] hover:bg-[#F5F8FC] rounded-lg"
                              >
                                <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Change Code</span>
                              </button>
                              {member.id !== 'staff-tech' ? (
                                <button
                                  type="button"
                                  onClick={() => onRemoveStaffMember(member.id)}
                                  aria-label={`Remove ${member.name}`}
                                  className="p-1.5 text-[#64748B] hover:text-[#DC2626] rounded-lg hover:bg-[#F5F8FC]"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              ) : (
                                <span className="text-xs text-[#64748B] px-1">Primary</span>
                              )}
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {codeError && (
                  <p className="px-4 py-2 text-xs text-[#DC2626] border-t border-[#E2E8F0]">
                    {codeError}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer Save Bar */}
        <div className="px-6 py-4 border-t border-[#E2E8F0] bg-[#F5F8FC]/60 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-[#64748B]">
            {savedNotice ? (
              <span className="inline-flex items-center gap-1.5 text-[#15803D] font-medium">
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                <span>Settings saved.</span>
              </span>
            ) : (
              <span>Open Dreams reception configuration</span>
            )}
          </div>

          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="px-5 py-2 text-sm font-medium text-white bg-[#1E5D9F] rounded-lg hover:bg-[#174B82] disabled:opacity-60 transition-colors whitespace-nowrap"
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  );
}
