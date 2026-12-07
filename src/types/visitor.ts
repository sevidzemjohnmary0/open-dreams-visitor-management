export type VisitPurpose =
  | 'Applications'
  | 'Inquiries'
  | 'Delivery'
  | 'Consultation'
  | 'Meeting'
  | 'Event'
  | 'Other';

export type VisitorStatus = 'Inside' | 'Completed' | 'Pending Sign-Out';

export interface VisitorRecord {
  id: string; // Internal unique database record ID (hidden from visitors)
  fullName: string;
  email?: string;
  phoneNumber: string; // E.164 phone number entered by visitor
  normalizedPhone: string; // Normalized lookup key (e.g., +237676836547)
  purpose: VisitPurpose;
  customPurpose?: string;
  hostName: string;
  notes?: string;
  checkedInBy?: string;
  signedOutBy?: string;
  checkInTime: string; // ISO string
  checkOutTime: string | null; // ISO string or null
  status: VisitorStatus;
}

export interface ActivityEvent {
  id: string;
  recordId: string;
  phoneNumber: string;
  visitorName: string;
  action: 'check_in' | 'check_out' | 'pending_alert';
  purpose: VisitPurpose;
  customPurpose?: string;
  actorName?: string;
  timestamp: string; // ISO string
}

export interface WeeklyTrafficPoint {
  day: string;
  shortDate: string;
  visitors: number;
  completed: number;
  peakHour: string;
}

export interface ReportHistoryItem {
  id: string;
  title: string;
  cadence: 'Weekly' | 'Monthly';
  periodLabel: string;
  generatedAt: string;
  totalVisitors: number;
  avgDurationMinutes: number;
  format: 'CSV' | 'Summary';
}

export type StaffRole =
  | 'Tech Team'
  | 'National Coordinator'
  | 'Regional Coordinator'
  | 'Logistics Coordinator'
  | (string & {});

export interface StaffMember {
  id: string;
  name: string;
  email: string;
  role: StaffRole;
  status: 'Active' | 'Invited';
  accessCodeHash: string;
  lastActive: string;
}

export interface OrganizationSettings {
  orgName: string;
  address: string;
  contactEmail: string;
  contactPhone: string;
  dayStartTime: string; // 24-hour HH:mm, e.g. '08:00'
  closingTime: string; // 24-hour HH:mm, e.g. '17:00'
  pendingSignOutGraceMinutes: number; // Minutes past closingTime before flagging Pending Sign-Out
  operatingHours: string;
  timezone: string;
  welcomeMessage: string;
  enabledPurposes: VisitPurpose[];
  notifyOnCheckIn: boolean;
  notifyOnOverstay: boolean;
  qrAutoResetSeconds: number;
  qrRequirePhone: boolean;
}
