import { describe, expect, it } from 'vitest';
import {
  assertNoAnswerLeak,
  calculateElo,
  calculateLevelFromXp,
  calculateMatchXp,
  getRankTier,
  scoreRound,
  updateStreak,
} from './index.js';

describe('Elo rating & tiers', () => {
  it('uses provisional K=40 for new players and awards symmetric gain', () => {
    const win = calculateElo({
      playerRating: 1200,
      opponentRating: 1200,
      score: 1,
      playerGamesPlayed: 0,
    });
    expect(win.kFactor).toBe(40);
    expect(win.delta).toBe(20);
    expect(win.newRating).toBe(1220);

    const loss = calculateElo({
      playerRating: 1200,
      opponentRating: 1200,
      score: 0,
      playerGamesPlayed: 0,
    });
    expect(loss.delta).toBe(-20);
    expect(loss.newRating).toBe(1180);
  });

  it('never drops below 100 and maps tiers correctly', () => {
    const floor = calculateElo({
      playerRating: 105,
      opponentRating: 900,
      score: 0,
      playerGamesPlayed: 20,
    });
    expect(floor.newRating).toBeGreaterThanOrEqual(100);
    expect(getRankTier(950).id).toBe('BRONZE');
    expect(getRankTier(1200).id).toBe('GOLD');
    expect(getRankTier(2050).id).toBe('GRANDMASTER');
  });
});

describe('Scoring', () => {
  it('awards speed and streak bonuses for correct answers', () => {
    const res = scoreRound({
      isCorrect: true,
      reactionMs: 2000,
      durationMs: 12000,
      currentStreak: 2,
      difficulty: 2,
    });
    expect(res.basePoints).toBe(112);
    expect(res.speedBonus).toBe(50);
    expect(res.streakBonus).toBe(20);
    expect(res.streakAfter).toBe(3);
    expect(res.pointsAwarded).toBe(182);
  });

  it('clamps negative reaction time and resets streak on miss', () => {
    const fast = scoreRound({
      isCorrect: true,
      reactionMs: -5000,
      durationMs: 10000,
      currentStreak: 0,
      difficulty: 1,
    });
    expect(fast.speedBonus).toBe(60);

    const miss = scoreRound({
      isCorrect: false,
      reactionMs: 1000,
      durationMs: 10000,
      currentStreak: 5,
      difficulty: 3,
    });
    expect(miss.pointsAwarded).toBe(0);
    expect(miss.streakAfter).toBe(0);
  });
});

describe('XP & Streak Freeze', () => {
  it('calculates levels monotonically and XP for matches', () => {
    expect(calculateLevelFromXp(0).level).toBe(1);
    expect(calculateLevelFromXp(500).level).toBeGreaterThan(1);
    expect(
      calculateMatchXp({ mode: 'BOT', correctCount: 6, totalRounds: 8, won: true })
    ).toBeGreaterThan(
      calculateMatchXp({ mode: 'PRACTICE', correctCount: 6, totalRounds: 8, won: false })
    );
  });

  it('consumes a streak freeze when missing exactly one day', () => {
    const saved = updateStreak({
      currentStreak: 5,
      longestStreak: 5,
      lastPlayedDate: '2026-12-25',
      todayDate: '2026-12-27',
      streakFreezes: 1,
    });
    expect(saved.freezeConsumed).toBe(true);
    expect(saved.currentStreak).toBe(6);
    expect(saved.streakFreezes).toBe(0);

    const reset = updateStreak({
      currentStreak: 5,
      longestStreak: 7,
      lastPlayedDate: '2026-12-24',
      todayDate: '2026-12-27',
      streakFreezes: 1,
    });
    expect(reset.freezeConsumed).toBe(false);
    expect(reset.currentStreak).toBe(1);
    expect(reset.longestStreak).toBe(7);
  });
});

describe('assertNoAnswerLeak', () => {
  it('passes clean public payloads and throws on leaked answers', () => {
    expect(() =>
      assertNoAnswerLeak({
        kind: 'pulse-arithmetic',
        prompt: '14 + 27',
        subType: 'STANDARD',
        difficulty: 2,
      })
    ).not.toThrow();

    expect(() =>
      assertNoAnswerLeak({
        kind: 'pulse-arithmetic',
        prompt: '14 + 27',
        nested: { correctAnswer: 41 },
      })
    ).toThrow(/SECURITY_VIOLATION/);
  });
});
