import { Prisma } from '@prisma/client';
import {
  assertNoAnswerLeak,
  calculateMatchXp,
  getGameById,
  scoreRound,
  type BotDifficulty,
  type GameId,
  type MatchSummary,
  type PlayerSummary,
  type PrivateRoundSecret,
  type PublicRoundPayload,
  type RoundOutcome,
  type RoundView,
  type StartMatchInput,
  type SubmitRoundAnswerInput,
  type SubmittedAnswerValue,
} from '@numera/shared';
import crypto from 'node:crypto';
import { prisma } from '../config/prisma.js';
import { getBotProfile, simulateBotRound } from '../games/bot.js';
import { generateGameRound, getPublicPromptLabel, validateGameAnswer } from '../games/engine.js';
import { adaptDifficulty } from '../games/pulseArithmetic.js';

export class MatchServiceError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string
  ) {
    super(message);
  }
}

function toPlayerSummary(p: {
  id: string;
  displayName: string;
  isBot: boolean;
  avatarId: string;
  score: number;
  correctCount: number;
  streak: number;
  bestStreak: number;
  totalTimeMs: number;
  answeredCount: number;
}): PlayerSummary {
  return {
    id: p.id,
    displayName: p.displayName,
    isBot: p.isBot,
    avatarId: p.avatarId,
    score: p.score,
    correctCount: p.correctCount,
    streak: p.streak,
    bestStreak: p.bestStreak,
    avgReactionMs: p.answeredCount > 0 ? Math.round(p.totalTimeMs / p.answeredCount) : null,
  };
}

function buildRoundView(
  round: {
    roundIndex: number;
    difficulty: number;
    durationMs: number;
    publicPayload: Prisma.JsonValue;
    startedAt: Date | null;
    expiresAt: Date | null;
  },
  totalRounds: number
): RoundView {
  const publicPayload = round.publicPayload as unknown as PublicRoundPayload;
  // Defense-in-depth invariant: never allow answer keys to leak to clients.
  assertNoAnswerLeak(publicPayload);
  const startedAt = round.startedAt ?? new Date();
  const expiresAt = round.expiresAt ?? new Date(startedAt.getTime() + round.durationMs);
  return {
    roundIndex: round.roundIndex,
    totalRounds,
    difficulty: round.difficulty,
    durationMs: round.durationMs,
    startedAt: startedAt.toISOString(),
    expiresAt: expiresAt.toISOString(),
    publicPayload,
  };
}

function buildHistory(
  rounds: Array<{
    roundIndex: number;
    publicPayload: Prisma.JsonValue;
    secretAnswer: Prisma.JsonValue;
    submissions: Array<{
      participantId: string;
      answer: Prisma.JsonValue;
      isCorrect: boolean;
      reactionMs: number;
      pointsAwarded: number;
      streakAfter: number;
    }>;
  }>,
  humanId: string,
  botId: string | null
): RoundOutcome[] {
  const outcomes: RoundOutcome[] = [];
  let runningBotScore = 0;

  for (const r of rounds) {
    const humanSub = r.submissions.find((s) => s.participantId === humanId);
    if (!humanSub) continue;

    const botSub = botId ? r.submissions.find((s) => s.participantId === botId) : undefined;
    if (botSub) runningBotScore += botSub.pointsAwarded;

    const pub = r.publicPayload as unknown as PublicRoundPayload;
    const sec = r.secretAnswer as unknown as PrivateRoundSecret & { displayAnswer?: string };
    const submittedRaw = humanSub.answer as { value?: SubmittedAnswerValue } | null;

    outcomes.push({
      roundIndex: r.roundIndex,
      prompt: getPublicPromptLabel(pub),
      submittedAnswer: submittedRaw?.value ?? null,
      correctAnswer: sec.displayAnswer ?? String(sec.answer),
      explanation: sec.explanation,
      isCorrect: humanSub.isCorrect,
      reactionMs: humanSub.reactionMs,
      pointsAwarded: humanSub.pointsAwarded,
      streakAfter: humanSub.streakAfter,
      botResult: botSub
        ? {
            answer: String(((botSub.answer as { value?: unknown } | null)?.value ?? '—')),
            isCorrect: botSub.isCorrect,
            reactionMs: botSub.reactionMs,
            pointsAwarded: botSub.pointsAwarded,
            totalScore: runningBotScore,
          }
        : undefined,
    });
  }

  return outcomes;
}

function formatMatchSummary(match: {
  id: string;
  gameId: string;
  category: string;
  mode: string;
  botDifficulty: BotDifficulty | null;
  status: 'ACTIVE' | 'COMPLETED' | 'FORFEITED';
  totalRounds: number;
  currentRoundIndex: number;
  winnerId: string | null;
  xpEarned: number;
  startedAt: Date;
  endedAt: Date | null;
  participants: Array<{
    id: string;
    displayName: string;
    isBot: boolean;
    avatarId: string;
    score: number;
    correctCount: number;
    streak: number;
    bestStreak: number;
    totalTimeMs: number;
    answeredCount: number;
  }>;
  rounds: Array<{
    roundIndex: number;
    difficulty: number;
    durationMs: number;
    publicPayload: Prisma.JsonValue;
    secretAnswer: Prisma.JsonValue;
    startedAt: Date | null;
    expiresAt: Date | null;
    submissions: Array<{
      participantId: string;
      answer: Prisma.JsonValue;
      isCorrect: boolean;
      reactionMs: number;
      pointsAwarded: number;
      streakAfter: number;
    }>;
  }>;
}): MatchSummary {
  const human = match.participants.find((p) => !p.isBot) ?? match.participants[0];
  const bot = match.participants.find((p) => p.isBot) ?? null;

  const sortedRounds = [...match.rounds].sort((a, b) => a.roundIndex - b.roundIndex);
  const activeRoundRecord =
    match.status === 'ACTIVE'
      ? sortedRounds.find((r) => r.roundIndex === match.currentRoundIndex) ?? null
      : null;

  return {
    matchId: match.id,
    gameId: match.gameId as GameId,
    category: match.category as MatchSummary['category'],
    mode: match.mode as MatchSummary['mode'],
    botDifficulty: match.botDifficulty,
    status: match.status,
    totalRounds: match.totalRounds,
    currentRoundIndex: match.currentRoundIndex,
    player: toPlayerSummary(human),
    opponent: bot ? toPlayerSummary(bot) : null,
    activeRound: activeRoundRecord ? buildRoundView(activeRoundRecord, match.totalRounds) : null,
    history: buildHistory(sortedRounds, human.id, bot?.id ?? null),
    winnerId: match.winnerId,
    xpEarned: match.xpEarned,
    startedAt: match.startedAt.toISOString(),
    endedAt: match.endedAt ? match.endedAt.toISOString() : null,
  };
}

export async function createMatch(input: StartMatchInput): Promise<MatchSummary> {
  const game = getGameById(input.gameId);
  if (!game) {
    throw new MatchServiceError(400, 'UNKNOWN_GAME', `Unknown game: ${input.gameId}`);
  }

  const seed = crypto.randomBytes(16).toString('hex');
  const durationMs = game.roundDurationMs;
  const totalRounds = input.totalRounds ?? game.defaultRounds;
  const now = new Date();
  const botDifficulty: BotDifficulty | null = input.mode === 'BOT' ? input.botDifficulty : null;

  const firstRound = generateGameRound({
    gameId: game.id,
    seed,
    roundIndex: 0,
    difficulty: input.startDifficulty,
  });

  const participantsData: Prisma.MatchParticipantCreateWithoutMatchInput[] = [
    {
      displayName: input.playerName?.trim() || 'Arena Pilot',
      avatarId: 'prism-cyan',
      isBot: false,
    },
  ];

  if (botDifficulty) {
    const bot = getBotProfile(botDifficulty);
    participantsData.push({
      displayName: bot.name,
      avatarId: bot.avatarId,
      isBot: true,
    });
  }

  const created = await prisma.match.create({
    data: {
      gameId: game.id,
      category: game.category,
      mode: input.mode,
      botDifficulty,
      status: 'ACTIVE',
      seed,
      totalRounds,
      currentRoundIndex: 0,
      startDifficulty: input.startDifficulty,
      startedAt: now,
      participants: { create: participantsData },
      rounds: {
        create: {
          roundIndex: 0,
          difficulty: firstRound.difficulty,
          durationMs,
          publicPayload: firstRound.publicPayload as unknown as Prisma.InputJsonValue,
          secretAnswer: firstRound.secret as unknown as Prisma.InputJsonValue,
          startedAt: now,
          expiresAt: new Date(now.getTime() + durationMs),
        },
      },
    },
    include: {
      participants: true,
      rounds: { include: { submissions: true } },
    },
  });

  return formatMatchSummary(created);
}

export async function getMatch(matchId: string): Promise<MatchSummary> {
  const match = await prisma.match.findUnique({
    where: { id: matchId },
    include: {
      participants: true,
      rounds: { include: { submissions: true } },
    },
  });

  if (!match) {
    throw new MatchServiceError(404, 'MATCH_NOT_FOUND', 'Match not found.');
  }

  return formatMatchSummary(match);
}

export async function submitMatchRound(
  matchId: string,
  input: SubmitRoundAnswerInput
): Promise<{
  outcome: RoundOutcome;
  match: MatchSummary;
}> {
  const match = await prisma.match.findUnique({
    where: { id: matchId },
    include: {
      participants: true,
      rounds: { include: { submissions: true } },
    },
  });

  if (!match) {
    throw new MatchServiceError(404, 'MATCH_NOT_FOUND', 'Match not found.');
  }
  if (match.status !== 'ACTIVE') {
    throw new MatchServiceError(409, 'MATCH_ALREADY_ENDED', 'This match has already ended.');
  }
  if (input.roundIndex !== match.currentRoundIndex) {
    throw new MatchServiceError(
      409,
      'ROUND_MISMATCH',
      `Expected round ${match.currentRoundIndex}, received ${input.roundIndex}.`
    );
  }

  const round = match.rounds.find((r) => r.roundIndex === input.roundIndex);
  if (!round) {
    throw new MatchServiceError(404, 'ROUND_NOT_FOUND', 'Round not found.');
  }

  const human = match.participants.find((p) => !p.isBot);
  if (!human) {
    throw new MatchServiceError(500, 'PARTICIPANT_MISSING', 'Human participant missing.');
  }
  const bot = match.participants.find((p) => p.isBot) ?? null;

  if (round.submissions.some((s) => s.participantId === human.id)) {
    throw new MatchServiceError(409, 'DUPLICATE_SUBMISSION', 'Round already submitted.');
  }

  const now = new Date();
  const startedAt = round.startedAt ?? now;
  const serverReactionMs = Math.max(0, Math.min(round.durationMs, now.getTime() - startedAt.getTime()));
  // Allow generous network/memorize cushion on timeout check
  const timedOut = now.getTime() > startedAt.getTime() + round.durationMs + 4500;

  const publicPayload = round.publicPayload as unknown as PublicRoundPayload;
  const secret = round.secretAnswer as unknown as PrivateRoundSecret;
  const isCorrect = !timedOut && validateGameAnswer(publicPayload, secret, input.answer);

  const scored = scoreRound({
    isCorrect,
    reactionMs: timedOut ? round.durationMs : serverReactionMs,
    durationMs: round.durationMs,
    currentStreak: human.streak,
    difficulty: round.difficulty,
  });

  const botOutcome =
    bot && match.botDifficulty
      ? simulateBotRound({
          seed: match.seed,
          roundIndex: round.roundIndex,
          difficulty: match.botDifficulty,
          roundDifficulty: round.difficulty,
          durationMs: round.durationMs,
          secret,
          currentStreak: bot.streak,
        })
      : null;

  const game = getGameById(match.gameId);
  const nextRoundIndex = match.currentRoundIndex + 1;
  const isFinalRound = nextRoundIndex >= match.totalRounds;

  const nextHumanScore = human.score + scored.pointsAwarded;
  const nextHumanCorrect = human.correctCount + (isCorrect ? 1 : 0);
  const nextHumanBestStreak = Math.max(human.bestStreak, scored.streakAfter);
  const nextBotScore = bot && botOutcome ? bot.score + botOutcome.pointsAwarded : 0;

  let winnerId: string | null = null;
  let xpEarned = 0;

  if (isFinalRound) {
    if (bot) {
      if (nextHumanScore > nextBotScore) winnerId = human.id;
      else if (nextBotScore > nextHumanScore) winnerId = bot.id;
      else winnerId = null;
    } else {
      winnerId = human.id;
    }

    xpEarned = calculateMatchXp({
      mode: match.mode,
      correctCount: nextHumanCorrect,
      totalRounds: match.totalRounds,
      won: winnerId === human.id,
    });
  }

  await prisma.$transaction(async (tx) => {
    await tx.matchSubmission.create({
      data: {
        roundId: round.id,
        participantId: human.id,
        answer: { value: input.answer } as Prisma.InputJsonValue,
        isCorrect,
        reactionMs: timedOut ? round.durationMs : serverReactionMs,
        pointsAwarded: scored.pointsAwarded,
        streakAfter: scored.streakAfter,
      },
    });

    await tx.matchParticipant.update({
      where: { id: human.id },
      data: {
        score: nextHumanScore,
        correctCount: nextHumanCorrect,
        streak: scored.streakAfter,
        bestStreak: nextHumanBestStreak,
        totalTimeMs: human.totalTimeMs + (timedOut ? round.durationMs : serverReactionMs),
        answeredCount: human.answeredCount + 1,
      },
    });

    if (bot && botOutcome) {
      await tx.matchSubmission.create({
        data: {
          roundId: round.id,
          participantId: bot.id,
          answer: { value: botOutcome.displayAnswer },
          isCorrect: botOutcome.isCorrect,
          reactionMs: botOutcome.reactionMs,
          pointsAwarded: botOutcome.pointsAwarded,
          streakAfter: botOutcome.streakAfter,
        },
      });

      await tx.matchParticipant.update({
        where: { id: bot.id },
        data: {
          score: nextBotScore,
          correctCount: bot.correctCount + (botOutcome.isCorrect ? 1 : 0),
          streak: botOutcome.streakAfter,
          bestStreak: Math.max(bot.bestStreak, botOutcome.streakAfter),
          totalTimeMs: bot.totalTimeMs + botOutcome.reactionMs,
          answeredCount: bot.answeredCount + 1,
        },
      });
    }

    if (isFinalRound) {
      await tx.match.update({
        where: { id: match.id },
        data: {
          status: 'COMPLETED',
          currentRoundIndex: nextRoundIndex,
          winnerId,
          xpEarned,
          endedAt: now,
        },
      });
    } else {
      const nextDiff = adaptDifficulty(round.difficulty, scored.streakAfter, isCorrect);
      const nextGen = generateGameRound({
        gameId: match.gameId as GameId,
        seed: match.seed,
        roundIndex: nextRoundIndex,
        difficulty: nextDiff,
      });
      const durationMs = game?.roundDurationMs ?? round.durationMs;

      await tx.matchRound.create({
        data: {
          matchId: match.id,
          roundIndex: nextRoundIndex,
          difficulty: nextGen.difficulty,
          durationMs,
          publicPayload: nextGen.publicPayload as unknown as Prisma.InputJsonValue,
          secretAnswer: nextGen.secret as unknown as Prisma.InputJsonValue,
          startedAt: now,
          expiresAt: new Date(now.getTime() + durationMs),
        },
      });

      await tx.match.update({
        where: { id: match.id },
        data: { currentRoundIndex: nextRoundIndex },
      });
    }
  });

  const updated = await getMatch(match.id);
  const outcome = updated.history[updated.history.length - 1];
  return { outcome, match: updated };
}

export async function getMatchReview(matchId: string): Promise<MatchSummary> {
  const match = await getMatch(matchId);
  if (match.status === 'ACTIVE') {
    throw new MatchServiceError(
      403,
      'REVIEW_LOCKED',
      'Match review is available only after the match finishes.'
    );
  }
  return match;
}

export async function listRecentMatches(limit = 12): Promise<
  Array<{
    matchId: string;
    gameId: string;
    category: string;
    mode: string;
    botDifficulty: BotDifficulty | null;
    status: string;
    score: number;
    opponentScore: number | null;
    correctCount: number;
    totalRounds: number;
    won: boolean;
    xpEarned: number;
    startedAt: string;
  }>
> {
  const rows = await prisma.match.findMany({
    orderBy: { startedAt: 'desc' },
    take: Math.max(1, Math.min(30, limit)),
    include: { participants: true },
  });

  return rows.map((m) => {
    const human = m.participants.find((p) => !p.isBot) ?? m.participants[0];
    const bot = m.participants.find((p) => p.isBot) ?? null;
    return {
      matchId: m.id,
      gameId: m.gameId,
      category: m.category,
      mode: m.mode,
      botDifficulty: m.botDifficulty,
      status: m.status,
      score: human?.score ?? 0,
      opponentScore: bot ? bot.score : null,
      correctCount: human?.correctCount ?? 0,
      totalRounds: m.totalRounds,
      won: m.winnerId !== null && human?.id === m.winnerId,
      xpEarned: m.xpEarned,
      startedAt: m.startedAt.toISOString(),
    };
  });
}

// Backwards-compatible aliases
export const createPulseMatch = (input: Omit<StartMatchInput, 'gameId'>) =>
  createMatch({ ...input, gameId: 'pulse-arithmetic' });
export const getPulseMatch = getMatch;
export const submitPulseRound = submitMatchRound;
export const getPulseMatchReview = getMatchReview;
