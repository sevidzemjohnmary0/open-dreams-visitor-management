import React, { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

interface CollapsibleSectionProps {
  title: string;
  subtitle?: string;
  badgeText?: string;
  defaultOpen?: boolean;
  headerAction?: React.ReactNode;
  children: React.ReactNode;
}

export function CollapsibleSection({
  title,
  subtitle,
  badgeText,
  defaultOpen = false,
  headerAction,
  children,
}: CollapsibleSectionProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <section className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
      <div className="px-5 sm:px-6 py-4 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-expanded={isOpen}
          className="flex-1 min-w-0 flex items-center justify-between gap-3 text-left group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1E5D9F] rounded-lg py-0.5"
        >
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-base font-semibold text-[#10234F]">{title}</h2>
              {badgeText && (
                <span className="text-xs font-medium text-[#64748B] bg-[#F5F8FC] border border-[#E2E8F0] px-2 py-0.5 rounded-md tabular-nums">
                  {badgeText}
                </span>
              )}
            </div>
            {subtitle && (
              <p className="text-xs text-[#64748B] mt-0.5 truncate">{subtitle}</p>
            )}
          </div>

          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B] group-hover:text-[#10234F] shrink-0">
            <span>{isOpen ? 'Collapse' : 'Expand'}</span>
            {isOpen ? (
              <ChevronUp className="w-4 h-4" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-4 h-4" aria-hidden="true" />
            )}
          </span>
        </button>

        {headerAction && (
          <div className="shrink-0 pl-2 border-l border-[#E2E8F0]">{headerAction}</div>
        )}
      </div>

      {isOpen && <div className="border-t border-[#E2E8F0]">{children}</div>}
    </section>
  );
}
