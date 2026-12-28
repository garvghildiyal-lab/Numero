import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import helmet from 'helmet';
import {
  GAME_CATALOG,
  startMatchSchema,
  startPulseMatchSchema,
  submitRoundAnswerSchema,
} from '@numera/shared';
import { ZodError } from 'zod';
import { corsOrigins, env } from './config/env.js';
import { prisma } from './config/prisma.js';
import { ensureRedisConnected, redis } from './config/redis.js';
import {
  MatchServiceError,
  createMatch,
  createPulseMatch,
  getPulseMatch,
  getPulseMatchReview,
  listRecentMatches,
  submitPulseRound,
} from './services/matchService.js';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: (origin, cb) => {
        if (!origin) return cb(null, true);
        if (
          corsOrigins.includes(origin) ||
          (env.NODE_ENV !== 'production' &&
            /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin))
        ) {
          return cb(null, true);
        }
        return cb(null, false);
      },
      credentials: true,
    })
  );
  app.use(express.json({ limit: '64kb' }));

  app.get('/health', async (_req: Request, res: Response) => {
    let postgresOk = false;
    let redisOk = false;
    try {
      await prisma.$queryRaw`SELECT 1`;
      postgresOk = true;
    } catch {
      postgresOk = false;
    }
    try {
      await ensureRedisConnected();
      const pong = await redis.ping();
      redisOk = pong === 'PONG';
    } catch {
      redisOk = false;
    }

    const ok = postgresOk && redisOk;
    res.status(ok ? 200 : 503).json({
      status: ok ? 'ok' : 'degraded',
      service: 'numera-server',
      postgres: postgresOk,
      redis: redisOk,
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/v1/games', (_req: Request, res: Response) => {
    res.json({ games: GAME_CATALOG });
  });

  app.get('/api/v1/matches', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const limit = Number(req.query.limit ?? 12);
      const matches = await listRecentMatches(Number.isFinite(limit) ? limit : 12);
      res.json({ matches });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/v1/matches', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const input = startMatchSchema.parse(req.body ?? {});
      const match = await createMatch(input);
      res.status(201).json({ match });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/v1/matches/pulse', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const input = startPulseMatchSchema.parse(req.body ?? {});
      const match = await createPulseMatch(input);
      res.status(201).json({ match });
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/v1/matches/:matchId', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const match = await getPulseMatch(String(req.params.matchId));
      res.json({ match });
    } catch (err) {
      next(err);
    }
  });

  app.post(
    '/api/v1/matches/:matchId/submit',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const input = submitRoundAnswerSchema.parse(req.body ?? {});
        const result = await submitPulseRound(String(req.params.matchId), input);
        res.json(result);
      } catch (err) {
        next(err);
      }
    }
  );

  app.get(
    '/api/v1/matches/:matchId/review',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const match = await getPulseMatchReview(String(req.params.matchId));
        res.json({ match });
      } catch (err) {
        next(err);
      }
    }
  );

  app.use((_req: Request, res: Response) => {
    res.status(404).json({
      error: { code: 'NOT_FOUND', message: 'Endpoint not found.' },
    });
  });

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof ZodError) {
      res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid request payload.',
          details: err.flatten(),
        },
      });
      return;
    }
    if (err instanceof MatchServiceError) {
      res.status(err.status).json({
        error: { code: err.code, message: err.message },
      });
      return;
    }
    console.error('[server error]', err);
    res.status(500).json({
      error: { code: 'INTERNAL_ERROR', message: 'Unexpected server error.' },
    });
  });

  return app;
}
