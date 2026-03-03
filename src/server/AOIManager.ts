/**
 * AOIManager - Spatial grid for area-of-interest culling
 */

import { AOI_CELL_SIZE, AOI_RANGE } from '../shared/constants';

export class AOIManager {
  private cellSize: number;
  private range: number;

  // cellKey -> Set<netId>
  private cells = new Map<number, Set<number>>();

  constructor(cellSize = AOI_CELL_SIZE, range = AOI_RANGE) {
    this.cellSize = cellSize;
    this.range = range;
  }

  private key(cx: number, cz: number): number {
    return ((cx + 500) << 16) | (cz + 500);
  }

  private cellCoord(v: number): number {
    return Math.floor(v / this.cellSize);
  }

  update(netId: number, x: number, z: number): void {
    // Remove from all cells first (brute but safe for now)
    for (const cell of this.cells.values()) {
      cell.delete(netId);
    }
    // Add to correct cell
    const cx = this.cellCoord(x);
    const cz = this.cellCoord(z);
    const k = this.key(cx, cz);
    if (!this.cells.has(k)) this.cells.set(k, new Set());
    this.cells.get(k)!.add(netId);
  }

  remove(netId: number): void {
    for (const cell of this.cells.values()) {
      cell.delete(netId);
    }
  }

  /** Get all netIds visible from position (x, z) */
  getVisible(x: number, z: number): number[] {
    const cx = this.cellCoord(x);
    const cz = this.cellCoord(z);
    const results: number[] = [];

    for (let dx = -this.range; dx <= this.range; dx++) {
      for (let dz = -this.range; dz <= this.range; dz++) {
        const k = this.key(cx + dx, cz + dz);
        const cell = this.cells.get(k);
        if (cell) {
          for (const id of cell) results.push(id);
        }
      }
    }

    return results;
  }

  clear(): void {
    this.cells.clear();
  }
}
