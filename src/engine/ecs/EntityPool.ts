/**
 * EntityPool - Sparse set entity allocation with O(1) operations
 */

export type Entity = number;
export const INVALID_ENTITY: Entity = 0xFFFFFFFF;

export class EntityPool {
  private sparse: Uint32Array;
  private dense: Uint32Array;
  private count = 0;
  private capacity: number;
  private freeList: number[] = [];
  private nextEntity = 0;

  constructor(maxEntities: number = 131072) {
    this.capacity = maxEntities;
    this.sparse = new Uint32Array(maxEntities).fill(INVALID_ENTITY);
    this.dense = new Uint32Array(maxEntities);
  }

  create(): Entity {
    let entity: Entity;
    if (this.freeList.length > 0) {
      entity = this.freeList.pop()!;
    } else {
      if (this.nextEntity >= this.capacity) {
        throw new Error('EntityPool: Maximum entities reached');
      }
      entity = this.nextEntity++;
    }
    this.sparse[entity] = this.count;
    this.dense[this.count] = entity;
    this.count++;
    return entity;
  }

  destroy(entity: Entity): boolean {
    if (!this.has(entity)) return false;

    const denseIndex = this.sparse[entity];
    const lastDenseIndex = this.count - 1;
    const lastEntity = this.dense[lastDenseIndex];

    this.dense[denseIndex] = lastEntity;
    this.sparse[lastEntity] = denseIndex;
    this.sparse[entity] = INVALID_ENTITY;

    this.count--;
    this.freeList.push(entity);
    return true;
  }

  has(entity: Entity): boolean {
    return entity < this.capacity && this.sparse[entity] !== INVALID_ENTITY;
  }

  getDenseIndex(entity: Entity): number {
    return this.sparse[entity];
  }

  getEntityAt(denseIndex: number): Entity {
    return this.dense[denseIndex];
  }

  getCount(): number {
    return this.count;
  }

  getCapacity(): number {
    return this.capacity;
  }

  forEach(callback: (entity: Entity, index: number) => void): void {
    for (let i = 0; i < this.count; i++) {
      callback(this.dense[i], i);
    }
  }

  clear(): void {
    this.sparse.fill(INVALID_ENTITY);
    this.count = 0;
    this.freeList = [];
    this.nextEntity = 0;
  }
}
