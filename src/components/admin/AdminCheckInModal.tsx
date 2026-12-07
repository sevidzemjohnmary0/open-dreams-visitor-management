import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, LogIn, X } from 'lucide-react';
import { PURPOSE_OPTIONS } from '../../constants/brand';
import { VisitPurpose, VisitorRecord } from '../../types/visitor';
import {
  formatPurposeLabel,
  formatTime,
  getPhoneValidationError,
} from '../../utils/formatters';
import { getEmailValidationError, sanitizeTextInput } from '../../utils/security';
import { PhoneNumberInput } from '../common/PhoneNumberInput';

export type SignInResult =
  | {
      ok: true;
      summary: {
        fullName: string;
        phoneNumber: string;
        purpose: VisitPurpose;
        customPurpose?: string;
        arrivalIso: string;
      };
    }
  | {
      ok: false;
      error: string;
      activeVisit: VisitorRecord;
    };

interface AdminCheckInModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRegisterVisitor: (payload: {
    fullName: string;
    email?: string;
    phoneNumber: string;
    purpose: VisitPurpose;
    customPurpose?: string;
  }) => Promise<SignInResult>;
  onSignOutActiveVisit: (visitorId: string) => Promise<void> | void;
  enabledPurposes?: VisitPurpose[];
}

export function AdminCheckInModal({
  isOpen,
  onClose,
  onRegisterVisitor,
  onSignOutActiveVisit,
  enabledPurposes,
}: AdminCheckInModalProps) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [purpose, setPurpose] = useState<VisitPurpose | ''>('');
  const [otherPurpose, setOtherPurpose] = useState('');
  const [errors, setErrors] = useState<{
    fullName?: string;
    email?: string;
    phoneNumber?: string;
    purpose?: string;
    otherPurpose?: string;
  }>({});
  const [duplicateVisit, setDuplicateVisit] = useState<VisitorRecord | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const otherInputRef = useRef<HTMLInputElement>(null);

  const purposeList =
    enabledPurposes && enabledPurposes.length > 0 ? enabledPurposes : [...PURPOSE_OPTIONS];

  useEffect(() => {
    if (!isOpen) return;
    setFullName('');
    setEmail('');
    setPhoneNumber('');
    setPurpose('');
    setOtherPurpose('');
    setErrors({});
    setDuplicateVisit(null);
    setSubmitting(false);
    setSubmitError(null);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = sanitizeTextInput(fullName, 80);
    const cleanEmail = sanitizeTextInput(email, 120);
    const cleanOther = sanitizeTextInput(otherPurpose, 100);
    const nextErrors: typeof errors = {};

    if (!cleanName) {
      nextErrors.fullName = 'Please enter the visitor name.';
    } else if (cleanName.length < 2) {
      nextErrors.fullName = 'Name must be at least 2 characters.';
    }

    const emailError = getEmailValidationError(cleanEmail, false);
    if (emailError) {
      nextErrors.email = emailError;
    }

    const phoneError = getPhoneValidationError(phoneNumber);
    if (phoneError) {
      nextErrors.phoneNumber = phoneError;
    }

    if (!purpose) {
      nextErrors.purpose = 'Please select a purpose of visit.';
    } else if (purpose === 'Other' && cleanOther.length < 2) {
      nextErrors.otherPurpose = 'Please enter the purpose of visit.';
    }

    setErrors(nextErrors);
    setDuplicateVisit(null);
    setSubmitError(null);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    void (async () => {
      try {
        const result = await onRegisterVisitor({
          fullName: cleanName,
          email: cleanEmail || undefined,
          phoneNumber: phoneNumber.trim(),
          purpose: purpose as VisitPurpose,
          customPurpose: purpose === 'Other' ? cleanOther : undefined,
        });

        setSubmitting(false);
        if (!result.ok) {
          setDuplicateVisit(result.activeVisit);
          return;
        }

        onClose();
      } catch (err) {
        setSubmitting(false);
        setSubmitError(
          err instanceof Error ? err.message : 'Unable to register visitor right now.'
        );
      }
    })();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-checkin-title"
    >
      <div
        className="fixed inset-0 bg-[#10234F]/40"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-lg bg-white border border-[#E2E8F0] rounded-2xl shadow-xl overflow-hidden max-h-[92vh] overflow-y-auto">
        <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
          <div>
            <h2 id="admin-checkin-title" className="text-lg font-semibold text-[#10234F]">
              Register Visitor
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Sign in a visitor at the reception desk
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close registration modal"
            className="p-2 rounded-lg text-[#64748B] hover:text-[#10234F] hover:bg-[#F5F8FC] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="p-6 space-y-4">
          {submitError && (
            <div className="p-3.5 rounded-xl bg-[#DC2626]/8 border border-[#DC2626]/30 text-xs text-[#991B1B] flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{submitError}</span>
            </div>
          )}

          {duplicateVisit && (
            <div className="p-4 rounded-xl bg-[#DC2626]/8 border border-[#DC2626]/30 text-sm space-y-2.5">
              <div className="flex items-start gap-2.5 text-[#991B1B]">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <div className="font-semibold">Visitor Already Signed In</div>
                  <p className="text-xs mt-1 leading-relaxed">
                    <span className="font-medium">{duplicateVisit.fullName}</span> (
                    <span className="tabular-nums">{duplicateVisit.phoneNumber}</span>) already has
                    an active visit for{' '}
                    <span className="font-medium">
                      {formatPurposeLabel(duplicateVisit.purpose, duplicateVisit.customPurpose)}
                    </span>{' '}
                    started at{' '}
                    <span className="tabular-nums font-medium">
                      {formatTime(duplicateVisit.checkInTime)}
                    </span>
                    . They must sign out before starting a new visit.
                  </p>
                </div>
              </div>
              <div className="pl-6">
                <button
                  type="button"
                  onClick={() => {
                    void Promise.resolve(onSignOutActiveVisit(duplicateVisit.id)).then(() => {
                      setDuplicateVisit(null);
                    });
                  }}
                  className="px-3 py-1.5 text-xs font-semibold text-white bg-[#1E5D9F] hover:bg-[#174B82] rounded-lg transition-colors"
                >
                  Sign Out Existing Visit Now
                </button>
              </div>
            </div>
          )}

          <div>
            <label
              htmlFor="admin-visitor-name"
              className="block text-sm font-medium text-[#10234F] mb-1.5"
            >
              Full Name <span className="text-[#DC2626]">*</span>
            </label>
            <input
              id="admin-visitor-name"
              type="text"
              maxLength={80}
              value={fullName}
              onChange={(e) => {
                setFullName(e.target.value);
                if (errors.fullName) setErrors({ ...errors, fullName: undefined });
              }}
              placeholder="e.g. Ndongo Paul"
              className={`w-full h-11 px-3.5 text-sm bg-white border rounded-xl text-[#10234F] placeholder:text-[#94A3B8] focus:outline-none ${
                errors.fullName
                  ? 'border-[#DC2626] focus:border-[#DC2626]'
                  : 'border-[#E2E8F0] focus:border-[#1E5D9F]'
              }`}
            />
            {errors.fullName && (
              <p className="mt-1 text-xs text-[#DC2626]">{errors.fullName}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="admin-visitor-phone"
              className="block text-sm font-medium text-[#10234F] mb-1.5"
            >
              Phone Number <span className="text-[#DC2626]">*</span>
            </label>
            <PhoneNumberInput
              id="admin-visitor-phone"
              value={phoneNumber}
              onChange={(nextE164) => {
                setPhoneNumber(nextE164);
                if (errors.phoneNumber) setErrors({ ...errors, phoneNumber: undefined });
                if (duplicateVisit) setDuplicateVisit(null);
              }}
              hasError={Boolean(errors.phoneNumber || duplicateVisit)}
            />
            {errors.phoneNumber && (
              <p className="mt-1 text-xs text-[#DC2626]">{errors.phoneNumber}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="admin-visitor-email"
              className="block text-sm font-medium text-[#10234F] mb-1.5"
            >
              Email Address <span className="text-xs font-normal text-[#64748B]">(Optional)</span>
            </label>
            <input
              id="admin-visitor-email"
              type="email"
              maxLength={120}
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (errors.email) setErrors({ ...errors, email: undefined });
              }}
              placeholder="name@example.com"
              className={`w-full h-11 px-3.5 text-sm bg-white border rounded-xl text-[#10234F] placeholder:text-[#94A3B8] focus:outline-none ${
                errors.email
                  ? 'border-[#DC2626] focus:border-[#DC2626]'
                  : 'border-[#E2E8F0] focus:border-[#1E5D9F]'
              }`}
            />
            {errors.email && <p className="mt-1 text-xs text-[#DC2626]">{errors.email}</p>}
          </div>

          <div>
            <label
              htmlFor="admin-visitor-purpose"
              className="block text-sm font-medium text-[#10234F] mb-1.5"
            >
              Purpose of Visit <span className="text-[#DC2626]">*</span>
            </label>
            <select
              id="admin-visitor-purpose"
              value={purpose}
              onChange={(e) => {
                const next = e.target.value as VisitPurpose | '';
                setPurpose(next);
                if (next !== 'Other') {
                  setOtherPurpose('');
                } else {
                  setTimeout(() => otherInputRef.current?.focus(), 20);
                }
                if (errors.purpose || errors.otherPurpose) {
                  setErrors({ ...errors, purpose: undefined, otherPurpose: undefined });
                }
              }}
              className={`w-full h-11 px-3.5 text-sm bg-white border rounded-xl text-[#10234F] focus:outline-none ${
                errors.purpose
                  ? 'border-[#DC2626] focus:border-[#DC2626]'
                  : 'border-[#E2E8F0] focus:border-[#1E5D9F]'
              }`}
            >
              <option value="">Select purpose of visit...</option>
              {purposeList.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
            {errors.purpose && (
              <p className="mt-1 text-xs text-[#DC2626]">{errors.purpose}</p>
            )}

            {purpose === 'Other' && (
              <div className="mt-3">
                <label
                  htmlFor="admin-visitor-other-purpose"
                  className="block text-sm font-medium text-[#10234F] mb-1.5"
                >
                  Please specify purpose <span className="text-[#DC2626]">*</span>
                </label>
                <input
                  ref={otherInputRef}
                  id="admin-visitor-other-purpose"
                  type="text"
                  maxLength={100}
                  value={otherPurpose}
                  onChange={(e) => {
                    setOtherPurpose(e.target.value);
                    if (errors.otherPurpose) {
                      setErrors({ ...errors, otherPurpose: undefined });
                    }
                  }}
                  placeholder="e.g. Document pickup"
                  className={`w-full h-11 px-3.5 text-sm bg-white border rounded-xl text-[#10234F] placeholder:text-[#94A3B8] focus:outline-none ${
                    errors.otherPurpose
                      ? 'border-[#DC2626] focus:border-[#DC2626]'
                      : 'border-[#E2E8F0] focus:border-[#1E5D9F]'
                  }`}
                />
                {errors.otherPurpose && (
                  <p className="mt-1 text-xs text-[#DC2626]">{errors.otherPurpose}</p>
                )}
              </div>
            )}
          </div>

          <div className="pt-3 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-sm font-medium text-[#475569] bg-white border border-[#E2E8F0] rounded-lg hover:bg-[#F5F8FC] transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#1E5D9F] hover:bg-[#174B82] disabled:opacity-60 rounded-lg transition-colors"
            >
              <LogIn className="w-4 h-4" aria-hidden="true" />
              <span>{submitting ? 'Signing In...' : 'Sign In Visitor'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
