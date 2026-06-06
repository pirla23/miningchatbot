import NodeCache from 'node-cache';

/**
 * Simple cache wrapper used across the backend services.
 * All caches share the same instance; callers provide a unique key and ttl in seconds.
 */
class CacheService {
  private cache: NodeCache;

  constructor() {
    // checkperiod ensures stale entries are cleared every minute
    this.cache = new NodeCache({ stdTTL: 0, checkperiod: 60 });
  }

  /** Get cached value if present */
  get<T>(key: string): T | undefined {
    const value = this.cache.get<T>(key);
    if (value !== undefined) {
      console.log(`[Cache] HIT for key=${key}`);
    } else {
      console.log(`[Cache] MISS for key=${key}`);
    }
    return value;
  }

  /** Set cache entry with explicit ttl (seconds) */
  set<T>(key: string, value: T, ttlSeconds: number): void {
    this.cache.set<T>(key, value, ttlSeconds);
    console.log(`[Cache] SET key=${key} ttl=${ttlSeconds}s`);
  }
}

export const cacheService = new CacheService();
