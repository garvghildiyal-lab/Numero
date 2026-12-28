import { createApp } from './app.js';
import { env } from './config/env.js';
import { ensureRedisConnected } from './config/redis.js';

const app = createApp();

async function start() {
  await ensureRedisConnected();
  app.listen(env.PORT, '0.0.0.0', () => {
    console.log(`[numera-server] listening on http://0.0.0.0:${env.PORT} (${env.NODE_ENV})`);
  });
}

start().catch((err) => {
  console.error('[numera-server] failed to start:', err);
  process.exit(1);
});
