/**
 * AABB - 3D axis-aligned bounding box struct + overlap test
 */

export interface AABB {
  minX: number; minY: number; minZ: number;
  maxX: number; maxY: number; maxZ: number;
}

export function aabbFromCenter(cx: number, cy: number, cz: number,
                                hw: number, hh: number, hd: number): AABB {
  return {
    minX: cx - hw, minY: cy - hh, minZ: cz - hd,
    maxX: cx + hw, maxY: cy + hh, maxZ: cz + hd,
  };
}

export function aabbOverlap(a: AABB, b: AABB): boolean {
  return a.minX < b.maxX && a.maxX > b.minX &&
         a.minY < b.maxY && a.maxY > b.minY &&
         a.minZ < b.maxZ && a.maxZ > b.minZ;
}

export function aabbOverlapXZ(a: AABB, b: AABB): boolean {
  return a.minX < b.maxX && a.maxX > b.minX &&
         a.minZ < b.maxZ && a.maxZ > b.minZ;
}

/** Compute minimum push-out vector on XZ plane to resolve overlap */
export function aabbPushOutXZ(mover: AABB, obstacle: AABB): { dx: number; dz: number } | null {
  if (!aabbOverlapXZ(mover, obstacle)) return null;

  const overlapLeft = mover.maxX - obstacle.minX;
  const overlapRight = obstacle.maxX - mover.minX;
  const overlapFront = mover.maxZ - obstacle.minZ;
  const overlapBack = obstacle.maxZ - mover.minZ;

  const minOverlapX = overlapLeft < overlapRight ? -overlapLeft : overlapRight;
  const minOverlapZ = overlapFront < overlapBack ? -overlapFront : overlapBack;

  if (Math.abs(minOverlapX) < Math.abs(minOverlapZ)) {
    return { dx: minOverlapX, dz: 0 };
  } else {
    return { dx: 0, dz: minOverlapZ };
  }
}
