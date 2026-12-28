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
    difficultyLabel: 'Math · Reflex',
    defaultRounds: 6,
    roundDurationMs: 12_000,
    playableInMilestone: 'M1',
    unlockLevel: 1,
  },
  {
    id: 'target-sum',
    category: 'MATH',
    name: 'Target Sum',
    shortDesc: 'Select signed tiles that combine exactly to the glowing target value.',
    difficultyLabel: 'Math · Subset',
    defaultRounds: 5,
    roundDurationMs: 18_000,
    playableInMilestone: 'M1',
    unlockLevel: 1,
  },
  {
    id: 'grid-slide',
    category: 'PUZZLE',
    name: 'Grid Slide',
    shortDesc: 'Reorder scrambled numeric tiles into 1–8 formation with legal slides.',
    difficultyLabel: 'Puzzle · Spatial',
    defaultRounds: 3,
    roundDurationMs: 35_000,
    playableInMilestone: 'M1',
    unlockLevel: 1,
  },
  {
    id: 'path-link',
    category: 'PUZZLE',
    name: 'Path Link',
    shortDesc: 'Connect matching node pairs across a 4×4 grid without crossing paths.',
    difficultyLabel: 'Puzzle · Routing',
    defaultRounds: 3,
    roundDurationMs: 30_000,
    playableInMilestone: 'M1',
    unlockLevel: 1,
  },
  {
    id: 'echo-matrix',
    category: 'MEMORY',
    name: 'Echo Matrix',
    shortDesc: 'Memorize flashing spatial cell sequences and replay them after blackout.',
    difficultyLabel: 'Memory · Matrix',
    defaultRounds: 5,
    roundDurationMs: 18_000,
    playableInMilestone: 'M1',
    unlockLevel: 1,
  },
  {
    id: 'cipher-flash',
    category: 'MEMORY',
    name: 'Cipher Flash',
    shortDesc: 'Absorb a disappearing digit string, then answer reverse or position prompts.',
    difficultyLabel: 'Memory · Recall',
    defaultRounds: 5,
    roundDurationMs: 16_000,
    playableInMilestone: 'M1',
    unlockLevel: 1,
  },
  {
    id: 'rule-breaker',
    category: 'LOGIC',
    name: 'Rule Breaker',
    shortDesc: 'Spot the hidden progression or odd-one-out governed by a clean logic rule.',
    difficultyLabel: 'Logic · Pattern',
    defaultRounds: 5,
    roundDurationMs: 16_000,
    playableInMilestone: 'M1',
    unlockLevel: 1,
  },
  {
    id: 'balance-scale',
    category: 'LOGIC',
    name: 'Balance Scale',
    shortDesc: 'Solve compact symbolic weight equations before your opponent locks in.',
    difficultyLabel: 'Logic · Deduction',
    defaultRounds: 5,
    roundDurationMs: 20_000,
    playableInMilestone: 'M1',
    unlockLevel: 1,
  },
] as const;

export function getGameById(id: string): GameDefinition | undefined {
  return GAME_CATALOG.find((g) => g.id === id);
}
