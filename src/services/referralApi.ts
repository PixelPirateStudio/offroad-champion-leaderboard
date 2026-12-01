export interface ReferralPartner { id: string; userId: string; name: string; enabled: boolean }
export interface ReferralLink { id: string; partnerId: string; code: string; name: string; source: string; campaign: string; enabled: boolean }
export interface ReferralReport {
  registrations: number; offset: number; limit: number; rewardsEnabled: false;
  successful: number; tournamentQualified: number;
  breakdown: { linkId: string; registrations: number; successful: number; tournamentQualified: number }[];
  rows: { id: string; linkId: string; createdAt: string; username: string | null; email: string | null;
    betRaces: number; tournamentRaces: number; successful: boolean; tournamentQualified: boolean; status: string }[];
}
export interface ReferralAdminData { partners: ReferralPartner[]; links: ReferralLink[]; report: ReferralReport }
export interface ReferralPartnerData { partner: ReferralPartner; links: ReferralLink[]; report: ReferralReport }

export async function referralRequest<T>(path: string, token: string | null, method = 'GET', body?: unknown): Promise<T> {
  const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000'}/api/v2${path}`, {
    method, cache: 'no-store', headers: { 'Content-Type': 'application/json', api: process.env.NEXT_PUBLIC_API_KEY || 'KEY',
      ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(data?.message || data?.error || `Request failed (${response.status}).`);
  return data;
}

export function referralUrl(code: string) {
  return `${typeof window === 'undefined' ? '' : window.location.origin}/join?ref=${encodeURIComponent(code)}`;
}
