import { useMemo, useState } from 'react';
import {
  Download,
  Calendar,
  Clock,
  TrendingUp,
  Users,
  CheckCircle2,
  FileText,
} from 'lucide-react';
import { ReportHistoryItem, VisitorRecord } from '../../types/visitor';
import {
  buildMonthlyTrafficSeries,
  buildWeeklyTrafficSeries,
  exportVisitorsToCsv,
  formatDuration,
  getDurationMinutes,
} from '../../utils/formatters';
import { CollapsibleSection } from '../common/CollapsibleSection';
import { WeeklyTrafficChart } from './WeeklyTrafficChart';

interface ReportsPageProps {
  visitors: VisitorRecord[];
  reportHistory: ReportHistoryItem[];
  onAddReportHistory: (item: ReportHistoryItem) => void;
}

const DATE_PRESETS = {
  Weekly: [
    { id: 'this_week', label: 'Current Week (Last 7 Days)' },
    { id: 'last_week', label: 'Previous Week' },
  ],
  Monthly: [
    { id: 'this_month', label: 'Current Month' },
    { id: 'all_records', label: 'All Recorded Visits' },
  ],
};

export function ReportsPage({
  visitors,
  reportHistory,
  onAddReportHistory,
}: ReportsPageProps) {
  const [cadence, setCadence] = useState<'Weekly' | 'Monthly'>('Weekly');
  const [selectedPreset, setSelectedPreset] = useState('this_week');
  const [customStart, setCustomStart] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 6);
    return d.toISOString().slice(0, 10);
  });
  const [customEnd, setCustomEnd] = useState(() => new Date().toISOString().slice(0, 10));
  const [isGenerating, setIsGenerating] = useState(false);
  const [bannerMessage, setBannerMessage] = useState<string | null>(null);

  const handleCadenceChange = (next: 'Weekly' | 'Monthly') => {
    setCadence(next);
    setSelectedPreset(next === 'Weekly' ? 'this_week' : 'this_month');
  };

  const filteredVisitorsForReport = useMemo(() => {
    const now = new Date();
    if (selectedPreset === 'custom') {
      const start = customStart ? new Date(`${customStart}T00:00:00`) : null;
      const end = customEnd ? new Date(`${customEnd}T23:59:59`) : null;
      return visitors.filter((v) => {
        const dt = new Date(v.checkInTime);
        if (start && dt < start) return false;
        if (end && dt > end) return false;
        return true;
      });
    }

    if (selectedPreset === 'this_week') {
      const weekStart = new Date(now);
      weekStart.setDate(now.getDate() - 6);
      weekStart.setHours(0, 0, 0, 0);
      return visitors.filter((v) => new Date(v.checkInTime) >= weekStart);
    }

    if (selectedPreset === 'last_week') {
      const end = new Date(now);
      end.setDate(now.getDate() - 7);
      end.setHours(23, 59, 59, 999);
      const start = new Date(now);
      start.setDate(now.getDate() - 13);
      start.setHours(0, 0, 0, 0);
      return visitors.filter((v) => {
        const dt = new Date(v.checkInTime);
        return dt >= start && dt <= end;
      });
    }

    if (selectedPreset === 'this_month') {
      return visitors.filter((v) => {
        const dt = new Date(v.checkInTime);
        return dt.getFullYear() === now.getFullYear() && dt.getMonth() === now.getMonth();
      });
    }

    return visitors;
  }, [visitors, selectedPreset, customStart, customEnd]);

  const chartSeries = useMemo(() => {
    if (cadence === 'Monthly') {
      return buildMonthlyTrafficSeries(visitors);
    }
    return buildWeeklyTrafficSeries(visitors, selectedPreset === 'last_week' ? -1 : 0);
  }, [visitors, cadence, selectedPreset]);

  const reportSummary = useMemo(() => {
    const total = filteredVisitorsForReport.length;
    const completed = filteredVisitorsForReport.filter((v) => Boolean(v.checkOutTime));
    const completionPct = total > 0 ? Math.round((completed.length / total) * 100) : 0;

    const avgMinutes =
      completed.length > 0
        ? Math.round(
            completed.reduce(
              (sum, v) => sum + getDurationMinutes(v.checkInTime, v.checkOutTime),
              0
            ) / completed.length
          )
        : 0;

    const peakPoint =
      chartSeries.length > 0
        ? chartSeries.reduce(
            (best, pt) => (pt.visitors > best.visitors ? pt : best),
            chartSeries[0]
          )
        : null;

    return {
      total,
      peakLabel:
        peakPoint && peakPoint.visitors > 0
          ? `${peakPoint.day} · ${peakPoint.peakHour}`
          : 'No visits yet',
      peakCount: peakPoint?.visitors ?? 0,
      avgMinutes,
      completionPct,
    };
  }, [filteredVisitorsForReport, chartSeries]);

  const purposeBreakdown = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const v of filteredVisitorsForReport) {
      counts[v.purpose] = (counts[v.purpose] || 0) + 1;
    }
    const total = filteredVisitorsForReport.length || 1;
    return Object.entries(counts)
      .map(([purpose, count]) => ({
        purpose,
        count,
        pct: Math.round((count / total) * 100),
      }))
      .sort((a, b) => b.count - a.count);
  }, [filteredVisitorsForReport]);

  const activePeriodLabel = useMemo(() => {
    if (selectedPreset === 'custom') {
      return `${customStart} to ${customEnd}`;
    }
    const list = DATE_PRESETS[cadence];
    return list.find((p) => p.id === selectedPreset)?.label ?? list[0].label;
  }, [cadence, selectedPreset, customStart, customEnd]);

  const handleGenerateAndDownload = () => {
    setIsGenerating(true);
    setBannerMessage(null);

    setTimeout(() => {
      const nowLabel = new Date().toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      });

      const newReport: ReportHistoryItem = {
        id: `rep-${Date.now()}`,
        title: `${cadence} Visitor Report`,
        cadence,
        periodLabel: activePeriodLabel,
        generatedAt: nowLabel,
        totalVisitors: filteredVisitorsForReport.length,
        avgDurationMinutes: reportSummary.avgMinutes,
        format: 'CSV',
      };

      onAddReportHistory(newReport);
      exportVisitorsToCsv(
        `open-dreams-${cadence.toLowerCase()}-report.csv`,
        filteredVisitorsForReport
      );

      setIsGenerating(false);
      setBannerMessage(
        `${cadence} CSV report exported for ${activePeriodLabel} (${filteredVisitorsForReport.length} records).`
      );
    }, 250);
  };

  const handleDownloadHistoryItem = (item: ReportHistoryItem) => {
    exportVisitorsToCsv(
      `open-dreams-${item.cadence.toLowerCase()}-${item.id}.csv`,
      filteredVisitorsForReport
    );
    setBannerMessage(`Downloaded ${item.title} (${item.periodLabel}).`);
  };

  return (
    <div className="space-y-6">
      {/* Report Controls Bar */}
      <section className="bg-white border border-[#E2E8F0] rounded-xl p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center p-1 bg-[#F5F8FC] border border-[#E2E8F0] rounded-lg">
            {(['Weekly', 'Monthly'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => handleCadenceChange(tab)}
                className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                  cadence === tab
                    ? 'bg-white text-[#10234F] shadow-xs'
                    : 'text-[#64748B] hover:text-[#10234F]'
                }`}
              >
                {tab} Reports
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[#64748B] shrink-0" aria-hidden="true" />
            <select
              value={selectedPreset}
              onChange={(e) => setSelectedPreset(e.target.value)}
              aria-label="Select report date range"
              className="h-10 px-3 text-sm bg-white border border-[#E2E8F0] rounded-lg text-[#10234F] focus:outline-none focus:border-[#1E5D9F]"
            >
              {DATE_PRESETS[cadence].map((preset) => (
                <option key={preset.id} value={preset.id}>
                  {preset.label}
                </option>
              ))}
              <option value="custom">Custom Date Range</option>
            </select>
          </div>

          {selectedPreset === 'custom' && (
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                aria-label="Report start date"
                className="h-10 px-3 text-sm bg-white border border-[#E2E8F0] rounded-lg text-[#10234F]"
              />
              <span className="text-xs text-[#64748B]">to</span>
              <input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                aria-label="Report end date"
                className="h-10 px-3 text-sm bg-white border border-[#E2E8F0] rounded-lg text-[#10234F]"
              />
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={handleGenerateAndDownload}
          disabled={isGenerating || filteredVisitorsForReport.length === 0}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#1E5D9F] rounded-lg hover:bg-[#174B82] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-[#1E5D9F] transition-colors whitespace-nowrap"
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          <span>{isGenerating ? 'Exporting CSV...' : 'Export Report CSV'}</span>
        </button>
      </section>

      {bannerMessage && (
        <div
          role="status"
          className="bg-white border border-[#1E5D9F]/30 rounded-xl px-5 py-3.5 flex items-center justify-between gap-3 text-sm text-[#10234F]"
        >
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0" aria-hidden="true" />
            <span>{bannerMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setBannerMessage(null)}
            className="text-xs font-medium text-[#64748B] hover:text-[#10234F]"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Report Summary Statistics */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[#64748B]">
            <span>Total Visitors</span>
            <Users className="w-4 h-4 text-[#1E5D9F]" aria-hidden="true" />
          </div>
          <div className="mt-2.5 text-2xl font-bold text-[#10234F] tabular-nums">
            {reportSummary.total}
          </div>
          <div className="mt-1 text-xs text-[#64748B]">{activePeriodLabel}</div>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[#64748B]">
            <span>Peak Traffic</span>
            <TrendingUp className="w-4 h-4 text-[#B45309]" aria-hidden="true" />
          </div>
          <div className="mt-2.5 text-2xl font-bold text-[#10234F] tabular-nums">
            {reportSummary.peakCount} {reportSummary.peakCount === 1 ? 'visit' : 'visits'}
          </div>
          <div className="mt-1 text-xs text-[#64748B]">{reportSummary.peakLabel}</div>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[#64748B]">
            <span>Average Visit Duration</span>
            <Clock className="w-4 h-4 text-[#1E5D9F]" aria-hidden="true" />
          </div>
          <div className="mt-2.5 text-2xl font-bold text-[#10234F] tabular-nums">
            {reportSummary.avgMinutes > 0 ? formatDuration(reportSummary.avgMinutes) : '—'}
          </div>
          <div className="mt-1 text-xs text-[#64748B]">Across completed visits</div>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[#64748B]">
            <span>Sign-Out Completion</span>
            <CheckCircle2 className="w-4 h-4 text-[#16A34A]" aria-hidden="true" />
          </div>
          <div className="mt-2.5 text-2xl font-bold text-[#10234F] tabular-nums">
            {reportSummary.total > 0 ? `${reportSummary.completionPct}%` : '—'}
          </div>
          <div className="mt-1 text-xs text-[#64748B]">Verified departures</div>
        </div>
      </section>

      {/* Primary Chart */}
      <section className="bg-white border border-[#E2E8F0] rounded-xl p-5 sm:p-6">
        <div className="mb-5">
          <h2 className="text-base font-semibold text-[#10234F]">
            {cadence === 'Weekly' ? 'Weekly Visitor Breakdown' : 'Monthly Visitor Breakdown'}
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            Recorded visitor arrivals per interval
          </p>
        </div>
        <WeeklyTrafficChart data={chartSeries} height={220} />
      </section>

      {/* Collapsible Secondary Panels */}
      <CollapsibleSection
        title="Visit Purpose Breakdown"
        subtitle="Distribution across Open Dreams visit categories"
        badgeText={`${filteredVisitorsForReport.length} records`}
        defaultOpen={false}
      >
        <div className="p-5 sm:p-6 space-y-4">
          {purposeBreakdown.length === 0 ? (
            <p className="text-sm text-[#64748B] text-center py-4">
              No records in the selected date range.
            </p>
          ) : (
            purposeBreakdown.map((item, idx) => (
              <div key={item.purpose}>
                <div className="flex items-center justify-between text-sm mb-1.5">
                  <span className="font-medium text-[#10234F]">{item.purpose}</span>
                  <span className="text-xs text-[#64748B] tabular-nums">
                    {item.count} {item.count === 1 ? 'visit' : 'visits'} · {item.pct}%
                  </span>
                </div>
                <div className="w-full h-2.5 bg-[#F5F8FC] rounded-full overflow-hidden border border-[#E2E8F0]/60">
                  <div
                    className={`h-full rounded-full ${
                      idx === 0 ? 'bg-[#1E5D9F]' : idx === 1 ? 'bg-[#F5C400]' : 'bg-[#64748B]'
                    }`}
                    style={{ width: `${item.pct}%` }}
                  />
                </div>
              </div>
            ))
          )}
        </div>
      </CollapsibleSection>

      <CollapsibleSection
        title="Report History"
        subtitle="Exported CSV reports from this workspace"
        badgeText={`${reportHistory.length} saved`}
        defaultOpen={false}
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F5F8FC]/70 text-xs font-medium text-[#64748B]">
                <th className="py-3 px-5 whitespace-nowrap">Report Title</th>
                <th className="py-3 px-4 whitespace-nowrap">Cadence</th>
                <th className="py-3 px-4 whitespace-nowrap">Reporting Period</th>
                <th className="py-3 px-4 whitespace-nowrap">Total Visits</th>
                <th className="py-3 px-4 whitespace-nowrap">Generated</th>
                <th className="py-3 px-5 text-right whitespace-nowrap">Download</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-sm">
              {reportHistory.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 px-6 text-center text-[#64748B]">
                    No exported reports yet. Click &ldquo;Export Report CSV&rdquo; above to create one.
                  </td>
                </tr>
              ) : (
                reportHistory.map((item) => (
                  <tr key={item.id} className="hover:bg-[#F5F8FC]/70 transition-colors">
                    <td className="py-3.5 px-5 font-medium text-[#10234F] whitespace-nowrap">
                      <span className="inline-flex items-center gap-2">
                        <FileText className="w-4 h-4 text-[#1E5D9F] shrink-0" aria-hidden="true" />
                        <span>{item.title}</span>
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-[#475569] whitespace-nowrap">{item.cadence}</td>
                    <td className="py-3.5 px-4 text-[#475569] whitespace-nowrap">{item.periodLabel}</td>
                    <td className="py-3.5 px-4 font-medium text-[#10234F] tabular-nums whitespace-nowrap">
                      {item.totalVisitors}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#64748B] tabular-nums whitespace-nowrap">
                      {item.generatedAt}
                    </td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleDownloadHistoryItem(item)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1E5D9F] bg-[#F5F8FC] border border-[#E2E8F0] rounded-lg hover:bg-[#1E5D9F] hover:text-white hover:border-[#1E5D9F] transition-colors"
                      >
                        <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>CSV</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </CollapsibleSection>
    </div>
  );
}
