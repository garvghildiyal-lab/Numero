import crypto from 'node:crypto';
import { scoreRound, type BotDifficulty, type PrivateRoundSecret } from '@numera/shared';

interface BotProfile {
  name: string;
  avatarId: string;
  accuracy: number;
  minRatio: number;
  maxRatio: number;
}

const BOT_PROFILES: Record<BotDifficulty, BotProfile> = {
  ROOKIE: {
    name: 'Nume Scout',
    avatarId: 'prism-emerald',
    accuracy: 0.68,
    minRatio: 0.35,
    maxRatio: 0.78,
  },
  TACTICIAN: {
    name: 'Cipher Bot',
    avatarId: 'prism-violet',
    accuracy: 0.82,
    minRatio: 0.24,
    maxRatio: 0.58,
  },
  ACE: {
    name: 'Apex Vex',
    avatarId: 'prism-rose',
    accuracy: 0.93,
    minRatio: 0.14,
    maxRatio: 0.38,
  },
};

export function getBotProfile(difficulty: BotDifficulty): BotProfile {
  return BOT_PROFILES[difficulty];
}

export function simulateBotRound(params: {
  seed: string;
  roundIndex: number;
  difficulty: BotDifficulty;
  roundDifficulty: number;
  durationMs: number;
  secret: PrivateRoundSecret;
  currentStreak: number;
}): {
  displayAnswer: string;
  isCorrect: boolean;
  reactionMs: number;
  pointsAwarded: number;
  streakAfter: number;
} {
  const profile = BOT_PROFILES[params.difficulty];
  const hash = crypto
    .createHash('sha256')
    .update(`bot:${params.seed}:${params.roundIndex}:${params.difficulty}`)
    .digest();

  const accRoll = hash.readUInt32LE(0) / 0xffffffff;
  const speedRoll = hash.readUInt32LE(4) / 0xffffffff;

  const isCorrect = accRoll <= profile.accuracy;
  const ratio = profile.minRatio + speedRoll * (profile.maxRatio - profile.minRatio);
  const reactionMs = Math.min(params.durationMs - 300, Math.max(900, Math.round(params.durationMs * ratio)));

  const scored = scoreRound({
    isCorrect,
    reactionMs,
    durationMs: params.durationMs,
    currentStreak: params.currentStreak,
    difficulty: params.roundDifficulty,
  });

  return {
    displayAnswer: isCorrect ? params.secret.displayAnswer : 'Missed',
    isCorrect,
    reactionMs,
    pointsAwarded: scored.pointsAwarded,
    streakAfter: scored.streakAfter,
  };
}
