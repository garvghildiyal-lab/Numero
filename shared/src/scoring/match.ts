import { PULSE_ARITHMETIC_DEFAULTS, type MatchMode } from '../constants.js';

export interface ScoreRoundInput {
  isCorrect: boolean;
  reactionMs: number;
  durationMs: number;
  currentStreak: number;
  difficulty: number; // 1..5
}

export interface ScoreRoundResult {
  pointsAwarded: number;
  basePoints: number;
  speedBonus: number;
  streakBonus: number;
  streakAfter: number;
}

/**
 * Pure server-authoritative round scorer.
 * Clamps reactionMs so spoofed client timing can never boost points.
 */
export function scoreRound(input: ScoreRoundInput): ScoreRoundResult {
  if (!input.isCorrect) {
    return {
      pointsAwarded: 0,
      basePoints: 0,
      speedBonus: 0,
      streakBonus: 0,
      streakAfter: 0,
    };
  }

  const clampedDuration = Math.max(1000, input.durationMs);
  const clampedReaction = Math.min(clampedDuration, Math.max(0, Math.round(input.reactionMs)));
  const remainingRatio = Math.max(0, 1 - clampedReaction / clampedDuration);
  const difficultyMultiplier = 1 + (Math.max(1, Math.min(5, input.difficulty)) - 1) * 0.12;

  const basePoints = Math.round(PULSE_ARITHMETIC_DEFAULTS.basePoints * difficultyMultiplier);
  const speedBonus = Math.round(PULSE_ARITHMETIC_DEFAULTS.maxSpeedBonus * remainingRatio);
  const streakAfter = input.currentStreak + 1;
  const streakBonus = Math.min(PULSE_ARITHMETIC_DEFAULTS.maxStreakBonus, (streakAfter - 1) * 10);

  return {
    pointsAwarded: basePoints + speedBonus + streakBonus,
    basePoints,
    speedBonus,
    streakBonus,
    streakAfter,
  };
}

export function calculateMatchXp(params: {
  mode: MatchMode;
  correctCount: number;
  totalRounds: number;
  won: boolean;
}): number {
  const perCorrect = 12;
  const completionBonus = params.correctCount > 0 ? 15 : 5;
  const winBonus = params.mode === 'PRACTICE' ? 0 : params.won ? 35 : 10;
  return params.correctCount * perCorrect + completionBonus + winBonus;
}
