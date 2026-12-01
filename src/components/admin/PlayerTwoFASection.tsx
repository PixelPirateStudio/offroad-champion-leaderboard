import React from 'react';
import { LockClosedIcon, LockOpenIcon, ShieldCheckIcon } from '@heroicons/react/24/outline';
import dayjs from 'dayjs';

export interface PlayerTwoFAProps {
  twofaEnabled: boolean;
  twofaMethod: string | null;
  twofaAttemptCount: number;
  twofaLockedUntil: string | null;
  twofaEnabledAt: string | null;
}

function methodLabel(method: string | null): string {
  if (method === 'email') return 'Email';
  if (method === 'totp') return 'Authenticator App (TOTP)';
  if (method === 'sms') return 'SMS';
  return 'N/A';
}

export function PlayerTwoFASection({
  twofaEnabled,
  twofaMethod,
  twofaAttemptCount,
  twofaLockedUntil,
  twofaEnabledAt,
}: PlayerTwoFAProps) {
  const isLockedOut =
    twofaLockedUntil !== null && twofaLockedUntil !== undefined &&
    new Date(twofaLockedUntil) > new Date();

  return (
    <div className="bg-[#0E0A1B] border border-purple-900/30 rounded-lg p-6">
      <div className="flex items-center mb-4">
        <ShieldCheckIcon className="h-6 w-6 text-purple-400 mr-3" aria-hidden="true" />
        <h2 className="text-xl font-semibold text-white">Two-Factor Authentication</h2>
      </div>

      <dl className="space-y-3">
        <div>
          <dt className="text-sm text-gray-400">Status</dt>
          <dd className="text-sm font-medium">
            {twofaEnabled ? (
              <span className="text-green-300">Enabled</span>
            ) : (
              <span className="text-gray-400">Not enabled</span>
            )}
          </dd>
        </div>

        <div>
          <dt className="text-sm text-gray-400">Method</dt>
          <dd className="text-sm text-white">{twofaEnabled ? methodLabel(twofaMethod) : '—'}</dd>
        </div>

        {twofaEnabled && twofaEnabledAt && (
          <div>
            <dt className="text-sm text-gray-400">Enabled Since</dt>
            <dd className="text-sm text-white">
              {dayjs(twofaEnabledAt).format('MMMM D, YYYY h:mm A')}
            </dd>
          </div>
        )}

        <div>
          <dt className="text-sm text-gray-400">Lockout Status</dt>
          <dd className="text-sm">
            {isLockedOut ? (
              <span className="inline-flex items-center gap-1 text-red-300">
                <LockClosedIcon className="h-4 w-4" aria-hidden="true" />
                Locked until {dayjs(twofaLockedUntil!).format('h:mm A, MMM D')}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-gray-400">
                <LockOpenIcon className="h-4 w-4" aria-hidden="true" />
                Not locked
              </span>
            )}
          </dd>
        </div>

        {twofaEnabled && twofaAttemptCount > 0 && (
          <div>
            <dt className="text-sm text-gray-400">Failed Attempts</dt>
            <dd className="text-sm text-yellow-300">{twofaAttemptCount}</dd>
          </div>
        )}
      </dl>
    </div>
  );
}
