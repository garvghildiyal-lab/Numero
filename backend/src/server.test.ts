import { GAME_CATALOG, assertNoAnswerLeak } from '@numera/shared';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from './app.js';
import { prisma } from './config/prisma.js';
import { generateGameRound, validateGameAnswer } from './games/engine.js';
import {
  generatePulseArithmeticRound,
  validatePulseArithmeticAnswer,
} from './games/pulseArithmetic.js';

const app = createApp();

describe('All 8 game generators (server-only, zero answer leaks)', () => {
  it('generates valid, deterministic, leak-free rounds for every game across difficulties 1..5', () => {
    for (const game of GAME_CATALOG) {
      for (let d = 1; d <= 5; d++) {
        const a = generateGameRound({
          gameId: game.id,
          seed: `verify-${game.id}-${d}`,
          roundIndex: 0,
          difficulty: d,
        });
        const b = generateGameRound({
          gameId: game.id,
          seed: `verify-${game.id}-${d}`,
          roundIndex: 0,
          difficulty: d,
        });
        expect(a).toEqual(b);
        expect(() => assertNoAnswerLeak(a.publicPayload)).not.toThrow();

        // Verify valid server-side answer passes validation (except grid-slide moves checked separately)
        if (game.id !== 'grid-slide') {
          expect(validateGameAnswer(a.publicPayload, a.secret, a.secret.answer as never)).toBe(true);
        }
        // Null/empty must always fail
        expect(validateGameAnswer(a.publicPayload, a.secret, null)).toBe(false);
      }
    }
  });

  it('validates Pulse Arithmetic deterministically', () => {
    const r = generatePulseArithmeticRound({ seed: 'abc', roundIndex: 1, difficulty: 3 });
    expect(validatePulseArithmeticAnswer(r.secret, r.secret.answer)).toBe(true);
    expect(validatePulseArithmeticAnswer(r.secret, r.secret.answer + 1)).toBe(false);
  });

  it('rejects illegal Grid Slide moves', () => {
    const r = generateGameRound({
      gameId: 'grid-slide',
      seed: 'slide-check',
      roundIndex: 0,
      difficulty: 2,
    });
    expect(validateGameAnswer(r.publicPayload, r.secret, [])).toBe(false);
    expect(validateGameAnswer(r.publicPayload, r.secret, [0, 1, 2])).toBe(false);
  });
});

describe('Numera REST API (PostgreSQL + Redis)', () => {
  it('returns healthy Postgres & Redis status', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.postgres).toBe(true);
    expect(res.body.redis).toBe(true);
  });

  it('lists all 8 playable launch games across 4 sections', async () => {
    const res = await request(app).get('/api/v1/games');
    expect(res.status).toBe(200);
    expect(res.body.games).toHaveLength(8);
    expect(
      new Set(res.body.games.map((g: { category: string }) => g.category))
    ).toEqual(new Set(['MATH', 'PUZZLE', 'MEMORY', 'LOGIC']));
  });

  it('creates and validates matches across Logic (Rule Breaker) and Math (Pulse Arithmetic)', async () => {
    // 1. Rule Breaker match via generic POST /api/v1/matches
    const logicStart = await request(app)
      .post('/api/v1/matches')
      .send({ gameId: 'rule-breaker', mode: 'PRACTICE', totalRounds: 2, startDifficulty: 2 });
    expect(logicStart.status).toBe(201);
    const logicId = logicStart.body.match.matchId as string;
    expect(logicStart.body.match.category).toBe('LOGIC');
    expect(() => assertNoAnswerLeak(logicStart.body.match.activeRound)).not.toThrow();

    const dbRound0 = await prisma.matchRound.findUniqueOrThrow({
      where: { matchId_roundIndex: { matchId: logicId, roundIndex: 0 } },
    });
    const secret0 = dbRound0.secretAnswer as { answer: string };
    const submit0 = await request(app)
      .post(`/api/v1/matches/${logicId}/submit`)
      .send({ roundIndex: 0, answer: secret0.answer });
    expect(submit0.status).toBe(200);
    expect(submit0.body.outcome.isCorrect).toBe(true);
    await prisma.match.delete({ where: { id: logicId } });

    // 2. Pulse Arithmetic BOT duel with duplicate submit & review locking
    const startRes = await request(app)
      .post('/api/v1/matches/pulse')
      .send({
        mode: 'BOT',
        botDifficulty: 'ROOKIE',
        totalRounds: 3,
        startDifficulty: 2,
        playerName: 'Tester',
      });
    expect(startRes.status).toBe(201);
    const matchId = startRes.body.match.matchId as string;
    expect((await request(app).get(`/api/v1/matches/${matchId}/review`)).status).toBe(403);

    for (let i = 0; i < 3; i++) {
      const dbRound = await prisma.matchRound.findUniqueOrThrow({
        where: { matchId_roundIndex: { matchId, roundIndex: i } },
      });
      const secret = dbRound.secretAnswer as { answer: number };
      const submitRes = await request(app)
        .post(`/api/v1/matches/${matchId}/submit`)
        .send({ roundIndex: i, answer: secret.answer });
      expect(submitRes.status).toBe(200);
      expect(submitRes.body.outcome.isCorrect).toBe(true);
      if (i === 0) {
        const dup = await request(app)
          .post(`/api/v1/matches/${matchId}/submit`)
          .send({ roundIndex: 0, answer: secret.answer });
        expect(dup.status).toBe(409);
      }
    }

    const reviewRes = await request(app).get(`/api/v1/matches/${matchId}/review`);
    expect(reviewRes.status).toBe(200);
    expect(reviewRes.body.match.history).toHaveLength(3);
    await prisma.match.delete({ where: { id: matchId } });
  });
});
