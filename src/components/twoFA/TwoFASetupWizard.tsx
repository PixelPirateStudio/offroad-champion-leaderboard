import React, { useState, useEffect } from 'react';
import { XMarkIcon, CheckCircleIcon } from '@heroicons/react/24/solid';
import OTPInput from './OTPInput';
import MethodSelector from './MethodSelector';
import BackupCodesDisplay from './BackupCodesDisplay';
import { twoFAApi } from '@/services/twoFAApi';

type Method = 'email' | 'totp';
type Step = 'method' | 'verify' | 'backup' | 'success';

interface TwoFASetupWizardProps {
  isOpen: boolean;
  onClose: () => void;
  onComplete: () => void;
  userEmail: string | null;
}

const STEP_LABELS: Record<Step, string> = {
  method: 'Choose method',
  verify: 'Verify',
  backup: 'Save backup codes',
  success: 'Complete',
};
const STEPS: Step[] = ['method', 'verify', 'backup', 'success'];

export default function TwoFASetupWizard({ isOpen, onClose, onComplete, userEmail }: TwoFASetupWizardProps) {
  const [step, setStep] = useState<Step>('method');
  const [method, setMethod] = useState<Method | null>(null);
  const [otp, setOtp] = useState('');
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState<string | null>(null);
  const [manualCode, setManualCode] = useState<string | null>(null);
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [codeSent, setCodeSent] = useState(false);

  // Resend cooldown timer
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const t = setTimeout(() => setResendCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [resendCooldown]);

  // Reset on close
  useEffect(() => {
    if (!isOpen) {
      setStep('method');
      setMethod(null);
      setOtp('');
      setQrCodeDataUrl(null);
      setManualCode(null);
      setBackupCodes([]);
      setError('');
      setCodeSent(false);
      setResendCooldown(0);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const currentStepIndex = STEPS.indexOf(step);

  // ── Step: method selection → initiate setup ──────────────────────────────
  const handleMethodNext = async () => {
    if (!method) return;
    setError('');
    setIsLoading(true);
    try {
      const result = await twoFAApi.initiateSetup(method);
      if (method === 'email') {
        setCodeSent(true);
        setResendCooldown(30);
      } else if (method === 'totp') {
        setQrCodeDataUrl(result.qrCodeDataUrl ?? null);
        setManualCode(result.manualCode ?? null);
      }
      setStep('verify');
    } catch (err) {
      setError((err as Error).message || 'Setup failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResend = async () => {
    if (resendCooldown > 0) return;
    setError('');
    setIsLoading(true);
    try {
      await twoFAApi.resendCode();
      setResendCooldown(30);
    } catch (err) {
      setError((err as Error).message || 'Failed to resend code.');
    } finally {
      setIsLoading(false);
    }
  };

  // ── Step: verify OTP → get backup codes ──────────────────────────────────
  const handleVerify = async () => {
    if (!method) return;
    setError('');
    setIsLoading(true);
    try {
      const result = await twoFAApi.confirmSetup(otp, method);
      setBackupCodes(result.backupCodes);
      setStep('backup');
    } catch (err) {
      setError((err as Error).message || 'Invalid code. Please try again.');
      setOtp('');
    } finally {
      setIsLoading(false);
    }
  };

  // ── Step: backup codes confirmed ─────────────────────────────────────────
  const handleBackupConfirmed = () => {
    setStep('success');
  };

  const handleFinish = () => {
    onClose();
    onComplete();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4"
      onClick={(e) => e.target === e.currentTarget && step !== 'backup' && onClose()}
    >
      <div className="bg-[#190F31] border border-purple-900/50 rounded-xl w-full max-w-lg shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-purple-900/30">
          <div>
            <h2 className="text-lg font-bold text-white">Set up Two-Step Verification</h2>
            <p className="text-xs text-gray-400 mt-0.5">
              Step {currentStepIndex + 1} of {STEPS.length} — {STEP_LABELS[step]}
            </p>
          </div>
          {step !== 'backup' && (
            <button onClick={onClose} className="text-gray-500 hover:text-gray-300 transition-colors">
              <XMarkIcon className="h-5 w-5" />
            </button>
          )}
        </div>

        {/* Progress bar */}
        <div className="h-1 bg-purple-900/30">
          <div
            className="h-full bg-purple-600 transition-all duration-300"
            style={{ width: `${((currentStepIndex + 1) / STEPS.length) * 100}%` }}
          />
        </div>

        {/* Body */}
        <div className="px-6 py-6 space-y-5">
          {error && (
            <div className="rounded-md bg-red-900/30 border border-red-500/50 p-3">
              <p className="text-sm text-red-200">{error}</p>
            </div>
          )}

          {/* ── Step 1: choose method ─────────────────────────────────── */}
          {step === 'method' && (
            <>
              <p className="text-sm text-gray-400">
                Choose how you&apos;d like to receive your verification codes.
              </p>
              <MethodSelector selected={method} onSelect={setMethod} userEmail={userEmail} />
              <button
                type="button"
                disabled={!method || isLoading}
                onClick={handleMethodNext}
                className="w-full py-3 text-sm font-semibold bg-purple-600 hover:bg-purple-700 text-white rounded-lg disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                {isLoading ? 'Starting setup…' : 'Continue'}
              </button>
            </>
          )}

          {/* ── Step 2a: email verify ─────────────────────────────────── */}
          {step === 'verify' && method === 'email' && (
            <>
              <div className="text-center space-y-2">
                <p className="text-sm text-gray-300">
                  A 6-digit code was sent to <span className="text-white font-medium">{userEmail}</span>.
                  Enter it below to verify.
                </p>
              </div>
              <OTPInput value={otp} onChange={setOtp} disabled={isLoading} />
              <button
                type="button"
                disabled={otp.length < 6 || isLoading}
                onClick={handleVerify}
                className="w-full py-3 text-sm font-semibold bg-purple-600 hover:bg-purple-700 text-white rounded-lg disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                {isLoading ? 'Verifying…' : 'Verify code'}
              </button>
              <div className="text-center">
                <button
                  type="button"
                  disabled={resendCooldown > 0 || isLoading}
                  onClick={handleResend}
                  className="text-sm text-purple-400 hover:text-purple-300 disabled:text-gray-600 disabled:cursor-not-allowed transition-colors"
                >
                  {resendCooldown > 0
                    ? `Resend in ${resendCooldown}s`
                    : 'Resend code'}
                </button>
              </div>
            </>
          )}

          {/* ── Step 2b: TOTP verify ──────────────────────────────────── */}
          {step === 'verify' && method === 'totp' && (
            <>
              {qrCodeDataUrl ? (
                <div className="text-center space-y-3">
                  <p className="text-sm text-gray-300">
                    Scan this QR code with your authenticator app (Google Authenticator, Authy, etc.).
                  </p>
                  <div className="flex justify-center">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={qrCodeDataUrl}
                      alt="TOTP QR code"
                      className="rounded-lg border border-purple-900/30 bg-white p-2"
                      width={180}
                      height={180}
                    />
                  </div>
                  {manualCode && (
                    <div>
                      <p className="text-xs text-gray-500 mb-1">Can&apos;t scan? Enter this code manually:</p>
                      <code className="text-xs font-mono bg-[#0E0A1B] border border-purple-900/30 text-green-400 px-3 py-1.5 rounded-lg tracking-widest break-all select-all">
                        {manualCode}
                      </code>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-sm text-gray-400 text-center">Loading QR code…</p>
              )}
              <p className="text-sm text-gray-400 text-center">
                After scanning, enter the 6-digit code from your app:
              </p>
              <OTPInput value={otp} onChange={setOtp} disabled={isLoading} />
              <button
                type="button"
                disabled={otp.length < 6 || isLoading}
                onClick={handleVerify}
                className="w-full py-3 text-sm font-semibold bg-purple-600 hover:bg-purple-700 text-white rounded-lg disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                {isLoading ? 'Verifying…' : 'Verify and enable'}
              </button>
            </>
          )}

          {/* ── Step 3: backup codes ──────────────────────────────────── */}
          {step === 'backup' && (
            <BackupCodesDisplay codes={backupCodes} onConfirmed={handleBackupConfirmed} />
          )}

          {/* ── Step 4: success ───────────────────────────────────────── */}
          {step === 'success' && (
            <div className="text-center space-y-4 py-4">
              <CheckCircleIcon className="h-16 w-16 text-green-400 mx-auto" />
              <div>
                <h3 className="text-lg font-bold text-white">Two-step verification enabled!</h3>
                <p className="text-sm text-gray-400 mt-1">
                  Your account is now protected with{' '}
                  {method === 'email' ? 'email verification' : 'an authenticator app'}.
                </p>
              </div>
              <button
                type="button"
                onClick={handleFinish}
                className="px-8 py-3 text-sm font-semibold bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors"
              >
                Done
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
