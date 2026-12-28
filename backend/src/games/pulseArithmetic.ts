import crypto from 'node:crypto';
import type {
  ArithmeticSubType,
  PulseArithmeticPublicPayload,
  PulseArithmeticSecret,
} from '@numera/shared';

export interface GeneratedRound {
  difficulty: number;
  publicPayload: PulseArithmeticPublicPayload;
  secret: PulseArithmeticSecret;
}

/**
 * Deterministic seeded PRNG (Mulberry32) derived from SHA-256 hash of seed + index.
 * Runs exclusively on the server.
 */
function createRng(seed: string, roundIndex: number): () => number {
  const hash = crypto.createHash('sha256').update(`${seed}:${roundIndex}`).digest();
  let state = hash.readUInt32LE(0);
  return () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randInt(rng: () => number, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

function clampDifficulty(level: number): number {
  return Math.max(1, Math.min(5, Math.round(level)));
}

export function generatePulseArithmeticRound(params: {
  seed: string;
  roundIndex: number;
  difficulty: number;
}): GeneratedRound {
  const difficulty = clampDifficulty(params.difficulty);
  const rng = createRng(params.seed, params.roundIndex);
  const roll = rng();

  let subType: ArithmeticSubType = 'STANDARD';
  if (difficulty >= 4 && roll > 0.78) {
    subType = 'PERCENT';
  } else if (difficulty >= 3 && roll > 0.6) {
    subType = 'SQUARE';
  } else if (difficulty >= 2 && roll > 0.42) {
    subType = 'MISSING_OPERAND';
  }

  let prompt = '';
  let answer = 0;
  let explanation = '';
  let hintLabel = 'Evaluate';

  if (subType === 'SQUARE') {
    const baseMin = difficulty >= 5 ? 11 : 6;
    const baseMax = difficulty >= 5 ? 25 : difficulty >= 4 ? 19 : 14;
    const n = randInt(rng, baseMin, baseMax);
    const offset = difficulty >= 4 ? randInt(rng, 2, 18) : 0;
    const usePlus = rng() > 0.4;

    if (offset > 0) {
      if (usePlus) {
        prompt = `${n}² + ${offset}`;
        answer = n * n + offset;
        explanation = `${n}² = ${n * n}, and ${n * n} + ${offset} = ${answer}.`;
      } else {
        prompt = `${n}² − ${offset}`;
        answer = n * n - offset;
        explanation = `${n}² = ${n * n}, and ${n * n} − ${offset} = ${answer}.`;
      }
    } else {
      prompt = `${n}²`;
      answer = n * n;
      explanation = `${n} × ${n} = ${answer}.`;
    }
    hintLabel = 'Power pulse';
  } else if (subType === 'PERCENT') {
    const pctOptions = difficulty >= 5 ? [15, 20, 25, 30, 35, 40, 60, 75] : [10, 20, 25, 50];
    const pct = pctOptions[randInt(rng, 0, pctOptions.length - 1)];
    const step = pct === 25 || pct === 75 ? 4 : pct === 15 || pct === 35 ? 20 : pct === 50 ? 2 : 10;
    const mult = randInt(rng, 2, difficulty >= 5 ? 14 : 10);
    const base = step * mult;
    prompt = `${pct}% of ${base}`;
    answer = Math.round((pct * base) / 100);
    explanation = `${pct} × ${base} ÷ 100 = ${answer}.`;
    hintLabel = 'Percent check';
  } else if (subType === 'MISSING_OPERAND') {
    const opRoll = rng();
    if (opRoll < 0.4) {
      const a = randInt(rng, 8, 18 + difficulty * 14);
      const x = randInt(rng, 6, 15 + difficulty * 12);
      const result = a + x;
      prompt = `${a} + ? = ${result}`;
      answer = x;
      explanation = `${result} − ${a} = ${x}.`;
    } else if (opRoll < 0.72) {
      const b = randInt(rng, 5, 14 + difficulty * 10);
      const x = randInt(rng, 8, 22 + difficulty * 14);
      const result = x - b;
      prompt = `? − ${b} = ${result}`;
      answer = x;
      explanation = `${result} + ${b} = ${x}.`;
    } else {
      const a = randInt(rng, 3, 6 + difficulty * 2);
      const x = randInt(rng, 3, 8 + difficulty * 2);
      const result = a * x;
      prompt = `${a} × ? = ${result}`;
      answer = x;
      explanation = `${result} ÷ ${a} = ${x}.`;
    }
    hintLabel = 'Find missing value';
  } else {
    const opRoll = rng();
    if (opRoll < 0.34) {
      const maxA = 12 + difficulty * 24;
      const a = randInt(rng, 5 + difficulty * 3, maxA);
      const b = randInt(rng, 4 + difficulty * 2, Math.max(12, Math.round(maxA * 0.8)));
      prompt = `${a} + ${b}`;
      answer = a + b;
      explanation = `${a} + ${b} = ${answer}.`;
      hintLabel = 'Sum fast';
    } else if (opRoll < 0.64) {
      const b = randInt(rng, 4 + difficulty * 2, 10 + difficulty * 15);
      const diff = randInt(rng, 3, 18 + difficulty * 16);
      const a = b + diff;
      prompt = `${a} − ${b}`;
      answer = diff;
      explanation = `${a} − ${b} = ${answer}.`;
      hintLabel = 'Difference';
    } else if (opRoll < 0.85) {
      const a = randInt(rng, 3 + Math.floor(difficulty / 2), 6 + difficulty * 3);
      const b = randInt(rng, 3, 7 + difficulty * 2);
      prompt = `${a} × ${b}`;
      answer = a * b;
      explanation = `${a} × ${b} = ${answer}.`;
      hintLabel = 'Product';
    } else {
      const b = randInt(rng, 2, 5 + difficulty * 2);
      const q = randInt(rng, 3, 8 + difficulty * 3);
      const a = b * q;
      prompt = `${a} ÷ ${b}`;
      answer = q;
      explanation = `${b} × ${q} = ${a}, so ${a} ÷ ${b} = ${q}.`;
      hintLabel = 'Clean quotient';
    }
  }

  return {
    difficulty,
    publicPayload: {
      kind: 'pulse-arithmetic',
      prompt,
      subType,
      difficulty,
      allowNegative: answer < 0,
      maxDigits: Math.max(4, String(Math.abs(answer)).length + 2),
      hintLabel,
    },
    secret: {
      kind: 'pulse-arithmetic',
      answer,
      explanation,
    },
  };
}

export function validatePulseArithmeticAnswer(
  secret: PulseArithmeticSecret,
  submitted: number | null
): boolean {
  if (submitted === null || !Number.isFinite(submitted)) return false;
  return Math.round(submitted) === secret.answer;
}

export function adaptDifficulty(current: number, streak: number, isCorrect: boolean): number {
  if (isCorrect && streak >= 2) {
    return clampDifficulty(current + 1);
  }
  if (!isCorrect) {
    return clampDifficulty(current - 1);
  }
  return clampDifficulty(current);
}
