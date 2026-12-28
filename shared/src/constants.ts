export const CHALLENGE_TTL_MS = 60_000;
export const RECONNECT_GRACE_MS = 10_000;
export const COUNTDOWN_MS = 3_000;
export const DEFAULT_RATING = 1200;

export const GAME_CATEGORIES = ['MATH', 'PUZZLE', 'MEMORY', 'LOGIC'] as const;
export type GameCategory = (typeof GAME_CATEGORIES)[number];

export const MATCH_MODES = [
  'PRACTICE',
  'BOT',
  'RANKED_1V1',
  'ROOM',
  'CONTEST',
  'DAILY',
] as const;
export type MatchMode = (typeof MATCH_MODES)[number];

export const BOT_DIFFICULTIES = ['ROOKIE', 'TACTICIAN', 'ACE'] as const;
export type BotDifficulty = (typeof BOT_DIFFICULTIES)[number];

export interface RankTierInfo {
  id:
    | 'BRONZE'
    | 'SILVER'
    | 'GOLD'
    | 'PLATINUM'
    | 'DIAMOND'
    | 'MASTER'
    | 'GRANDMASTER';
  label: string;
  minRating: number;
  maxRating: number | null;
  color: string;
}

export const RANK_TIERS: readonly RankTierInfo[] = [
  { id: 'BRONZE', label: 'Bronze', minRating: 0, maxRating: 999, color: '#CD7F32' },
  { id: 'SILVER', label: 'Silver', minRating: 1000, maxRating: 1199, color: '#94A3B8' },
  { id: 'GOLD', label: 'Gold', minRating: 1200, maxRating: 1399, color: '#FBBF24' },
  { id: 'PLATINUM', label: 'Platinum', minRating: 1400, maxRating: 1599, color: '#22D3EE' },
  { id: 'DIAMOND', label: 'Diamond', minRating: 1600, maxRating: 1799, color: '#60A5FA' },
  { id: 'MASTER', label: 'Master', minRating: 1800, maxRating: 1999, color: '#A78BFA' },
  { id: 'GRANDMASTER', label: 'Grandmaster', minRating: 2000, maxRating: null, color: '#FB7185' },
] as const;

export const CATEGORY_META: Record<
  GameCategory,
  { label: string; accent: string; accentSoft: string; tagline: string }
> = {
  MATH: {
    label: 'Math',
    accent: '#22D3EE',
    accentSoft: 'rgba(34, 211, 238, 0.14)',
    tagline: 'Rapid arithmetic & numeric reflexes',
  },
  PUZZLE: {
    label: 'Puzzle',
    accent: '#FBBF24',
    accentSoft: 'rgba(251, 191, 36, 0.14)',
    tagline: 'Spatial reconstruction & routing',
  },
  MEMORY: {
    label: 'Memory',
    accent: '#A78BFA',
    accentSoft: 'rgba(167, 139, 250, 0.14)',
    tagline: 'Visual recall & cipher retention',
  },
  LOGIC: {
    label: 'Logic',
    accent: '#34D399',
    accentSoft: 'rgba(52, 211, 153, 0.14)',
    tagline: 'Pattern induction & deduction',
  },
};

export const PULSE_ARITHMETIC_DEFAULTS = {
  practiceRounds: 8,
  botRounds: 8,
  roundDurationMs: 12_000,
  basePoints: 100,
  maxSpeedBonus: 60,
  maxStreakBonus: 50,
} as const;
