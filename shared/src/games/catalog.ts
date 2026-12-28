import type { GameCategory } from '../constants.js';

export type GameId =
  | 'pulse-arithmetic'
  | 'target-sum'
  | 'grid-slide'
  | 'path-link'
  | 'echo-matrix'
  | 'cipher-flash'
  | 'rule-breaker'
  | 'balance-scale';

export interface GameDefinition {
  id: GameId;
  category: GameCategory;
  name: string;
  shortDesc: string;
  difficultyLabel: string;
  defaultRounds: number;
  roundDurationMs: number;
  playableInMilestone: 'M1' | 'M4';
  unlockLevel: number;
}

export const GAME_CATALOG: readonly GameDefinition[] = [
  {
    id: 'pulse-arithmetic',
    category: 'MATH',
    name: 'Pulse Arithmetic',
    shortDesc: 'Adaptive rapid-fire arithmetic & missing operands on a tactile 3D keypad.',
    difficultyLabel: 'Core · Reflex',
    defaultRounds: 8,
    roundDurationMs: 12_000,
    playableInMilestone: 'M1',
    unlockLevel: 1,
  },
  {
    id: 'target-sum',
    category: 'MATH',
    name: 'Target Sum',
    shortDesc: 'Select signed tiles that combine exactly to the glowing target value.',
    difficultyLabel: 'Tactical · Sum',
    defaultRounds: 8,
    roundDurationMs: 15_000,
    playableInMilestone: 'M4',
    unlockLevel: 2,
  },
  {
    id: 'grid-slide',
    category: 'PUZZLE',
    name: 'Grid Slide',
    shortDesc: 'Reorder scrambled numeric tiles into formation in minimum moves.',
    difficultyLabel: 'Spatial · Optimal',
    defaultRounds: 4,
    roundDurationMs: 30_000,
    playableInMilestone: 'M4',
    unlockLevel: 1,
  },
  {
    id: 'path-link',
    category: 'PUZZLE',
    name: 'Path Link',
    shortDesc: 'Connect matching node pairs across the arena grid without crossing paths.',
    difficultyLabel: 'Routing · Grid',
    defaultRounds: 4,
    roundDurationMs: 25_000,
    playableInMilestone: 'M4',
    unlockLevel: 3,
  },
  {
    id: 'echo-matrix',
    category: 'MEMORY',
    name: 'Echo Matrix',
    shortDesc: 'Memorize flashing spatial cell sequences and replay them after blackout.',
    difficultyLabel: 'Visual · Sequence',
    defaultRounds: 6,
    roundDurationMs: 15_000,
    playableInMilestone: 'M4',
    unlockLevel: 1,
  },
  {
    id: 'cipher-flash',
    category: 'MEMORY',
    name: 'Cipher Flash',
    shortDesc: 'Absorb a disappearing digit string, then answer reverse or index prompts.',
    difficultyLabel: 'Recall · Speed',
    defaultRounds: 6,
    roundDurationMs: 14_000,
    playableInMilestone: 'M4',
    unlockLevel: 2,
  },
  {
    id: 'rule-breaker',
    category: 'LOGIC',
    name: 'Rule Breaker',
    shortDesc: 'Spot the hidden progression or odd-one-out governed by a clean logic rule.',
    difficultyLabel: 'Inductive · Pattern',
    defaultRounds: 8,
    roundDurationMs: 15_000,
    playableInMilestone: 'M4',
    unlockLevel: 1,
  },
  {
    id: 'balance-scale',
    category: 'LOGIC',
    name: 'Balance Scale',
    shortDesc: 'Solve compact symbolic weight equations before your opponent locks in.',
    difficultyLabel: 'Algebra · Deductive',
    defaultRounds: 6,
    roundDurationMs: 18_000,
    playableInMilestone: 'M4',
    unlockLevel: 3,
  },
] as const;

export function getGameById(id: string): GameDefinition | undefined {
  return GAME_CATALOG.find((g) => g.id === id);
}
