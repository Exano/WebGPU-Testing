/**
 * PathCache - LRU cache for frequently used paths
 */

interface CachedPath {
  path: { x: number; z: number }[];
  lastUsed: number;
}

export class PathCache {
  private cache = new Map<string, CachedPath>();
  private maxSize: number;

  constructor(maxSize = 256) {
    this.maxSize = maxSize;
  }

  private key(sx: number, sz: number, ex: number, ez: number): string {
    // Quantize to 0.5 unit grid
    const q = (v: number) => Math.round(v * 2) / 2;
    return `${q(sx)},${q(sz)}-${q(ex)},${q(ez)}`;
  }

  get(sx: number, sz: number, ex: number, ez: number): { x: number; z: number }[] | null {
    const k = this.key(sx, sz, ex, ez);
    const entry = this.cache.get(k);
    if (!entry) return null;
    entry.lastUsed = Date.now();
    return entry.path;
  }

  set(sx: number, sz: number, ex: number, ez: number, path: { x: number; z: number }[]): void {
    if (this.cache.size >= this.maxSize) {
      // Evict least recently used
      let oldestKey = '';
      let oldestTime = Infinity;
      for (const [k, v] of this.cache) {
        if (v.lastUsed < oldestTime) {
          oldestTime = v.lastUsed;
          oldestKey = k;
        }
      }
      if (oldestKey) this.cache.delete(oldestKey);
    }

    this.cache.set(this.key(sx, sz, ex, ez), {
      path,
      lastUsed: Date.now(),
    });
  }

  clear(): void {
    this.cache.clear();
  }
}
