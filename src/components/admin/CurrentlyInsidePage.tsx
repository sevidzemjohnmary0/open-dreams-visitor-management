import { useMemo, useState } from 'react';
import { Search, LogOut, Clock, UserCheck, AlertCircle, UserPlus } from 'lucide-react';
import { PURPOSE_OPTIONS } from '../../constants/brand';
import { OrganizationSettings, VisitPurpose, VisitorRecord } from '../../types/visitor';
import {
  computeEffectiveVisitorStatus,
  formatDateShort,
  formatDuration,
  formatPurposeLabel,
  formatTime,
  getCutoffLabel,
  getDurationMinutes,
} from '../../utils/formatters';
import { StatusIndicator } from '../common/StatusIndicator';

interface CurrentlyInsidePageProps {
  visitors: VisitorRecord[];
  settings: OrganizationSettings;
  nowTick: Date;
  onSelectVisitor: (visitor: VisitorRecord) => void;
  onSignOutVisitor: (visitorId: string) => void;
  onOpenRegisterVisitor: () => void;
}

export function CurrentlyInsidePage({
  visitors,
  settings,
  nowTick,
  onSelectVisitor,
  onSignOutVisitor,
  onOpenRegisterVisitor,
}: CurrentlyInsidePageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [purposeFilter, setPurposeFilter] = useState<'all' | VisitPurpose>('all');
  const [statusTab, setStatusTab] = useState<'all' | 'Inside' | 'Pending Sign-Out'>('all');

  const activeVisitors = useMemo(() => {
    return visitors
      .filter((v) => !v.checkOutTime && v.status !== 'Completed')
      .map((v) => ({
        record: v,
        effectiveStatus: computeEffectiveVisitorStatus(v, settings, nowTick),
      }));
  }, [visitors, settings, nowTick]);

  const filteredActive = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const qDigits = searchQuery.replace(/\D/g, '');
    return activeVisitors.filter(({ record: v, effectiveStatus }) => {
      if (statusTab !== 'all' && effectiveStatus !== statusTab) return false;
      if (purposeFilter !== 'all' && v.purpose !== purposeFilter) return false;
      if (q) {
        return (
          v.fullName.toLowerCase().includes(q) ||
          (v.email?.toLowerCase().includes(q) ?? false) ||
          v.id.toLowerCase().includes(q) ||
          v.phoneNumber.toLowerCase().includes(q) ||
          v.normalizedPhone.toLowerCase().includes(q) ||
          (qDigits.length >= 3 && v.normalizedPhone.replace(/\D/g, '').includes(qDigits)) ||
          (v.customPurpose?.toLowerCase().includes(q) ?? false)
        );
      }
      return true;
    });
  }, [activeVisitors, searchQuery, purposeFilter, statusTab]);

  const nominalInsideCount = activeVisitors.filter(
    (item) => item.effectiveStatus === 'Inside'
  ).length;
  const pendingSignOutCount = activeVisitors.filter(
    (item) => item.effectiveStatus === 'Pending Sign-Out'
  ).length;
  const longestStayMinutes = activeVisitors.reduce((max, { record: v }) => {
    const mins = getDurationMinutes(v.checkInTime, v.checkOutTime, nowTick);
    return mins > max ? mins : max;
  }, 0);

  const cutoffLabel = getCutoffLabel(settings.closingTime, settings.pendingSignOutGraceMinutes);

  return (
    <div className="space-y-6">
      {/* Active Occupancy Summary Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-[#64748B]">Total Active Visits</div>
            <div className="text-2xl font-bold text-[#10234F] tabular-nums mt-1">
              {activeVisitors.length}
            </div>
            <div className="text-xs text-[#64748B] mt-1">
              {nominalInsideCount} checked in · {pendingSignOutCount} pending
            </div>
          </div>
          <div className="w-10 h-10 rounded-lg bg-[#1E5D9F]/10 text-[#1E5D9F] flex items-center justify-center shrink-0">
            <UserCheck className="w-5 h-5" aria-hidden="true" />
          </div>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-[#64748B]">Pending Sign-Outs</div>
            <div className="text-2xl font-bold text-[#10234F] tabular-nums mt-1">
              {pendingSignOutCount}
            </div>
            <div className="text-xs text-[#64748B] mt-1">
              {settings.notifyOnOverstay ? `Flagged after ${cutoffLabel}` : 'Alerts disabled'}
            </div>
          </div>
          <div className="w-10 h-10 rounded-lg bg-[#F5C400]/20 text-[#B45309] flex items-center justify-center shrink-0">
            <AlertCircle className="w-5 h-5" aria-hidden="true" />
          </div>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-[#64748B]">Longest Active Stay</div>
            <div className="text-2xl font-bold text-[#10234F] tabular-nums mt-1">
              {activeVisitors.length > 0 ? formatDuration(longestStayMinutes) : '—'}
            </div>
            <div className="text-xs text-[#64748B] mt-1">Current front-desk high</div>
          </div>
          <div className="w-10 h-10 rounded-lg bg-[#F5F8FC] text-[#10234F] flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5" aria-hidden="true" />
          </div>
        </div>
      </section>

      {/* Search & Controls */}
      <section className="bg-white border border-[#E2E8F0] rounded-xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search
            className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search active visitors by name or phone..."
            aria-label="Search currently inside visitors"
            className="w-full h-10 pl-10 pr-4 text-sm bg-[#F5F8FC] border border-[#E2E8F0] rounded-lg text-[#10234F] placeholder:text-[#64748B] focus:outline-none focus:bg-white focus:border-[#1E5D9F] transition-colors"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center p-1 bg-[#F5F8FC] border border-[#E2E8F0] rounded-lg">
            {(['all', 'Inside', 'Pending Sign-Out'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusTab(tab)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  statusTab === tab
                    ? 'bg-white text-[#10234F] shadow-xs'
                    : 'text-[#64748B] hover:text-[#10234F]'
                }`}
              >
                {tab === 'all' ? 'All Active' : tab}
              </button>
            ))}
          </div>

          <select
            value={purposeFilter}
            onChange={(e) => setPurposeFilter(e.target.value as 'all' | VisitPurpose)}
            aria-label="Filter active visits by purpose"
            className="h-10 px-3 text-sm bg-white border border-[#E2E8F0] rounded-lg text-[#10234F] focus:outline-none focus:border-[#1E5D9F]"
          >
            <option value="all">All Purposes</option>
            {PURPOSE_OPTIONS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={onOpenRegisterVisitor}
            className="h-10 px-3.5 inline-flex items-center gap-2 text-sm font-medium text-white bg-[#1E5D9F] hover:bg-[#174B82] rounded-lg transition-colors whitespace-nowrap"
          >
            <UserPlus className="w-4 h-4 text-[#F5C400]" aria-hidden="true" />
            <span>Register Visitor</span>
          </button>
        </div>
      </section>

      {/* Active Visitors Table */}
      <section className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F5F8FC]/70 text-xs font-medium text-[#64748B]">
                <th className="py-3.5 px-5 whitespace-nowrap">Date</th>
                <th className="py-3.5 px-4 whitespace-nowrap">Name</th>
                <th className="py-3.5 px-4 whitespace-nowrap">Purpose of Visit</th>
                <th className="py-3.5 px-4 whitespace-nowrap">Phone Number</th>
                <th className="py-3.5 px-4 whitespace-nowrap">Time In</th>
                <th className="py-3.5 px-4 whitespace-nowrap">Status</th>
                <th className="py-3.5 px-5 text-right whitespace-nowrap">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-sm">
              {filteredActive.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 px-6 text-center">
                    <div className="text-sm font-medium text-[#10234F]">
                      No active visitors match your view
                    </div>
                    <p className="text-xs text-[#64748B] mt-1">
                      Visitors who sign in will appear here until they sign out.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredActive.map(({ record: visitor, effectiveStatus }) => (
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
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <StatusIndicator status={effectiveStatus} />
                    </td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSignOutVisitor(visitor.id);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#1E5D9F] rounded-lg hover:bg-[#174B82] transition-colors"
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
      </section>
    </div>
  );
}
