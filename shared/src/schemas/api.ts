import { z } from 'zod';
import { BOT_DIFFICULTIES } from '../constants.js';

export const startPulseMatchSchema = z.object({
  mode: z.enum(['PRACTICE', 'BOT']),
  botDifficulty: z.enum(BOT_DIFFICULTIES).optional().default('TACTICIAN'),
  totalRounds: z.number().int().min(5).max(15).optional().default(8),
  startDifficulty: z.number().int().min(1).max(5).optional().default(2),
  playerName: z.string().trim().min(1).max(24).optional(),
});

export type StartPulseMatchInput = z.infer<typeof startPulseMatchSchema>;

export const submitRoundAnswerSchema = z.object({
  roundIndex: z.number().int().min(0),
  answer: z.number().int().min(-99999).max(99999).nullable(),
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
