import 'dotenv/config';
import { sql } from 'drizzle-orm';
import { app } from './app';
import { db } from './db';
import { getRedis } from './lib/redis';

const PORT = parseInt(process.env.PORT ?? '3001', 10);

async function start() {
  // Verify DB connection before serving traffic
  try {
    await db.execute(sql`SELECT 1`);
    console.info('[db] PostgreSQL connected');
  } catch (err) {
    console.error('[db] Failed to connect to PostgreSQL:', err);
    process.exit(1);
  }

  // Warm up Redis (optional — failure is non-fatal)
  const redis = getRedis();
  if (redis) {
    await redis.connect().catch((err: Error) => {
      console.warn('[redis] Could not connect on startup (non-fatal):', err.message);
    });
  }

  app.listen(PORT, () => {
    console.info(`[server] DSA Tracker API listening on http://localhost:${PORT}`);
    console.info(`[server] Health: http://localhost:${PORT}/api/health`);
  });
}

start();
