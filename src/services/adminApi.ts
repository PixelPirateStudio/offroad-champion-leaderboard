/**
 * Admin API Service
 * Handles all admin-related API calls to the backend
 */

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

interface ApiError {
  message: string;
  status?: number;
}

export interface AdminUser {
  id: string;
  username: string;
  name: string;
  email: string;
  role: "admin";
  adminRole: "owner" | "member";
  isActive: boolean;
  twoFactorEnabled: boolean;
  twoFactorVerified: boolean;
}

export interface AdminMember {
  id: string;
  username: string;
  name: string;
  email: string;
  role: "admin";
  adminRole: "owner" | "member";
  isActive: boolean;
  twoFactorEnabled: boolean;
  twoFactorMethod: "totp" | "email" | "sms" | null;
  createdAt: string;
}

export interface CreateAdminMemberData {
  username: string;
  name: string;
  email: string;
  password: string;
}

class AdminApiService {
  private baseUrl: string;
  private token: string | null = null;

  constructor() {
    this.baseUrl = API_BASE_URL;
    if (typeof window !== "undefined") {
      this.token = localStorage.getItem("adminToken");
    }
  }

  setToken(token: string) {
    this.token = token;
    if (typeof window !== "undefined") {
      localStorage.setItem("adminToken", token);
    }
  }

  clearToken() {
    this.token = null;
    if (typeof window !== "undefined") {
      localStorage.removeItem("adminToken");
    }
  }

  private async fetchWithAuth(
    endpoint: string,
    options: RequestInit = {},
  ): Promise<unknown> {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      api: process.env.NEXT_PUBLIC_API_KEY || "KEY",
    };

    if (options.headers) {
      Object.assign(headers, options.headers);
    }

    if (this.token) {
      headers["Authorization"] = `Bearer ${this.token}`;
    }

    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      ...options,
      headers,
    });

    if (!response.ok) {
      const error: ApiError = {
        message: "An error occurred",
        status: response.status,
      };

      try {
        const errorData = await response.json();
        error.message = errorData.message || errorData.error || error.message;
      } catch {
        error.message = response.statusText || error.message;
      }

      throw error;
    }

    return response.json();
  }

  // Authentication
  async login(username: string, password: string) {
    const response = await fetch(`${this.baseUrl}/api/v2/auth/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        api: process.env.NEXT_PUBLIC_API_KEY || "KEY",
      },
      body: JSON.stringify({ username, password }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || "Login failed");
    }

    const data = await response.json();

    // A 2FA challenge is not an authenticated session.
    if (data.requiresTwoFactor === true) {
      this.clearToken();
      return data;
    }

    // Store only a valid access token from a completed login.
    if (typeof data.token !== "string" || !data.token) {
      throw new Error("Login response did not include an access token.");
    }

    this.setToken(data.token);
    return data;
  }

  async logout() {
    this.clearToken();
  }

  // Verify administrator login using a Duo Mobile authenticator code
  async verifyTotp(challengeToken: string, code: string) {
    const response = await fetch(
      `${this.baseUrl}/api/v2/auth/login/2fa/totp/verify`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          api: process.env.NEXT_PUBLIC_API_KEY || "KEY",
        },
        body: JSON.stringify({ challengeToken, code }),
      },
    );

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || "Two-factor verification failed");
    }

    const data = await response.json();

    if (data.twoFactorVerified !== true || !data.token) {
      throw new Error("Invalid two-factor verification response");
    }

    // Only store the access token after successful verification
    this.setToken(data.token);

    return data;
  }

  // Verify an SMS code during administrator login
  async verifySms(
    challengeToken: string,
    code: string,
  ): Promise<{ twoFactorVerified: boolean; token: string }> {
    const response = (await this.fetchWithAuth(
      "/api/v2/auth/login/2fa/sms/verify",
      {
        method: "POST",
        body: JSON.stringify({ challengeToken, code }),
      },
    )) as { twoFactorVerified: boolean; token: string };

    if (response.twoFactorVerified !== true || !response.token) {
      throw new Error("Invalid SMS verification response.");
    }

    this.setToken(response.token);
    return response;
  }

  // Verify an email code during administrator login
  async verifyEmail(
    challengeToken: string,
    code: string,
  ): Promise<{ twoFactorVerified: boolean; token: string }> {
    const response = (await this.fetchWithAuth(
      "/api/v2/auth/login/2fa/email/verify",
      {
        method: "POST",
        body: JSON.stringify({ challengeToken, code }),
      },
    )) as { twoFactorVerified: boolean; token: string };

    if (response.twoFactorVerified !== true || !response.token) {
      throw new Error("Invalid email verification response.");
    }

    this.setToken(response.token);
    return response;
  }

  async verifyRecoveryCode(challengeToken: string, recoveryCode: string) {
    const response = await fetch(
      `${this.baseUrl}/api/v2/auth/login/2fa/recovery/verify`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          api: process.env.NEXT_PUBLIC_API_KEY || "KEY",
        },
        body: JSON.stringify({ challengeToken, recoveryCode }),
      },
    );

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || "Recovery code verification failed");
    }

    const data = await response.json();

    if (data.twoFactorVerified !== true || !data.token) {
      throw new Error("Invalid recovery code verification response");
    }

    this.setToken(data.token);
    return data;
  }

  // Get the current administrator's two-factor authentication status
  async getTwoFactorStatus(): Promise<{
    enabled: boolean;
    method: string | null;
  }> {
    const data = await this.fetchWithAuth("/api/v2/auth/login/2fa/status");

    return data as {
      enabled: boolean;
      method: string | null;
    };
  }

  // Start authenticator-app enrollment for an administrator
  async startTotpEnrollment(): Promise<{
    secret: string;
    otpauthUrl: string;
  }> {
    const data = await this.fetchWithAuth(
      "/api/v2/auth/login/2fa/enroll/setup",
      {
        method: "POST",
      },
    );

    return data as {
      secret: string;
      otpauthUrl: string;
    };
  }

  // Confirm authenticator-app enrollment using a six-digit code
  async confirmTotpEnrollment(code: string): Promise<{
    enrolled: boolean;
    recoveryCodes: string[];
    message: string;
  }> {
    const data = await this.fetchWithAuth(
      "/api/v2/auth/login/2fa/enroll/confirm",
      {
        method: "POST",
        body: JSON.stringify({ code }),
      },
    );

    return data as {
      enrolled: boolean;
      recoveryCodes: string[];
      message: string;
    };
  }

  // Request an email verification code to enroll in email 2FA
  async startEmailEnrollment(): Promise<{ message: string }> {
    return (await this.fetchWithAuth(
      "/api/v2/auth/login/2fa/email/enroll/setup",
      { method: "POST" },
    )) as { message: string };
  }

  // Confirm email 2FA enrollment using the emailed code
  async confirmEmailEnrollment(code: string): Promise<{
    enrolled: boolean;
    recoveryCodes: string[];
    message: string;
  }> {
    return (await this.fetchWithAuth(
      "/api/v2/auth/login/2fa/email/enroll/confirm",
      {
        method: "POST",
        body: JSON.stringify({ code }),
      },
    )) as {
      enrolled: boolean;
      recoveryCodes: string[];
      message: string;
    };
  }

    // Start switching from Duo Mobile to email verification
  async startTotpToEmailSwitch(totpCode: string): Promise<{ message: string }> {
    return (await this.fetchWithAuth(
      "/api/v2/auth/login/2fa/switch/totp-to-email/setup",
      {
        method: "POST",
        body: JSON.stringify({ code: totpCode }),
      },
    )) as { message: string };
  }

  // Confirm the switch using the code sent by email
  async confirmTotpToEmailSwitch(code: string): Promise<{
    recoveryCodes: string[];
    message: string;
  }> {
    return (await this.fetchWithAuth(
      "/api/v2/auth/login/2fa/switch/totp-to-email/confirm",
      {
        method: "POST",
        body: JSON.stringify({ code }),
      },
    )) as {
      recoveryCodes: string[];
      message: string;
    };
  }


  // Request an SMS verification code to enroll in SMS 2FA.
  async startSmsEnrollment(phoneNumber: string): Promise<{
    message: string;
  }> {
    return (await this.fetchWithAuth(
      "/api/v2/auth/login/2fa/sms/enroll/setup",
      {
        method: "POST",
        body: JSON.stringify({ phoneNumber }),
      },
    )) as { message: string };
  }

  // Confirm SMS 2FA enrollment using the received code.
  async confirmSmsEnrollment(code: string): Promise<{
    enrolled: boolean;
    recoveryCodes: string[];
    message: string;
  }> {
    return (await this.fetchWithAuth(
      "/api/v2/auth/login/2fa/sms/enroll/confirm",
      {
        method: "POST",
        body: JSON.stringify({ code }),
      },
    )) as {
      enrolled: boolean;
      recoveryCodes: string[];
      message: string;
    };
  }

  // Start switching from the authenticator app to SMS verification.
  async startTotpToSmsSwitch(
    totpCode: string,
    phoneNumber: string,
  ): Promise<{ message: string }> {
    return (await this.fetchWithAuth(
      "/api/v2/auth/login/2fa/switch/totp-to-sms/setup",
      {
        method: "POST",
        body: JSON.stringify({
          code: totpCode,
          phoneNumber,
        }),
      },
    )) as { message: string };
  }

  // Confirm the switch using the verification code sent by SMS.
  async confirmTotpToSmsSwitch(code: string): Promise<{
    recoveryCodes: string[];
    message: string;
  }> {
    return (await this.fetchWithAuth(
      "/api/v2/auth/login/2fa/switch/totp-to-sms/confirm",
      {
        method: "POST",
        body: JSON.stringify({ code }),
      },
    )) as {
      recoveryCodes: string[];
      message: string;
    };
  }

    // Current administrator information
  async getCurrentAdmin(): Promise<AdminUser> {
    return (await this.fetchWithAuth(
      "/api/v2/admin/me",
    )) as AdminUser;
  }

  // Administrator member management
  async getAdminMembers(): Promise<{ members: AdminMember[] }> {
    return (await this.fetchWithAuth(
      "/api/v2/admin/members",
    )) as { members: AdminMember[] };
  }

  async createAdminMember(data: CreateAdminMemberData): Promise<{
    message: string;
    member: AdminMember;
  }> {
    return (await this.fetchWithAuth("/api/v2/admin/members", {
      method: "POST",
      body: JSON.stringify(data),
    })) as {
      message: string;
      member: AdminMember;
    };
  }

  async updateAdminMember(
    memberId: string,
    data: { name: string },
  ): Promise<{
    message: string;
    member: AdminMember;
  }> {
    return (await this.fetchWithAuth(
      `/api/v2/admin/members/${memberId}`,
      {
        method: "PATCH",
        body: JSON.stringify(data),
      },
    )) as {
      message: string;
      member: AdminMember;
    };
  }

  async updateAdminMemberStatus(
    memberId: string,
    isActive: boolean,
  ): Promise<{
    message: string;
    member: AdminMember;
  }> {
    return (await this.fetchWithAuth(
      `/api/v2/admin/members/${memberId}/status`,
      {
        method: "PATCH",
        body: JSON.stringify({ isActive }),
      },
    )) as {
      message: string;
      member: AdminMember;
    };
  }

  // Dashboard
  async getDashboard() {
    return this.fetchWithAuth("/api/v2/admin/dashboard");
  }

  // Player Management
  async getPlayers(
    params: {
      search?: string;
      isFrozen?: boolean;
      limit?: number;
      offset?: number;
      sortBy?: string;
      sortOrder?: "ASC" | "DESC";
    } = {},
  ) {
    const queryParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) {
        queryParams.append(key, String(value));
      }
    });

    return this.fetchWithAuth(
      `/api/v2/admin/players?${queryParams.toString()}`,
    );
  }

  async getPlayer(userId: string) {
    return this.fetchWithAuth(`/api/v2/admin/players/${userId}`);
  }

  // Account Actions
  async freezeAccount(userId: string, reason: string) {
    return this.fetchWithAuth(`/api/v2/admin/players/${userId}/freeze`, {
      method: "POST",
      body: JSON.stringify({ reason }),
    });
  }

  async unfreezeAccount(userId: string, reason: string) {
    return this.fetchWithAuth(`/api/v2/admin/players/${userId}/unfreeze`, {
      method: "POST",
      body: JSON.stringify({ reason }),
    });
  }

  // Fund Management
  async adjustFunds(
    userId: string,
    data: {
      coins?: number;
      gains?: number;
      coinsTemporal?: number;
      reason: string;
    },
  ) {
    return this.fetchWithAuth(`/api/v2/admin/players/${userId}/funds`, {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  }

  // Admin Logs
  async getLogs(
    params: {
      adminId?: string;
      targetUserId?: string;
      action?: string;
      startDate?: string;
      endDate?: string;
      limit?: number;
      offset?: number;
    } = {},
  ) {
    const queryParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) {
        queryParams.append(key, String(value));
      }
    });

    return this.fetchWithAuth(`/api/v2/admin/logs?${queryParams.toString()}`);
  }

  // Prize Configuration
  async getPrizes() {
    return this.fetchWithAuth("/api/v2/admin/prizes");
  }

  async getPrizeConfig(period: string, mode: string) {
    return this.fetchWithAuth(`/api/v2/admin/prizes/${period}/${mode}`);
  }

  async updatePrizeConfig(
    period: string,
    mode: string,
    data:
      | {
          firstPlacePrize: number;
          secondPlacePrize: number;
          thirdPlacePrize: number;
        }
      | { goldRewards: number[] },
  ) {
    return this.fetchWithAuth(`/api/v2/admin/prizes/${period}/${mode}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
  }

  // Race Validation Management
  async getFlaggedRaces(
    params: {
      userId?: string;
      trackId?: string;
      limit?: number;
      offset?: number;
    } = {},
  ) {
    const queryParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) {
        queryParams.append(key, String(value));
      }
    });

    return this.fetchWithAuth(
      `/api/v2/admin/races/flagged?${queryParams.toString()}`,
    );
  }

  async getRaceValidation(validationId: string) {
    return this.fetchWithAuth(`/api/v2/admin/races/${validationId}`);
  }

  async flagRace(validationId: string, reason: string) {
    return this.fetchWithAuth(`/api/v2/admin/races/${validationId}/flag`, {
      method: "POST",
      body: JSON.stringify({ reason }),
    });
  }

  async unflagRace(validationId: string, reason: string) {
    return this.fetchWithAuth(`/api/v2/admin/races/${validationId}/unflag`, {
      method: "POST",
      body: JSON.stringify({ reason }),
    });
  }

  async getPlayerRaces(
    userId: string,
    params: {
      trackId?: string;
      flaggedOnly?: boolean;
      limit?: number;
      offset?: number;
    } = {},
  ) {
    const queryParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) {
        queryParams.append(key, String(value));
      }
    });

    return this.fetchWithAuth(
      `/api/v2/admin/players/${userId}/races?${queryParams.toString()}`,
    );
  }

  // Bet Management
  async getAllBets(
    params: {
      status?:
        | "open"
        | "active"
        | "completed"
        | "cancelled"
        | "refunded"
        | "rematch";
      creatorId?: string;
      acceptorId?: string;
      startDate?: string;
      endDate?: string;
      limit?: number;
      offset?: number;
      period?: "7d" | "30d" | "365d";
    } = {},
  ) {
    const queryParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) {
        queryParams.append(key, String(value));
      }
    });

    return this.fetchWithAuth(
      `/api/v2/bets/admin/all?${queryParams.toString()}`,
    );
  }

  async completeBet(
    betId: string,
    winnerId: string,
    raceValidationId?: string,
  ) {
    return this.fetchWithAuth(`/api/v2/bets/admin/${betId}/complete`, {
      method: "POST",
      body: JSON.stringify({ winnerId, raceValidationId }),
    });
  }

  async refundBet(betId: string, reason: string) {
    return this.fetchWithAuth(`/api/v2/bets/admin/${betId}/refund`, {
      method: "POST",
      body: JSON.stringify({ reason }),
    });
  }

  // Tournament Wins
  async getTournamentWins(
    params: {
      userId?: string;
      username?: string;
      profileId?: string;
      period?: "daily" | "weekly" | "monthly";
      mode?: "singleplayer" | "multiplayer";
      limit?: number;
      offset?: number;
    } = {},
  ) {
    const queryParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) {
        queryParams.append(key, String(value));
      }
    });

    return this.fetchWithAuth(
      `/api/v2/tournament/tournament-wins?${queryParams.toString()}`,
    );
  }

  // Admin Account Settings
  async changePassword(oldPassword: string, newPassword: string) {
    return this.fetchWithAuth("/api/v2/auth/change-password", {
      method: "POST",
      body: JSON.stringify({ oldPassword, newPassword }),
    });
  }
}

export const adminApi = new AdminApiService();
export type { ApiError };
