import React, { createContext, useContext, useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { userApi, User, LoginCredentials, AppleLoginCredentials, TwoFAStatus } from '@/services/userApi';
import { twoFAApi } from '@/services/twoFAApi';

interface PendingTwoFA {
  tempToken: string;
  method: 'email' | 'sms' | 'totp';
}

interface UserAuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  twoFAStatus: TwoFAStatus | null;
  pendingTwoFA: PendingTwoFA | null;
  login: (credentials: LoginCredentials) => Promise<void>;
  loginWithApple: (credentials: AppleLoginCredentials) => Promise<void>;
  completeTwoFA: (code: string) => Promise<void>;
  cancelTwoFA: () => void;
  logout: () => void;
  refreshUser: () => Promise<void>;
  refreshTwoFAStatus: () => Promise<void>;
}

const UserAuthContext = createContext<UserAuthContextType | undefined>(undefined);

export const UserAuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [twoFAStatus, setTwoFAStatus] = useState<TwoFAStatus | null>(null);
  const [pendingTwoFA, setPendingTwoFA] = useState<PendingTwoFA | null>(null);
  const router = useRouter();

  useEffect(() => {
    const checkAuth = async () => {
      const token = localStorage.getItem('userToken');
      if (token) {
        const validatedUser = await userApi.validateToken();
        if (validatedUser) {
          setUser(validatedUser);
          // Best-effort fetch of 2FA status — don't block auth
          twoFAApi.getStatus()
            .then(setTwoFAStatus)
            .catch(() => { /* server may not have 2FA migration yet */ });
        } else {
          localStorage.removeItem('userToken');
        }
      }
      setIsLoading(false);
    };
    checkAuth();
  }, []);

  const login = async (credentials: LoginCredentials) => {
    try {
      setIsLoading(true);
      setError(null);

      const response = await userApi.loginRaw(credentials);

      if (response.requires2FA && response.tempToken && response.twoFAMethod) {
        // 2FA required — hold the tempToken in state, do NOT store it in localStorage
        setPendingTwoFA({
          tempToken: response.tempToken,
          method: response.twoFAMethod,
        });
        // Do not redirect; login.tsx will show the 2FA input screen
        return;
      }

      // No 2FA — complete login immediately
      localStorage.setItem('userToken', response.token);
      setUser(response.user);
      router.push('/dashboard');
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Login failed';
      setError(errorMessage);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const completeTwoFA = async (code: string) => {
    if (!pendingTwoFA) throw new Error('No pending 2FA challenge');
    try {
      setIsLoading(true);
      setError(null);

      const result = await twoFAApi.verify(pendingTwoFA.tempToken, code);
      localStorage.setItem('userToken', result.token);

      // Fetch full profile
      const profileResult = await userApi.validateToken();
      if (profileResult) {
        setUser(profileResult);
      } else {
        setUser(result.user ?? null);
      }

      setPendingTwoFA(null);
      router.push('/dashboard');
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : '2FA verification failed';
      setError(errorMessage);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const cancelTwoFA = () => {
    setPendingTwoFA(null);
    setError(null);
  };

  const loginWithApple = async (credentials: AppleLoginCredentials) => {
    try {
      setIsLoading(true);
      setError(null);
      const response = await userApi.loginWithApple(credentials);

      if (response.requires2FA && response.tempToken && response.twoFAMethod) {
        // Apple user has 2FA enabled — same pre-auth flow as password login
        setPendingTwoFA({
          tempToken: response.tempToken,
          method: response.twoFAMethod,
        });
        return;
      }

      localStorage.setItem('userToken', response.token);
      setUser(response.user);
      router.push('/dashboard');
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Apple login failed';
      setError(errorMessage);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    userApi.logout();
    setUser(null);
    setTwoFAStatus(null);
    setPendingTwoFA(null);
    router.push('/login');
  };

  const refreshUser = async () => {
    try {
      const updatedUser = await userApi.refreshProfile();
      if (updatedUser) setUser(updatedUser);
    } catch { /* silent */ }
  };

  const refreshTwoFAStatus = async () => {
    try {
      const status = await twoFAApi.getStatus();
      setTwoFAStatus(status);
    } catch { /* silent */ }
  };

  const value: UserAuthContextType = {
    user,
    isAuthenticated: !!user,
    isLoading,
    error,
    twoFAStatus,
    pendingTwoFA,
    login,
    loginWithApple,
    completeTwoFA,
    cancelTwoFA,
    logout,
    refreshUser,
    refreshTwoFAStatus,
  };

  return <UserAuthContext.Provider value={value}>{children}</UserAuthContext.Provider>;
};

export const useUserAuth = () => {
  const context = useContext(UserAuthContext);
  if (context === undefined) {
    throw new Error('useUserAuth must be used within a UserAuthProvider');
  }
  return context;
};

export const useRequireUserAuth = () => {
  const { isAuthenticated, isLoading } = useUserAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, isLoading, router]);

  return { isAuthenticated, isLoading };
};
