import React, { useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { Eye, EyeOff, Lock, ArrowLeft, AlertCircle } from 'lucide-react';
import { OPEN_DREAMS_LOGO_URL } from '../../constants/brand';
import { StaffMember } from '../../types/visitor';
import { supabase } from '../../supabaseClient.js';
import { ensureAdminBootstrap } from '../../services/supabaseDb';

interface AdminAuthScreenProps {
  staffUsers: StaffMember[];
  onSuccess: (member: StaffMember, authUser: User) => void;
  onOpenVisitorPortal: () => void;
}

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_SECONDS = 60;

export function AdminAuthScreen({
  staffUsers,
  onSuccess,
  onOpenVisitorPortal,
}: AdminAuthScreenProps) {
  const activeStaff = staffUsers.filter((u) => u.status === 'Active');
  const selectableStaff = activeStaff.length > 0 ? activeStaff : staffUsers;

  const [selectedStaffId, setSelectedStaffId] = useState<string>(
    () => selectableStaff[0]?.id ?? ''
  );
  const [passcode, setPasscode] = useState('');
  const [showPasscode, setShowPasscode] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [lockedUntilMs, setLockedUntilMs] = useState<number | null>(null);
  const [remainingSeconds, setRemainingSeconds] = useState(0);

  useEffect(() => {
    if (!selectableStaff.some((s) => s.id === selectedStaffId) && selectableStaff[0]) {
      setSelectedStaffId(selectableStaff[0].id);
    }
  }, [selectableStaff, selectedStaffId]);

  useEffect(() => {
    if (!lockedUntilMs) {
      setRemainingSeconds(0);
      return;
    }

    const updateCountdown = () => {
      const diff = Math.ceil((lockedUntilMs - Date.now()) / 1000);
      if (diff <= 0) {
        setLockedUntilMs(null);
        setRemainingSeconds(0);
        setFailedAttempts(0);
        setError(null);
      } else {
        setRemainingSeconds(diff);
      }
    };

    updateCountdown();
    const timer = window.setInterval(updateCountdown, 500);
    return () => window.clearInterval(timer);
  }, [lockedUntilMs]);

  const isLockedOut = Boolean(lockedUntilMs && Date.now() < lockedUntilMs);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isLockedOut) return;

    const staffMember = selectableStaff.find((s) => s.id === selectedStaffId);
    if (!staffMember) {
      setError('Select an admin profile to continue.');
      return;
    }

    if (!passcode.trim()) {
      setError('Please enter the admin password.');
      return;
    }

    setIsVerifying(true);
    void (async () => {
      try {
        const { data, error: authError } = await supabase.auth.signInWithPassword({
          email: staffMember.email,
          password: passcode,
        });

        if (authError || !data.user) {
          const nextAttempts = failedAttempts + 1;
          setFailedAttempts(nextAttempts);
          setIsVerifying(false);
          setPasscode('');

          if (nextAttempts >= MAX_FAILED_ATTEMPTS) {
            setLockedUntilMs(Date.now() + LOCKOUT_SECONDS * 1000);
            setError(
              `Too many incorrect attempts. Sign-in is paused for ${LOCKOUT_SECONDS} seconds.`
            );
          } else {
            const remaining = MAX_FAILED_ATTEMPTS - nextAttempts;
            const detail =
              authError?.message && !authError.message.toLowerCase().includes('invalid login')
                ? `${authError.message}. `
                : `Incorrect password for ${staffMember.name}. `;
            setError(
              `${detail}${remaining} ${remaining === 1 ? 'attempt' : 'attempts'} remaining.`
            );
          }
          return;
        }

        const resolvedMember = await ensureAdminBootstrap(data.user);
        setError(null);
        setFailedAttempts(0);
        setPasscode('');
        setIsVerifying(false);
        onSuccess(resolvedMember, data.user);
      } catch (err) {
        setIsVerifying(false);
        setPasscode('');
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to reach Supabase authentication. Please try again.'
        );
      }
    })();
  };

  return (
    <div className="min-h-screen bg-[#F5F8FC] text-[#10234F] flex flex-col">
      {/* Top Bar */}
      <header className="h-16 bg-white border-b border-[#E2E8F0] px-4 sm:px-6 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg border border-[#E2E8F0] bg-white overflow-hidden flex items-center justify-center shrink-0">
            <img
              src={OPEN_DREAMS_LOGO_URL}
              alt="Open Dreams logo"
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain"
            />
          </div>
          <span
            className="text-base font-bold tracking-tight whitespace-nowrap"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            <span className="text-[#1E5D9F]">Open</span>{' '}
            <span className="text-[#F5C400]">Dreams</span>
          </span>
        </div>

        <button
          type="button"
          onClick={onOpenVisitorPortal}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1E5D9F] hover:text-[#10234F] px-3 py-2 rounded-lg hover:bg-[#F5F8FC] transition-colors whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Visitor Portal</span>
        </button>
      </header>

      {/* Top-Aligned Centered Auth Card */}
      <main className="flex-1 flex items-start justify-center px-4 sm:px-6 pt-8 sm:pt-14 pb-10">
        <div className="w-full max-w-md bg-white border border-[#E2E8F0] rounded-2xl p-6 sm:p-8 shadow-xs">
          <div className="flex flex-col items-center text-center mb-6">
            <div className="w-16 h-16 rounded-2xl border border-[#E2E8F0] bg-white p-1.5 flex items-center justify-center mb-4">
              <img
                src={OPEN_DREAMS_LOGO_URL}
                alt="Open Dreams logo"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain"
              />
            </div>
            <h1 className="text-2xl font-bold text-[#10234F]">
              <span className="text-[#1E5D9F]">Open</span>{' '}
              <span className="text-[#F5C400]">Dreams</span> Admin
            </h1>
            <p className="text-sm text-[#64748B] mt-1.5">
              Select your admin role and enter the password to access the Admin Portal.
            </p>
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div>
              <label
                htmlFor="admin-role-select"
                className="block text-sm font-medium text-[#10234F] mb-1.5"
              >
                Admin Role
              </label>
              <select
                id="admin-role-select"
                value={selectedStaffId}
                onChange={(e) => {
                  setSelectedStaffId(e.target.value);
                  if (error && !isLockedOut) setError(null);
                }}
                disabled={isLockedOut}
                className="w-full min-h-[48px] px-3.5 text-base bg-white border border-[#E2E8F0] rounded-xl text-[#10234F] focus:outline-none focus:border-[#1E5D9F] disabled:opacity-60"
              >
                {selectableStaff.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-sm font-medium text-[#10234F] mb-1.5"
              >
                Admin Password
              </label>
              <div className="relative">
                <input
                  id="admin-password"
                  type={showPasscode ? 'text' : 'password'}
                  autoFocus
                  autoComplete="current-password"
                  maxLength={64}
                  disabled={isLockedOut}
                  value={passcode}
                  onChange={(e) => {
                    setPasscode(e.target.value);
                    if (error && !isLockedOut) setError(null);
                  }}
                  placeholder="Enter admin password"
                  aria-invalid={Boolean(error)}
                  className={`w-full min-h-[48px] pl-4 pr-12 text-base bg-white border rounded-xl text-[#10234F] placeholder:text-[#94A3B8] focus:outline-none transition-colors disabled:opacity-60 ${
                    error
                      ? 'border-[#DC2626] focus:border-[#DC2626]'
                      : 'border-[#E2E8F0] focus:border-[#1E5D9F]'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPasscode((s) => !s)}
                  aria-label={showPasscode ? 'Hide password' : 'Show password'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-[#64748B] hover:text-[#10234F] rounded-lg"
                >
                  {showPasscode ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
              {error && (
                <p className="mt-1.5 text-xs text-[#DC2626] flex items-start gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    {isLockedOut
                      ? `Too many incorrect attempts. Try again in ${remainingSeconds}s.`
                      : error}
                  </span>
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={isVerifying || isLockedOut}
              className="w-full min-h-[50px] px-5 py-3 rounded-xl bg-[#1E5D9F] hover:bg-[#174B82] disabled:opacity-60 text-white font-semibold text-base flex items-center justify-center gap-2 transition-colors focus-visible:outline-2 focus-visible:outline-[#1E5D9F]"
            >
              <Lock className="w-4 h-4 text-[#F5C400]" aria-hidden="true" />
              <span>
                {isLockedOut
                  ? `Locked (${remainingSeconds}s)`
                  : isVerifying
                    ? 'Verifying...'
                    : 'Access Admin Panel'}
              </span>
            </button>
          </form>

          <div className="mt-5 pt-1 text-center">
            <button
              type="button"
              onClick={onOpenVisitorPortal}
              className="text-xs font-medium text-[#64748B] hover:text-[#1E5D9F] transition-colors"
            >
              Visitor check-in? Open the public Visitor Portal
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
