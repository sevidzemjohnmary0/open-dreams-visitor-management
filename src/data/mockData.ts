import { ORG_DEFAULTS, PURPOSE_OPTIONS } from '../constants/brand';
import {
  ActivityEvent,
  OrganizationSettings,
  ReportHistoryItem,
  StaffMember,
  VisitorRecord,
} from '../types/visitor';
export const INITIAL_VISITORS: VisitorRecord[] = [];

export const INITIAL_ACTIVITY: ActivityEvent[] = [];

export const INITIAL_REPORT_HISTORY: ReportHistoryItem[] = [];

export const INITIAL_STAFF_USERS: StaffMember[] = [
  {
    id: 'staff-tech',
    name: 'Open Dreams Tech Team',
    email: ORG_DEFAULTS.email,
    role: 'Tech Team',
    status: 'Active',
    accessCodeHash: '',
    lastActive: 'Full system access',
  },
];

export const INITIAL_SETTINGS: OrganizationSettings = {
  orgName: ORG_DEFAULTS.name,
  address: ORG_DEFAULTS.address,
  contactEmail: ORG_DEFAULTS.email,
  contactPhone: ORG_DEFAULTS.phone,
  dayStartTime: ORG_DEFAULTS.dayStartTime,
  closingTime: ORG_DEFAULTS.closingTime,
  pendingSignOutGraceMinutes: ORG_DEFAULTS.pendingSignOutGraceMinutes,
  operatingHours: ORG_DEFAULTS.operatingHours,
  timezone: ORG_DEFAULTS.timezone,
  welcomeMessage: ORG_DEFAULTS.welcomeMessage,
  enabledPurposes: [...PURPOSE_OPTIONS],
  notifyOnCheckIn: true,
  notifyOnOverstay: true,
  qrAutoResetSeconds: 20,
  qrRequirePhone: true,
};
