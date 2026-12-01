/**
 * Admin API Service
 * Handles all admin-related API calls to the backend
 */

import type { RewardCampaign, RewardSettings } from '@/components/admin/rewardTypes';
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

export interface BetAnalyticsRow {
  date: string; type: 'live' | 'open'; total: number; accepted: number;
  unaccepted: number; canceled: number; expired: number; refunded: number;
}
export interface BetAnalytics { daily: BetAnalyticsRow[]; asOf: string; timezone: string; }

interface ApiError {
  message: string;
  status?: number;
}

// Geo-location restriction types (mirror the backend GET /geo-restrictions shape)
export interface GeoJurisdiction {
  code: string;
  name: string;
  enabled: boolean;
  configured: boolean;
}

export interface GeoRestrictionsResponse {
  countries: GeoJurisdiction[];
  usStates: GeoJurisdiction[];
}

// Persisted record returned by the PATCH endpoints
export interface GeoRestrictionRecord {
  jurisdictionType: 'country' | 'us_state';
  countryCode: string;
  stateCode: string | null;
  enabled: boolean;
  displayName: string | null;
}

class AdminApiService {
  async getBetAnalytics(start: string, end: string, type: string): Promise<BetAnalytics> {
    return this.fetchWithAuth(`/api/v2/admin/bet-analytics?${new URLSearchParams({ start, end, type })}`) as Promise<BetAnalytics>;
  }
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

    return response.status === 204 ? undefined : response.json();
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
    this.setToken(data.token);
    return data;
  }

  async logout() {
    this.clearToken();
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

  async getPlayerTransactions(
    userId: string,
    limit = 10,
    offset = 0,
    startDate?: string,
    endDate?: string,
  ) {
    const params = new URLSearchParams();

    params.set("limit", limit.toString());
    params.set("offset", offset.toString());

    if (startDate) {
      params.set("startDate", startDate);
    }

    if (endDate) {
      params.set("endDate", endDate);
    }

    return this.fetchWithAuth(
      `/api/v2/admin/players/${userId}/transactions?${params.toString()}`,
    );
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
    data: {
      firstPlacePrize: number;
      secondPlacePrize: number;
      thirdPlacePrize: number;
    },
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

  // Geo-location Restrictions (Bet & Burn availability by jurisdiction)
  async getRewards() {
    return this.fetchWithAuth('/api/v2/admin/rewards') as Promise<RewardCampaign[]>;
  }

  rewardImageUrl(image: string) {
    return image.startsWith('/api/v2/reward-images/') ? `${this.baseUrl}${image}` : image;
  }

  async uploadRewardImage(file: File): Promise<{ image: string }> {
    const response = await fetch(`${this.baseUrl}/api/v2/reward-images`, {
      method: 'POST', headers: { 'Content-Type': 'application/octet-stream',
        api: process.env.NEXT_PUBLIC_API_KEY || 'KEY', Authorization: `Bearer ${this.token || ''}` },
      body: file,
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.message || 'Image upload failed');
    return result;
  }

  async saveReward(settings: RewardSettings, current?: RewardCampaign) {
    return this.fetchWithAuth(`/api/v2/admin/rewards${current ? `/${current.id}` : ''}`, {
      method: current ? 'PUT' : 'POST',
      body: JSON.stringify(current ? { settings, version: current.version } : settings),
    }) as Promise<RewardCampaign>;
  }

  async archiveReward(current: RewardCampaign) {
    return this.fetchWithAuth(`/api/v2/admin/rewards/${current.id}`, {
      method: 'DELETE', body: JSON.stringify({ version: current.version }),
    });
  }

  async getGeoRestrictions() {
    return this.fetchWithAuth(
      "/api/v2/geo-restrictions"
    ) as Promise<GeoRestrictionsResponse>;
  }

  async updateCountryAvailability(countryCode: string, enabled: boolean) {
    return this.fetchWithAuth(`/api/v2/geo-restrictions/countries/${countryCode}`, {
      method: "PATCH",
      body: JSON.stringify({ enabled }),
    }) as Promise<GeoRestrictionRecord>;
  }

  async updateStateAvailability(stateCode: string, enabled: boolean) {
    return this.fetchWithAuth(`/api/v2/geo-restrictions/states/${stateCode}`, {
      method: "PATCH",
      body: JSON.stringify({ enabled }),
    }) as Promise<GeoRestrictionRecord>;
  }
}

export const adminApi = new AdminApiService();
export type { ApiError };
