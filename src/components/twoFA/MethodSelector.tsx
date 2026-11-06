import React from 'react';
import { EnvelopeIcon, DevicePhoneMobileIcon, QrCodeIcon } from '@heroicons/react/24/outline';
import { CheckCircleIcon } from '@heroicons/react/24/solid';

type Method = 'email' | 'totp';

interface MethodSelectorProps {
  selected: Method | null;
  onSelect: (method: Method) => void;
  userEmail?: string | null;
}

interface MethodCard {
  id: Method | 'sms';
  icon: React.ReactNode;
  title: string;
  description: string;
  disabled: boolean;
  disabledReason?: string;
}

export default function MethodSelector({ selected, onSelect, userEmail }: MethodSelectorProps) {
  const methods: MethodCard[] = [
    {
      id: 'email',
      icon: <EnvelopeIcon className="h-7 w-7" />,
      title: 'Email',
      description: userEmail
        ? `Receive a 6-digit code at ${userEmail}`
        : 'No email address on this account',
      disabled: !userEmail,
      disabledReason: !userEmail ? 'Add an email address to your account first' : undefined,
    },
    {
      id: 'totp',
      icon: <QrCodeIcon className="h-7 w-7" />,
      title: 'Authenticator App',
      description: 'Use Google Authenticator, Authy, or any TOTP-compatible app',
      disabled: false,
    },
    {
      id: 'sms',
      icon: <DevicePhoneMobileIcon className="h-7 w-7" />,
      title: 'SMS',
      description: 'Receive a code via text message',
      disabled: true,
      disabledReason: 'Coming soon',
    },
  ];

  return (
    <div className="grid gap-3">
      {methods.map((method) => {
        const isSelected = selected === method.id;
        const isDisabled = method.disabled;

        return (
          <button
            key={method.id}
            type="button"
            disabled={isDisabled}
            onClick={() => !isDisabled && method.id !== 'sms' && onSelect(method.id as Method)}
            aria-pressed={isSelected}
            className={[
              'relative w-full flex items-center gap-4 p-4 rounded-lg border text-left transition-all',
              isDisabled
                ? 'border-gray-800 bg-gray-900/20 opacity-50 cursor-not-allowed'
                : isSelected
                  ? 'border-purple-500 bg-purple-900/30 cursor-pointer'
                  : 'border-purple-900/30 bg-[#0E0A1B] hover:border-purple-700 hover:bg-purple-900/10 cursor-pointer',
            ].join(' ')}
          >
            <div className={isSelected ? 'text-purple-400' : 'text-gray-400'}>
              {method.icon}
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span className={`font-semibold text-sm ${isDisabled ? 'text-gray-500' : 'text-white'}`}>
                  {method.title}
                </span>
                {method.disabledReason && (
                  <span className="text-xs px-2 py-0.5 rounded-full bg-gray-700 text-gray-400">
                    {method.disabledReason}
                  </span>
                )}
              </div>
              <p className={`text-xs mt-0.5 ${isDisabled ? 'text-gray-600' : 'text-gray-400'}`}>
                {method.description}
              </p>
            </div>
            {isSelected && (
              <CheckCircleIcon className="h-5 w-5 text-purple-400 flex-shrink-0" />
            )}
          </button>
        );
      })}
    </div>
  );
}
