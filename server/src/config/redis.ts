import { Redis } from 'ioredis';
import { env } from './env.js';

export const redis = new Redis(env.REDIS_URL, {
  lazyConnect: true,
  maxRetriesPerRequest: 2,
  enableReadyCheck: true,
});

redis.on('error', (err) => {
  if (env.NODE_ENV !== 'test') {
    console.warn('[redis] connection warning:', err.message);
  }
});

export async function ensureRedisConnected(): Promise<boolean> {
  if (redis.status === 'ready') return true;
  if (redis.status === 'connecting' || redis.status === 'connect') {
    return true;
  }
  try {
    await redis.connect();
    return true;
  } catch {
    return false;
  }
}
