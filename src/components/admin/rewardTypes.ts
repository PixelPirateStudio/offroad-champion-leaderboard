export interface RewardSettings {
  name: string; description: string; rewardType: 'completion_bonus'; currency: 'USD';
  raceCount: number; minimumBetCents: number; rewardCents: number;
  deliveries: ('cash' | 'gold' | 'silver')[]; goldCoins: number; silverCoins: number;
  usStateAudience: 'all' | 'selected' | 'blocked'; usStates: string[];
  gameMode: 'both' | 'open' | 'live' | 'tournament'; qualification: 'settled_win_or_lose' | 'validated_tournament';
  image: string; startsAt: string; endsAt: string; enabled: boolean;
  audience: 'all' | 'selected' | 'blocked'; countries: string[];
  newPlayersOnly: boolean; oncePerPlayer: boolean; requireVerification: boolean;
  excludeActiveRewards: boolean; registeredFrom: string | null; registeredTo: string | null;
}
export interface RewardCampaign {
  id: string; settings: RewardSettings; version: number; createdAt: string; updatedAt: string;
}
