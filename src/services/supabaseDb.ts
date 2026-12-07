import type { User } from '@supabase/supabase-js';
import { supabase } from '../supabaseClient.js';
import { INITIAL_SETTINGS, INITIAL_STAFF_USERS } from '../data/mockData';
import type {
  ActivityEvent,
  OrganizationSettings,
  ReportHistoryItem,
  StaffMember,
  StaffRole,
  VisitPurpose,
  VisitorRecord,
} from '../types/visitor';
import type { SignInResult } from '../components/admin/AdminCheckInModal';
import type { ActiveVisitMatch } from '../components/visitor/VisitorPortal';
import { normalizePhoneNumber } from '../utils/formatters';

interface VisitorRow {
  id: string;
  user_id?: string | null;
  full_name: string;
  email?: string | null;
  phone_number: string;
  normalized_phone: string;
  purpose: string;
  custom_purpose?: string | null;
  host_name?: string | null;
  notes?: string | null;
  checked_in_by?: string | null;
  signed_out_by?: string | null;
  check_in_time: string;
  check_out_time?: string | null;
  status: string;
}

interface ActivityRow {
  id: string;
  record_id: string;
  phone_number: string;
  visitor_name: string;
  action: 'check_in' | 'check_out' | 'pending_alert';
  purpose: string;
  custom_purpose?: string | null;
  actor_name?: string | null;
  timestamp: string;
}

interface ReportRow {
  id: string;
  title: string;
  cadence: 'Weekly' | 'Monthly';
  period_label: string;
  generated_at: string;
  total_visitors: number;
  avg_duration_minutes: number;
  format: 'CSV' | 'Summary';
}

interface SettingsRow {
  org_name?: string;
  address?: string;
  contact_email?: string;
  contact_phone?: string;
  day_start_time?: string;
  closing_time?: string;
  pending_sign_out_grace_minutes?: number;
  operating_hours?: string;
  timezone?: string;
  welcome_message?: string;
  enabled_purposes?: string[];
  notify_on_check_in?: boolean;
  notify_on_overstay?: boolean;
  qr_auto_reset_seconds?: number;
  qr_require_phone?: boolean;
}

interface StaffRow {
  id: string;
  user_id?: string;
  auth_user_id?: string | null;
  name: string;
  email: string;
  role: StaffRole;
  status: 'Active' | 'Invited';
  last_active?: string;
}

export function mapVisitorRow(row: VisitorRow): VisitorRecord {
  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email ?? undefined,
    phoneNumber: row.phone_number,
    normalizedPhone: row.normalized_phone,
    purpose: row.purpose as VisitPurpose,
    customPurpose: row.custom_purpose ?? undefined,
    hostName: row.host_name ?? 'Front Desk',
    notes: row.notes ?? undefined,
    checkedInBy: row.checked_in_by ?? undefined,
    signedOutBy: row.signed_out_by ?? undefined,
    checkInTime: row.check_in_time,
    checkOutTime: row.check_out_time ?? null,
    status: (row.status as VisitorRecord['status']) || 'Inside',
  };
}

export function mapActivityRow(row: ActivityRow): ActivityEvent {
  return {
    id: row.id,
    recordId: row.record_id,
    phoneNumber: row.phone_number,
    visitorName: row.visitor_name,
    action: row.action,
    purpose: row.purpose as VisitPurpose,
    customPurpose: row.custom_purpose ?? undefined,
    actorName: row.actor_name ?? undefined,
    timestamp: row.timestamp,
  };
}

export function mapReportRow(row: ReportRow): ReportHistoryItem {
  return {
    id: row.id,
    title: row.title,
    cadence: row.cadence,
    periodLabel: row.period_label,
    generatedAt: row.generated_at,
    totalVisitors: row.total_visitors,
    avgDurationMinutes: row.avg_duration_minutes,
    format: row.format,
  };
}

export function mapSettingsRow(row: SettingsRow | null | undefined): OrganizationSettings {
  if (!row) return INITIAL_SETTINGS;
  return {
    orgName: row.org_name ?? INITIAL_SETTINGS.orgName,
    address: row.address ?? INITIAL_SETTINGS.address,
    contactEmail: row.contact_email ?? INITIAL_SETTINGS.contactEmail,
    contactPhone: row.contact_phone ?? INITIAL_SETTINGS.contactPhone,
    dayStartTime: row.day_start_time ?? INITIAL_SETTINGS.dayStartTime,
    closingTime: row.closing_time ?? INITIAL_SETTINGS.closingTime,
    pendingSignOutGraceMinutes:
      row.pending_sign_out_grace_minutes ?? INITIAL_SETTINGS.pendingSignOutGraceMinutes,
    operatingHours: row.operating_hours ?? INITIAL_SETTINGS.operatingHours,
    timezone: row.timezone ?? INITIAL_SETTINGS.timezone,
    welcomeMessage: row.welcome_message ?? INITIAL_SETTINGS.welcomeMessage,
    enabledPurposes:
      Array.isArray(row.enabled_purposes) && row.enabled_purposes.length > 0
        ? (row.enabled_purposes as VisitPurpose[])
        : INITIAL_SETTINGS.enabledPurposes,
    notifyOnCheckIn: row.notify_on_check_in ?? INITIAL_SETTINGS.notifyOnCheckIn,
    notifyOnOverstay: row.notify_on_overstay ?? INITIAL_SETTINGS.notifyOnOverstay,
    qrAutoResetSeconds: row.qr_auto_reset_seconds ?? INITIAL_SETTINGS.qrAutoResetSeconds,
    qrRequirePhone: row.qr_require_phone ?? INITIAL_SETTINGS.qrRequirePhone,
  };
}

export function mapStaffRow(row: StaffRow): StaffMember {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    status: row.status,
    accessCodeHash: '',
    lastActive: row.last_active ?? 'Active',
  };
}

// ---------- PUBLIC PORTAL QUERIES (RPCs) ----------

export async function loadPublicSettings(): Promise<OrganizationSettings> {
  const { data, error } = await supabase.rpc('get_public_org_settings');
  if (error || !data) return INITIAL_SETTINGS;
  const row = Array.isArray(data) ? data[0] : data;
  return mapSettingsRow(row as SettingsRow | undefined);
}

export async function loadAdminLoginProfiles(): Promise<StaffMember[]> {
  const { data, error } = await supabase.rpc('get_admin_login_profiles');
  if (error || !data || !Array.isArray(data) || data.length === 0) {
    return INITIAL_STAFF_USERS;
  }
  return (data as StaffRow[]).map(mapStaffRow);
}

export async function publicVisitorSignIn(payload: {
  fullName: string;
  email?: string;
  phoneNumber: string;
  purpose: VisitPurpose;
  customPurpose?: string;
}): Promise<SignInResult> {
  const normalizedPhone = normalizePhoneNumber(payload.phoneNumber);
  const { data, error } = await supabase.rpc('public_visitor_sign_in', {
    p_full_name: payload.fullName,
    p_email: payload.email ?? null,
    p_phone_number: payload.phoneNumber,
    p_normalized_phone: normalizedPhone,
    p_purpose: payload.purpose,
    p_custom_purpose: payload.customPurpose ?? null,
  });

  if (error || !data) {
    throw new Error(error?.message || 'Unable to complete visitor sign-in.');
  }

  const res = data as { ok: boolean; error?: string; active_visit?: VisitorRow; visitor?: VisitorRow };
  if (!res.ok) {
    return {
      ok: false,
      error:
        res.error ||
        'You are already signed in and must sign out before starting another visit.',
      activeVisit: res.active_visit
        ? mapVisitorRow(res.active_visit)
        : {
            id: 'ACTIVE',
            fullName: payload.fullName,
            phoneNumber: payload.phoneNumber,
            normalizedPhone,
            purpose: payload.purpose,
            customPurpose: payload.customPurpose,
            hostName: 'Front Desk',
            checkInTime: new Date().toISOString(),
            checkOutTime: null,
            status: 'Inside',
          },
    };
  }

  const saved = res.visitor!;
  return {
    ok: true,
    summary: {
      fullName: saved.full_name,
      phoneNumber: saved.phone_number,
      purpose: saved.purpose as VisitPurpose,
      customPurpose: saved.custom_purpose ?? undefined,
      arrivalIso: saved.check_in_time,
    },
  };
}

export async function publicFindActiveVisitsByPhone(
  phoneInput: string
): Promise<ActiveVisitMatch[]> {
  const normalizedPhone = normalizePhoneNumber(phoneInput);
  const { data, error } = await supabase.rpc('public_find_active_visits_by_phone', {
    p_normalized_phone: normalizedPhone,
  });

  if (error || !data || !Array.isArray(data)) {
    return [];
  }

  return (
    data as Array<{
      record_key: string;
      full_name: string;
      purpose: string;
      custom_purpose?: string | null;
      check_in_time: string;
    }>
  ).map((row) => ({
    recordKey: row.record_key,
    fullName: row.full_name,
    purpose: row.purpose as VisitPurpose,
    customPurpose: row.custom_purpose ?? undefined,
    checkInTime: row.check_in_time,
  }));
}

export async function publicVisitorSignOut(recordId: string): Promise<{
  fullName: string;
  purpose: VisitPurpose;
  customPurpose?: string;
  departureIso: string;
} | null> {
  const { data, error } = await supabase.rpc('public_visitor_sign_out', {
    p_record_id: recordId,
  });
  if (error || !data) return null;
  return data as {
    fullName: string;
    purpose: VisitPurpose;
    customPurpose?: string;
    departureIso: string;
  };
}

// ---------- AUTHENTICATION & BOOTSTRAP ----------

export async function ensureAdminBootstrap(user: User): Promise<StaffMember> {
  const userEmail = (user.email ?? '').toLowerCase();

  // Check if any staff_users row exists yet
  const { data: existingStaff } = await supabase
    .from('staff_users')
    .select('*')
    .order('created_at', { ascending: true });

  let matchedStaff = (existingStaff as StaffRow[] | null)?.find(
    (s) => s.auth_user_id === user.id || s.email.toLowerCase() === userEmail
  );

  if (!existingStaff || existingStaff.length === 0) {
    const defaultTech = INITIAL_STAFF_USERS[0];
    const { data: insertedStaff } = await supabase
      .from('staff_users')
      .insert({
        id: 'staff-tech',
        user_id: user.id,
        auth_user_id: user.id,
        name: defaultTech.name,
        email: user.email || defaultTech.email,
        role: 'Tech Team',
        status: 'Active',
        last_active: 'Full system access',
      })
      .select()
      .single();

    if (insertedStaff) {
      matchedStaff = insertedStaff as StaffRow;
    }
  }

  // Ensure default organization_settings row exists
  const { data: existingSettings } = await supabase
    .from('organization_settings')
    .select('id')
    .eq('id', 'default')
    .maybeSingle();

  if (!existingSettings) {
    await supabase.from('organization_settings').insert({
      id: 'default',
      user_id: user.id,
      org_name: INITIAL_SETTINGS.orgName,
      address: INITIAL_SETTINGS.address,
      contact_email: INITIAL_SETTINGS.contactEmail,
      contact_phone: INITIAL_SETTINGS.contactPhone,
      day_start_time: INITIAL_SETTINGS.dayStartTime,
      closing_time: INITIAL_SETTINGS.closingTime,
      pending_sign_out_grace_minutes: INITIAL_SETTINGS.pendingSignOutGraceMinutes,
      operating_hours: INITIAL_SETTINGS.operatingHours,
      timezone: INITIAL_SETTINGS.timezone,
      welcome_message: INITIAL_SETTINGS.welcomeMessage,
      enabled_purposes: INITIAL_SETTINGS.enabledPurposes,
      notify_on_check_in: INITIAL_SETTINGS.notifyOnCheckIn,
      notify_on_overstay: INITIAL_SETTINGS.notifyOnOverstay,
      qr_auto_reset_seconds: INITIAL_SETTINGS.qrAutoResetSeconds,
      qr_require_phone: INITIAL_SETTINGS.qrRequirePhone,
    });
  }

  // Link auth_user_id and claim any pre-login QR visitor entries
  await supabase.rpc('claim_org_ownership_on_first_login');

  if (matchedStaff) {
    return mapStaffRow(matchedStaff);
  }

  return {
    id: user.id,
    name: INITIAL_STAFF_USERS[0].name,
    email: user.email || INITIAL_STAFF_USERS[0].email,
    role: 'Tech Team',
    status: 'Active',
    accessCodeHash: '',
    lastActive: 'Active',
  };
}

// ---------- ADMIN CRUD OPERATIONS ----------

export async function loadAdminDashboardData(): Promise<{
  visitors: VisitorRecord[];
  activity: ActivityEvent[];
  reportHistory: ReportHistoryItem[];
  settings: OrganizationSettings;
  staffUsers: StaffMember[];
}> {
  const [visitorsRes, activityRes, reportsRes, settingsRes, staffRes] = await Promise.all([
    supabase.from('visitors').select('*').order('check_in_time', { ascending: false }),
    supabase.from('activity_events').select('*').order('timestamp', { ascending: false }),
    supabase.from('report_history').select('*').order('generated_at', { ascending: false }),
    supabase.from('organization_settings').select('*').eq('id', 'default').maybeSingle(),
    supabase.from('staff_users').select('*').order('created_at', { ascending: true }),
  ]);

  return {
    visitors: ((visitorsRes.data as VisitorRow[] | null) ?? []).map(mapVisitorRow),
    activity: ((activityRes.data as ActivityRow[] | null) ?? []).map(mapActivityRow),
    reportHistory: ((reportsRes.data as ReportRow[] | null) ?? []).map(mapReportRow),
    settings: mapSettingsRow(settingsRes.data as SettingsRow | null),
    staffUsers:
      staffRes.data && (staffRes.data as StaffRow[]).length > 0
        ? (staffRes.data as StaffRow[]).map(mapStaffRow)
        : INITIAL_STAFF_USERS,
  };
}

export async function createAdminVisitorSignIn(
  payload: {
    fullName: string;
    email?: string;
    phoneNumber: string;
    purpose: VisitPurpose;
    customPurpose?: string;
  },
  actorName: string,
  userId: string
): Promise<{
  result: SignInResult;
  visitor?: VisitorRecord;
  activityEvent?: ActivityEvent;
}> {
  const normalizedPhone = normalizePhoneNumber(payload.phoneNumber);

  const { data: existingActive } = await supabase
    .from('visitors')
    .select('*')
    .eq('normalized_phone', normalizedPhone)
    .is('check_out_time', null)
    .maybeSingle();

  if (existingActive) {
    return {
      result: {
        ok: false,
        error:
          'You are already signed in and must sign out before starting another visit.',
        activeVisit: mapVisitorRow(existingActive as VisitorRow),
      },
    };
  }

  const nowIso = new Date().toISOString();
  const recordId = `REC-${Date.now().toString().slice(-6)}`;

  const { data: insertedVisitor, error: insertError } = await supabase
    .from('visitors')
    .insert({
      id: recordId,
      user_id: userId,
      full_name: payload.fullName,
      email: payload.email ?? null,
      phone_number: payload.phoneNumber,
      normalized_phone: normalizedPhone,
      purpose: payload.purpose,
      custom_purpose: payload.customPurpose ?? null,
      host_name: 'Front Desk',
      checked_in_by: actorName,
      check_in_time: nowIso,
      check_out_time: null,
      status: 'Inside',
    })
    .select()
    .single();

  if (insertError || !insertedVisitor) {
    throw new Error(insertError?.message || 'Failed to save visitor check-in.');
  }

  const actId = `ACT-${Date.now()}`;
  const { data: insertedActivity } = await supabase
    .from('activity_events')
    .insert({
      id: actId,
      user_id: userId,
      record_id: recordId,
      phone_number: payload.phoneNumber,
      visitor_name: payload.fullName,
      action: 'check_in',
      purpose: payload.purpose,
      custom_purpose: payload.customPurpose ?? null,
      actor_name: actorName,
      timestamp: nowIso,
    })
    .select()
    .single();

  const visitor = mapVisitorRow(insertedVisitor as VisitorRow);
  const activityEvent = insertedActivity
    ? mapActivityRow(insertedActivity as ActivityRow)
    : undefined;

  return {
    result: {
      ok: true,
      summary: {
        fullName: visitor.fullName,
        phoneNumber: visitor.phoneNumber,
        purpose: visitor.purpose,
        customPurpose: visitor.customPurpose,
        arrivalIso: visitor.checkInTime,
      },
    },
    visitor,
    activityEvent,
  };
}

export async function updateVisitorSignOut(
  target: VisitorRecord,
  actorName: string,
  userId: string
): Promise<{
  updatedVisitor: VisitorRecord;
  activityEvent?: ActivityEvent;
}> {
  const nowIso = new Date().toISOString();

  const { data: updatedRow, error } = await supabase
    .from('visitors')
    .update({
      check_out_time: nowIso,
      signed_out_by: actorName,
      status: 'Completed',
    })
    .eq('id', target.id)
    .is('check_out_time', null)
    .select()
    .single();

  if (error || !updatedRow) {
    throw new Error(error?.message || 'Failed to update visitor sign-out.');
  }

  const actId = `ACT-${Date.now()}`;
  const { data: insertedActivity } = await supabase
    .from('activity_events')
    .insert({
      id: actId,
      user_id: userId,
      record_id: target.id,
      phone_number: target.phoneNumber,
      visitor_name: target.fullName,
      action: 'check_out',
      purpose: target.purpose,
      custom_purpose: target.customPurpose ?? null,
      actor_name: actorName,
      timestamp: nowIso,
    })
    .select()
    .single();

  return {
    updatedVisitor: mapVisitorRow(updatedRow as VisitorRow),
    activityEvent: insertedActivity
      ? mapActivityRow(insertedActivity as ActivityRow)
      : undefined,
  };
}

export async function saveOrganizationSettingsToDb(
  next: OrganizationSettings,
  userId: string
): Promise<OrganizationSettings> {
  const { data, error } = await supabase
    .from('organization_settings')
    .upsert({
      id: 'default',
      user_id: userId,
      org_name: next.orgName,
      address: next.address,
      contact_email: next.contactEmail,
      contact_phone: next.contactPhone,
      day_start_time: next.dayStartTime,
      closing_time: next.closingTime,
      pending_sign_out_grace_minutes: next.pendingSignOutGraceMinutes,
      operating_hours: next.operatingHours,
      timezone: next.timezone,
      welcome_message: next.welcomeMessage,
      enabled_purposes: next.enabledPurposes,
      notify_on_check_in: next.notifyOnCheckIn,
      notify_on_overstay: next.notifyOnOverstay,
      qr_auto_reset_seconds: next.qrAutoResetSeconds,
      qr_require_phone: next.qrRequirePhone,
    })
    .select()
    .single();

  if (error || !data) {
    throw new Error(error?.message || 'Failed to save organization settings.');
  }

  return mapSettingsRow(data as SettingsRow);
}

export async function createReportHistoryToDb(
  item: ReportHistoryItem,
  userId: string
): Promise<ReportHistoryItem> {
  const { data, error } = await supabase
    .from('report_history')
    .insert({
      id: item.id,
      user_id: userId,
      title: item.title,
      cadence: item.cadence,
      period_label: item.periodLabel,
      generated_at: item.generatedAt,
      total_visitors: item.totalVisitors,
      avg_duration_minutes: item.avgDurationMinutes,
      format: item.format,
    })
    .select()
    .single();

  if (error || !data) {
    throw new Error(error?.message || 'Failed to save report history.');
  }
  return mapReportRow(data as ReportRow);
}

export async function createStaffMemberToDb(
  member: StaffMember,
  userId: string
): Promise<StaffMember> {
  const { data, error } = await supabase
    .from('staff_users')
    .insert({
      id: member.id,
      user_id: userId,
      name: member.name,
      email: member.email,
      role: member.role,
      status: member.status,
      last_active: member.lastActive,
    })
    .select()
    .single();

  if (error || !data) {
    throw new Error(error?.message || 'Failed to add staff member.');
  }
  return mapStaffRow(data as StaffRow);
}

export async function deleteStaffMemberFromDb(id: string): Promise<void> {
  const { error } = await supabase.from('staff_users').delete().eq('id', id);
  if (error) {
    throw new Error(error.message || 'Failed to remove staff member.');
  }
}

export async function clearVisitorLogsFromDb(): Promise<void> {
  const [actErr, repErr] = await Promise.all([
    supabase.from('activity_events').delete().neq('id', ''),
    supabase.from('report_history').delete().neq('id', ''),
  ]);
  if (actErr.error) throw new Error(actErr.error.message);
  if (repErr.error) throw new Error(repErr.error.message);

  const { error: visErr } = await supabase.from('visitors').delete().neq('id', '');
  if (visErr) throw new Error(visErr.message);
}
