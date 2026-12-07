import {
  OrganizationSettings,
  VisitPurpose,
  VisitorRecord,
  VisitorStatus,
  WeeklyTrafficPoint,
} from '../types/visitor';
import { sanitizeCsvCell } from './security';

export function formatTime(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

export function formatTime24To12(hhmm: string): string {
  const [rawH, rawM] = hhmm.split(':').map(Number);
  if (Number.isNaN(rawH) || Number.isNaN(rawM)) return hhmm;
  const period = rawH >= 12 ? 'PM' : 'AM';
  const hour12 = rawH % 12 === 0 ? 12 : rawH % 12;
  return `${hour12}:${String(rawM).padStart(2, '0')} ${period}`;
}

export function getCutoffLabel(closingTime: string, graceMinutes: number): string {
  const [rawH, rawM] = closingTime.split(':').map(Number);
  if (Number.isNaN(rawH) || Number.isNaN(rawM)) return closingTime;
  const totalMinutes = rawH * 60 + rawM + Math.max(0, graceMinutes);
  const wrappedMinutes = ((totalMinutes % 1440) + 1440) % 1440;
  const h = Math.floor(wrappedMinutes / 60);
  const m = wrappedMinutes % 60;
  return formatTime24To12(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`);
}

export function formatDateShort(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatDateTime(iso: string): string {
  return `${formatDateShort(iso)} · ${formatTime(iso)}`;
}

export function getLocalDateInputValue(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getDurationMinutes(
  checkInIso: string,
  checkOutIso: string | null,
  referenceNow?: Date
): number {
  const start = new Date(checkInIso).getTime();
  const end = checkOutIso
    ? new Date(checkOutIso).getTime()
    : referenceNow
      ? referenceNow.getTime()
      : Date.now();
  return Math.max(1, Math.round((end - start) / 60000));
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) {
    return `${minutes}m`;
  }
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`;
}

export function formatRelativeTime(iso: string, referenceNow?: Date): string {
  const diffMs = (referenceNow ? referenceNow.getTime() : Date.now()) - new Date(iso).getTime();
  const mins = Math.max(0, Math.floor(diffMs / 60000));
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export function isSameDay(iso: string, targetDate: Date): boolean {
  const d = new Date(iso);
  return (
    d.getFullYear() === targetDate.getFullYear() &&
    d.getMonth() === targetDate.getMonth() &&
    d.getDate() === targetDate.getDate()
  );
}

export function isSameDateInput(iso: string, dateInput: string): boolean {
  if (!dateInput) return true;
  const parts = dateInput.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return true;
  const [year, month, day] = parts;
  const d = new Date(iso);
  return d.getFullYear() === year && d.getMonth() === month - 1 && d.getDate() === day;
}

export function computeVisitorCutoffMs(
  checkInIso: string,
  settings: Pick<OrganizationSettings, 'closingTime' | 'pendingSignOutGraceMinutes'>
): number {
  const checkInDate = new Date(checkInIso);
  const checkInMs = checkInDate.getTime();
  const [rawH, rawM] = (settings.closingTime || '17:00').split(':').map(Number);
  const closeH = Number.isNaN(rawH) ? 17 : rawH;
  const closeM = Number.isNaN(rawM) ? 0 : rawM;
  const graceMs = Math.max(0, settings.pendingSignOutGraceMinutes ?? 10) * 60000;

  const dayClosing = new Date(checkInDate);
  dayClosing.setHours(closeH, closeM, 0, 0);
  const dayCutoffMs = dayClosing.getTime() + graceMs;

  // If visitor signed in after the day's cutoff, wait the grace window from arrival
  if (checkInMs > dayCutoffMs) {
    return checkInMs + Math.max(graceMs, 60000);
  }
  return dayCutoffMs;
}

export function computeEffectiveVisitorStatus(
  visitor: Pick<VisitorRecord, 'checkInTime' | 'checkOutTime' | 'status'>,
  settings: Pick<OrganizationSettings, 'closingTime' | 'pendingSignOutGraceMinutes' | 'notifyOnOverstay'>,
  referenceNow?: Date
): VisitorStatus {
  if (visitor.checkOutTime || visitor.status === 'Completed') {
    return 'Completed';
  }
  if (!settings.notifyOnOverstay) {
    return 'Inside';
  }
  const nowMs = referenceNow ? referenceNow.getTime() : Date.now();
  const cutoffMs = computeVisitorCutoffMs(visitor.checkInTime, settings);
  return nowMs >= cutoffMs ? 'Pending Sign-Out' : 'Inside';
}

export function formatPurposeLabel(purpose: VisitPurpose, customPurpose?: string): string {
  if (purpose === 'Other' && customPurpose?.trim()) {
    return `Other — ${customPurpose.trim()}`;
  }
  return purpose;
}

export function getPhoneValidationError(phone: string): string | null {
  const trimmed = phone.trim();
  if (!trimmed) {
    return 'Please enter your phone number.';
  }

  const normalized = normalizePhoneNumber(trimmed);
  const digits = normalized.replace(/\D/g, '');

  if (normalized.startsWith('+237')) {
    const national = normalized.slice(4);
    if (!/^[62]\d{8}$/.test(national)) {
      return 'For Cameroon (+237), enter 9 digits starting with 6 (mobile) or 2 (landline), e.g., 676 83 65 47.';
    }
    return null;
  }

  if (!/^\+[1-9]\d{6,14}$/.test(normalized) && (digits.length < 7 || digits.length > 15)) {
    return 'Please enter a valid international phone number.';
  }

  if (digits.length < 7 || digits.length > 15) {
    return 'Please enter a valid phone number (7 to 15 digits).';
  }

  return null;
}

export function validatePhoneNumber(phone: string): boolean {
  return getPhoneValidationError(phone) === null;
}

/**
 * Normalizes phone numbers so different formatting styles
 * (e.g. "+237 676 836 547", "237-676-836-547", "00237676836547", "676 836 547")
 * resolve to the same lookup identity.
 */
export function normalizePhoneNumber(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';

  const hasPlus = trimmed.startsWith('+');
  const digitsOnly = trimmed.replace(/\D/g, '');
  if (!digitsOnly) return '';

  if (trimmed.startsWith('00')) {
    return `+${digitsOnly.slice(2)}`;
  }

  if (hasPlus) {
    return `+${digitsOnly}`;
  }

  // Handle Cameroon country code without leading '+'
  if (digitsOnly.startsWith('237') && digitsOnly.length === 12) {
    return `+${digitsOnly}`;
  }

  // Handle 9-digit local Cameroon mobile/landline number (e.g., 676836547)
  if (digitsOnly.length === 9 && (digitsOnly.startsWith('6') || digitsOnly.startsWith('2'))) {
    return `+237${digitsOnly}`;
  }

  return digitsOnly;
}

export function phoneNumbersMatch(input: string, storedPhoneOrNormalized: string): boolean {
  const a = normalizePhoneNumber(input);
  const b = normalizePhoneNumber(storedPhoneOrNormalized);
  if (!a || !b) return false;
  if (a === b) return true;
  return a.replace(/\D/g, '') === b.replace(/\D/g, '');
}

function getPeakHourLabel(items: VisitorRecord[]): string {
  if (items.length === 0) return '—';
  const hourCounts: Record<number, number> = {};
  for (const v of items) {
    const h = new Date(v.checkInTime).getHours();
    hourCounts[h] = (hourCounts[h] || 0) + 1;
  }
  let bestHour = 8;
  let bestCount = -1;
  for (const [hStr, count] of Object.entries(hourCounts)) {
    if (count > bestCount) {
      bestCount = count;
      bestHour = Number(hStr);
    }
  }
  const period = bestHour >= 12 ? 'PM' : 'AM';
  const h12 = bestHour % 12 === 0 ? 12 : bestHour % 12;
  return `${h12}:00 ${period}`;
}

export function buildWeeklyTrafficSeries(
  visitors: VisitorRecord[],
  weekOffset = 0,
  referenceNow = new Date()
): WeeklyTrafficPoint[] {
  const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const current = new Date(referenceNow);
  const jsDay = current.getDay(); // 0=Sun..6=Sat
  const diffToMonday = jsDay === 0 ? -6 : 1 - jsDay;
  const monday = new Date(current);
  monday.setDate(current.getDate() + diffToMonday + weekOffset * 7);
  monday.setHours(0, 0, 0, 0);

  return dayNames.map((day, idx) => {
    const target = new Date(monday);
    target.setDate(monday.getDate() + idx);
    const dayVisitors = visitors.filter((v) => isSameDay(v.checkInTime, target));
    const completed = dayVisitors.filter((v) => Boolean(v.checkOutTime)).length;
    const shortDate = target.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    return {
      day,
      shortDate,
      visitors: dayVisitors.length,
      completed,
      peakHour: getPeakHourLabel(dayVisitors),
    };
  });
}

export function buildMonthlyTrafficSeries(
  visitors: VisitorRecord[],
  referenceNow = new Date()
): WeeklyTrafficPoint[] {
  const points: WeeklyTrafficPoint[] = [];
  for (let w = 3; w >= 0; w--) {
    const end = new Date(referenceNow);
    end.setDate(referenceNow.getDate() - w * 7);
    end.setHours(23, 59, 59, 999);
    const start = new Date(end);
    start.setDate(end.getDate() - 6);
    start.setHours(0, 0, 0, 0);

    const bucketVisitors = visitors.filter((v) => {
      const dt = new Date(v.checkInTime);
      return dt >= start && dt <= end;
    });
    const completed = bucketVisitors.filter((v) => Boolean(v.checkOutTime)).length;
    const startLabel = start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const endLabel = end.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    points.push({
      day: w === 0 ? 'Current' : `Week ${4 - w}`,
      shortDate: `${startLabel}–${endLabel}`,
      visitors: bucketVisitors.length,
      completed,
      peakHour: getPeakHourLabel(bucketVisitors),
    });
  }
  return points;
}

export function exportVisitorsToCsv(
  filename: string,
  rows: Array<{
    fullName: string;
    email?: string;
    phoneNumber: string;
    purpose: VisitPurpose;
    customPurpose?: string;
    checkInTime: string;
    checkOutTime: string | null;
  }>
): void {
  const headers = [
    'Date',
    'Name',
    'Email',
    'Purpose of Visit',
    'Phone Number',
    'Time In',
    'Time Out',
  ];

  const escapeCell = (value: string) => {
    const safe = sanitizeCsvCell(value);
    return `"${safe.replace(/"/g, '""')}"`;
  };

  const csvRows = [
    headers.map(escapeCell).join(','),
    ...rows.map((r) =>
      [
        formatDateShort(r.checkInTime),
        r.fullName,
        r.email?.trim() || '',
        formatPurposeLabel(r.purpose, r.customPurpose),
        r.phoneNumber,
        formatTime(r.checkInTime),
        r.checkOutTime ? formatTime(r.checkOutTime) : '',
      ]
        .map(escapeCell)
        .join(',')
    ),
  ];

  const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
