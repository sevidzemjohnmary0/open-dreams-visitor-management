import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  LogIn,
  LogOut,
  AlertCircle,
  Clock,
  Briefcase,
  User,
} from 'lucide-react';
import { OPEN_DREAMS_LOGO_URL, PURPOSE_OPTIONS } from '../../constants/brand';
import { formatE164ForDisplay } from '../../constants/countries';
import { OrganizationSettings, VisitPurpose, VisitorRecord } from '../../types/visitor';
import {
  formatDateTime,
  formatPurposeLabel,
  formatTime,
  getPhoneValidationError,
} from '../../utils/formatters';
import { getEmailValidationError, sanitizeTextInput } from '../../utils/security';
import { SignInResult } from '../admin/AdminCheckInModal';
import { AnimatedCheckTick } from '../common/AnimatedCheckTick';
import { PhoneNumberInput } from '../common/PhoneNumberInput';

type VisitorStep =
  | 'welcome'
  | 'signin'
  | 'confirmation'
  | 'signout'
  | 'signout_confirm'
  | 'signout_success';

export interface ActiveVisitMatch {
  recordKey: string;
  fullName: string;
  purpose: VisitPurpose;
  customPurpose?: string;
  checkInTime: string;
}

interface VisitorPortalProps {
  settings: OrganizationSettings;
  onExitToAdmin: () => void;
  onSignInVisitor: (payload: {
    fullName: string;
    email?: string;
    phoneNumber: string;
    purpose: VisitPurpose;
    customPurpose?: string;
  }) => Promise<SignInResult>;
  onFindActiveVisitsByPhone: (phoneInput: string) => Promise<ActiveVisitMatch[]>;
  onConfirmSignOut: (recordKey: string) => Promise<{
    fullName: string;
    purpose: VisitPurpose;
    customPurpose?: string;
    departureIso: string;
  } | null>;
}

interface CheckInSummary {
  fullName: string;
  phoneNumber: string;
  purpose: VisitPurpose;
  customPurpose?: string;
  arrivalIso: string;
}

export function VisitorPortal({
  settings,
  onExitToAdmin,
  onSignInVisitor,
  onFindActiveVisitsByPhone,
  onConfirmSignOut,
}: VisitorPortalProps) {
  const [step, setStep] = useState<VisitorStep>('welcome');

  // Sign-In Form State
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [purpose, setPurpose] = useState<VisitPurpose | ''>('');
  const [otherPurpose, setOtherPurpose] = useState('');
  const otherPurposeInputRef = useRef<HTMLInputElement>(null);
  const [formErrors, setFormErrors] = useState<{
    fullName?: string;
    email?: string;
    phoneNumber?: string;
    purpose?: string;
    otherPurpose?: string;
  }>({});
  const [isSubmittingSignIn, setIsSubmittingSignIn] = useState(false);
  const [signInSubmitError, setSignInSubmitError] = useState<string | null>(null);
  const [activeVisitConflict, setActiveVisitConflict] = useState<VisitorRecord | null>(null);
  const [checkInSummary, setCheckInSummary] = useState<CheckInSummary | null>(null);

  // Sign-Out Lookup State
  const [signOutPhone, setSignOutPhone] = useState('');
  const [signOutError, setSignOutError] = useState<string | null>(null);
  const [isSearchingVisit, setIsSearchingVisit] = useState(false);
  const [matchedVisits, setMatchedVisits] = useState<ActiveVisitMatch[]>([]);
  const [selectedRecordKey, setSelectedRecordKey] = useState<string | null>(null);
  const [isConfirmingSignOut, setIsConfirmingSignOut] = useState(false);
  const [signOutCompletedInfo, setSignOutCompletedInfo] = useState<{
    fullName: string;
    purpose: VisitPurpose;
    customPurpose?: string;
    departureIso: string;
  } | null>(null);

  const availablePurposes =
    settings.enabledPurposes.length > 0 ? settings.enabledPurposes : [...PURPOSE_OPTIONS];

  const resetSignInForm = () => {
    setFullName('');
    setEmail('');
    setPhoneNumber('');
    setPurpose('');
    setOtherPurpose('');
    setFormErrors({});
    setSignInSubmitError(null);
    setActiveVisitConflict(null);
  };

  const resetSignOutFlow = () => {
    setSignOutPhone('');
    setSignOutError(null);
    setMatchedVisits([]);
    setSelectedRecordKey(null);
  };

  const goWelcome = () => {
    resetSignInForm();
    resetSignOutFlow();
    setStep('welcome');
  };

  const handleSignInSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = sanitizeTextInput(fullName, 80);
    const cleanEmail = sanitizeTextInput(email, 120);
    const cleanOther = sanitizeTextInput(otherPurpose, 100);
    const errors: typeof formErrors = {};

    if (!cleanName) {
      errors.fullName = 'Please enter your full name.';
    } else if (cleanName.length < 2) {
      errors.fullName = 'Please enter at least 2 characters for your name.';
    }

    const emailValidationError = getEmailValidationError(cleanEmail, false);
    if (emailValidationError) {
      errors.email = emailValidationError;
    }

    const phoneValidationError = getPhoneValidationError(phoneNumber);
    if (phoneValidationError) {
      errors.phoneNumber = phoneValidationError;
    }

    if (!purpose) {
      errors.purpose = 'Please select the purpose of your visit.';
    } else if (purpose === 'Other' && !cleanOther) {
      errors.otherPurpose = 'Please enter the purpose of your visit.';
    } else if (purpose === 'Other' && cleanOther.length < 2) {
      errors.otherPurpose = 'Please enter at least 2 characters for your purpose.';
    }

    setFormErrors(errors);
    setSignInSubmitError(null);
    setActiveVisitConflict(null);
    if (Object.keys(errors).length > 0) {
      return;
    }

    setIsSubmittingSignIn(true);
    void (async () => {
      try {
        const result = await onSignInVisitor({
          fullName: cleanName,
          email: cleanEmail || undefined,
          phoneNumber: phoneNumber.trim(),
          purpose: purpose as VisitPurpose,
          customPurpose: purpose === 'Other' ? cleanOther : undefined,
        });
        setIsSubmittingSignIn(false);

        if (!result.ok) {
          setActiveVisitConflict(result.activeVisit);
          return;
        }

        setCheckInSummary(result.summary);
        setStep('confirmation');
      } catch (err) {
        setIsSubmittingSignIn(false);
        setSignInSubmitError(
          err instanceof Error ? err.message : 'Unable to complete sign-in. Please try again.'
        );
      }
    })();
  };

  const handleDirectSignOutSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = signOutPhone.trim();

    if (!trimmed) {
      setSignOutError('Please enter the phone number you used during sign-in.');
      return;
    }

    const phoneValidationError = getPhoneValidationError(trimmed);
    if (phoneValidationError) {
      setSignOutError(phoneValidationError);
      return;
    }

    setSignOutError(null);
    setIsSearchingVisit(true);

    void (async () => {
      try {
        const matches = await onFindActiveVisitsByPhone(trimmed);

        if (matches.length === 0) {
          setIsSearchingVisit(false);
          setSignOutError(
            'No active visit was found for this phone number. Please verify the number or ask reception for help.'
          );
          return;
        }

        if (matches.length === 1) {
          const completed = await onConfirmSignOut(matches[0].recordKey);
          setIsSearchingVisit(false);

          if (!completed) {
            setSignOutError('This visit could not be updated. Please try again.');
            return;
          }

          setSignOutCompletedInfo(completed);
          setStep('signout_success');
          return;
        }

        setIsSearchingVisit(false);
        setMatchedVisits(matches);
        setSelectedRecordKey(null);
        setStep('signout_confirm');
      } catch (err) {
        setIsSearchingVisit(false);
        setSignOutError(
          err instanceof Error ? err.message : 'Unable to look up visit. Please try again.'
        );
      }
    })();
  };

  const handleConfirmSignOutSubmit = () => {
    if (!selectedRecordKey) return;

    setIsConfirmingSignOut(true);
    void (async () => {
      try {
        const completed = await onConfirmSignOut(selectedRecordKey);
        setIsConfirmingSignOut(false);

        if (!completed) {
          setSignOutError('This visit could not be updated. Please search again.');
          setStep('signout');
          return;
        }

        setSignOutCompletedInfo(completed);
        setStep('signout_success');
      } catch (err) {
        setIsConfirmingSignOut(false);
        setSignOutError(
          err instanceof Error ? err.message : 'This visit could not be updated. Please search again.'
        );
        setStep('signout');
      }
    })();
  };

  return (
    <div className="min-h-screen bg-[#F5F8FC] text-[#10234F] flex flex-col">
      {/* Compact Public Reception Top Bar */}
      <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-sm border-b border-[#E2E8F0] px-4 sm:px-6 flex items-center justify-between">
        <button
          type="button"
          onClick={goWelcome}
          className="flex items-center gap-3 text-left focus-visible:outline-2 focus-visible:outline-[#1E5D9F] rounded-lg"
        >
          <div className="w-9 h-9 rounded-lg border border-[#E2E8F0] bg-white overflow-hidden flex items-center justify-center shrink-0">
            <img
              src={OPEN_DREAMS_LOGO_URL}
              alt="Open Dreams logo"
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain"
            />
          </div>
          <span
            className="text-base sm:text-lg font-bold tracking-tight whitespace-nowrap"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {settings.orgName.trim().toLowerCase() === 'open dreams' ? (
              <>
                <span className="text-[#1E5D9F]">Open</span>{' '}
                <span className="text-[#F5C400]">Dreams</span>
              </>
            ) : (
              <span className="text-[#1E5D9F]">{settings.orgName}</span>
            )}
          </span>
        </button>

        <button
          type="button"
          onClick={onExitToAdmin}
          className="text-xs sm:text-sm font-medium text-[#64748B] hover:text-[#1E5D9F] px-3 py-2 rounded-lg hover:bg-[#F5F8FC] transition-colors whitespace-nowrap"
        >
          Staff Admin
        </button>
      </header>

      {/* Main Top-Aligned Responsive Viewport */}
      <main className="flex-1 flex items-start justify-center px-4 sm:px-6 pt-4 sm:pt-7 pb-8">
        <div className="w-full max-w-2xl">
          <section className="bg-white border border-[#E2E8F0] rounded-2xl p-6 sm:p-10 flex flex-col justify-center">
            {/* 1. WELCOME PAGE */}
            {step === 'welcome' && (
              <div className="space-y-6">
                <div className="flex flex-col items-center text-center">
                  <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl border border-[#E2E8F0] bg-white p-2 flex items-center justify-center mb-4">
                    <img
                      src={OPEN_DREAMS_LOGO_URL}
                      alt="Open Dreams logo"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <h1 className="text-3xl sm:text-4xl font-bold text-[#10234F] tracking-tight text-balance">
                    Welcome to{' '}
                    {settings.orgName.trim().toLowerCase() === 'open dreams' ? (
                      <>
                        <span className="text-[#1E5D9F]">Open</span>{' '}
                        <span className="text-[#F5C400]">Dreams</span>
                      </>
                    ) : (
                      <span className="text-[#1E5D9F]">{settings.orgName}</span>
                    )}
                  </h1>
                  <p className="text-base sm:text-lg text-[#64748B] mt-2.5 leading-relaxed max-w-lg">
                    Sign in quickly with your phone number or sign out when leaving.
                  </p>
                </div>

                <div className="space-y-3.5 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      resetSignInForm();
                      setStep('signin');
                    }}
                    className="w-full min-h-[60px] sm:min-h-[66px] px-6 py-4 rounded-xl bg-[#1E5D9F] hover:bg-[#174B82] text-white font-semibold text-base sm:text-lg flex items-center justify-between transition-colors focus-visible:outline-2 focus-visible:outline-[#1E5D9F]"
                  >
                    <span className="flex items-center gap-3.5">
                      <LogIn className="w-6 h-6 text-[#F5C400]" aria-hidden="true" />
                      <span>Visitor Sign In</span>
                    </span>
                    <ArrowRight className="w-5 h-5 sm:w-6 sm:h-6" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      resetSignOutFlow();
                      setStep('signout');
                    }}
                    className="w-full min-h-[60px] sm:min-h-[66px] px-6 py-4 rounded-xl bg-white hover:bg-[#F5F8FC] text-[#10234F] border border-[#E2E8F0] hover:border-[#1E5D9F] font-semibold text-base sm:text-lg flex items-center justify-between transition-colors focus-visible:outline-2 focus-visible:outline-[#1E5D9F]"
                  >
                    <span className="flex items-center gap-3.5">
                      <LogOut className="w-6 h-6 text-[#1E5D9F]" aria-hidden="true" />
                      <span>Visitor Sign Out</span>
                    </span>
                    <ArrowRight className="w-5 h-5 sm:w-6 sm:h-6 text-[#64748B]" aria-hidden="true" />
                  </button>
                </div>

                <div className="pt-2 text-xs sm:text-sm text-[#64748B] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <span>{settings.address}</span>
                  <span>{settings.contactPhone}</span>
                </div>
              </div>
            )}

            {/* 2. VISITOR SIGN-IN FORM */}
            {step === 'signin' && (
              <form onSubmit={handleSignInSubmit} noValidate className="space-y-5">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={goWelcome}
                    className="min-h-[46px] min-w-[46px] -ml-2 rounded-xl flex items-center justify-center text-[#475569] hover:text-[#10234F] hover:bg-[#F5F8FC] transition-colors"
                    aria-label="Back to welcome screen"
                  >
                    <ArrowLeft className="w-5 h-5" />
                  </button>
                  <div>
                    <h1 className="text-2xl font-bold text-[#10234F]">Visitor Sign-In</h1>
                    <p className="text-xs sm:text-sm text-[#64748B]">
                      Enter your details below to check in
                    </p>
                  </div>
                </div>

                {signInSubmitError && (
                  <div
                    role="alert"
                    className="p-3.5 rounded-xl bg-[#DC2626]/8 border border-[#DC2626]/30 text-xs sm:text-sm text-[#991B1B] flex items-start gap-2.5"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{signInSubmitError}</span>
                  </div>
                )}

                {activeVisitConflict && (
                  <div
                    role="alert"
                    className="p-4 rounded-xl bg-[#DC2626]/8 border border-[#DC2626]/30 text-sm space-y-3"
                  >
                    <div className="flex items-start gap-2.5 text-[#991B1B]">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                      <div>
                        <div className="font-semibold">You are already signed in</div>
                        <p className="text-xs sm:text-sm mt-1 leading-relaxed">
                          This phone number (<span className="font-medium tabular-nums">{activeVisitConflict.phoneNumber}</span>) already has an active visit checked in at{' '}
                          <span className="font-medium tabular-nums">
                            {formatTime(activeVisitConflict.checkInTime)}
                          </span>
                          . Please sign out before starting another visit.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const phoneToSignOut = phoneNumber || activeVisitConflict.phoneNumber;
                        resetSignOutFlow();
                        setSignOutPhone(phoneToSignOut);
                        setActiveVisitConflict(null);
                        setStep('signout');
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white bg-[#1E5D9F] hover:bg-[#174B82] rounded-lg transition-colors"
                    >
                      <LogOut className="w-4 h-4" aria-hidden="true" />
                      <span>Sign Out Now</span>
                    </button>
                  </div>
                )}

                {/* Full Name */}
                <div>
                  <label
                    htmlFor="visitor-full-name"
                    className="block text-sm sm:text-base font-medium text-[#10234F] mb-1.5"
                  >
                    Full Name <span className="text-[#DC2626]">*</span>
                  </label>
                  <input
                    id="visitor-full-name"
                    type="text"
                    autoComplete="name"
                    maxLength={80}
                    value={fullName}
                    onChange={(e) => {
                      setFullName(e.target.value);
                      if (formErrors.fullName) {
                        setFormErrors({ ...formErrors, fullName: undefined });
                      }
                    }}
                    placeholder="e.g. Amara Okafor"
                    aria-invalid={Boolean(formErrors.fullName)}
                    className={`w-full min-h-[54px] px-4 text-base sm:text-lg bg-white border rounded-xl text-[#10234F] placeholder:text-[#94A3B8] focus:outline-none transition-colors ${
                      formErrors.fullName
                        ? 'border-[#DC2626] focus:border-[#DC2626]'
                        : 'border-[#E2E8F0] focus:border-[#1E5D9F]'
                    }`}
                  />
                  {formErrors.fullName && (
                    <p className="mt-1.5 text-xs sm:text-sm text-[#DC2626] flex items-center gap-1.5">
                      <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{formErrors.fullName}</span>
                    </p>
                  )}
                </div>

                {/* Phone Number */}
                <div>
                  <label
                    htmlFor="visitor-phone"
                    className="block text-sm sm:text-base font-medium text-[#10234F] mb-1.5"
                  >
                    Phone Number <span className="text-[#DC2626]">*</span>
                  </label>
                  <PhoneNumberInput
                    id="visitor-phone"
                    value={phoneNumber}
                    onChange={(nextE164) => {
                      setPhoneNumber(nextE164);
                      if (formErrors.phoneNumber) {
                        setFormErrors({ ...formErrors, phoneNumber: undefined });
                      }
                      if (activeVisitConflict) {
                        setActiveVisitConflict(null);
                      }
                    }}
                    hasError={Boolean(formErrors.phoneNumber || activeVisitConflict)}
                    ariaDescribedBy="visitor-phone-help"
                  />
                  <p id="visitor-phone-help" className="mt-1.5 text-xs text-[#64748B]">
                    Your phone number is used to look up your visit when signing out.
                  </p>
                  {formErrors.phoneNumber && (
                    <p className="mt-1.5 text-xs sm:text-sm text-[#DC2626] flex items-center gap-1.5">
                      <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{formErrors.phoneNumber}</span>
                    </p>
                  )}
                </div>

                {/* Email Address (Optional — no red asterisk) */}
                <div>
                  <label
                    htmlFor="visitor-email"
                    className="block text-sm sm:text-base font-medium text-[#10234F] mb-1.5"
                  >
                    Email Address{' '}
                    <span className="text-xs font-normal text-[#64748B]">(Optional)</span>
                  </label>
                  <input
                    id="visitor-email"
                    type="email"
                    autoComplete="email"
                    maxLength={120}
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (formErrors.email) {
                        setFormErrors({ ...formErrors, email: undefined });
                      }
                    }}
                    placeholder="name@example.com"
                    aria-invalid={Boolean(formErrors.email)}
                    className={`w-full min-h-[54px] px-4 text-base sm:text-lg bg-white border rounded-xl text-[#10234F] placeholder:text-[#94A3B8] focus:outline-none transition-colors ${
                      formErrors.email
                        ? 'border-[#DC2626] focus:border-[#DC2626]'
                        : 'border-[#E2E8F0] focus:border-[#1E5D9F]'
                    }`}
                  />
                  {formErrors.email && (
                    <p className="mt-1.5 text-xs sm:text-sm text-[#DC2626] flex items-center gap-1.5">
                      <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{formErrors.email}</span>
                    </p>
                  )}
                </div>

                {/* Purpose of Visit */}
                <div>
                  <label
                    htmlFor="visitor-purpose"
                    className="block text-sm sm:text-base font-medium text-[#10234F] mb-1.5"
                  >
                    Purpose of Visit <span className="text-[#DC2626]">*</span>
                  </label>
                  <select
                    id="visitor-purpose"
                    value={purpose}
                    onChange={(e) => {
                      const nextPurpose = e.target.value as VisitPurpose | '';
                      setPurpose(nextPurpose);
                      if (nextPurpose !== 'Other') {
                        setOtherPurpose('');
                      } else {
                        setTimeout(() => otherPurposeInputRef.current?.focus(), 20);
                      }
                      if (formErrors.purpose || formErrors.otherPurpose) {
                        setFormErrors({
                          ...formErrors,
                          purpose: undefined,
                          otherPurpose: undefined,
                        });
                      }
                    }}
                    aria-invalid={Boolean(formErrors.purpose)}
                    className={`w-full min-h-[54px] px-4 text-base sm:text-lg bg-white border rounded-xl text-[#10234F] focus:outline-none transition-colors ${
                      formErrors.purpose
                        ? 'border-[#DC2626] focus:border-[#DC2626]'
                        : 'border-[#E2E8F0] focus:border-[#1E5D9F]'
                    }`}
                  >
                    <option value="">Select purpose of visit...</option>
                    {availablePurposes.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                  {formErrors.purpose && (
                    <p className="mt-1.5 text-xs sm:text-sm text-[#DC2626] flex items-center gap-1.5">
                      <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{formErrors.purpose}</span>
                    </p>
                  )}

                  {purpose === 'Other' && (
                    <div className="mt-3.5">
                      <label
                        htmlFor="visitor-other-purpose"
                        className="block text-sm sm:text-base font-medium text-[#10234F] mb-1.5"
                      >
                        Please specify your purpose <span className="text-[#DC2626]">*</span>
                      </label>
                      <input
                        ref={otherPurposeInputRef}
                        id="visitor-other-purpose"
                        type="text"
                        maxLength={100}
                        value={otherPurpose}
                        onChange={(e) => {
                          setOtherPurpose(e.target.value);
                          if (formErrors.otherPurpose) {
                            setFormErrors({ ...formErrors, otherPurpose: undefined });
                          }
                        }}
                        placeholder="e.g. Document pickup"
                        aria-invalid={Boolean(formErrors.otherPurpose)}
                        className={`w-full min-h-[54px] px-4 text-base sm:text-lg bg-white border rounded-xl text-[#10234F] placeholder:text-[#94A3B8] focus:outline-none transition-colors ${
                          formErrors.otherPurpose
                            ? 'border-[#DC2626] focus:border-[#DC2626]'
                            : 'border-[#E2E8F0] focus:border-[#1E5D9F]'
                        }`}
                      />
                      {formErrors.otherPurpose && (
                        <p className="mt-1.5 text-xs sm:text-sm text-[#DC2626] flex items-center gap-1.5">
                          <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>{formErrors.otherPurpose}</span>
                        </p>
                      )}
                    </div>
                  )}
                </div>

                <div className="pt-1">
                  <button
                    type="submit"
                    disabled={isSubmittingSignIn}
                    className="w-full min-h-[56px] px-6 py-3.5 rounded-xl bg-[#1E5D9F] hover:bg-[#174B82] disabled:opacity-60 text-white font-semibold text-base sm:text-lg flex items-center justify-center gap-2.5 transition-colors focus-visible:outline-2 focus-visible:outline-[#1E5D9F]"
                  >
                    <LogIn className="w-5 h-5" aria-hidden="true" />
                    <span>{isSubmittingSignIn ? 'Checking In...' : 'Sign In'}</span>
                  </button>
                </div>
              </form>
            )}

            {/* 3. SIGN-IN CONFIRMATION SCREEN */}
            {step === 'confirmation' && checkInSummary && (
              <div className="space-y-6">
                <div className="flex flex-col items-center text-center">
                  <AnimatedCheckTick variant="checkin" />
                  <h1 className="text-2xl sm:text-3xl font-bold text-[#10234F]">
                    You&apos;re checked in!
                  </h1>
                  <p className="text-sm sm:text-base text-[#64748B] mt-2 max-w-md">
                    Welcome to{' '}
                    <span className="font-semibold text-[#1E5D9F]">Open</span>{' '}
                    <span className="font-semibold text-[#F5C400]">Dreams</span>,{' '}
                    <span className="font-medium text-[#10234F]">{checkInSummary.fullName}</span>.
                    We&apos;re glad to have you here today.
                  </p>
                </div>

                <div className="p-5 rounded-xl bg-[#F5F8FC] border border-[#E2E8F0] space-y-2 text-center">
                  <div className="text-xs sm:text-sm text-[#64748B]">Recorded Arrival Time</div>
                  <div className="text-xl sm:text-2xl font-bold text-[#10234F] tabular-nums">
                    {formatDateTime(checkInSummary.arrivalIso)}
                  </div>
                  <div className="text-xs sm:text-sm text-[#475569]">
                    Purpose: {formatPurposeLabel(checkInSummary.purpose, checkInSummary.customPurpose)}
                  </div>
                </div>

                <div className="p-4 sm:p-5 rounded-xl bg-[#F5C400]/16 border border-[#F5C400]/70 text-[#10234F]">
                  <p className="text-base sm:text-[17px] font-medium text-[#10234F] leading-relaxed text-center">
                    When you are ready to leave, scan the exit QR code or tap{' '}
                    <span className="font-bold text-[#1E5D9F]">Sign Out</span> and enter your
                    phone number (
                    <span className="font-semibold text-[#10234F] tabular-nums">
                      {checkInSummary.phoneNumber}
                    </span>
                    ).
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      resetSignOutFlow();
                      setSignOutPhone(checkInSummary.phoneNumber);
                      setStep('signout');
                    }}
                    className="min-h-[52px] px-5 py-3 rounded-xl bg-white border border-[#E2E8F0] hover:border-[#1E5D9F] text-[#10234F] text-base font-semibold transition-colors"
                  >
                    Sign Out
                  </button>
                  <button
                    type="button"
                    onClick={goWelcome}
                    className="min-h-[52px] px-5 py-3 rounded-xl bg-[#1E5D9F] hover:bg-[#174B82] text-white text-base font-semibold transition-colors"
                  >
                    Done
                  </button>
                </div>
              </div>
            )}

            {/* 4A. VISITOR SIGN-OUT — DIRECT PHONE SIGN-OUT */}
            {step === 'signout' && (
              <form onSubmit={handleDirectSignOutSubmit} noValidate className="space-y-5">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={goWelcome}
                    className="min-h-[46px] min-w-[46px] -ml-2 rounded-xl flex items-center justify-center text-[#475569] hover:text-[#10234F] hover:bg-[#F5F8FC] transition-colors"
                    aria-label="Back to welcome screen"
                  >
                    <ArrowLeft className="w-5 h-5" />
                  </button>
                  <div>
                    <h1 className="text-2xl font-bold text-[#10234F]">Visitor Sign-Out</h1>
                    <p className="text-xs sm:text-sm text-[#64748B]">
                      Enter the phone number you used during sign-in
                    </p>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="signout-phone"
                    className="block text-sm sm:text-base font-medium text-[#10234F] mb-1.5"
                  >
                    Phone Number <span className="text-[#DC2626]">*</span>
                  </label>
                  <PhoneNumberInput
                    id="signout-phone"
                    value={signOutPhone}
                    onChange={(nextE164) => {
                      setSignOutPhone(nextE164);
                      if (signOutError) setSignOutError(null);
                    }}
                    hasError={Boolean(signOutError)}
                  />
                  {signOutError && (
                    <p className="mt-2 text-xs sm:text-sm text-[#DC2626] flex items-start gap-1.5">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{signOutError}</span>
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={isSearchingVisit}
                  className="w-full min-h-[56px] px-6 py-3.5 rounded-xl bg-[#1E5D9F] hover:bg-[#174B82] disabled:opacity-60 text-white font-semibold text-base sm:text-lg flex items-center justify-center gap-2.5 transition-colors focus-visible:outline-2 focus-visible:outline-[#1E5D9F]"
                >
                  <LogOut className="w-5 h-5" aria-hidden="true" />
                  <span>{isSearchingVisit ? 'Signing Out...' : 'Sign Out'}</span>
                </button>
              </form>
            )}

            {/* 4B. VISITOR SIGN-OUT — SELECT & CONFIRM ACTIVE VISIT */}
            {step === 'signout_confirm' && matchedVisits.length > 0 && (
              <div className="space-y-5">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setStep('signout')}
                    className="min-h-[46px] min-w-[46px] -ml-2 rounded-xl flex items-center justify-center text-[#475569] hover:text-[#10234F] hover:bg-[#F5F8FC] transition-colors"
                    aria-label="Back to phone lookup"
                  >
                    <ArrowLeft className="w-5 h-5" />
                  </button>
                  <div>
                    <h1 className="text-2xl font-bold text-[#10234F]">
                      {matchedVisits.length > 1 ? 'Select Your Visit' : 'Confirm Sign-Out'}
                    </h1>
                    <p className="text-xs sm:text-sm text-[#64748B]">
                      {matchedVisits.length > 1
                        ? `We found ${matchedVisits.length} active visits for ${formatE164ForDisplay(signOutPhone)}. Choose the visit to sign out.`
                        : 'Review your active visit details below and confirm sign-out.'}
                    </p>
                  </div>
                </div>

                <div className="space-y-3" role={matchedVisits.length > 1 ? 'radiogroup' : undefined}>
                  {matchedVisits.map((visit) => {
                    const isSelected = selectedRecordKey === visit.recordKey;
                    return (
                      <button
                        key={visit.recordKey}
                        type="button"
                        onClick={() => setSelectedRecordKey(visit.recordKey)}
                        aria-pressed={isSelected}
                        className={`w-full text-left p-4 sm:p-5 rounded-xl border transition-colors ${
                          isSelected
                            ? 'bg-[#F5F8FC] border-[#1E5D9F] ring-1 ring-[#1E5D9F]'
                            : 'bg-white border-[#E2E8F0] hover:border-[#1E5D9F]/60'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="space-y-2">
                            <div className="flex items-center gap-2 text-base sm:text-lg font-semibold text-[#10234F]">
                              <User className="w-4 h-4 text-[#1E5D9F] shrink-0" aria-hidden="true" />
                              <span>{visit.fullName}</span>
                            </div>

                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-[#475569]">
                              <span className="inline-flex items-center gap-1.5">
                                <Briefcase className="w-3.5 h-3.5 text-[#64748B]" aria-hidden="true" />
                                <span>{formatPurposeLabel(visit.purpose, visit.customPurpose)}</span>
                              </span>
                              <span className="inline-flex items-center gap-1.5 tabular-nums">
                                <Clock className="w-3.5 h-3.5 text-[#64748B]" aria-hidden="true" />
                                <span>Arrived {formatTime(visit.checkInTime)}</span>
                              </span>
                            </div>
                          </div>

                          {matchedVisits.length > 1 && (
                            <span
                              className={`mt-1 w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                                isSelected ? 'border-[#1E5D9F]' : 'border-[#CBD5E1]'
                              }`}
                              aria-hidden="true"
                            >
                              {isSelected && (
                                <span className="w-2.5 h-2.5 rounded-full bg-[#1E5D9F]" />
                              )}
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="space-y-2.5 pt-1">
                  <button
                    type="button"
                    onClick={handleConfirmSignOutSubmit}
                    disabled={!selectedRecordKey || isConfirmingSignOut}
                    className="w-full min-h-[56px] px-6 py-3.5 rounded-xl bg-[#1E5D9F] hover:bg-[#174B82] disabled:opacity-50 text-white font-semibold text-base sm:text-lg flex items-center justify-center gap-2.5 transition-colors focus-visible:outline-2 focus-visible:outline-[#1E5D9F]"
                  >
                    <LogOut className="w-5 h-5" aria-hidden="true" />
                    <span>
                      {isConfirmingSignOut ? 'Signing Out...' : 'Confirm Sign Out'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setStep('signout')}
                    className="w-full min-h-[46px] px-4 py-2.5 rounded-xl text-sm font-medium text-[#64748B] hover:text-[#10234F] hover:bg-[#F5F8FC] transition-colors"
                  >
                    Use a different phone number
                  </button>
                </div>
              </div>
            )}

            {/* 5. SIGN-OUT CONFIRMATION */}
            {step === 'signout_success' && signOutCompletedInfo && (
              <div className="space-y-6 text-center">
                <AnimatedCheckTick variant="signout" />

                <div>
                  <h1 className="text-2xl sm:text-3xl font-bold text-[#10234F]">
                    You&apos;re signed out!
                  </h1>
                  <p className="text-sm sm:text-base text-[#64748B] mt-2">
                    Thank you for visiting{' '}
                    <span className="font-semibold text-[#1E5D9F]">Open</span>{' '}
                    <span className="font-semibold text-[#F5C400]">Dreams</span>,{' '}
                    <span className="font-medium text-[#10234F]">
                      {signOutCompletedInfo.fullName}
                    </span>
                    . Have a safe journey ahead.
                  </p>
                </div>

                <div className="p-4 sm:p-5 rounded-xl bg-[#F5F8FC] border border-[#E2E8F0] text-sm sm:text-base space-y-1">
                  <div className="font-medium text-[#10234F]">
                    {formatPurposeLabel(
                      signOutCompletedInfo.purpose,
                      signOutCompletedInfo.customPurpose
                    )}
                  </div>
                  <div className="text-xs sm:text-sm text-[#64748B] tabular-nums">
                    Departure recorded at {formatDateTime(signOutCompletedInfo.departureIso)}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={goWelcome}
                  className="w-full min-h-[54px] px-6 py-3.5 rounded-xl bg-[#1E5D9F] hover:bg-[#174B82] text-white font-semibold text-base transition-colors"
                >
                  Return to Welcome Screen
                </button>
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
