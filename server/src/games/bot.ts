import crypto from 'node:crypto';
import { scoreRound, type BotDifficulty, type PulseArithmeticSecret } from '@numera/shared';

interface BotProfile {
  name: string;
  avatarId: string;
  accuracy: number;
  minReactionMs: number;
  maxReactionMs: number;
}

const BOT_PROFILES: Record<BotDifficulty, BotProfile> = {
  ROOKIE: {
    name: 'Nume Scout',
    avatarId: 'prism-emerald',
    accuracy: 0.68,
    minReactionMs: 4200,
    maxReactionMs: 8800,
  },
  TACTICIAN: {
    name: 'Cipher Bot',
    avatarId: 'prism-violet',
    accuracy: 0.82,
    minReactionMs: 2800,
    maxReactionMs: 6400,
  },
  ACE: {
    name: 'Apex Vex',
    avatarId: 'prism-rose',
    accuracy: 0.93,
    minReactionMs: 1700,
    maxReactionMs: 4200,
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
  secret: PulseArithmeticSecret;
  currentStreak: number;
}): {
  answer: number;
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
  const missOffset = (hash.readUInt8(8) % 5) + 1;
  const missSign = hash.readUInt8(9) % 2 === 0 ? 1 : -1;

  const isCorrect = accRoll <= profile.accuracy;
  const rawReaction =
    profile.minReactionMs +
    Math.round(speedRoll * (profile.maxReactionMs - profile.minReactionMs));
  const reactionMs = Math.min(params.durationMs - 250, Math.max(800, rawReaction));
  const answer = isCorrect ? params.secret.answer : params.secret.answer + missSign * missOffset;

  const scored = scoreRound({
    isCorrect,
    reactionMs,
    durationMs: params.durationMs,
    currentStreak: params.currentStreak,
    difficulty: params.roundDifficulty,
  });

  return {
    answer,
    isCorrect,
    reactionMs,
    pointsAwarded: scored.pointsAwarded,
    streakAfter: scored.streakAfter,
  };
}
