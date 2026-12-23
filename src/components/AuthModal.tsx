import React, { useEffect, useState } from 'react';
import { Phone, X, ArrowRight, ShieldCheck, AlertCircle } from 'lucide-react';
import type { ConfirmationResult } from 'firebase/auth';
import { clearRecaptcha, sendPhoneOtp, signInWithGoogle } from '../lib/firebase';
import { isValidIndianPhone, normalizePhoneNumber } from '../lib/utils';
import { useAuth } from '../context/AuthContext';

export const AuthModal: React.FC = () => {
  const { authModalOpen, closeAuthModal } = useAuth();
  const [phoneInput, setPhoneInput] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [confirmation, setConfirmation] = useState<ConfirmationResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!authModalOpen) {
      setStep('phone');
      setOtpInput('');
      setError('');
      setNotice('');
      setConfirmation(null);
      clearRecaptcha();
    }
  }, [authModalOpen]);

  if (!authModalOpen) return null;

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    if (!isValidIndianPhone(phoneInput)) {
      setError('Enter a valid 10-digit Indian mobile number (or include country code).');
      return;
    }
    const e164 = normalizePhoneNumber(phoneInput);
    setBusy(true);
    try {
      const result = await sendPhoneOtp(e164, 'recaptcha-container');
      setConfirmation(result);
      setStep('otp');
      setNotice(`Verification code sent to ${e164}.`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('operation-not-allowed') || msg.includes('auth/configuration-not-found')) {
        setError(
          'Phone OTP sign-in needs to be enabled in Firebase Console (Authentication → Sign-in method → Phone). Meanwhile, you can sign in with Google below.',
        );
      } else if (msg.includes('billing-not-enabled') || msg.includes('quota')) {
        setError(
          'SMS quota or billing is not active on this Firebase project yet. Enable Blaze SMS or use Google Sign-In below.',
        );
      } else {
        setError('Could not send OTP right now. Verify your phone number or try Google Sign-In below.');
      }
      clearRecaptcha();
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmation || otpInput.trim().length < 6) {
      setError('Enter the 6-digit OTP sent to your phone.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await confirmation.confirm(otpInput.trim());
      closeAuthModal();
    } catch {
      setError('Invalid or expired OTP code. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setBusy(true);
    setError('');
    try {
      await signInWithGoogle();
      closeAuthModal();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '';
      if (!msg.includes('popup-closed')) {
        setError('Google sign-in could not be completed. Please try again.');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-violet-night/70 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="relative w-full max-w-md bg-ivory-surface rounded-lg border border-hairline shadow-2xl p-8 reveal-in">
        <button
          onClick={closeAuthModal}
          className="absolute right-5 top-5 p-2 text-ink-muted hover:text-violet transition-colors cursor-pointer"
          aria-label="Close sign in dialog"
        >
          <X className="w-5 h-5" />
        </button>

        <p className="text-xs font-medium tracking-[0.14em] uppercase text-plum mb-2">
          Member Access
        </p>
        <h2 id="auth-modal-title" className="font-serif text-3xl text-violet mb-2">
          Sign in to the Club
        </h2>
        <p className="text-sm text-ink-muted leading-relaxed mb-6">
          Use your verified mobile number to automatically link your Vocal Auditions, Band Auditions, Farewell, and Winter Music Festival records.
        </p>

        {error && (
          <div className="mb-5 flex items-start gap-2.5 p-3.5 rounded-md bg-plum/10 border border-plum/30 text-xs text-violet leading-relaxed">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-plum" />
            <span>{error}</span>
          </div>
        )}

        {notice && (
          <div className="mb-5 flex items-start gap-2.5 p-3.5 rounded-md bg-champagne/40 border border-champagne-muted text-xs text-violet leading-relaxed">
            <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-violet" />
            <span>{notice}</span>
          </div>
        )}

        {step === 'phone' ? (
          <form onSubmit={handleSendOtp} className="space-y-4">
            <div>
              <label htmlFor="otp-phone" className="block text-xs font-medium text-ink mb-1.5">
                Mobile Number
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-ink-subtle absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="otp-phone"
                  type="tel"
                  inputMode="tel"
                  placeholder="+91 98765 43210"
                  value={phoneInput}
                  onChange={(e) => setPhoneInput(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-ivory border border-hairline rounded-md text-sm text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-2 focus:ring-plum/40 tabular-nums"
                  required
                />
              </div>
              <p className="mt-1.5 text-[11px] text-ink-subtle">
                Indian 10-digit numbers default to +91. Real SMS OTP powered by Firebase Authentication.
              </p>
            </div>
            <button
              type="submit"
              disabled={busy}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-violet text-ivory text-sm font-medium rounded-md hover:bg-violet-deep transition-colors disabled:opacity-60 cursor-pointer"
            >
              <span>{busy ? 'Sending OTP...' : 'Send OTP'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <div>
              <label htmlFor="otp-code" className="block text-xs font-medium text-ink mb-1.5">
                Enter 6-digit OTP
              </label>
              <input
                id="otp-code"
                type="text"
                inputMode="numeric"
                maxLength={6}
                placeholder="123456"
                value={otpInput}
                onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ''))}
                className="w-full px-4 py-2.5 bg-ivory border border-hairline rounded-md text-center font-mono text-lg tracking-[0.4em] text-violet focus:outline-none focus:ring-2 focus:ring-plum/40 tabular-nums"
                required
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="w-full py-2.5 px-4 bg-violet text-ivory text-sm font-medium rounded-md hover:bg-violet-deep transition-colors disabled:opacity-60 cursor-pointer"
            >
              {busy ? 'Verifying...' : 'Verify & Continue'}
            </button>
            <button
              type="button"
              onClick={() => {
                setStep('phone');
                setOtpInput('');
              }}
              className="w-full py-1.5 text-xs text-ink-muted hover:text-violet transition-colors cursor-pointer"
            >
              Use a different number
            </button>
          </form>
        )}

        <div id="recaptcha-container" />

        <div className="my-6 flex items-center gap-3">
          <div className="h-px flex-1 bg-hairline" />
          <span className="text-[11px] uppercase tracking-wider text-ink-subtle">Or continue with</span>
          <div className="h-px flex-1 bg-hairline" />
        </div>

        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={busy}
          className="w-full flex items-center justify-center gap-2.5 py-2.5 px-4 bg-ivory border border-hairline text-ink text-sm font-medium rounded-md hover:bg-ivory-warm transition-colors disabled:opacity-60 cursor-pointer"
        >
          <span className="font-serif text-base font-semibold text-plum">G</span>
          <span>Continue with Google</span>
        </button>

        <p className="mt-5 text-[11px] text-ink-subtle text-center leading-relaxed">
          Private participant data and phone numbers are never shown publicly. Only verified account holders and club administrators can view records.
        </p>
      </div>
    </div>
  );
};
