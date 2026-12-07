import { useMemo, useState } from 'react';
import {
  Users,
  UserCheck,
  CheckCircle2,
  Clock,
  ArrowRight,
  LogIn,
  LogOut,
  AlertCircle,
  QrCode,
  UserPlus,
} from 'lucide-react';
import { ActivityEvent, OrganizationSettings, VisitorRecord } from '../../types/visitor';
import {
  buildWeeklyTrafficSeries,
  computeEffectiveVisitorStatus,
  formatDateShort,
  formatPurposeLabel,
  formatRelativeTime,
  formatTime,
  getCutoffLabel,
  isSameDay,
} from '../../utils/formatters';
import { WeeklyTrafficChart } from './WeeklyTrafficChart';
import { CollapsibleSection } from '../common/CollapsibleSection';
import { AdminPage } from './AdminLayout';

interface DashboardPageProps {
  visitors: VisitorRecord[];
  activity: ActivityEvent[];
  settings: OrganizationSettings;
  nowTick: Date;
  onSelectVisitor: (visitor: VisitorRecord) => void;
  onNavigate: (page: AdminPage) => void;
  onOpenVisitorPortal: () => void;
  onOpenRegisterVisitor: () => void;
  onSignOutVisitor: (visitorId: string) => void;
}

export function DashboardPage({
  visitors,
  activity,
  settings,
  nowTick,
  onSelectVisitor,
  onNavigate,
  onOpenVisitorPortal,
  onOpenRegisterVisitor,
  onSignOutVisitor,
}: DashboardPageProps) {
  const [trafficWeek, setTrafficWeek] = useState<'this' | 'last'>('this');

  const todaysVisitors = useMemo(
    () => visitors.filter((v) => isSameDay(v.checkInTime, nowTick)),
    [visitors, nowTick]
  );

  const activeVisitors = useMemo(
    () => visitors.filter((v) => !v.checkOutTime && v.status !== 'Completed'),
    [visitors]
  );

  const pendingSignOuts = useMemo(
    () =>
      activeVisitors.filter(
        (v) => computeEffectiveVisitorStatus(v, settings, nowTick) === 'Pending Sign-Out'
      ),
    [activeVisitors, settings, nowTick]
  );

  const completedToday = todaysVisitors.filter((v) => Boolean(v.checkOutTime));
  const cutoffLabel = getCutoffLabel(settings.closingTime, settings.pendingSignOutGraceMinutes);

  const chartData = useMemo(
    () => buildWeeklyTrafficSeries(visitors, trafficWeek === 'this' ? 0 : -1, nowTick),
    [visitors, trafficWeek, nowTick]
  );

  const stats = [
    {
      label: "Today's Visitors",
      value: todaysVisitors.length,
      note: 'Signed in today',
      icon: Users,
      accent: 'text-[#1E5D9F] bg-[#1E5D9F]/10',
      target: 'visitors' as AdminPage,
    },
    {
      label: 'Currently Inside',
      value: activeVisitors.length,
      note: 'Active on site',
      icon: UserCheck,
      accent: 'text-[#15803D] bg-[#15803D]/10',
      target: 'inside' as AdminPage,
    },
    {
      label: 'Signed Out Today',
      value: completedToday.length,
      note: 'Completed visits',
      icon: CheckCircle2,
      accent: 'text-[#10234F] bg-[#10234F]/8',
      target: 'visitors' as AdminPage,
    },
    {
      label: 'Pending Sign-Outs',
      value: pendingSignOuts.length,
      note: settings.notifyOnOverstay ? `Alerts after ${cutoffLabel}` : 'Alerts off',
      icon: Clock,
      accent:
        pendingSignOuts.length > 0
          ? 'text-[#B45309] bg-[#F5C400]/25'
          : 'text-[#64748B] bg-[#F5F8FC]',
      target: 'inside' as AdminPage,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <p className="text-sm text-[#64748B]">
          {settings.address} · {settings.operatingHours}
        </p>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenRegisterVisitor}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#1E5D9F] rounded-lg hover:bg-[#174B82] focus-visible:outline-2 focus-visible:outline-[#1E5D9F] transition-colors whitespace-nowrap"
          >
            <UserPlus className="w-4 h-4 text-[#F5C400]" aria-hidden="true" />
            <span>Register Visitor</span>
          </button>
          <button
            type="button"
            onClick={onOpenVisitorPortal}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-[#10234F] bg-white border border-[#E2E8F0] rounded-lg hover:bg-[#F5F8FC] focus-visible:outline-2 focus-visible:outline-[#1E5D9F] transition-colors whitespace-nowrap"
          >
            <QrCode className="w-4 h-4 text-[#1E5D9F]" aria-hidden="true" />
            <span>Visitor Portal</span>
          </button>
        </div>
      </div>

      {/* Summary Metrics */}
      <section
        aria-label="Key Visitor Metrics"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
      >
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <button
              key={stat.label}
              type="button"
              onClick={() => onNavigate(stat.target)}
              className="text-left bg-white border border-[#E2E8F0] rounded-xl p-5 hover:border-[#1E5D9F]/50 focus-visible:outline-2 focus-visible:outline-[#1E5D9F] transition-colors"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm font-medium text-[#64748B]">{stat.label}</span>
                <span
                  className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${stat.accent}`}
                >
                  <Icon className="w-[18px] h-[18px]" aria-hidden="true" />
                </span>
              </div>
              <div className="mt-3 text-3xl font-bold text-[#10234F] tabular-nums tracking-tight">
                {stat.value}
              </div>
              <div className="mt-1 text-xs text-[#64748B]">{stat.note}</div>
            </button>
          );
        })}
      </section>

      {/* Primary Section: Today's Visitor Records */}
      <section className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[#10234F]">
              Today&apos;s Visitor Records
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Click a row to inspect details or record a sign-out
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('visitors')}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1E5D9F] hover:text-[#10234F] transition-colors self-start sm:self-auto whitespace-nowrap"
          >
            <span>All Visitor Records</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F5F8FC]/70 text-xs font-medium text-[#64748B]">
                <th className="py-3 px-5 whitespace-nowrap">Date</th>
                <th className="py-3 px-4 whitespace-nowrap">Name</th>
                <th className="py-3 px-4 whitespace-nowrap">Email</th>
                <th className="py-3 px-4 whitespace-nowrap">Purpose of Visit</th>
                <th className="py-3 px-4 whitespace-nowrap">Phone Number</th>
                <th className="py-3 px-4 whitespace-nowrap">Time In</th>
                <th className="py-3 px-5 whitespace-nowrap">Time Out</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-sm">
              {todaysVisitors.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 px-6 text-center text-[#64748B]">
                    No visitors have signed in today yet.
                  </td>
                </tr>
              ) : (
                todaysVisitors.map((visitor) => {
                  const effStatus = computeEffectiveVisitorStatus(visitor, settings, nowTick);
                  return (
                    <tr
                      key={visitor.id}
                      onClick={() => onSelectVisitor(visitor)}
                      className="hover:bg-[#F5F8FC]/80 cursor-pointer transition-colors"
                    >
                      <td className="py-3.5 px-5 text-[#475569] tabular-nums whitespace-nowrap">
                        {formatDateShort(visitor.checkInTime)}
                      </td>
                      <td className="py-3.5 px-4 font-medium text-[#10234F] whitespace-nowrap">
                        {visitor.fullName}
                      </td>
                      <td className="py-3.5 px-4 text-[#475569] whitespace-nowrap">
                        {visitor.email || <span className="text-[#94A3B8]">—</span>}
                      </td>
                      <td className="py-3.5 px-4 text-[#475569] whitespace-nowrap">
                        {formatPurposeLabel(visitor.purpose, visitor.customPurpose)}
                      </td>
                      <td className="py-3.5 px-4 text-[#475569] tabular-nums whitespace-nowrap">
                        {visitor.phoneNumber}
                      </td>
                      <td className="py-3.5 px-4 text-[#475569] tabular-nums whitespace-nowrap">
                        {formatTime(visitor.checkInTime)}
                      </td>
                      <td className="py-3.5 px-5 text-[#475569] tabular-nums whitespace-nowrap">
                        {visitor.checkOutTime ? (
                          formatTime(visitor.checkOutTime)
                        ) : effStatus === 'Pending Sign-Out' ? (
                          <span className="text-[#B45309] font-medium">Pending Sign-Out</span>
                        ) : (
                          <span className="text-[#1E5D9F] font-medium">Still Inside</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Collapsible Secondary Sections */}
      <CollapsibleSection
        title="Currently Inside"
        subtitle={
          pendingSignOuts.length > 0
            ? `${pendingSignOuts.length} past ${cutoffLabel} cutoff`
            : 'Visitors currently on-site'
        }
        badgeText={`${activeVisitors.length} active`}
        defaultOpen={false}
        headerAction={
          <button
            type="button"
            onClick={() => onNavigate('inside')}
            className="text-xs font-medium text-[#1E5D9F] hover:underline whitespace-nowrap"
          >
            Manage Active
          </button>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F5F8FC]/70 text-xs font-medium text-[#64748B]">
                <th className="py-3 px-5 whitespace-nowrap">Date</th>
                <th className="py-3 px-4 whitespace-nowrap">Name</th>
                <th className="py-3 px-4 whitespace-nowrap">Purpose of Visit</th>
                <th className="py-3 px-4 whitespace-nowrap">Phone Number</th>
                <th className="py-3 px-4 whitespace-nowrap">Time In</th>
                <th className="py-3 px-5 text-right whitespace-nowrap">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-sm">
              {activeVisitors.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 px-6 text-center text-[#64748B]">
                    No active visitors right now.
                  </td>
                </tr>
              ) : (
                activeVisitors.map((visitor) => (
                  <tr
                    key={visitor.id}
                    onClick={() => onSelectVisitor(visitor)}
                    className="hover:bg-[#F5F8FC]/80 cursor-pointer transition-colors"
                  >
                    <td className="py-3.5 px-5 text-[#475569] tabular-nums whitespace-nowrap">
                      {formatDateShort(visitor.checkInTime)}
                    </td>
                    <td className="py-3.5 px-4 font-medium text-[#10234F] whitespace-nowrap">
                      {visitor.fullName}
                    </td>
                    <td className="py-3.5 px-4 text-[#475569] whitespace-nowrap">
                      {formatPurposeLabel(visitor.purpose, visitor.customPurpose)}
                    </td>
                    <td className="py-3.5 px-4 text-[#475569] tabular-nums whitespace-nowrap">
                      {visitor.phoneNumber}
                    </td>
                    <td className="py-3.5 px-4 text-[#475569] tabular-nums whitespace-nowrap">
                      {formatTime(visitor.checkInTime)}
                    </td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSignOutVisitor(visitor.id);
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-white bg-[#1E5D9F] rounded-lg hover:bg-[#174B82] transition-colors"
                      >
                        <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Sign Out</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </CollapsibleSection>

      <CollapsibleSection
        title="Recent Activity"
        subtitle="Check-in and sign-out events"
        badgeText={`${activity.length} events`}
        defaultOpen={false}
        headerAction={
          <button
            type="button"
            onClick={() => onNavigate('visitors')}
            className="text-xs font-medium text-[#1E5D9F] hover:underline whitespace-nowrap"
          >
            All Logs
          </button>
        }
      >
        <div className="divide-y divide-[#E2E8F0] px-5 sm:px-6">
          {activity.length === 0 ? (
            <div className="py-8 text-center text-sm text-[#64748B]">
              No activity recorded yet.
            </div>
          ) : (
            activity.slice(0, 8).map((event) => {
              const isCheckIn = event.action === 'check_in';
              const isAlert = event.action === 'pending_alert';
              return (
                <div key={event.id} className="py-3.5 flex items-start gap-3">
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                      isCheckIn
                        ? 'bg-[#1E5D9F]/10 text-[#1E5D9F]'
                        : isAlert
                          ? 'bg-[#F5C400]/20 text-[#B45309]'
                          : 'bg-[#F5F8FC] text-[#475569]'
                    }`}
                  >
                    {isCheckIn ? (
                      <LogIn className="w-4 h-4" aria-hidden="true" />
                    ) : isAlert ? (
                      <AlertCircle className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <LogOut className="w-4 h-4" aria-hidden="true" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-[#10234F] truncate">
                        {event.visitorName}
                      </span>
                      <span className="text-xs text-[#64748B] tabular-nums shrink-0">
                        {formatRelativeTime(event.timestamp, nowTick)}
                      </span>
                    </div>
                    <div className="text-xs text-[#64748B] mt-0.5 flex flex-wrap items-center gap-1.5">
                      <span>
                        {isCheckIn
                          ? 'Signed in'
                          : isAlert
                            ? 'Pending sign-out'
                            : 'Signed out'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{formatPurposeLabel(event.purpose, event.customPurpose)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono text-[11px] tabular-nums">
                        {event.phoneNumber}
                      </span>
                      {event.actorName && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>by {event.actorName}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </CollapsibleSection>

      <CollapsibleSection
        title="Weekly Visitor Traffic"
        subtitle="Check-ins by day of the week"
        defaultOpen={false}
      >
        <div className="p-5 sm:p-6 space-y-4">
          <div className="flex justify-end">
            <div className="inline-flex items-center p-1 bg-[#F5F8FC] border border-[#E2E8F0] rounded-lg">
              <button
                type="button"
                onClick={() => setTrafficWeek('this')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  trafficWeek === 'this'
                    ? 'bg-white text-[#10234F] shadow-xs'
                    : 'text-[#64748B] hover:text-[#10234F]'
                }`}
              >
                This Week
              </button>
              <button
                type="button"
                onClick={() => setTrafficWeek('last')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  trafficWeek === 'last'
                    ? 'bg-white text-[#10234F] shadow-xs'
                    : 'text-[#64748B] hover:text-[#10234F]'
                }`}
              >
                Last Week
              </button>
            </div>
          </div>

          <WeeklyTrafficChart data={chartData} height={220} />
        </div>
      </CollapsibleSection>
    </div>
  );
}
