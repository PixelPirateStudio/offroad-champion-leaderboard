import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { ArrowLeftIcon } from '@heroicons/react/24/solid';
import { useRequireUserAuth, useUserAuth } from '@/contexts/UserAuthContext';
import TwoFAStatusCard from '@/components/twoFA/TwoFAStatusCard';
import TwoFASetupWizard from '@/components/twoFA/TwoFASetupWizard';
import BackupCodesDisplay from '@/components/twoFA/BackupCodesDisplay';
import { twoFAApi } from '@/services/twoFAApi';
import { TwoFAStatus } from '@/services/userApi';

export default function SecuritySettings() {
  const { isLoading: authLoading } = useRequireUserAuth();
  const { user, twoFAStatus, refreshTwoFAStatus } = useUserAuth();

  const [localStatus, setLocalStatus] = useState<TwoFAStatus | null>(twoFAStatus);
  const [statusLoading, setStatusLoading] = useState(true);
  const [setupOpen, setSetupOpen] = useState(false);
  const [viewingBackupCodes, setViewingBackupCodes] = useState(false);
  const [regeneratedCodes, setRegeneratedCodes] = useState<string[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) return;
    twoFAApi.getStatus()
      .then((s) => { setLocalStatus(s); setStatusLoading(false); })
      .catch(() => setStatusLoading(false));
  }, [user]);

  // Keep in sync if context updates
  useEffect(() => {
    if (twoFAStatus) setLocalStatus(twoFAStatus);
  }, [twoFAStatus]);

  const handleDisable = async (password: string, code: string) => {
    await twoFAApi.disableWith2FA(password, code);
    const updated = await twoFAApi.getStatus();
    setLocalStatus(updated);
    await refreshTwoFAStatus();
  };

  const handleViewBackupCodes = async () => {
    // Prompt user to enter their current code to regenerate (view-once model)
    const code = window.prompt(
      'Enter your current 2FA code (or a backup code) to view new backup codes:\n\n' +
      'Note: This will generate a fresh set of backup codes — your old ones will become invalid.'
    );
    if (!code) return;
    setError('');
    try {
      const result = await twoFAApi.regenerateBackupCodes(code.trim());
      setRegeneratedCodes(result.codes);
      setViewingBackupCodes(true);
    } catch (err) {
      setError((err as Error).message || 'Failed to retrieve backup codes.');
    }
  };

  const handleSetupComplete = async () => {
    const updated = await twoFAApi.getStatus();
    setLocalStatus(updated);
    await refreshTwoFAStatus();
    setSetupOpen(false);
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-[#0E0A1B] to-[#190F31] flex items-center justify-center">
        <div className="text-white text-lg">Loading…</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#0E0A1B] to-[#190F31]">
      {/* Background gradient */}
      <div
        className="fixed top-0 left-0 w-full h-full pointer-events-none opacity-20"
        style={{
          background:
            'radial-gradient(at 2% 50%, hsla(275,79%,74%,0.4) 0px, transparent 50%), ' +
            'radial-gradient(at 18% 20%, hsla(275,88%,72%,0.4) 0px, transparent 50%)',
        }}
      />

      <div className="relative z-10 max-w-2xl mx-auto px-6 py-10">
        {/* Back navigation */}
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 text-sm text-gray-400 hover:text-purple-300 transition-colors mb-8"
        >
          <ArrowLeftIcon className="h-4 w-4" />
          Back to Dashboard
        </Link>

        {/* Page header */}
        <div className="mb-8">
          <h1 className="text-3xl font-extrabold text-white">Security Settings</h1>
          <p className="text-gray-400 mt-1 text-sm">
            Manage your account security and authentication options.
          </p>
        </div>

        {error && (
          <div className="mb-6 rounded-md bg-red-900/30 border border-red-500/50 p-4">
            <p className="text-sm text-red-200">{error}</p>
          </div>
        )}

        {/* 2FA status card */}
        <section aria-labelledby="twofa-heading">
          <h2 id="twofa-heading" className="text-lg font-semibold text-white mb-3">
            Two-Step Verification
          </h2>
          <TwoFAStatusCard
            twoFAStatus={localStatus}
            onEnable={() => setSetupOpen(true)}
            onDisable={handleDisable}
            onViewBackupCodes={handleViewBackupCodes}
            isLoading={statusLoading}
          />
        </section>

        {/* Backup code regeneration view */}
        {viewingBackupCodes && regeneratedCodes && (
          <section className="mt-8 bg-purple-900/20 border border-purple-500/30 rounded-xl p-6">
            <h2 className="text-lg font-semibold text-white mb-4">New Backup Codes</h2>
            <BackupCodesDisplay
              codes={regeneratedCodes}
              onConfirmed={() => {
                setViewingBackupCodes(false);
                setRegeneratedCodes(null);
              }}
            />
          </section>
        )}

        {/* Account info section */}
        <section className="mt-8 bg-purple-900/20 border border-purple-500/30 rounded-xl p-6">
          <h2 className="text-lg font-semibold text-white mb-4">Account</h2>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between items-center py-2 border-b border-purple-900/30">
              <span className="text-gray-400">Username</span>
              <span className="text-white font-medium">@{user?.username}</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-purple-900/30">
              <span className="text-gray-400">Email</span>
              <span className="text-white font-medium">
                {user?.email ?? <span className="text-gray-500 italic">Not set</span>}
              </span>
            </div>
            <div className="flex justify-between items-center py-2">
              <span className="text-gray-400">Account type</span>
              <span className="text-white font-medium capitalize">{user?.type}</span>
            </div>
          </div>
        </section>
      </div>

      {/* Setup wizard */}
      <TwoFASetupWizard
        isOpen={setupOpen}
        onClose={() => setSetupOpen(false)}
        onComplete={handleSetupComplete}
        userEmail={user?.email ?? null}
      />
    </div>
  );
}
