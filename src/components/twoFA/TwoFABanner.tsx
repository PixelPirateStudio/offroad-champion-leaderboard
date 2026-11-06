import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { ShieldExclamationIcon, XMarkIcon } from '@heroicons/react/24/solid';
import { User, TwoFAStatus } from '@/services/userApi';

const BANNER_DISMISSED_KEY = 'orc_2fa_banner_dismissed';

interface TwoFABannerProps {
  user: User | null;
  twoFAStatus: TwoFAStatus | null;
}

export default function TwoFABanner({ user, twoFAStatus }: TwoFABannerProps) {
  const [dismissed, setDismissed] = useState(true); // default hidden to avoid flash

  useEffect(() => {
    const isDismissed = localStorage.getItem(BANNER_DISMISSED_KEY) === 'true';
    setDismissed(isDismissed);
  }, []);

  const handleDismiss = () => {
    localStorage.setItem(BANNER_DISMISSED_KEY, 'true');
    setDismissed(true);
  };

  // Only show when: logged in, 2FA status is known and disabled, and not dismissed
  if (!user || twoFAStatus === null || twoFAStatus.enabled || dismissed) {
    return null;
  }

  return (
    <div
      role="alert"
      className="relative z-10 w-full max-w-7xl mx-auto px-8 pt-4"
    >
      <div className="flex items-center gap-4 bg-amber-900/20 border border-amber-500/40 rounded-lg px-5 py-4">
        <ShieldExclamationIcon className="h-6 w-6 text-amber-400 flex-shrink-0" />
        <div className="flex-1 min-w-0">
          <p className="text-sm text-amber-100 font-medium">
            Secure your account — enable two-step verification
          </p>
          <p className="text-xs text-amber-200/70 mt-0.5">
            Protect your races, coins, and winnings with an extra layer of security.
          </p>
        </div>
        <Link
          href="/settings/security"
          className="flex-shrink-0 px-4 py-2 text-sm font-semibold bg-amber-500 hover:bg-amber-400 text-black rounded-lg transition-colors"
        >
          Set up now
        </Link>
        <button
          onClick={handleDismiss}
          aria-label="Dismiss security reminder"
          className="flex-shrink-0 text-amber-400/60 hover:text-amber-300 transition-colors"
        >
          <XMarkIcon className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}
