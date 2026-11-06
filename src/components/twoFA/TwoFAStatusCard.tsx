import React, { useState } from 'react';
import {
  ShieldCheckIcon,
  ShieldExclamationIcon,
  EnvelopeIcon,
  QrCodeIcon,
  ChevronDownIcon,
} from '@heroicons/react/24/solid';
import { TwoFAStatus } from '@/services/userApi';

interface TwoFAStatusCardProps {
  twoFAStatus: TwoFAStatus | null;
  onEnable: () => void;
  onDisable: (password: string, code: string) => void;
  onViewBackupCodes: () => void;
  isLoading?: boolean;
}

const METHOD_LABELS: Record<string, string> = {
  email: 'Email',
  totp: 'Authenticator App',
  sms: 'SMS',
};

const METHOD_ICONS: Record<string, React.ReactNode> = {
  email: <EnvelopeIcon className="h-5 w-5" />,
  totp: <QrCodeIcon className="h-5 w-5" />,
};

export default function TwoFAStatusCard({
  twoFAStatus,
  onEnable,
  onDisable,
  onViewBackupCodes,
  isLoading = false,
}: TwoFAStatusCardProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [showDisableModal, setShowDisableModal] = useState(false);
  const [disablePassword, setDisablePassword] = useState('');
  const [disableCode, setDisableCode] = useState('');
  const [disableError, setDisableError] = useState('');
  const [isDisabling, setIsDisabling] = useState(false);

  const handleDisableSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setDisableError('');
    setIsDisabling(true);
    try {
      await onDisable(disablePassword, disableCode);
      setShowDisableModal(false);
      setDisablePassword('');
      setDisableCode('');
    } catch (err) {
      setDisableError((err as Error).message || 'Failed to disable 2FA.');
    } finally {
      setIsDisabling(false);
    }
  };

  if (isLoading) {
    return (
      <div className="bg-purple-900/20 border border-purple-500/30 rounded-lg p-6 animate-pulse">
        <div className="h-5 bg-purple-900/50 rounded w-48 mb-2" />
        <div className="h-4 bg-purple-900/40 rounded w-64" />
      </div>
    );
  }

  const enabled = twoFAStatus?.enabled;
  const method = twoFAStatus?.method;

  return (
    <>
      <div className="bg-purple-900/20 border border-purple-500/30 rounded-lg p-6">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-4">
            {enabled ? (
              <ShieldCheckIcon className="h-10 w-10 text-green-400 flex-shrink-0" />
            ) : (
              <ShieldExclamationIcon className="h-10 w-10 text-amber-400 flex-shrink-0" />
            )}
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-semibold text-white">
                  Two-Step Verification
                </span>
                <span
                  className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                    enabled
                      ? 'bg-green-900/40 text-green-400 border border-green-700/40'
                      : 'bg-amber-900/40 text-amber-400 border border-amber-700/40'
                  }`}
                >
                  {enabled ? 'Active' : 'Not enabled'}
                </span>
              </div>
              {enabled && method ? (
                <div className="flex items-center gap-1.5 mt-1 text-sm text-gray-400">
                  {METHOD_ICONS[method]}
                  <span>Protected via {METHOD_LABELS[method] ?? method}</span>
                </div>
              ) : (
                <p className="text-sm text-gray-400 mt-1">
                  Add an extra layer of security to your account.
                </p>
              )}
            </div>
          </div>

          {enabled ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                className="flex items-center gap-1.5 px-4 py-2 text-sm font-medium border border-purple-700/50 bg-purple-900/30 hover:bg-purple-900/60 text-purple-300 rounded-lg transition-colors"
              >
                Manage
                <ChevronDownIcon className="h-4 w-4" />
              </button>
              {menuOpen && (
                <div className="absolute right-0 mt-2 w-52 bg-[#190F31] border border-purple-900/50 rounded-lg shadow-xl z-20 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => { onViewBackupCodes(); setMenuOpen(false); }}
                    className="w-full text-left px-4 py-3 text-sm text-gray-300 hover:bg-purple-900/30 transition-colors"
                  >
                    View backup codes
                  </button>
                  <button
                    type="button"
                    onClick={() => { setShowDisableModal(true); setMenuOpen(false); }}
                    className="w-full text-left px-4 py-3 text-sm text-red-400 hover:bg-red-900/20 transition-colors border-t border-purple-900/30"
                  >
                    Disable 2FA
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={onEnable}
              className="px-5 py-2.5 text-sm font-semibold bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors"
            >
              Enable
            </button>
          )}
        </div>
      </div>

      {/* Disable confirmation modal */}
      {showDisableModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4"
          onClick={(e) => e.target === e.currentTarget && setShowDisableModal(false)}
        >
          <div className="bg-[#190F31] border border-purple-900/50 rounded-xl p-6 w-full max-w-md shadow-2xl">
            <h3 className="text-lg font-bold text-white mb-2">Disable Two-Step Verification</h3>
            <p className="text-sm text-gray-400 mb-5">
              Enter your password and current 2FA code to confirm. This reduces your account security.
            </p>
            <form onSubmit={handleDisableSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1.5">Password</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={disablePassword}
                  onChange={(e) => setDisablePassword(e.target.value)}
                  className="w-full px-3 py-2.5 bg-[#0E0A1B] border border-purple-900/30 text-white rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                  placeholder="Your account password"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1.5">Verification code</label>
                <input
                  type="text"
                  required
                  value={disableCode}
                  onChange={(e) => setDisableCode(e.target.value.trim())}
                  className="w-full px-3 py-2.5 bg-[#0E0A1B] border border-purple-900/30 text-white rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 font-mono tracking-widest"
                  placeholder="6-digit code or backup code"
                  maxLength={10}
                />
              </div>
              {disableError && (
                <div className="rounded-md bg-red-900/30 border border-red-500/50 p-3">
                  <p className="text-xs text-red-200">{disableError}</p>
                </div>
              )}
              <div className="flex gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setShowDisableModal(false)}
                  className="flex-1 py-2.5 text-sm border border-purple-700/50 text-purple-300 rounded-lg hover:bg-purple-900/20 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isDisabling}
                  className="flex-1 py-2.5 text-sm font-semibold bg-red-600 hover:bg-red-700 text-white rounded-lg disabled:opacity-50 transition-colors"
                >
                  {isDisabling ? 'Disabling…' : 'Disable'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
