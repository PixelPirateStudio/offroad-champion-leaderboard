import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { adminApi, type AdminUser } from "@/services/adminApi";
import { useRouter } from 'next/router';

interface AdminAuthContextType {
  user: AdminUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (username: string, password: string) => Promise<void>;
  verifyTotp: (code: string) => Promise<void>;
  verifyEmail: (code: string) => Promise<void>;
  verifySms: (code: string) => Promise<void>;
  verifyRecoveryCode: (recoveryCode: string) => Promise<void>;
  logout: () => void;
  error: string | null;
  challengeToken: string | null;
  verificationMethod: "totp" | "email" | "sms" | null;
}

const AdminAuthContext = createContext<AdminAuthContextType | undefined>(
  undefined,
);

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [challengeToken, setChallengeToken] = useState<string | null>(null);
  const [verificationMethod, setVerificationMethod] = useState<
    "totp" | "email" | "sms" | null
  >(null);
  const router = useRouter();

  useEffect(() => {
    // Check if user is already logged in
    const checkAuth = async () => {
      const token = localStorage.getItem("adminToken");
      if (token) {
        try {
          // Verify token by fetching dashboard
          const currentAdmin = await adminApi.getCurrentAdmin();
          setUser(currentAdmin);
        } catch {
          // Token invalid, clear it
          adminApi.clearToken();
        }
      }
      setIsLoading(false);
    };

    checkAuth();
  }, []);

  const login = async (username: string, password: string) => {
    setError(null);
    setIsLoading(true);
    try {
      const data = await adminApi.login(username, password);

      // Administrators with 2FA enabled must verify before accessing the dashboard.
      if (data.requiresTwoFactor === true) {
        if (!data.challengeToken) {
          throw new Error("Two-factor authentication challenge is missing.");
        }

        setUser(null);
        setChallengeToken(data.challengeToken);
        setVerificationMethod(
          data.requiresSms === true
            ? "sms"
            : data.requiresEmail === true
              ? "email"
              : "totp",
        );
        await router.push("/admin/verify-2fa");
        return;
      }

      // Check if user is admin
      if (!data.user || data.user.role !== "admin") {
        throw new Error("Access denied. Admin privileges required.");
      }

      const currentAdmin = await adminApi.getCurrentAdmin();
      setUser(currentAdmin);
      setChallengeToken(null);
      setVerificationMethod(null);
      router.push("/admin");
    } catch (err) {
      adminApi.clearToken();
      setUser(null);
      setChallengeToken(null);
      setVerificationMethod(null);
      setError((err as Error).message || "Login failed");
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const verifyRecoveryCode = async (recoveryCode: string) => {
    setError(null);
    setIsLoading(true);

    try {
      if (!challengeToken) {
        throw new Error("Verification session expired. Please log in again.");
      }

      await adminApi.verifyRecoveryCode(challengeToken, recoveryCode);

      const currentAdmin = await adminApi.getCurrentAdmin();
      setUser(currentAdmin);
      setChallengeToken(null);
      await router.push("/admin");
    } catch (err) {
      adminApi.clearToken();
      setUser(null);
      setError((err as Error).message || "Recovery code verification failed");
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  // Verify an SMS code during administrator login.
  const verifySms = async (code: string) => {
    setError(null);
    setIsLoading(true);

    try {
      if (!challengeToken) {
        throw new Error("Verification session expired. Please log in again.");
      }

      await adminApi.verifySms(challengeToken, code);

      const currentAdmin = await adminApi.getCurrentAdmin();
      setUser(currentAdmin);

      setChallengeToken(null);
      setVerificationMethod(null);
      await router.push("/admin");
    } catch (err) {
      adminApi.clearToken();
      setUser(null);
      setError((err as Error).message || "SMS verification failed");
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const verifyEmail = async (code: string) => {
    setError(null);
    setIsLoading(true);

    try {
      if (!challengeToken) {
        throw new Error("Verification session expired. Please log in again.");
      }

      await adminApi.verifyEmail(challengeToken, code);

      const currentAdmin = await adminApi.getCurrentAdmin();
      setUser(currentAdmin);

      setChallengeToken(null);
      await router.push("/admin");
    } catch (err) {
      adminApi.clearToken();
      setUser(null);
      setError((err as Error).message || "Email verification failed");
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const verifyTotp = async (code: string) => {
    setError(null);
    setIsLoading(true);

    try {
      if (!challengeToken) {
        throw new Error("Verification session expired. Please log in again.");
      }

      await adminApi.verifyTotp(challengeToken, code);

      // Fetch the administrator's details using the verified access token.
      const currentAdmin = await adminApi.getCurrentAdmin();
      setUser(currentAdmin);

      setChallengeToken(null);
      await router.push("/admin");
    } catch (err) {
      adminApi.clearToken();
      setUser(null);
      setError((err as Error).message || "Verification failed");
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    adminApi.logout();
    setUser(null);
    setChallengeToken(null);
    setVerificationMethod(null);
    setError(null);
    router.push("/admin/login");
  };

  return (
    <AdminAuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        login,
        verifyTotp,
        verifyEmail,
        verifySms,
        verifyRecoveryCode,
        logout,
        error,
        challengeToken,
        verificationMethod,
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  const context = useContext(AdminAuthContext);
  if (context === undefined) {
    throw new Error('useAdminAuth must be used within an AdminAuthProvider');
  }
  return context;
}

export function useRequireAdmin() {
  const { isAuthenticated, isLoading } = useAdminAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push('/admin/login');
    }
  }, [isAuthenticated, isLoading, router]);

  return { isAuthenticated, isLoading };
}
