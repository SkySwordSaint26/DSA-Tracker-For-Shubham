import Redis from 'ioredis';

let redisClient: Redis | null = null;

function createRedisClient(): Redis | null {
  const url = process.env.REDIS_URL;
  if (!url) {
    console.warn('[redis] REDIS_URL not set — search cache disabled');
    return null;
  }

  const client = new Redis(url, {
    lazyConnect: true,
    maxRetriesPerRequest: 1,
    enableOfflineQueue: false,
  });

  client.on('error', (err: Error) => {
    // Log but do not crash — Redis is optional
    console.warn('[redis] Connection error (non-fatal):', err.message);
  });

  client.on('connect', () => {
    console.info('[redis] Connected');
  });

  return client;
}

export function getRedis(): Redis | null {
  if (!redisClient) {
    redisClient = createRedisClient();
  }
  return redisClient;
}
