/**
 * NavGrid - 0.5-unit cells on XZ plane, generated from store layout
 */

import { STORE_WIDTH, STORE_DEPTH } from '../../shared/constants';

export class NavGrid {
  readonly cellSize: number;
  readonly width: number;  // cells
  readonly height: number; // cells
  readonly offsetX: number;
  readonly offsetZ: number;
  private blocked: Uint8Array;

  constructor(cellSize = 0.5) {
    this.cellSize = cellSize;
    this.width = Math.ceil(STORE_WIDTH / cellSize) + 4;
    this.height = Math.ceil(STORE_DEPTH / cellSize) + 4;
    this.offsetX = -STORE_WIDTH / 2 - 1;
    this.offsetZ = -STORE_DEPTH / 2 - 1;
    this.blocked = new Uint8Array(this.width * this.height);
  }

  worldToCell(x: number, z: number): { cx: number; cz: number } {
    return {
      cx: Math.floor((x - this.offsetX) / this.cellSize),
      cz: Math.floor((z - this.offsetZ) / this.cellSize),
    };
  }

  cellToWorld(cx: number, cz: number): { x: number; z: number } {
    return {
      x: this.offsetX + (cx + 0.5) * this.cellSize,
      z: this.offsetZ + (cz + 0.5) * this.cellSize,
    };
  }

  isBlocked(cx: number, cz: number): boolean {
    if (cx < 0 || cx >= this.width || cz < 0 || cz >= this.height) return true;
    return this.blocked[cz * this.width + cx] !== 0;
  }

  setBlocked(cx: number, cz: number, blocked: boolean): void {
    if (cx < 0 || cx >= this.width || cz < 0 || cz >= this.height) return;
    this.blocked[cz * this.width + cx] = blocked ? 1 : 0;
  }

  /** Block a rectangular region in world coords */
  blockRect(x: number, z: number, halfW: number, halfD: number): void {
    const minCell = this.worldToCell(x - halfW, z - halfD);
    const maxCell = this.worldToCell(x + halfW, z + halfD);

    for (let cz = minCell.cz; cz <= maxCell.cz; cz++) {
      for (let cx = minCell.cx; cx <= maxCell.cx; cx++) {
        this.setBlocked(cx, cz, true);
      }
    }
  }
}
