import type { BotDifficulty, GameCategory, MatchMode } from '../constants.js';
import type { GameId } from './catalog.js';

export type ArithmeticSubType =
  | 'STANDARD'
  | 'MISSING_OPERAND'
  | 'PERCENT'
  | 'SQUARE';

/**
 * Strictly public round payload sent to clients.
 * INVARIANT: NEVER includes the correct answer or solution fields.
 */
export interface PulseArithmeticPublicPayload {
  kind: 'pulse-arithmetic';
  prompt: string;
  subType: ArithmeticSubType;
  difficulty: number; // 1..5
  allowNegative: boolean;
  maxDigits: number;
  hintLabel: string;
}

export type PublicRoundPayload = PulseArithmeticPublicPayload;

/**
 * Server-only round secret. Stored only in DB/Redis and never serialized to clients
 * until AFTER the round ends or during completed match review.
 */
export interface PulseArithmeticSecret {
  kind: 'pulse-arithmetic';
  answer: number;
  explanation: string;
}

export type PrivateRoundSecret = PulseArithmeticSecret;

export interface RoundView {
  roundIndex: number;
  totalRounds: number;
  difficulty: number;
  durationMs: number;
  startedAt: string;
  expiresAt: string;
  publicPayload: PublicRoundPayload;
}

export interface PlayerSummary {
  id: string;
  displayName: string;
  isBot: boolean;
  avatarId: string;
  score: number;
  correctCount: number;
  streak: number;
  bestStreak: number;
  avgReactionMs: number | null;
}

export interface RoundOutcome {
  roundIndex: number;
  prompt: string;
  submittedAnswer: number | null;
  correctAnswer: number;
  explanation: string;
  isCorrect: boolean;
  reactionMs: number;
  pointsAwarded: number;
  streakAfter: number;
  botResult?: {
    answer: number;
    isCorrect: boolean;
    reactionMs: number;
    pointsAwarded: number;
    totalScore: number;
  };
}

export interface MatchSummary {
  matchId: string;
  gameId: GameId;
  category: GameCategory;
  mode: MatchMode;
  botDifficulty: BotDifficulty | null;
  status: 'ACTIVE' | 'COMPLETED' | 'FORFEITED';
  totalRounds: number;
  currentRoundIndex: number;
  player: PlayerSummary;
  opponent: PlayerSummary | null;
  activeRound: RoundView | null;
  history: RoundOutcome[];
  winnerId: string | null;
  xpEarned: number;
  startedAt: string;
  endedAt: string | null;
}

/**
 * Runtime guard used in tests and serialization boundaries to confirm no answer leaks.
 */
export function assertNoAnswerLeak(payload: unknown): void {
  if (!payload || typeof payload !== 'object') return;
  const forbidden = new Set(['answer', 'correctAnswer', 'secretAnswer', 'solution', 'explanation']);
  const stack: unknown[] = [payload];
  while (stack.length > 0) {
    const cur = stack.pop();
    if (!cur || typeof cur !== 'object') continue;
    for (const [k, v] of Object.entries(cur as Record<string, unknown>)) {
      if (forbidden.has(k)) {
        throw new Error(`SECURITY_VIOLATION: Forbidden key "${k}" leaked in public payload`);
      }
      if (v && typeof v === 'object') {
        stack.push(v);
      }
    }
  }
}
