import type { BotDifficulty, GameCategory, MatchMode } from '../constants.js';
import type { GameId } from './catalog.js';

export type ArithmeticSubType = 'STANDARD' | 'MISSING_OPERAND' | 'PERCENT' | 'SQUARE';

export interface PulseArithmeticPublicPayload {
  kind: 'pulse-arithmetic';
  prompt: string;
  subType: ArithmeticSubType;
  difficulty: number;
  allowNegative: boolean;
  maxDigits: number;
  hintLabel: string;
}

export interface TargetSumPublicPayload {
  kind: 'target-sum';
  target: number;
  tiles: number[];
  difficulty: number;
  hintLabel: string;
}

export interface GridSlidePublicPayload {
  kind: 'grid-slide';
  size: 3;
  board: number[]; // length 9, 0 is empty slot
  difficulty: number;
  hintLabel: string;
}

export interface PathLinkPair {
  id: number;
  color: string;
  label: string;
  endpoints: [number, number]; // cell indices on 4x4 grid (0..15)
}

export interface PathLinkPublicPayload {
  kind: 'path-link';
  size: 4;
  pairs: PathLinkPair[];
  difficulty: number;
  hintLabel: string;
}

export interface EchoMatrixPublicPayload {
  kind: 'echo-matrix';
  size: 3 | 4;
  flashCells: number[]; // displayed briefly during memorize phase, then hidden
  memorizeMs: number;
  requiredCount: number;
  difficulty: number;
  hintLabel: string;
}

export interface CipherFlashPublicPayload {
  kind: 'cipher-flash';
  flashCode: string; // displayed briefly then hidden
  memorizeMs: number;
  question: string;
  allowNegative: boolean;
  maxDigits: number;
  difficulty: number;
  hintLabel: string;
}

export interface RuleBreakerPublicPayload {
  kind: 'rule-breaker';
  promptType: 'SEQUENCE' | 'ODD_ONE_OUT';
  items: string[];
  question: string;
  options: Array<{ id: string; label: string }>;
  difficulty: number;
  hintLabel: string;
}

export interface BalanceScalePublicPayload {
  kind: 'balance-scale';
  clues: string[];
  question: string;
  allowNegative: boolean;
  maxDigits: number;
  difficulty: number;
  hintLabel: string;
}

/**
 * Strictly public round payload sent to clients.
 * INVARIANT: NEVER includes `answer`, `correctAnswer`, `secretAnswer`, `solution`, or `explanation`.
 */
export type PublicRoundPayload =
  | PulseArithmeticPublicPayload
  | TargetSumPublicPayload
  | GridSlidePublicPayload
  | PathLinkPublicPayload
  | EchoMatrixPublicPayload
  | CipherFlashPublicPayload
  | RuleBreakerPublicPayload
  | BalanceScalePublicPayload;

/**
 * Server-only round secret. Never serialized until AFTER round ends or during match review.
 */
export interface PulseArithmeticSecret {
  kind: 'pulse-arithmetic';
  answer: number;
  explanation: string;
}

export interface BaseRoundSecret {
  kind: GameId;
  answer: unknown;
  displayAnswer: string;
  explanation: string;
}

export type PrivateRoundSecret =
  | (BaseRoundSecret & { kind: 'pulse-arithmetic'; answer: number })
  | (BaseRoundSecret & { kind: 'target-sum'; answer: number[]; target: number })
  | (BaseRoundSecret & { kind: 'grid-slide'; answer: string; initialBoard: number[] })
  | (BaseRoundSecret & { kind: 'path-link'; answer: Record<string, number[]> })
  | (BaseRoundSecret & { kind: 'echo-matrix'; answer: number[] })
  | (BaseRoundSecret & { kind: 'cipher-flash'; answer: number })
  | (BaseRoundSecret & { kind: 'rule-breaker'; answer: string })
  | (BaseRoundSecret & { kind: 'balance-scale'; answer: number });

export type SubmittedAnswerValue =
  | number
  | string
  | number[]
  | Record<string, number[]>
  | null;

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
  submittedAnswer: SubmittedAnswerValue;
  correctAnswer: string;
  explanation: string;
  isCorrect: boolean;
  reactionMs: number;
  pointsAwarded: number;
  streakAfter: number;
  botResult?: {
    answer: string;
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
