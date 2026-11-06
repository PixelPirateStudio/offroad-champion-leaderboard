/**
 * Tests for loginWithApple 2FA handling in UserAuthContext.
 *
 * Covers two scenarios:
 * 1. Apple user without 2FA — full token stored, user set, redirected
 * 2. Apple user with 2FA enabled — pendingTwoFA set, no token stored, no redirect
 */
import React from 'react';
import { renderHook, act } from '@testing-library/react';
import { UserAuthProvider, useUserAuth } from '@/contexts/UserAuthContext';

const mockPush = jest.fn();

jest.mock('next/router', () => ({
  useRouter: () => ({ push: mockPush }),
}));

jest.mock('@/services/userApi', () => ({
  userApi: {
    loginWithApple: jest.fn(),
    validateToken: jest.fn().mockResolvedValue(null),
    logout: jest.fn(),
  },
}));

jest.mock('@/services/twoFAApi', () => ({
  twoFAApi: {
    getStatus: jest.fn().mockRejectedValue(new Error('not configured')),
  },
}));

import { userApi } from '@/services/userApi';

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <UserAuthProvider>{children}</UserAuthProvider>
);

const mockAppleUser = {
  id: 'apple-user-1',
  username: 'appleplayer',
  name: 'Apple Player',
  email: 'apple@example.com',
  role: 'player',
  type: 'apple',
  isFrozen: false,
  isActive: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  profile: { id: 'profile-1', gains: 0, coins: 0, coinsTemporal: 0 },
};

describe('UserAuthContext.loginWithApple', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
  });

  it('stores full token and sets user when Apple account has no 2FA', async () => {
    (userApi.loginWithApple as jest.Mock).mockResolvedValue({
      user: mockAppleUser,
      token: 'full-jwt-no-2fa',
    });

    const { result } = renderHook(() => useUserAuth(), { wrapper });

    await act(async () => {
      await result.current.loginWithApple({ username: 'apple-sub-123', type: 'apple' });
    });

    expect(localStorage.getItem('userToken')).toBe('full-jwt-no-2fa');
    expect(result.current.pendingTwoFA).toBeNull();
    expect(result.current.isAuthenticated).toBe(true);
    expect(mockPush).toHaveBeenCalledWith('/dashboard');
  });

  it('sets pendingTwoFA and does NOT store a token when Apple account has 2FA enabled', async () => {
    (userApi.loginWithApple as jest.Mock).mockResolvedValue({
      requires2FA: true,
      tempToken: 'pre-auth-apple-token',
      twoFAMethod: 'email',
    });

    const { result } = renderHook(() => useUserAuth(), { wrapper });

    await act(async () => {
      await result.current.loginWithApple({ username: 'apple-sub-123', type: 'apple' });
    });

    // No token must be persisted — storing undefined would let unauthenticated access through
    expect(localStorage.getItem('userToken')).toBeNull();
    expect(result.current.pendingTwoFA).toEqual({
      tempToken: 'pre-auth-apple-token',
      method: 'email',
    });
    expect(result.current.isAuthenticated).toBe(false);
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('sets pendingTwoFA correctly for TOTP-based Apple login 2FA', async () => {
    (userApi.loginWithApple as jest.Mock).mockResolvedValue({
      requires2FA: true,
      tempToken: 'pre-auth-totp-token',
      twoFAMethod: 'totp',
    });

    const { result } = renderHook(() => useUserAuth(), { wrapper });

    await act(async () => {
      await result.current.loginWithApple({ username: 'apple-sub-123', type: 'apple' });
    });

    expect(result.current.pendingTwoFA).toEqual({
      tempToken: 'pre-auth-totp-token',
      method: 'totp',
    });
    expect(localStorage.getItem('userToken')).toBeNull();
  });
});
