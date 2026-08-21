import { getRedis } from '../../lib/redis';

/**
 * Flushes all search cache entries for a user.
 * Called by Problem Service on every create / update / delete.
 * Safe to call when Redis is down — failure is logged, not thrown.
 */
export async function invalidateSearchCache(userId: string): Promise<void> {
  const redis = getRedis();
  if (!redis) return; // Redis offline — no-op, correct per invariant 1

  try {
    const pattern = `search:${userId}:*`;
    const keys = await redis.keys(pattern);
    if (keys.length > 0) {
      await redis.del(...keys);
    }
  } catch (err) {
    console.warn('[search-cache] Failed to invalidate cache (non-fatal):', err);
  }
}
