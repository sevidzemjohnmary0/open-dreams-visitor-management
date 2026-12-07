import { useState } from 'react';
import { WeeklyTrafficPoint } from '../../types/visitor';

interface WeeklyTrafficChartProps {
  data: WeeklyTrafficPoint[];
  height?: number;
}

export function WeeklyTrafficChart({ data, height = 220 }: WeeklyTrafficChartProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const maxVisitors = Math.max(...data.map((d) => d.visitors), 5);
  const yMax = Math.max(5, Math.ceil(maxVisitors / 5) * 5);
  const peakVisitors = Math.max(...data.map((d) => d.visitors), 0);

  const gridLines = [0, 0.25, 0.5, 0.75, 1];

  return (
    <div className="w-full">
      <div className="relative" style={{ height: `${height}px` }}>
        {/* Horizontal Gridlines & Y-Axis Labels */}
        <div className="absolute inset-0 flex flex-col justify-between pointer-events-none">
          {[...gridLines].reverse().map((ratio) => {
            const tickVal = Math.round(yMax * ratio);
            return (
              <div key={ratio} className="flex items-center gap-3 w-full">
                <span className="w-7 text-right text-[11px] font-mono text-[#64748B] tabular-nums shrink-0">
                  {tickVal}
                </span>
                <div className="flex-1 border-b border-dashed border-[#E2E8F0]" />
              </div>
            );
          })}
        </div>

        {/* Bars Container */}
        <div className="absolute inset-0 pl-10 pr-2 pt-2 pb-1 flex items-end justify-between gap-2 sm:gap-4">
          {data.map((point, index) => {
            const barPct =
              point.visitors === 0 ? 2 : Math.max(4, (point.visitors / yMax) * 100);
            const isPeak = peakVisitors > 0 && point.visitors === peakVisitors;
            const isHovered = hoveredIndex === index;

            return (
              <div
                key={`${point.day}-${point.shortDate}`}
                className="relative flex-1 h-full flex flex-col justify-end items-center group"
                onMouseEnter={() => setHoveredIndex(index)}
                onMouseLeave={() => setHoveredIndex(null)}
              >
                {isHovered && (
                  <div className="absolute -top-2 -translate-y-full z-20 bg-[#10234F] text-white rounded-lg px-3 py-2 text-xs shadow-sm whitespace-nowrap pointer-events-none">
                    <div className="font-semibold">
                      {point.day} · {point.shortDate}
                    </div>
                    <div className="text-slate-200 tabular-nums mt-0.5">
                      {point.visitors} {point.visitors === 1 ? 'visit' : 'visits'}
                      {point.visitors > 0 ? ` · Peak ${point.peakHour}` : ''}
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  onFocus={() => setHoveredIndex(index)}
                  onBlur={() => setHoveredIndex(null)}
                  aria-label={`${point.day} ${point.shortDate}: ${point.visitors} visits`}
                  className="w-full max-w-[44px] flex flex-col justify-end items-center h-full focus:outline-none"
                >
                  <div
                    className={`w-full rounded-t-md transition-all duration-200 ${
                      point.visitors === 0
                        ? 'bg-[#E2E8F0]'
                        : isPeak
                          ? isHovered
                            ? 'bg-[#E5B700]'
                            : 'bg-[#F5C400]'
                          : isHovered
                            ? 'bg-[#10234F]'
                            : 'bg-[#1E5D9F]'
                    }`}
                    style={{ height: `${barPct}%` }}
                  />
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* X-Axis Labels */}
      <div className="pl-10 pr-2 pt-2.5 flex items-center justify-between gap-2 sm:gap-4">
        {data.map((point, index) => {
          const isPeak = peakVisitors > 0 && point.visitors === peakVisitors;
          return (
            <div key={`${point.day}-${point.shortDate}-label`} className="flex-1 text-center">
              <div
                className={`text-xs font-medium ${
                  hoveredIndex === index || isPeak ? 'text-[#10234F]' : 'text-[#64748B]'
                }`}
              >
                {point.day}
              </div>
              <div className="text-[11px] text-[#64748B] hidden sm:block tabular-nums">
                {point.shortDate}
              </div>
            </div>
          );
        })}
      </div>

      {/* Legend */}
      <div className="mt-4 pt-1 flex flex-wrap items-center justify-between gap-3 text-xs text-[#64748B]">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#1E5D9F]" aria-hidden="true" />
            <span>Visitor count</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#F5C400]" aria-hidden="true" />
            <span>Peak day</span>
          </span>
        </div>
        <span className="tabular-nums">Computed from recorded check-ins</span>
      </div>
    </div>
  );
}
