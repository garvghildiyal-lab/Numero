import { assertNoAnswerLeak } from '@numera/shared';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from './app.js';
import { prisma } from './config/prisma.js';
import {
  generatePulseArithmeticRound,
  validatePulseArithmeticAnswer,
} from './games/pulseArithmetic.js';

const app = createApp();

describe('Pulse Arithmetic generator (server-only)', () => {
  it('is deterministic for identical seed and round index', () => {
    const a = generatePulseArithmeticRound({ seed: 'abc-123', roundIndex: 2, difficulty: 3 });
    const b = generatePulseArithmeticRound({ seed: 'abc-123', roundIndex: 2, difficulty: 3 });
    expect(a).toEqual(b);
  });

  it('never leaks answers inside publicPayload across difficulties 1..5', () => {
    for (let d = 1; d <= 5; d++) {
      for (let i = 0; i < 20; i++) {
        const round = generatePulseArithmeticRound({
          seed: `seed-${d}`,
          roundIndex: i,
          difficulty: d,
        });
        expect(() => assertNoAnswerLeak(round.publicPayload)).not.toThrow();
        expect(Number.isInteger(round.secret.answer)).toBe(true);
        expect(validatePulseArithmeticAnswer(round.secret, round.secret.answer)).toBe(true);
        expect(validatePulseArithmeticAnswer(round.secret, round.secret.answer + 1)).toBe(false);
        expect(validatePulseArithmeticAnswer(round.secret, null)).toBe(false);
      }
    }
  });
});

describe('Pulse Arithmetic REST API (PostgreSQL + Redis)', () => {
  it('returns healthy Postgres & Redis status', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.postgres).toBe(true);
    expect(res.body.redis).toBe(true);
  });

  it('lists all 8 launch games', async () => {
    const res = await request(app).get('/api/v1/games');
    expect(res.status).toBe(200);
    expect(res.body.games).toHaveLength(8);
    expect(res.body.games.some((g: { id: string }) => g.id === 'pulse-arithmetic')).toBe(true);
  });

  it('runs a complete BOT match without leaking active round answers', async () => {
    const startRes = await request(app)
      .post('/api/v1/matches/pulse')
      .send({
        mode: 'BOT',
        botDifficulty: 'ROOKIE',
        totalRounds: 5,
        startDifficulty: 2,
        playerName: 'Tester',
      });

    expect(startRes.status).toBe(201);
    const matchId = startRes.body.match.matchId as string;
    expect(startRes.body.match.opponent?.isBot).toBe(true);
    expect(() => assertNoAnswerLeak(startRes.body.match.activeRound)).not.toThrow();

    // Review must be locked while match is active
    const lockedReview = await request(app).get(`/api/v1/matches/${matchId}/review`);
    expect(lockedReview.status).toBe(403);

    // Play all 5 rounds using DB secret strictly inside the server test harness
    for (let i = 0; i < 5; i++) {
      const dbRound = await prisma.matchRound.findUniqueOrThrow({
        where: { matchId_roundIndex: { matchId, roundIndex: i } },
      });
      const secret = dbRound.secretAnswer as { answer: number };
      const submitRes = await request(app)
        .post(`/api/v1/matches/${matchId}/submit`)
        .send({ roundIndex: i, answer: secret.answer });

      expect(submitRes.status).toBe(200);
      expect(submitRes.body.outcome.isCorrect).toBe(true);
      expect(submitRes.body.outcome.pointsAwarded).toBeGreaterThan(0);
      expect(submitRes.body.outcome.botResult).toBeDefined();

      if (i === 0) {
        // Duplicate submit must be rejected with 409
        const dup = await request(app)
          .post(`/api/v1/matches/${matchId}/submit`)
          .send({ roundIndex: 0, answer: secret.answer });
        expect(dup.status).toBe(409);
      }

      if (i < 4) {
        expect(() => assertNoAnswerLeak(submitRes.body.match.activeRound)).not.toThrow();
      } else {
        expect(submitRes.body.match.status).toBe('COMPLETED');
        expect(submitRes.body.match.xpEarned).toBeGreaterThan(0);
      }
    }

    // Review is now unlocked with explanations
    const reviewRes = await request(app).get(`/api/v1/matches/${matchId}/review`);
    expect(reviewRes.status).toBe(200);
    expect(reviewRes.body.match.history).toHaveLength(5);
    expect(reviewRes.body.match.history[0].explanation).toBeTruthy();

    // Clean up test match
    await prisma.match.delete({ where: { id: matchId } });
  });
});
