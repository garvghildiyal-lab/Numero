import crypto from 'node:crypto';
import type {
  GameId,
  PathLinkPair,
  PrivateRoundSecret,
  PublicRoundPayload,
  SubmittedAnswerValue,
} from '@numera/shared';
import {
  generatePulseArithmeticRound,
  validatePulseArithmeticAnswer,
} from './pulseArithmetic.js';

export interface GeneratedGameRound {
  difficulty: number;
  publicPayload: PublicRoundPayload;
  secret: PrivateRoundSecret;
}

function createRng(seed: string, roundIndex: number, salt = ''): () => number {
  const hash = crypto.createHash('sha256').update(`${seed}:${salt}:${roundIndex}`).digest();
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

function shuffle<T>(rng: () => number, items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function clampDiff(d: number): number {
  return Math.max(1, Math.min(5, Math.round(d)));
}

export function getPublicPromptLabel(payload: PublicRoundPayload): string {
  switch (payload.kind) {
    case 'pulse-arithmetic':
      return payload.prompt;
    case 'target-sum':
      return `Make ${payload.target} from [${payload.tiles.join(', ')}]`;
    case 'grid-slide':
      return `Slide 3×3 board to 1–8`;
    case 'path-link':
      return `Connect ${payload.pairs.length} pairs on 4×4`;
    case 'echo-matrix':
      return `Recall ${payload.requiredCount}-tile pattern (${payload.size}×${payload.size})`;
    case 'cipher-flash':
      return payload.question;
    case 'rule-breaker':
      return `${payload.items.join(' · ')}`;
    case 'balance-scale':
      return `${payload.clues.join(' | ')} → ${payload.question}`;
  }
}

function generateTargetSum(seed: string, roundIndex: number, difficulty: number): GeneratedGameRound {
  const d = clampDiff(difficulty);
  const rng = createRng(seed, roundIndex, 'target-sum');
  const tileCount = 8;
  const pickCount = Math.min(4, 2 + (d >= 3 ? 1 : 0) + (d >= 5 ? 1 : 0));

  const tiles: number[] = [];
  for (let i = 0; i < tileCount; i++) {
    const allowNeg = d >= 3 && i >= tileCount - 2;
    const val = allowNeg ? -randInt(rng, 2, 7) : randInt(rng, 2, 9 + d * 4);
    tiles.push(val);
  }

  const chosenIdx = shuffle(
    rng,
    Array.from({ length: tileCount }, (_, i) => i)
  ).slice(0, pickCount);
  const target = chosenIdx.reduce((sum, idx) => sum + tiles[idx], 0);
  const chosenVals = chosenIdx.map((i) => tiles[i]).join(' + ');

  return {
    difficulty: d,
    publicPayload: {
      kind: 'target-sum',
      target,
      tiles,
      difficulty: d,
      hintLabel: 'Exact subset sum',
    },
    secret: {
      kind: 'target-sum',
      answer: chosenIdx,
      target,
      displayAnswer: chosenVals,
      explanation: `One valid combination is ${chosenVals} = ${target}.`,
    },
  };
}

function getAdjacent3(idx: number): number[] {
  const r = Math.floor(idx / 3);
  const c = idx % 3;
  const out: number[] = [];
  if (r > 0) out.push((r - 1) * 3 + c);
  if (r < 2) out.push((r + 1) * 3 + c);
  if (c > 0) out.push(r * 3 + (c - 1));
  if (c < 2) out.push(r * 3 + (c + 1));
  return out;
}

function isBoardSolved(board: number[]): boolean {
  const solved = [1, 2, 3, 4, 5, 6, 7, 8, 0];
  return board.length === 9 && board.every((v, i) => v === solved[i]);
}

function generateGridSlide(seed: string, roundIndex: number, difficulty: number): GeneratedGameRound {
  const d = clampDiff(difficulty);
  const rng = createRng(seed, roundIndex, 'grid-slide');
  const board = [1, 2, 3, 4, 5, 6, 7, 8, 0];
  let emptyIdx = 8;
  let prevEmpty = -1;
  // Compact, fun, guaranteed-solvable scramble (4–11 legal moves)
  const steps = Math.min(11, 3 + d * 2);

  for (let s = 0; s < steps; s++) {
    const neighbors = getAdjacent3(emptyIdx).filter((n) => n !== prevEmpty);
    const next = neighbors[Math.floor(rng() * neighbors.length)];
    [board[emptyIdx], board[next]] = [board[next], board[emptyIdx]];
    prevEmpty = emptyIdx;
    emptyIdx = next;
  }

  if (isBoardSolved(board)) {
    [board[7], board[8]] = [board[8], board[7]];
  }

  return {
    difficulty: d,
    publicPayload: {
      kind: 'grid-slide',
      size: 3,
      board,
      difficulty: d,
      hintLabel: 'Slide to 1–8',
    },
    secret: {
      kind: 'grid-slide',
      answer: '1-2-3-4-5-6-7-8-0',
      initialBoard: [...board],
      displayAnswer: '1 2 3 / 4 5 6 / 7 8 ·',
      explanation: 'Tiles must be reordered row-by-row into 1–8 with the empty slot bottom-right.',
    },
  };
}

interface PathTemplate {
  pairs: Array<{ id: number; color: string; label: string; path: number[] }>;
}

const PATH_TEMPLATES: PathTemplate[] = [
  {
    pairs: [
      { id: 1, color: '#22D3EE', label: 'A', path: [0, 1, 2, 6, 10] },
      { id: 2, color: '#FBBF24', label: 'B', path: [4, 5, 9, 13, 14] },
      { id: 3, color: '#34D399', label: 'C', path: [3, 7, 11, 15] },
    ],
  },
  {
    pairs: [
      { id: 1, color: '#22D3EE', label: 'A', path: [0, 4, 8, 9, 10] },
      { id: 2, color: '#A78BFA', label: 'B', path: [1, 2, 3, 7] },
      { id: 3, color: '#FBBF24', label: 'C', path: [12, 13, 14, 15, 11] },
    ],
  },
  {
    pairs: [
      { id: 1, color: '#34D399', label: 'A', path: [0, 1, 5, 9, 13] },
      { id: 2, color: '#22D3EE', label: 'B', path: [2, 6, 10, 14, 15] },
      { id: 3, color: '#FB7185', label: 'C', path: [3, 7, 11] },
    ],
  },
  {
    pairs: [
      { id: 1, color: '#FBBF24', label: 'A', path: [0, 4, 5, 6, 2] },
      { id: 2, color: '#22D3EE', label: 'B', path: [8, 12, 13, 9, 10] },
      { id: 3, color: '#A78BFA', label: 'C', path: [3, 7, 11, 15, 14] },
    ],
  },
];

function transformIndex4(idx: number, mode: number): number {
  let r = Math.floor(idx / 4);
  let c = idx % 4;
  if (mode === 1) {
    // Rotate 90° CW
    [r, c] = [c, 3 - r];
  } else if (mode === 2) {
    // Rotate 180°
    [r, c] = [3 - r, 3 - c];
  } else if (mode === 3) {
    // Mirror horizontally
    c = 3 - c;
  }
  return r * 4 + c;
}

function generatePathLink(seed: string, roundIndex: number, difficulty: number): GeneratedGameRound {
  const d = clampDiff(difficulty);
  const rng = createRng(seed, roundIndex, 'path-link');
  const tpl = PATH_TEMPLATES[Math.floor(rng() * PATH_TEMPLATES.length)];
  const xform = Math.floor(rng() * 4);
  const activePairs = d <= 1 ? tpl.pairs.slice(0, 2) : tpl.pairs;

  const pairs: PathLinkPair[] = [];
  const sampleSolution: Record<string, number[]> = {};

  for (const p of activePairs) {
    const mapped = p.path.map((cell) => transformIndex4(cell, xform));
    pairs.push({
      id: p.id,
      color: p.color,
      label: p.label,
      endpoints: [mapped[0], mapped[mapped.length - 1]],
    });
    sampleSolution[String(p.id)] = mapped;
  }

  return {
    difficulty: d,
    publicPayload: {
      kind: 'path-link',
      size: 4,
      pairs,
      difficulty: d,
      hintLabel: 'No crossing paths',
    },
    secret: {
      kind: 'path-link',
      answer: sampleSolution,
      displayAnswer: `${pairs.length} non-crossing routes`,
      explanation: `Connect every matching pair (${pairs.map((p) => p.label).join(', ')}) along orthogonal cells without overlap.`,
    },
  };
}

function generateEchoMatrix(seed: string, roundIndex: number, difficulty: number): GeneratedGameRound {
  const d = clampDiff(difficulty);
  const rng = createRng(seed, roundIndex, 'echo-matrix');
  const size: 3 | 4 = d >= 3 ? 4 : 3;
  const total = size * size;
  const count = Math.min(total - 2, 3 + Math.min(4, Math.floor((d + 1) / 1.2)));
  const flashCells = shuffle(
    rng,
    Array.from({ length: total }, (_, i) => i)
  ).slice(0, count);
  const memorizeMs = Math.max(1600, 2700 - (d - 1) * 180);

  return {
    difficulty: d,
    publicPayload: {
      kind: 'echo-matrix',
      size,
      flashCells,
      memorizeMs,
      requiredCount: count,
      difficulty: d,
      hintLabel: 'Watch then replay',
    },
    secret: {
      kind: 'echo-matrix',
      answer: [...flashCells].sort((a, b) => a - b),
      displayAnswer: flashCells.map((i) => `#${i + 1}`).join(', '),
      explanation: `Lit cells were positions ${[...flashCells].sort((a, b) => a - b).map((i) => i + 1).join(', ')} (1-indexed).`,
    },
  };
}

function generateCipherFlash(seed: string, roundIndex: number, difficulty: number): GeneratedGameRound {
  const d = clampDiff(difficulty);
  const rng = createRng(seed, roundIndex, 'cipher-flash');
  const len = Math.min(6, 4 + (d >= 3 ? 1 : 0) + (d >= 5 ? 1 : 0));
  const digits: number[] = [];
  for (let i = 0; i < len; i++) {
    digits.push(i === 0 ? randInt(rng, 1, 9) : randInt(rng, 0, 9));
  }
  const flashCode = digits.join('');
  const memorizeMs = Math.max(1800, 2900 - (d - 1) * 180);

  const qType = rng();
  let question = '';
  let answer = 0;
  let explanation = '';

  if (qType < 0.36) {
    const pos = randInt(rng, 1, len);
    const ord = pos === 1 ? '1st' : pos === 2 ? '2nd' : pos === 3 ? '3rd' : `${pos}th`;
    question = `What was the ${ord} digit?`;
    answer = digits[pos - 1];
    explanation = `Code was ${flashCode}; the ${ord} digit is ${answer}.`;
  } else if (qType < 0.68) {
    question = 'Sum of the first & last digits?';
    answer = digits[0] + digits[len - 1];
    explanation = `Code was ${flashCode}; ${digits[0]} + ${digits[len - 1]} = ${answer}.`;
  } else {
    question = 'Enter the last 2 digits in reverse';
    const revStr = `${digits[len - 1]}${digits[len - 2]}`;
    answer = Number(revStr);
    explanation = `Code was ${flashCode}; reversing the last two (${digits[len - 2]}${digits[len - 1]}) gives ${revStr}.`;
  }

  return {
    difficulty: d,
    publicPayload: {
      kind: 'cipher-flash',
      flashCode,
      memorizeMs,
      question,
      allowNegative: false,
      maxDigits: 4,
      difficulty: d,
      hintLabel: 'Memory flash',
    },
    secret: {
      kind: 'cipher-flash',
      answer,
      displayAnswer: String(answer),
      explanation,
    },
  };
}

function generateRuleBreaker(seed: string, roundIndex: number, difficulty: number): GeneratedGameRound {
  const d = clampDiff(difficulty);
  const rng = createRng(seed, roundIndex, 'rule-breaker');
  const useOddOneOut = rng() < 0.38;

  if (useOddOneOut) {
    const mult = [3, 4, 5, 6, 7][randInt(rng, 0, Math.min(4, d))];
    const baseSet = shuffle(rng, [2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 3).map((k) => k * mult);
    let odd = baseSet[0] + randInt(rng, 1, mult - 1);
    if (odd % mult === 0) odd += 1;
    const all = shuffle(rng, [...baseSet, odd]);
    const oddIdx = all.indexOf(odd);
    const options = all.map((n, idx) => ({ id: String(idx), label: String(n) }));

    return {
      difficulty: d,
      publicPayload: {
        kind: 'rule-breaker',
        promptType: 'ODD_ONE_OUT',
        items: all.map(String),
        question: 'Which number breaks the rule?',
        options,
        difficulty: d,
        hintLabel: 'Odd one out',
      },
      secret: {
        kind: 'rule-breaker',
        answer: String(oddIdx),
        displayAnswer: String(odd),
        explanation: `${baseSet.join(', ')} are multiples of ${mult}; ${odd} is not.`,
      },
    };
  }

  // Sequence rule
  const ruleKind = randInt(rng, 0, d >= 3 ? 2 : 1);
  let seq: number[] = [];
  let nextVal = 0;
  let explanation = '';

  if (ruleKind === 0) {
    const start = randInt(rng, 3, 18);
    const step = randInt(rng, 3, 6 + d * 3);
    seq = [start, start + step, start + step * 2, start + step * 3];
    nextVal = start + step * 4;
    explanation = `Constant step +${step}: ${seq[3]} + ${step} = ${nextVal}.`;
  } else if (ruleKind === 1) {
    const start = randInt(rng, 2, 7);
    const incStart = randInt(rng, 2, 5);
    seq = [start];
    let cur = start;
    for (let i = 0; i < 3; i++) {
      cur += incStart + i * 2;
      seq.push(cur);
    }
    const nextStep = incStart + 6;
    nextVal = cur + nextStep;
    explanation = `Differences grow by +2 each jump (next jump +${nextStep}): ${cur} + ${nextStep} = ${nextVal}.`;
  } else {
    const start = randInt(rng, 2, 5);
    const ratio = randInt(rng, 2, 3);
    seq = [start, start * ratio, start * ratio * ratio, start * ratio * ratio * ratio];
    nextVal = seq[3] * ratio;
    explanation = `Multiply by ${ratio} each step: ${seq[3]} × ${ratio} = ${nextVal}.`;
  }

  const distractors = new Set<number>([nextVal]);
  const offsets = shuffle(rng, [-6, -4, -3, -2, -1, 1, 2, 3, 4, 6, 8]);
  for (const off of offsets) {
    if (distractors.size >= 4) break;
    if (nextVal + off > 0) distractors.add(nextVal + off);
  }
  const vals = shuffle(rng, Array.from(distractors));
  const correctIdx = vals.indexOf(nextVal);
  const options = vals.map((v, idx) => ({ id: String(idx), label: String(v) }));

  return {
    difficulty: d,
    publicPayload: {
      kind: 'rule-breaker',
      promptType: 'SEQUENCE',
      items: [...seq.map(String), '?'],
      question: 'What replaces the "?"',
      options,
      difficulty: d,
      hintLabel: 'Find the pattern',
    },
    secret: {
      kind: 'rule-breaker',
      answer: String(correctIdx),
      displayAnswer: String(nextVal),
      explanation,
    },
  };
}

function generateBalanceScale(seed: string, roundIndex: number, difficulty: number): GeneratedGameRound {
  const d = clampDiff(difficulty);
  const rng = createRng(seed, roundIndex, 'balance-scale');
  const a = randInt(rng, 3, 6 + d * 2); // ▲
  let b = randInt(rng, 2, 5 + d * 2); // ●
  if (b === a) b += 1;

  if (d >= 3 && rng() > 0.45) {
    const c = randInt(rng, 2, 7); // ■
    return {
      difficulty: d,
      publicPayload: {
        kind: 'balance-scale',
        clues: [`▲ + ● = ${a + b}`, `● + ■ = ${b + c}`, `▲ = ${a}`],
        question: '■ = ?',
        allowNegative: false,
        maxDigits: 3,
        difficulty: d,
        hintLabel: 'Solve the weights',
      },
      secret: {
        kind: 'balance-scale',
        answer: c,
        displayAnswer: String(c),
        explanation: `▲ = ${a} ⇒ ● = ${b} ⇒ ■ = ${b + c} − ${b} = ${c}.`,
      },
    };
  }

  const doubleA = 2 * a;
  return {
    difficulty: d,
    publicPayload: {
      kind: 'balance-scale',
      clues: [`▲ + ▲ = ${doubleA}`, `▲ + ● = ${a + b}`],
      question: '● = ?',
      allowNegative: false,
      maxDigits: 3,
      difficulty: d,
      hintLabel: 'Balance weights',
    },
    secret: {
      kind: 'balance-scale',
      answer: b,
      displayAnswer: String(b),
      explanation: `From ▲ + ▲ = ${doubleA}, ▲ = ${a}. Then ● = ${a + b} − ${a} = ${b}.`,
    },
  };
}

export function generateGameRound(params: {
  gameId: GameId;
  seed: string;
  roundIndex: number;
  difficulty: number;
}): GeneratedGameRound {
  switch (params.gameId) {
    case 'pulse-arithmetic': {
      const r = generatePulseArithmeticRound(params);
      return {
        difficulty: r.difficulty,
        publicPayload: r.publicPayload,
        secret: {
          kind: 'pulse-arithmetic',
          answer: r.secret.answer,
          displayAnswer: String(r.secret.answer),
          explanation: r.secret.explanation,
        },
      };
    }
    case 'target-sum':
      return generateTargetSum(params.seed, params.roundIndex, params.difficulty);
    case 'grid-slide':
      return generateGridSlide(params.seed, params.roundIndex, params.difficulty);
    case 'path-link':
      return generatePathLink(params.seed, params.roundIndex, params.difficulty);
    case 'echo-matrix':
      return generateEchoMatrix(params.seed, params.roundIndex, params.difficulty);
    case 'cipher-flash':
      return generateCipherFlash(params.seed, params.roundIndex, params.difficulty);
    case 'rule-breaker':
      return generateRuleBreaker(params.seed, params.roundIndex, params.difficulty);
    case 'balance-scale':
      return generateBalanceScale(params.seed, params.roundIndex, params.difficulty);
  }
}

function isOrthogonal4(a: number, b: number): boolean {
  const ar = Math.floor(a / 4);
  const ac = a % 4;
  const br = Math.floor(b / 4);
  const bc = b % 4;
  return Math.abs(ar - br) + Math.abs(ac - bc) === 1;
}

export function validateGameAnswer(
  publicPayload: PublicRoundPayload,
  secret: PrivateRoundSecret,
  submitted: SubmittedAnswerValue
): boolean {
  if (submitted === null || submitted === undefined) return false;

  switch (publicPayload.kind) {
    case 'pulse-arithmetic':
      if (secret.kind !== 'pulse-arithmetic' || typeof submitted !== 'number') return false;
      return validatePulseArithmeticAnswer(
        { kind: 'pulse-arithmetic', answer: secret.answer, explanation: secret.explanation },
        submitted
      );

    case 'target-sum': {
      if (secret.kind !== 'target-sum' || !Array.isArray(submitted) || submitted.length === 0) {
        return false;
      }
      const unique = new Set(submitted);
      if (unique.size !== submitted.length) return false;
      let sum = 0;
      for (const idx of submitted) {
        if (!Number.isInteger(idx) || idx < 0 || idx >= publicPayload.tiles.length) return false;
        sum += publicPayload.tiles[idx];
      }
      return sum === secret.target;
    }

    case 'grid-slide': {
      if (secret.kind !== 'grid-slide' || !Array.isArray(submitted)) return false;
      const board = [...secret.initialBoard];
      let emptyIdx = board.indexOf(0);
      for (const moveTileIdx of submitted) {
        if (!Number.isInteger(moveTileIdx) || moveTileIdx < 0 || moveTileIdx > 8) return false;
        if (!getAdjacent3(emptyIdx).includes(moveTileIdx)) return false;
        [board[emptyIdx], board[moveTileIdx]] = [board[moveTileIdx], board[emptyIdx]];
        emptyIdx = moveTileIdx;
      }
      return isBoardSolved(board);
    }

    case 'path-link': {
      if (typeof submitted !== 'object' || Array.isArray(submitted)) return false;
      const used = new Set<number>();
      for (const pair of publicPayload.pairs) {
        const path = (submitted as Record<string, number[]>)[String(pair.id)];
        if (!Array.isArray(path) || path.length < 2) return false;
        const [startA, startB] = pair.endpoints;
        const first = path[0];
        const last = path[path.length - 1];
        const matchesEnds =
          (first === startA && last === startB) || (first === startB && last === startA);
        if (!matchesEnds) return false;

        for (let i = 0; i < path.length; i++) {
          const cell = path[i];
          if (!Number.isInteger(cell) || cell < 0 || cell > 15) return false;
          if (used.has(cell)) return false;
          used.add(cell);
          if (i > 0 && !isOrthogonal4(path[i - 1], cell)) return false;
        }
      }
      return true;
    }

    case 'echo-matrix': {
      if (secret.kind !== 'echo-matrix' || !Array.isArray(submitted)) return false;
      if (submitted.length !== secret.answer.length) return false;
      const sortedSub = [...new Set(submitted)].sort((a, b) => a - b);
      if (sortedSub.length !== secret.answer.length) return false;
      return sortedSub.every((v, i) => v === secret.answer[i]);
    }

    case 'cipher-flash':
      if (secret.kind !== 'cipher-flash' || typeof submitted !== 'number') return false;
      return Math.round(submitted) === secret.answer;

    case 'rule-breaker':
      if (secret.kind !== 'rule-breaker' || typeof submitted !== 'string') return false;
      return submitted === secret.answer;

    case 'balance-scale':
      if (secret.kind !== 'balance-scale' || typeof submitted !== 'number') return false;
      return Math.round(submitted) === secret.answer;
  }
}
