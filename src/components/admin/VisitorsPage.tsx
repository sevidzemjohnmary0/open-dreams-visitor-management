import { useMemo, useState } from 'react';
import {
  Search,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  Download,
  RotateCcw,
  UserPlus,
} from 'lucide-react';
import { PURPOSE_OPTIONS } from '../../constants/brand';
import {
  OrganizationSettings,
  VisitPurpose,
  VisitorRecord,
  VisitorStatus,
} from '../../types/visitor';
import {
  computeEffectiveVisitorStatus,
  exportVisitorsToCsv,
  formatDateShort,
  formatPurposeLabel,
  formatTime,
  getLocalDateInputValue,
  isSameDateInput,
  isSameDay,
} from '../../utils/formatters';

interface VisitorsPageProps {
  visitors: VisitorRecord[];
  settings: OrganizationSettings;
  nowTick: Date;
  onSelectVisitor: (visitor: VisitorRecord) => void;
  onOpenRegisterVisitor: () => void;
}

type DateFilter = 'all' | 'today' | 'yesterday' | 'week' | 'custom';
type SortField = 'fullName' | 'checkInTime';
type SortDir = 'asc' | 'desc';

const PAGE_SIZE = 10;

export function VisitorsPage({
  visitors,
  settings,
  nowTick,
  onSelectVisitor,
  onOpenRegisterVisitor,
}: VisitorsPageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFilter, setDateFilter] = useState<DateFilter>('all');
  const [customDate, setCustomDate] = useState(() => getLocalDateInputValue());
  const [purposeFilter, setPurposeFilter] = useState<'all' | VisitPurpose>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | VisitorStatus>('all');
  const [sortField, setSortField] = useState<SortField>('checkInTime');
  const [sortDir, setSortDir] = useState<SortDir>('desc');
  const [currentPage, setCurrentPage] = useState(1);

  const filteredAndSorted = useMemo(() => {
    const today = new Date(nowTick);
    const yesterday = new Date(nowTick);
    yesterday.setDate(today.getDate() - 1);
    const weekAgo = new Date(nowTick);
    weekAgo.setDate(today.getDate() - 7);

    const q = searchQuery.trim().toLowerCase();
    const qDigits = searchQuery.replace(/\D/g, '');

    const filtered = visitors.filter((v) => {
      if (q) {
        const matchesQuery =
          v.fullName.toLowerCase().includes(q) ||
          (v.email?.toLowerCase().includes(q) ?? false) ||
          v.id.toLowerCase().includes(q) ||
          v.phoneNumber.toLowerCase().includes(q) ||
          v.normalizedPhone.toLowerCase().includes(q) ||
          (qDigits.length >= 3 && v.normalizedPhone.replace(/\D/g, '').includes(qDigits)) ||
          (v.customPurpose?.toLowerCase().includes(q) ?? false);
        if (!matchesQuery) return false;
      }

      if (purposeFilter !== 'all' && v.purpose !== purposeFilter) {
        return false;
      }

      const effectiveStatus = computeEffectiveVisitorStatus(v, settings, nowTick);
      if (statusFilter !== 'all' && effectiveStatus !== statusFilter) {
        return false;
      }

      if (dateFilter === 'today' && !isSameDay(v.checkInTime, today)) {
        return false;
      }
      if (dateFilter === 'yesterday' && !isSameDay(v.checkInTime, yesterday)) {
        return false;
      }
      if (dateFilter === 'week' && new Date(v.checkInTime) < weekAgo) {
        return false;
      }
      if (dateFilter === 'custom' && !isSameDateInput(v.checkInTime, customDate)) {
        return false;
      }

      return true;
    });

    return [...filtered].sort((a, b) => {
      let cmp = 0;
      if (sortField === 'fullName') {
        cmp = a.fullName.localeCompare(b.fullName);
      } else {
        cmp = new Date(a.checkInTime).getTime() - new Date(b.checkInTime).getTime();
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [
    visitors,
    settings,
    nowTick,
    searchQuery,
    dateFilter,
    customDate,
    purposeFilter,
    statusFilter,
    sortField,
    sortDir,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedVisitors = filteredAndSorted.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir('asc');
    }
    setCurrentPage(1);
  };

  const resetFilters = () => {
    setSearchQuery('');
    setDateFilter('all');
    setCustomDate(getLocalDateInputValue());
    setPurposeFilter('all');
    setStatusFilter('all');
    setCurrentPage(1);
  };

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    dateFilter !== 'all' ||
    purposeFilter !== 'all' ||
    statusFilter !== 'all';

  return (
    <div className="space-y-6">
      {/* Filter Toolbar */}
      <section className="bg-white border border-[#E2E8F0] rounded-xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative flex-1 max-w-md">
            <Search
              className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search by name, email, or phone..."
              aria-label="Search visitor records"
              className="w-full h-10 pl-10 pr-4 text-sm bg-[#F5F8FC] border border-[#E2E8F0] rounded-lg text-[#10234F] placeholder:text-[#64748B] focus:outline-none focus:bg-white focus:border-[#1E5D9F] transition-colors"
            />
          </div>

          {/* Dropdown Filters + Actions */}
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={dateFilter}
              onChange={(e) => {
                setDateFilter(e.target.value as DateFilter);
                setCurrentPage(1);
              }}
              aria-label="Filter by date"
              className="h-10 px-3 text-sm bg-white border border-[#E2E8F0] rounded-lg text-[#10234F] focus:outline-none focus:border-[#1E5D9F]"
            >
              <option value="all">All Dates</option>
              <option value="today">Today</option>
              <option value="yesterday">Yesterday</option>
              <option value="week">Last 7 Days</option>
              <option value="custom">Custom Date</option>
            </select>

            {dateFilter === 'custom' && (
              <input
                type="date"
                value={customDate}
                onChange={(e) => {
                  setCustomDate(e.target.value);
                  setCurrentPage(1);
                }}
                aria-label="Select specific date"
                className="h-10 px-3 text-sm bg-white border border-[#1E5D9F] rounded-lg text-[#10234F] focus:outline-none"
              />
            )}

            <select
              value={purposeFilter}
              onChange={(e) => {
                setPurposeFilter(e.target.value as 'all' | VisitPurpose);
                setCurrentPage(1);
              }}
              aria-label="Filter by purpose"
              className="h-10 px-3 text-sm bg-white border border-[#E2E8F0] rounded-lg text-[#10234F] focus:outline-none focus:border-[#1E5D9F]"
            >
              <option value="all">All Purposes</option>
              {PURPOSE_OPTIONS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as 'all' | VisitorStatus);
                setCurrentPage(1);
              }}
              aria-label="Filter by status"
              className="h-10 px-3 text-sm bg-white border border-[#E2E8F0] rounded-lg text-[#10234F] focus:outline-none focus:border-[#1E5D9F]"
            >
              <option value="all">All Statuses</option>
              <option value="Inside">Inside</option>
              <option value="Completed">Completed</option>
              <option value="Pending Sign-Out">Pending Sign-Out</option>
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="h-10 px-3 inline-flex items-center gap-1.5 text-xs font-medium text-[#475569] hover:text-[#10234F] bg-[#F5F8FC] border border-[#E2E8F0] rounded-lg transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reset</span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenRegisterVisitor}
              className="h-10 px-3.5 inline-flex items-center gap-2 text-sm font-medium text-[#10234F] bg-white border border-[#E2E8F0] hover:border-[#1E5D9F] rounded-lg transition-colors whitespace-nowrap"
            >
              <UserPlus className="w-4 h-4 text-[#1E5D9F]" aria-hidden="true" />
              <span>Register Visitor</span>
            </button>

            <button
              type="button"
              onClick={() =>
                exportVisitorsToCsv('open-dreams-visitors.csv', filteredAndSorted)
              }
              disabled={filteredAndSorted.length === 0}
              className="h-10 px-3.5 inline-flex items-center gap-2 text-sm font-medium text-white bg-[#1E5D9F] hover:bg-[#174B82] disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-[#64748B]">
          <span className="tabular-nums">
            Showing {filteredAndSorted.length}{' '}
            {filteredAndSorted.length === 1 ? 'record' : 'records'}
          </span>
          <span>Click a row to view full record details</span>
        </div>
      </section>

      {/* Main Visitor Records Table */}
      <section className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F5F8FC]/70 text-xs font-medium text-[#64748B]">
                <th className="py-3.5 px-5 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => toggleSort('checkInTime')}
                    className="inline-flex items-center gap-1 hover:text-[#10234F]"
                  >
                    <span>Date</span>
                    <ArrowUpDown className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </th>
                <th className="py-3.5 px-4 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => toggleSort('fullName')}
                    className="inline-flex items-center gap-1 hover:text-[#10234F]"
                  >
                    <span>Name</span>
                    <ArrowUpDown className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </th>
                <th className="py-3.5 px-4 whitespace-nowrap">Email</th>
                <th className="py-3.5 px-4 whitespace-nowrap">Purpose of Visit</th>
                <th className="py-3.5 px-4 whitespace-nowrap">Phone Number</th>
                <th className="py-3.5 px-4 whitespace-nowrap">Time In</th>
                <th className="py-3.5 px-5 whitespace-nowrap">Time Out</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-sm">
              {paginatedVisitors.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 px-6 text-center">
                    <div className="text-sm font-medium text-[#10234F]">
                      {visitors.length === 0
                        ? 'No visitor records yet'
                        : 'No visitor records match your current filters'}
                    </div>
                    <p className="text-xs text-[#64748B] mt-1">
                      {visitors.length === 0
                        ? 'Check-ins from the Visitor Portal or Register Visitor will appear here.'
                        : 'Try adjusting your search or clearing the date filter.'}
                    </p>
                    {hasActiveFilters && (
                      <button
                        type="button"
                        onClick={resetFilters}
                        className="mt-4 px-4 py-2 text-xs font-medium text-white bg-[#1E5D9F] rounded-lg hover:bg-[#174B82]"
                      >
                        Clear All Filters
                      </button>
                    )}
                  </td>
                </tr>
              ) : (
                paginatedVisitors.map((visitor) => (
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
                      ) : (
                        <span className="text-[#64748B]">—</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="px-5 py-3.5 border-t border-[#E2E8F0] bg-[#F5F8FC]/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs text-[#64748B] tabular-nums">
            Page {safePage} of {totalPages} · {filteredAndSorted.length} total records
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="h-8 px-2.5 inline-flex items-center gap-1 text-xs font-medium text-[#10234F] bg-white border border-[#E2E8F0] rounded-lg hover:bg-[#F5F8FC] disabled:opacity-40 disabled:pointer-events-none"
            >
              <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Previous</span>
            </button>

            {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
              <button
                key={pageNum}
                type="button"
                onClick={() => setCurrentPage(pageNum)}
                className={`w-8 h-8 text-xs font-medium rounded-lg tabular-nums transition-colors ${
                  pageNum === safePage
                    ? 'bg-[#1E5D9F] text-white'
                    : 'bg-white border border-[#E2E8F0] text-[#475569] hover:text-[#10234F]'
                }`}
              >
                {pageNum}
              </button>
            ))}

            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="h-8 px-2.5 inline-flex items-center gap-1 text-xs font-medium text-[#10234F] bg-white border border-[#E2E8F0] rounded-lg hover:bg-[#F5F8FC] disabled:opacity-40 disabled:pointer-events-none"
            >
              <span>Next</span>
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
