/**
 * AStar - 8-directional A* with binary heap, 5000 iteration cap
 */

import type { NavGrid } from './NavGrid';

interface AStarNode {
  cx: number;
  cz: number;
  g: number;
  h: number;
  f: number;
  parent: AStarNode | null;
}

const MAX_ITERATIONS = 5000;

// 8 directions: dx, dz, cost
const DIRS: [number, number, number][] = [
  [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1],
  [1, 1, 1.414], [-1, 1, 1.414], [1, -1, 1.414], [-1, -1, 1.414],
];

export function findPath(
  grid: NavGrid,
  startX: number, startZ: number,
  endX: number, endZ: number,
): { x: number; z: number }[] | null {
  const start = grid.worldToCell(startX, startZ);
  const end = grid.worldToCell(endX, endZ);

  if (grid.isBlocked(end.cx, end.cz)) return null;

  const key = (cx: number, cz: number) => cz * grid.width + cx;

  // Binary min-heap on f
  const open: AStarNode[] = [];
  const closed = new Set<number>();
  const gScores = new Map<number, number>();

  function heuristic(cx: number, cz: number): number {
    return Math.abs(cx - end.cx) + Math.abs(cz - end.cz);
  }

  function heapPush(node: AStarNode): void {
    open.push(node);
    let i = open.length - 1;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (open[parent].f <= open[i].f) break;
      [open[parent], open[i]] = [open[i], open[parent]];
      i = parent;
    }
  }

  function heapPop(): AStarNode | undefined {
    if (open.length === 0) return undefined;
    const top = open[0];
    const last = open.pop()!;
    if (open.length > 0) {
      open[0] = last;
      let i = 0;
      while (true) {
        let smallest = i;
        const l = 2 * i + 1, r = 2 * i + 2;
        if (l < open.length && open[l].f < open[smallest].f) smallest = l;
        if (r < open.length && open[r].f < open[smallest].f) smallest = r;
        if (smallest === i) break;
        [open[i], open[smallest]] = [open[smallest], open[i]];
        i = smallest;
      }
    }
    return top;
  }

  const h = heuristic(start.cx, start.cz);
  heapPush({ cx: start.cx, cz: start.cz, g: 0, h, f: h, parent: null });
  gScores.set(key(start.cx, start.cz), 0);

  let iterations = 0;

  while (open.length > 0 && iterations < MAX_ITERATIONS) {
    iterations++;
    const current = heapPop()!;

    if (current.cx === end.cx && current.cz === end.cz) {
      // Reconstruct path
      const path: { x: number; z: number }[] = [];
      let node: AStarNode | null = current;
      while (node) {
        const world = grid.cellToWorld(node.cx, node.cz);
        path.push(world);
        node = node.parent;
      }
      path.reverse();
      return path;
    }

    const k = key(current.cx, current.cz);
    if (closed.has(k)) continue;
    closed.add(k);

    for (const [dx, dz, cost] of DIRS) {
      const nx = current.cx + dx;
      const nz = current.cz + dz;

      if (grid.isBlocked(nx, nz)) continue;
      const nk = key(nx, nz);
      if (closed.has(nk)) continue;

      // Diagonal: check that both adjacent cells are passable
      if (dx !== 0 && dz !== 0) {
        if (grid.isBlocked(current.cx + dx, current.cz) ||
            grid.isBlocked(current.cx, current.cz + dz)) continue;
      }

      const tentG = current.g + cost;
      const existingG = gScores.get(nk);
      if (existingG !== undefined && tentG >= existingG) continue;

      gScores.set(nk, tentG);
      const nh = heuristic(nx, nz);
      heapPush({ cx: nx, cz: nz, g: tentG, h: nh, f: tentG + nh, parent: current });
    }
  }

  return null;
}
