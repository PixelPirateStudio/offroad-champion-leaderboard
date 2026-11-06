import React from 'react';
import { render, screen } from '@testing-library/react';
import { PlayerTwoFASection } from '../PlayerTwoFASection';

const SENSITIVE_FIELDS = [
  'twofaTotpSecret',
  'twofaBackupCodes',
  'twofaPendingCode',
  'twofaSetupPendingSecret',
  'twofaLastTotpCounter',
  'recoveryToken',
  'recoveryTokenExpiredAt',
  'password',
  'authToken',
];

const baseProps = {
  twofaEnabled: false,
  twofaMethod: null,
  twofaAttemptCount: 0,
  twofaLockedUntil: null,
  twofaEnabledAt: null,
};

describe('PlayerTwoFASection', () => {
  describe('disabled state', () => {
    it('shows "Not enabled" when 2FA is off', () => {
      render(<PlayerTwoFASection {...baseProps} />);
      expect(screen.getByText('Not enabled')).toBeInTheDocument();
    });

    it('shows "Not locked" when there is no lockout', () => {
      render(<PlayerTwoFASection {...baseProps} />);
      expect(screen.getByText(/Not locked/i)).toBeInTheDocument();
    });

    it('does not show method or enabled-since when 2FA is disabled', () => {
      render(<PlayerTwoFASection {...baseProps} />);
      expect(screen.queryByText('Email')).not.toBeInTheDocument();
      expect(screen.queryByText('Authenticator App (TOTP)')).not.toBeInTheDocument();
      expect(screen.queryByText('Enabled Since')).not.toBeInTheDocument();
    });
  });

  describe('email 2FA enabled', () => {
    const emailProps = {
      twofaEnabled: true,
      twofaMethod: 'email',
      twofaAttemptCount: 0,
      twofaLockedUntil: null,
      twofaEnabledAt: '2026-10-01T12:00:00.000Z',
    };

    it('shows "Enabled" status', () => {
      render(<PlayerTwoFASection {...emailProps} />);
      expect(screen.getByText('Enabled')).toBeInTheDocument();
    });

    it('shows method as "Email"', () => {
      render(<PlayerTwoFASection {...emailProps} />);
      expect(screen.getByText('Email')).toBeInTheDocument();
    });

    it('shows the enabled-since date', () => {
      render(<PlayerTwoFASection {...emailProps} />);
      expect(screen.getByText('Enabled Since')).toBeInTheDocument();
      // Date is formatted; we just verify the section renders
      expect(screen.getByText(/October 1, 2026/)).toBeInTheDocument();
    });

    it('does not show failed attempts row when count is zero', () => {
      render(<PlayerTwoFASection {...emailProps} />);
      expect(screen.queryByText('Failed Attempts')).not.toBeInTheDocument();
    });
  });

  describe('TOTP 2FA enabled', () => {
    it('shows method as "Authenticator App (TOTP)"', () => {
      render(
        <PlayerTwoFASection
          {...baseProps}
          twofaEnabled={true}
          twofaMethod="totp"
          twofaEnabledAt="2026-10-01T12:00:00.000Z"
        />
      );
      expect(screen.getByText('Authenticator App (TOTP)')).toBeInTheDocument();
    });
  });

  describe('lockout state', () => {
    it('shows locked message when twofaLockedUntil is in the future', () => {
      const futureDate = new Date(Date.now() + 10 * 60 * 1000).toISOString();
      render(
        <PlayerTwoFASection
          {...baseProps}
          twofaEnabled={true}
          twofaMethod="email"
          twofaLockedUntil={futureDate}
        />
      );
      expect(screen.getByText(/Locked until/i)).toBeInTheDocument();
    });

    it('shows "Not locked" when twofaLockedUntil is in the past', () => {
      const pastDate = new Date(Date.now() - 10 * 60 * 1000).toISOString();
      render(
        <PlayerTwoFASection
          {...baseProps}
          twofaEnabled={true}
          twofaMethod="email"
          twofaLockedUntil={pastDate}
        />
      );
      expect(screen.getByText(/Not locked/i)).toBeInTheDocument();
    });
  });

  describe('failed attempts', () => {
    it('shows failed attempt count when greater than zero', () => {
      render(
        <PlayerTwoFASection
          {...baseProps}
          twofaEnabled={true}
          twofaMethod="email"
          twofaAttemptCount={3}
          twofaEnabledAt="2026-10-01T12:00:00.000Z"
        />
      );
      expect(screen.getByText('Failed Attempts')).toBeInTheDocument();
      expect(screen.getByText('3')).toBeInTheDocument();
    });
  });

  describe('sensitive field protection', () => {
    it('never renders sensitive field names in the DOM', () => {
      const { container } = render(
        <PlayerTwoFASection
          twofaEnabled={true}
          twofaMethod="totp"
          twofaAttemptCount={1}
          twofaLockedUntil={null}
          twofaEnabledAt="2026-10-01T12:00:00.000Z"
        />
      );
      const html = container.innerHTML;
      for (const field of SENSITIVE_FIELDS) {
        expect(html).not.toContain(field);
      }
    });

    it('never renders sensitive field names for a disabled player', () => {
      const { container } = render(<PlayerTwoFASection {...baseProps} />);
      const html = container.innerHTML;
      for (const field of SENSITIVE_FIELDS) {
        expect(html).not.toContain(field);
      }
    });
  });
});
