import { TwoFAStatus, User } from './userApi';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';
const API_KEY = process.env.NEXT_PUBLIC_API_KEY || '';

function getHeaders(includeAuth = true): HeadersInit {
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    'api': API_KEY,
  };
  if (includeAuth) {
    const token = typeof localStorage !== 'undefined'
      ? localStorage.getItem('userToken')
      : null;
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
  }
  return headers;
}

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      message = body.message || body.error || message;
    } catch { /* ignore parse error */ }
    throw new Error(message);
  }
  return res.json() as Promise<T>;
}

export interface SetupResult {
  method: 'email' | 'totp';
  qrCodeDataUrl?: string;
  manualCode?: string;
  otpauthUrl?: string;
  message?: string;
}

export interface VerifyResult {
  user: User;
  token: string;
}

class TwoFAApiService {
  /** Fetch the current 2FA status for the authenticated user. */
  async getStatus(): Promise<TwoFAStatus> {
    const res = await fetch(`${API_URL}/api/v2/2fa/status`, {
      headers: getHeaders(),
    });
    return handleResponse<TwoFAStatus>(res);
  }

  /**
   * Initiate 2FA setup.
   * - email: sends OTP to user's verified email
   * - totp: returns QR code data URL and manual setup code
   */
  async initiateSetup(method: 'email' | 'totp'): Promise<SetupResult> {
    const res = await fetch(`${API_URL}/api/v2/2fa/setup`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ method }),
    });
    return handleResponse<SetupResult>(res);
  }

  /** Confirm setup by submitting the OTP or TOTP code. Returns backup codes. */
  async confirmSetup(code: string, method: 'email' | 'totp'): Promise<{ backupCodes: string[] }> {
    const res = await fetch(`${API_URL}/api/v2/2fa/setup/confirm`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ code, method }),
    });
    return handleResponse<{ backupCodes: string[] }>(res);
  }

  /**
   * Complete 2FA during login.
   * Exchanges a pre-auth tempToken + verification code for a full session token.
   */
  async verify(tempToken: string, code: string): Promise<VerifyResult> {
    const res = await fetch(`${API_URL}/api/v2/2fa/verify`, {
      method: 'POST',
      headers: getHeaders(false), // no auth header; tempToken goes in body
      body: JSON.stringify({ tempToken, code }),
    });
    return handleResponse<VerifyResult>(res);
  }

  /** Resend the email OTP during login or setup. Uses the current token (pre-auth or full). */
  async resendCode(): Promise<void> {
    const res = await fetch(`${API_URL}/api/v2/2fa/resend`, {
      method: 'POST',
      headers: getHeaders(),
    });
    await handleResponse<void>(res);
  }

  /** Disable 2FA. Requires current password and active 2FA code. */
  async disableWith2FA(password: string, code: string): Promise<void> {
    const res = await fetch(`${API_URL}/api/v2/2fa`, {
      method: 'DELETE',
      headers: getHeaders(),
      body: JSON.stringify({ password, code }),
    });
    await handleResponse<void>(res);
  }

  /** Regenerate backup codes. Requires current active 2FA code. */
  async regenerateBackupCodes(code: string): Promise<{ codes: string[] }> {
    const res = await fetch(`${API_URL}/api/v2/2fa/backup-codes/regenerate`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ code }),
    });
    return handleResponse<{ codes: string[] }>(res);
  }
}

export const twoFAApi = new TwoFAApiService();
