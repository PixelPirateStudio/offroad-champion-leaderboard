import React, { useState, useEffect } from 'react';
import { useUserAuth } from '@/contexts/UserAuthContext';
import { useRouter } from 'next/router';
import { UserCircleIcon, ShieldCheckIcon } from '@heroicons/react/24/solid';
import OTPInput from '@/components/twoFA/OTPInput';

const METHOD_SUBTITLE: Record<string, string> = {
  email: 'Check your email for a 6-digit verification code.',
  totp: 'Open your authenticator app and enter the 6-digit code.',
  sms: 'Check your phone for a verification code.',
};

export default function UserLogin() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [otp, setOtp] = useState('');
  const [useBackupCode, setUseBackupCode] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [resendError, setResendError] = useState('');

  const { login, completeTwoFA, cancelTwoFA, pendingTwoFA, isAuthenticated } = useUserAuth();
  const router = useRouter();

  useEffect(() => {
    if (isAuthenticated) router.push('/dashboard');
  }, [isAuthenticated, router]);

  // Resend cooldown timer
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const t = setTimeout(() => setResendCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [resendCooldown]);

  // When 2FA challenge begins for email, start the cooldown
  useEffect(() => {
    if (pendingTwoFA?.method === 'email') {
      setResendCooldown(30);
    }
  }, [pendingTwoFA]);

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);
    try {
      await login({ username, password });
      // If 2FA is required, pendingTwoFA will be set and we stay on this page.
      // If not, context redirects to /dashboard.
    } catch (err) {
      setError((err as Error).message || 'Login failed. Please check your credentials.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleTwoFASubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);
    try {
      await completeTwoFA(otp);
    } catch (err) {
      setError((err as Error).message || 'Verification failed. Please try again.');
      setOtp('');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResend = async () => {
    if (resendCooldown > 0) return;
    setResendError('');
    try {
      // Resend using the stored pre-auth token
      const token = typeof localStorage !== 'undefined' ? null : null; // tempToken in context
      // We use the twoFAApi directly with the temp token via Authorization header
      // The context stores the tempToken; the API service reads from localStorage.
      // For resend during login, temporarily store tempToken, call resend, then remove.
      if (pendingTwoFA) {
        const prev = localStorage.getItem('userToken');
        localStorage.setItem('userToken', pendingTwoFA.tempToken);
        try {
          const { twoFAApi } = await import('@/services/twoFAApi');
          await twoFAApi.resendCode();
        } finally {
          if (prev !== null) localStorage.setItem('userToken', prev);
          else localStorage.removeItem('userToken');
        }
        setResendCooldown(30);
      }
    } catch (err) {
      setResendError((err as Error).message || 'Failed to resend code.');
    }
  };

  // ── Two-step verification screen ────────────────────────────────────────
  if (pendingTwoFA) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-[#0E0A1B] to-[#190F31] flex items-center justify-center px-4 sm:px-6 lg:px-8">
        <div className="max-w-md w-full space-y-8">
          <div>
            <div className="flex justify-center">
              <ShieldCheckIcon className="h-16 w-16 text-purple-500" />
            </div>
            <h2 className="mt-6 text-center text-3xl font-extrabold text-white">
              Two-step verification
            </h2>
            <p className="mt-2 text-center text-sm text-gray-400">
              {METHOD_SUBTITLE[pendingTwoFA.method] ?? 'Enter your verification code.'}
            </p>
          </div>

          <form className="mt-8 space-y-6" onSubmit={handleTwoFASubmit}>
            {error && (
              <div className="rounded-md bg-red-900/30 border border-red-500/50 p-4">
                <p className="text-sm text-red-200">{error}</p>
              </div>
            )}

            {useBackupCode ? (
              <div className="space-y-2">
                <input
                  type="text"
                  autoComplete="one-time-code"
                  spellCheck={false}
                  maxLength={10}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.toLowerCase().trim())}
                  disabled={isLoading}
                  placeholder="e.g. a1b2c3d4e5"
                  className="w-full px-4 py-3 text-center font-mono tracking-widest text-lg bg-[#0E0A1B] border border-purple-900/30 text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 disabled:opacity-50"
                />
                <p className="text-xs text-center text-gray-500">Enter your 10-character backup code</p>
              </div>
            ) : (
              <OTPInput value={otp} onChange={setOtp} disabled={isLoading} />
            )}

            <button
              type="submit"
              disabled={(useBackupCode ? otp.length < 6 : otp.length < 6) || isLoading}
              className="w-full flex justify-center py-3 px-4 border border-transparent text-sm font-medium rounded-lg text-white bg-purple-600 hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isLoading ? 'Verifying…' : 'Verify'}
            </button>

            {pendingTwoFA.method === 'email' && (
              <div className="text-center space-y-1">
                {resendError && (
                  <p className="text-xs text-red-400">{resendError}</p>
                )}
                <button
                  type="button"
                  disabled={resendCooldown > 0}
                  onClick={handleResend}
                  className="text-sm text-purple-400 hover:text-purple-300 disabled:text-gray-600 disabled:cursor-not-allowed transition-colors"
                >
                  {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend code'}
                </button>
              </div>
            )}

            <div className="text-center">
              <button
                type="button"
                onClick={cancelTwoFA}
                className="text-sm text-gray-500 hover:text-gray-400 transition-colors"
              >
                ← Back to login
              </button>
            </div>
          </form>

          {/* Backup code toggle */}
          <div className="text-center">
            <button
              type="button"
              onClick={() => { setUseBackupCode((b) => !b); setOtp(''); setError(''); }}
              className="text-xs text-gray-500 hover:text-purple-400 transition-colors underline underline-offset-2"
            >
              {useBackupCode
                ? `← Back to ${pendingTwoFA.method === 'email' ? 'email code' : 'authenticator app'}`
                : `Lost access? Use a backup code`}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ── Standard login screen ────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-gradient-to-b from-[#0E0A1B] to-[#190F31] flex items-center justify-center px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div>
          <div className="flex justify-center">
            <UserCircleIcon className="h-16 w-16 text-purple-500" />
          </div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-white">
            Welcome Back
          </h2>
          <p className="mt-2 text-center text-sm text-gray-400">
            Sign in to access your dashboard
          </p>
        </div>
        <form className="mt-8 space-y-6" onSubmit={handlePasswordSubmit}>
          {error && (
            <div className="rounded-md bg-red-900/30 border border-red-500/50 p-4">
              <p className="text-sm text-red-200">{error}</p>
            </div>
          )}
          <div className="rounded-md shadow-sm space-y-4">
            <div>
              <label htmlFor="username" className="block text-sm font-medium text-gray-300 mb-2">
                Username
              </label>
              <input
                id="username"
                name="username"
                type="text"
                autoComplete="username"
                required
                minLength={4}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="appearance-none relative block w-full px-3 py-3 border border-purple-900/30 placeholder-gray-500 text-white bg-[#0E0A1B] rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent sm:text-sm"
                placeholder="Enter your username"
              />
            </div>
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-300 mb-2">
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="appearance-none relative block w-full px-3 py-3 border border-purple-900/30 placeholder-gray-500 text-white bg-[#0E0A1B] rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent sm:text-sm"
                placeholder="Enter your password"
              />
            </div>
          </div>

          <div>
            <button
              type="submit"
              disabled={isLoading}
              className="group relative w-full flex justify-center py-3 px-4 border border-transparent text-sm font-medium rounded-lg text-white bg-purple-600 hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isLoading ? 'Signing in…' : 'Sign in'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
