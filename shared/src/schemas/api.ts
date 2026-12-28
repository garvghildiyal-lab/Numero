import { z } from 'zod';
import { BOT_DIFFICULTIES } from '../constants.js';

export const GAME_IDS = [
  'pulse-arithmetic',
  'target-sum',
  'grid-slide',
  'path-link',
  'echo-matrix',
  'cipher-flash',
  'rule-breaker',
  'balance-scale',
] as const;

export const startMatchSchema = z.object({
  gameId: z.enum(GAME_IDS).default('pulse-arithmetic'),
  mode: z.enum(['PRACTICE', 'BOT']),
  botDifficulty: z.enum(BOT_DIFFICULTIES).optional().default('TACTICIAN'),
  totalRounds: z.number().int().min(2).max(15).optional(),
  startDifficulty: z.number().int().min(1).max(5).optional().default(2),
  playerName: z.string().trim().min(1).max(24).optional(),
});

export type StartMatchInput = z.infer<typeof startMatchSchema>;

export const startPulseMatchSchema = z.object({
  mode: z.enum(['PRACTICE', 'BOT']),
  botDifficulty: z.enum(BOT_DIFFICULTIES).optional().default('TACTICIAN'),
  totalRounds: z.number().int().min(2).max(15).optional().default(6),
  startDifficulty: z.number().int().min(1).max(5).optional().default(2),
  playerName: z.string().trim().min(1).max(24).optional(),
});

export type StartPulseMatchInput = z.infer<typeof startPulseMatchSchema>;

export const answerValueSchema = z.union([
  z.number().finite().min(-99999).max(99999),
  z.string().max(40),
  z.array(z.number().int().min(0).max(25)).max(120),
  z.record(z.string().max(8), z.array(z.number().int().min(0).max(25)).max(20)),
  z.null(),
]);

export const submitRoundAnswerSchema = z.object({
  roundIndex: z.number().int().min(0),
  answer: answerValueSchema,
});

export type SubmitRoundAnswerInput = z.infer<typeof submitRoundAnswerSchema>;

export const apiErrorSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    details: z.unknown().optional(),
  }),
});

export type ApiErrorResponse = z.infer<typeof apiErrorSchema>;
