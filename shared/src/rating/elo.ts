import { RANK_TIERS, type RankTierInfo } from '../constants.js';

export interface EloInput {
  playerRating: number;
  opponentRating: number;
  score: 0 | 0.5 | 1; // loss = 0, draw = 0.5, win = 1
  playerGamesPlayed: number;
}

export interface EloResult {
  newRating: number;
  delta: number;
  kFactor: number;
  expectedScore: number;
}

export function getKFactor(gamesPlayed: number, rating: number): number {
  if (gamesPlayed < 10) return 40; // Provisional placement
  if (rating >= 2000) return 16; // High-tier stability
  return 24;
}

export function calculateExpectedScore(playerRating: number, opponentRating: number): number {
  return 1 / (1 + Math.pow(10, (opponentRating - playerRating) / 400));
}

/**
 * Pure Elo update. Never accepts paid modifiers or boosts.
 */
export function calculateElo(input: EloInput): EloResult {
  const kFactor = getKFactor(input.playerGamesPlayed, input.playerRating);
  const expectedScore = calculateExpectedScore(input.playerRating, input.opponentRating);
  const rawDelta = Math.round(kFactor * (input.score - expectedScore));
  const newRating = Math.max(100, input.playerRating + rawDelta);
  return {
    newRating,
    delta: newRating - input.playerRating,
    kFactor,
    expectedScore,
  };
}

export function getRankTier(rating: number): RankTierInfo {
  for (let i = RANK_TIERS.length - 1; i >= 0; i--) {
    if (rating >= RANK_TIERS[i].minRating) {
      return RANK_TIERS[i];
    }
  }
  return RANK_TIERS[0];
}
