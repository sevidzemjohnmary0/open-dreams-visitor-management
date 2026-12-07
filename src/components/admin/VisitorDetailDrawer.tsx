import { useEffect, useState } from 'react';
import { Check, Copy, LogOut, Mail, Phone, Shield, X } from 'lucide-react';
import { OrganizationSettings, VisitorRecord } from '../../types/visitor';
import {
  computeEffectiveVisitorStatus,
  formatDateTime,
  formatDuration,
  formatPurposeLabel,
  getDurationMinutes,
} from '../../utils/formatters';
import { StatusIndicator } from '../common/StatusIndicator';

interface VisitorDetailDrawerProps {
  visitor: VisitorRecord | null;
  settings: OrganizationSettings;
  nowTick: Date;
  onClose: () => void;
  onSignOutVisitor: (visitorId: string) => void;
}

export function VisitorDetailDrawer({
  visitor,
  settings,
  nowTick,
  onClose,
  onSignOutVisitor,
}: VisitorDetailDrawerProps) {
  const [copied, setCopied] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    if (visitor) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [visitor, onClose]);

  if (!visitor) return null;

  const effectiveStatus = computeEffectiveVisitorStatus(visitor, settings, nowTick);
  const durationMins = getDurationMinutes(visitor.checkInTime, visitor.checkOutTime, nowTick);
  const isActive = effectiveStatus !== 'Completed';

  const handleCopyPhone = async () => {
    try {
      await navigator.clipboard.writeText(visitor.phoneNumber);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleSignOut = () => {
    setSigningOut(true);
    setTimeout(() => {
      onSignOutVisitor(visitor.id);
      setSigningOut(false);
    }, 250);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="visitor-drawer-title"
    >
      <div
        className="fixed inset-0 bg-[#10234F]/30 backdrop-blur-[1px] transition-opacity"
        onClick={onClose}
      />

      <div className="relative z-10 w-full max-w-md bg-white h-full border-l border-[#E2E8F0] flex flex-col justify-between overflow-y-auto">
        <div>
          <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-[#E2E8F0]">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs font-mono text-[#64748B] mb-1">
                <span>Record {visitor.id}</span>
              </div>
              <h2
                id="visitor-drawer-title"
                className="text-xl font-semibold text-[#10234F] truncate"
              >
                {visitor.fullName}
              </h2>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-[#64748B] hover:text-[#10234F] hover:bg-[#F5F8FC] focus-visible:outline-2 focus-visible:outline-[#1E5D9F] transition-colors"
              aria-label="Close visitor details"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="px-6 py-5 border-b border-[#E2E8F0] flex items-center justify-between bg-[#F5F8FC]/60">
            <div>
              <div className="text-xs text-[#64748B] mb-1">Current Status</div>
              <StatusIndicator status={effectiveStatus} />
            </div>
            <div className="text-right">
              <div className="text-xs text-[#64748B] mb-1">Visit Duration</div>
              <div className="text-sm font-semibold text-[#10234F] tabular-nums">
                {formatDuration(durationMins)}
              </div>
            </div>
          </div>

          <div className="px-6 py-6 space-y-5">
            <div>
              <div className="text-xs text-[#64748B] mb-1">Purpose of Visit</div>
              <div className="text-sm font-medium text-[#10234F]">
                {formatPurposeLabel(visitor.purpose, visitor.customPurpose)}
              </div>
            </div>

            <div className="pt-1">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs text-[#64748B]">Phone Number</span>
                <button
                  type="button"
                  onClick={handleCopyPhone}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#1E5D9F] hover:text-[#10234F] rounded px-1 py-0.5 transition-colors"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
              <div className="text-sm font-medium text-[#10234F] flex items-center gap-2 tabular-nums">
                <Phone className="w-3.5 h-3.5 text-[#64748B]" aria-hidden="true" />
                <span>{visitor.phoneNumber}</span>
              </div>
              <div className="text-[11px] font-mono text-[#64748B] mt-1">
                Lookup key: {visitor.normalizedPhone}
              </div>
            </div>

            <div className="pt-1">
              <div className="text-xs text-[#64748B] mb-1">Email Address</div>
              <div className="text-sm font-medium text-[#10234F] flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-[#64748B]" aria-hidden="true" />
                <span>{visitor.email || 'Not provided'}</span>
              </div>
            </div>

            <div className="pt-1 space-y-3">
              <div>
                <div className="text-xs text-[#64748B] mb-1">Check-In Time</div>
                <div className="text-sm font-medium text-[#10234F] tabular-nums">
                  {formatDateTime(visitor.checkInTime)}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#64748B] mb-1">Check-Out Time</div>
                <div className="text-sm font-medium text-[#10234F] tabular-nums">
                  {visitor.checkOutTime ? formatDateTime(visitor.checkOutTime) : 'Not signed out yet'}
                </div>
              </div>
            </div>

            {(visitor.checkedInBy || visitor.signedOutBy) && (
              <div className="pt-1 space-y-2 text-xs text-[#64748B]">
                {visitor.checkedInBy && (
                  <div className="flex items-center gap-1.5">
                    <Shield className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Signed in by {visitor.checkedInBy}</span>
                  </div>
                )}
                {visitor.signedOutBy && (
                  <div className="flex items-center gap-1.5">
                    <Shield className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Signed out by {visitor.signedOutBy}</span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="px-6 py-4 border-t border-[#E2E8F0] bg-[#F5F8FC]/60 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 text-sm font-medium text-[#10234F] bg-white border border-[#E2E8F0] rounded-lg hover:bg-[#F5F8FC] focus-visible:outline-2 focus-visible:outline-[#1E5D9F] transition-colors whitespace-nowrap"
          >
            Close
          </button>

          {isActive && (
            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#1E5D9F] rounded-lg hover:bg-[#174B82] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-[#1E5D9F] transition-colors whitespace-nowrap"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              <span>{signingOut ? 'Signing Out...' : 'Sign Out Visitor'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
