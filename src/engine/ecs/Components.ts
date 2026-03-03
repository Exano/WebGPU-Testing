/**
 * Components - SoA storage for 3D trading sim ECS
 */

import type { Entity } from './EntityPool';

export enum ComponentType {
  Position3D   = 1 << 0,
  Velocity3D   = 1 << 1,
  Rotation     = 1 << 2,
  Scale        = 1 << 3,
  Color        = 1 << 4,
  MeshType     = 1 << 5,
  NetworkId    = 1 << 6,
  AgentState   = 1 << 7,
  Product      = 1 << 8,
  Shelf        = 1 << 9,
  Factory      = 1 << 10,
  PlayerInput  = 1 << 11,
  Pathfinding  = 1 << 12,
  Contract     = 1 << 13,
  Lifetime     = 1 << 14,
  Collision    = 1 << 15,
}

export interface ComponentStorage {
  resize(capacity: number): void;
  clear(): void;
  swap(indexA: number, indexB: number): void;
}

// Helper for SoA resize
function resizeFloat32(arr: Float32Array, capacity: number, fill = 0): Float32Array {
  const out = new Float32Array(capacity);
  if (fill !== 0) out.fill(fill);
  out.set(arr.subarray(0, Math.min(arr.length, capacity)));
  return out;
}

function resizeUint32(arr: Uint32Array, capacity: number): Uint32Array {
  const out = new Uint32Array(capacity);
  out.set(arr.subarray(0, Math.min(arr.length, capacity)));
  return out;
}

function resizeUint8(arr: Uint8Array, capacity: number): Uint8Array {
  const out = new Uint8Array(capacity);
  out.set(arr.subarray(0, Math.min(arr.length, capacity)));
  return out;
}

export class Position3DComponent implements ComponentStorage {
  x: Float32Array;
  y: Float32Array;
  z: Float32Array;

  constructor(capacity: number) {
    this.x = new Float32Array(capacity);
    this.y = new Float32Array(capacity);
    this.z = new Float32Array(capacity);
  }

  set(index: number, x: number, y: number, z: number): void {
    this.x[index] = x; this.y[index] = y; this.z[index] = z;
  }

  resize(capacity: number): void {
    this.x = resizeFloat32(this.x, capacity);
    this.y = resizeFloat32(this.y, capacity);
    this.z = resizeFloat32(this.z, capacity);
  }

  clear(): void { this.x.fill(0); this.y.fill(0); this.z.fill(0); }

  swap(a: number, b: number): void {
    let t: number;
    t = this.x[a]; this.x[a] = this.x[b]; this.x[b] = t;
    t = this.y[a]; this.y[a] = this.y[b]; this.y[b] = t;
    t = this.z[a]; this.z[a] = this.z[b]; this.z[b] = t;
  }
}

export class Velocity3DComponent implements ComponentStorage {
  x: Float32Array;
  y: Float32Array;
  z: Float32Array;

  constructor(capacity: number) {
    this.x = new Float32Array(capacity);
    this.y = new Float32Array(capacity);
    this.z = new Float32Array(capacity);
  }

  set(index: number, x: number, y: number, z: number): void {
    this.x[index] = x; this.y[index] = y; this.z[index] = z;
  }

  resize(capacity: number): void {
    this.x = resizeFloat32(this.x, capacity);
    this.y = resizeFloat32(this.y, capacity);
    this.z = resizeFloat32(this.z, capacity);
  }

  clear(): void { this.x.fill(0); this.y.fill(0); this.z.fill(0); }

  swap(a: number, b: number): void {
    let t: number;
    t = this.x[a]; this.x[a] = this.x[b]; this.x[b] = t;
    t = this.y[a]; this.y[a] = this.y[b]; this.y[b] = t;
    t = this.z[a]; this.z[a] = this.z[b]; this.z[b] = t;
  }
}

export class RotationComponent implements ComponentStorage {
  yaw: Float32Array; // radians around Y

  constructor(capacity: number) {
    this.yaw = new Float32Array(capacity);
  }

  set(index: number, yaw: number): void { this.yaw[index] = yaw; }
  resize(capacity: number): void { this.yaw = resizeFloat32(this.yaw, capacity); }
  clear(): void { this.yaw.fill(0); }
  swap(a: number, b: number): void { const t = this.yaw[a]; this.yaw[a] = this.yaw[b]; this.yaw[b] = t; }
}

export class ScaleComponent implements ComponentStorage {
  x: Float32Array;
  y: Float32Array;
  z: Float32Array;

  constructor(capacity: number) {
    this.x = new Float32Array(capacity).fill(1);
    this.y = new Float32Array(capacity).fill(1);
    this.z = new Float32Array(capacity).fill(1);
  }

  set(index: number, x: number, y: number, z: number): void {
    this.x[index] = x; this.y[index] = y; this.z[index] = z;
  }

  resize(capacity: number): void {
    this.x = resizeFloat32(this.x, capacity, 1);
    this.y = resizeFloat32(this.y, capacity, 1);
    this.z = resizeFloat32(this.z, capacity, 1);
  }

  clear(): void { this.x.fill(1); this.y.fill(1); this.z.fill(1); }

  swap(a: number, b: number): void {
    let t: number;
    t = this.x[a]; this.x[a] = this.x[b]; this.x[b] = t;
    t = this.y[a]; this.y[a] = this.y[b]; this.y[b] = t;
    t = this.z[a]; this.z[a] = this.z[b]; this.z[b] = t;
  }
}

export class ColorComponent implements ComponentStorage {
  r: Float32Array;
  g: Float32Array;
  b: Float32Array;
  a: Float32Array;

  constructor(capacity: number) {
    this.r = new Float32Array(capacity).fill(1);
    this.g = new Float32Array(capacity).fill(1);
    this.b = new Float32Array(capacity).fill(1);
    this.a = new Float32Array(capacity).fill(1);
  }

  set(index: number, r: number, g: number, b: number, a = 1): void {
    this.r[index] = r; this.g[index] = g; this.b[index] = b; this.a[index] = a;
  }

  resize(capacity: number): void {
    this.r = resizeFloat32(this.r, capacity, 1);
    this.g = resizeFloat32(this.g, capacity, 1);
    this.b = resizeFloat32(this.b, capacity, 1);
    this.a = resizeFloat32(this.a, capacity, 1);
  }

  clear(): void { this.r.fill(1); this.g.fill(1); this.b.fill(1); this.a.fill(1); }

  swap(a: number, b: number): void {
    let t: number;
    t = this.r[a]; this.r[a] = this.r[b]; this.r[b] = t;
    t = this.g[a]; this.g[a] = this.g[b]; this.g[b] = t;
    t = this.b[a]; this.b[a] = this.b[b]; this.b[b] = t;
    t = this.a[a]; this.a[a] = this.a[b]; this.a[b] = t;
  }
}

export enum MeshTypeId {
  Box = 0,
  Player = 1,
  NPC = 2,
  Product = 3,
  Shelf = 4,
  Wall = 5,
  Floor = 6,
  Counter = 7,
  Truck = 8,
}

export class MeshTypeComponent implements ComponentStorage {
  type: Uint8Array;

  constructor(capacity: number) {
    this.type = new Uint8Array(capacity);
  }

  set(index: number, type: MeshTypeId): void { this.type[index] = type; }
  resize(capacity: number): void { this.type = resizeUint8(this.type, capacity); }
  clear(): void { this.type.fill(0); }
  swap(a: number, b: number): void { const t = this.type[a]; this.type[a] = this.type[b]; this.type[b] = t; }
}

export class NetworkIdComponent implements ComponentStorage {
  netId: Uint32Array;

  constructor(capacity: number) {
    this.netId = new Uint32Array(capacity);
  }

  set(index: number, id: number): void { this.netId[index] = id; }
  resize(capacity: number): void { this.netId = resizeUint32(this.netId, capacity); }
  clear(): void { this.netId.fill(0); }
  swap(a: number, b: number): void { const t = this.netId[a]; this.netId[a] = this.netId[b]; this.netId[b] = t; }
}

export enum AgentRole {
  None = 0,
  Shopper = 1,
  FactoryWorker = 2,
  TruckDriver = 3,
  ShelfStocker = 4,
  Cashier = 5,
  Manager = 6,
}

export enum AgentBehaviorState {
  Idle = 0,
  Walking = 1,
  Working = 2,
  Waiting = 3,
  Shopping = 4,
  Driving = 5,
}

export class AgentStateComponent implements ComponentStorage {
  role: Uint8Array;
  state: Uint8Array;
  targetX: Float32Array;
  targetZ: Float32Array;

  constructor(capacity: number) {
    this.role = new Uint8Array(capacity);
    this.state = new Uint8Array(capacity);
    this.targetX = new Float32Array(capacity);
    this.targetZ = new Float32Array(capacity);
  }

  set(index: number, role: AgentRole, state: AgentBehaviorState): void {
    this.role[index] = role;
    this.state[index] = state;
  }

  resize(capacity: number): void {
    this.role = resizeUint8(this.role, capacity);
    this.state = resizeUint8(this.state, capacity);
    this.targetX = resizeFloat32(this.targetX, capacity);
    this.targetZ = resizeFloat32(this.targetZ, capacity);
  }

  clear(): void {
    this.role.fill(0); this.state.fill(0);
    this.targetX.fill(0); this.targetZ.fill(0);
  }

  swap(a: number, b: number): void {
    let t: number;
    t = this.role[a]; this.role[a] = this.role[b]; this.role[b] = t;
    t = this.state[a]; this.state[a] = this.state[b]; this.state[b] = t;
    t = this.targetX[a]; this.targetX[a] = this.targetX[b]; this.targetX[b] = t;
    t = this.targetZ[a]; this.targetZ[a] = this.targetZ[b]; this.targetZ[b] = t;
  }
}

export class ProductComponent implements ComponentStorage {
  productType: Uint16Array;
  price: Float32Array;

  constructor(capacity: number) {
    this.productType = new Uint16Array(capacity);
    this.price = new Float32Array(capacity);
  }

  set(index: number, type: number, price: number): void {
    this.productType[index] = type; this.price[index] = price;
  }

  resize(capacity: number): void {
    const newType = new Uint16Array(capacity);
    newType.set(this.productType.subarray(0, Math.min(this.productType.length, capacity)));
    this.productType = newType;
    this.price = resizeFloat32(this.price, capacity);
  }

  clear(): void { this.productType.fill(0); this.price.fill(0); }

  swap(a: number, b: number): void {
    let t: number;
    t = this.productType[a]; this.productType[a] = this.productType[b]; this.productType[b] = t;
    t = this.price[a]; this.price[a] = this.price[b]; this.price[b] = t;
  }
}

export class ShelfComponent implements ComponentStorage {
  productType: Uint16Array;
  quantity: Uint16Array;
  maxQuantity: Uint16Array;

  constructor(capacity: number) {
    this.productType = new Uint16Array(capacity);
    this.quantity = new Uint16Array(capacity);
    this.maxQuantity = new Uint16Array(capacity);
  }

  set(index: number, productType: number, quantity: number, maxQuantity: number): void {
    this.productType[index] = productType;
    this.quantity[index] = quantity;
    this.maxQuantity[index] = maxQuantity;
  }

  resize(capacity: number): void {
    const r = (arr: Uint16Array) => {
      const out = new Uint16Array(capacity);
      out.set(arr.subarray(0, Math.min(arr.length, capacity)));
      return out;
    };
    this.productType = r(this.productType);
    this.quantity = r(this.quantity);
    this.maxQuantity = r(this.maxQuantity);
  }

  clear(): void { this.productType.fill(0); this.quantity.fill(0); this.maxQuantity.fill(0); }

  swap(a: number, b: number): void {
    let t: number;
    t = this.productType[a]; this.productType[a] = this.productType[b]; this.productType[b] = t;
    t = this.quantity[a]; this.quantity[a] = this.quantity[b]; this.quantity[b] = t;
    t = this.maxQuantity[a]; this.maxQuantity[a] = this.maxQuantity[b]; this.maxQuantity[b] = t;
  }
}

export class FactoryComponent implements ComponentStorage {
  recipeId: Uint16Array;
  progress: Float32Array;
  throughput: Float32Array;

  constructor(capacity: number) {
    this.recipeId = new Uint16Array(capacity);
    this.progress = new Float32Array(capacity);
    this.throughput = new Float32Array(capacity).fill(1);
  }

  set(index: number, recipeId: number, throughput: number): void {
    this.recipeId[index] = recipeId;
    this.progress[index] = 0;
    this.throughput[index] = throughput;
  }

  resize(capacity: number): void {
    const newRecipe = new Uint16Array(capacity);
    newRecipe.set(this.recipeId.subarray(0, Math.min(this.recipeId.length, capacity)));
    this.recipeId = newRecipe;
    this.progress = resizeFloat32(this.progress, capacity);
    this.throughput = resizeFloat32(this.throughput, capacity, 1);
  }

  clear(): void { this.recipeId.fill(0); this.progress.fill(0); this.throughput.fill(1); }

  swap(a: number, b: number): void {
    let t: number;
    t = this.recipeId[a]; this.recipeId[a] = this.recipeId[b]; this.recipeId[b] = t;
    t = this.progress[a]; this.progress[a] = this.progress[b]; this.progress[b] = t;
    t = this.throughput[a]; this.throughput[a] = this.throughput[b]; this.throughput[b] = t;
  }
}

export class PlayerInputComponent implements ComponentStorage {
  moveX: Float32Array;
  moveZ: Float32Array;
  interact: Uint8Array;

  constructor(capacity: number) {
    this.moveX = new Float32Array(capacity);
    this.moveZ = new Float32Array(capacity);
    this.interact = new Uint8Array(capacity);
  }

  set(index: number, mx: number, mz: number, interact: boolean): void {
    this.moveX[index] = mx; this.moveZ[index] = mz;
    this.interact[index] = interact ? 1 : 0;
  }

  resize(capacity: number): void {
    this.moveX = resizeFloat32(this.moveX, capacity);
    this.moveZ = resizeFloat32(this.moveZ, capacity);
    this.interact = resizeUint8(this.interact, capacity);
  }

  clear(): void { this.moveX.fill(0); this.moveZ.fill(0); this.interact.fill(0); }

  swap(a: number, b: number): void {
    let t: number;
    t = this.moveX[a]; this.moveX[a] = this.moveX[b]; this.moveX[b] = t;
    t = this.moveZ[a]; this.moveZ[a] = this.moveZ[b]; this.moveZ[b] = t;
    t = this.interact[a]; this.interact[a] = this.interact[b]; this.interact[b] = t;
  }
}

export class PathfindingComponent implements ComponentStorage {
  pathIndex: Uint16Array;
  pathLength: Uint16Array;
  // Path points stored externally in PathCache

  constructor(capacity: number) {
    this.pathIndex = new Uint16Array(capacity);
    this.pathLength = new Uint16Array(capacity);
  }

  set(index: number, pathIdx: number, pathLen: number): void {
    this.pathIndex[index] = pathIdx; this.pathLength[index] = pathLen;
  }

  resize(capacity: number): void {
    const r = (arr: Uint16Array) => {
      const out = new Uint16Array(capacity);
      out.set(arr.subarray(0, Math.min(arr.length, capacity)));
      return out;
    };
    this.pathIndex = r(this.pathIndex);
    this.pathLength = r(this.pathLength);
  }

  clear(): void { this.pathIndex.fill(0); this.pathLength.fill(0); }

  swap(a: number, b: number): void {
    let t: number;
    t = this.pathIndex[a]; this.pathIndex[a] = this.pathIndex[b]; this.pathIndex[b] = t;
    t = this.pathLength[a]; this.pathLength[a] = this.pathLength[b]; this.pathLength[b] = t;
  }
}

export class ContractComponent implements ComponentStorage {
  buyerEntity: Uint32Array;
  sellerEntity: Uint32Array;
  productType: Uint16Array;
  quantity: Uint16Array;
  pricePerUnit: Float32Array;
  remaining: Float32Array;

  constructor(capacity: number) {
    this.buyerEntity = new Uint32Array(capacity);
    this.sellerEntity = new Uint32Array(capacity);
    this.productType = new Uint16Array(capacity);
    this.quantity = new Uint16Array(capacity);
    this.pricePerUnit = new Float32Array(capacity);
    this.remaining = new Float32Array(capacity);
  }

  resize(capacity: number): void {
    this.buyerEntity = resizeUint32(this.buyerEntity, capacity);
    this.sellerEntity = resizeUint32(this.sellerEntity, capacity);
    const r = (arr: Uint16Array) => {
      const out = new Uint16Array(capacity);
      out.set(arr.subarray(0, Math.min(arr.length, capacity)));
      return out;
    };
    this.productType = r(this.productType);
    this.quantity = r(this.quantity);
    this.pricePerUnit = resizeFloat32(this.pricePerUnit, capacity);
    this.remaining = resizeFloat32(this.remaining, capacity);
  }

  clear(): void {
    this.buyerEntity.fill(0); this.sellerEntity.fill(0);
    this.productType.fill(0); this.quantity.fill(0);
    this.pricePerUnit.fill(0); this.remaining.fill(0);
  }

  swap(a: number, b: number): void {
    let t: number;
    t = this.buyerEntity[a]; this.buyerEntity[a] = this.buyerEntity[b]; this.buyerEntity[b] = t;
    t = this.sellerEntity[a]; this.sellerEntity[a] = this.sellerEntity[b]; this.sellerEntity[b] = t;
    t = this.productType[a]; this.productType[a] = this.productType[b]; this.productType[b] = t;
    t = this.quantity[a]; this.quantity[a] = this.quantity[b]; this.quantity[b] = t;
    t = this.pricePerUnit[a]; this.pricePerUnit[a] = this.pricePerUnit[b]; this.pricePerUnit[b] = t;
    t = this.remaining[a]; this.remaining[a] = this.remaining[b]; this.remaining[b] = t;
  }
}

export class LifetimeComponent implements ComponentStorage {
  remaining: Float32Array;

  constructor(capacity: number) {
    this.remaining = new Float32Array(capacity);
  }

  set(index: number, lifetime: number): void { this.remaining[index] = lifetime; }
  resize(capacity: number): void { this.remaining = resizeFloat32(this.remaining, capacity); }
  clear(): void { this.remaining.fill(0); }
  swap(a: number, b: number): void { const t = this.remaining[a]; this.remaining[a] = this.remaining[b]; this.remaining[b] = t; }
}

export class CollisionComponent implements ComponentStorage {
  halfW: Float32Array; // half-width on X
  halfH: Float32Array; // half-height on Y (vertical)
  halfD: Float32Array; // half-depth on Z
  isStatic: Uint8Array;

  constructor(capacity: number) {
    this.halfW = new Float32Array(capacity);
    this.halfH = new Float32Array(capacity);
    this.halfD = new Float32Array(capacity);
    this.isStatic = new Uint8Array(capacity);
  }

  set(index: number, hw: number, hh: number, hd: number, isStatic: boolean): void {
    this.halfW[index] = hw; this.halfH[index] = hh; this.halfD[index] = hd;
    this.isStatic[index] = isStatic ? 1 : 0;
  }

  resize(capacity: number): void {
    this.halfW = resizeFloat32(this.halfW, capacity);
    this.halfH = resizeFloat32(this.halfH, capacity);
    this.halfD = resizeFloat32(this.halfD, capacity);
    this.isStatic = resizeUint8(this.isStatic, capacity);
  }

  clear(): void { this.halfW.fill(0); this.halfH.fill(0); this.halfD.fill(0); this.isStatic.fill(0); }

  swap(a: number, b: number): void {
    let t: number;
    t = this.halfW[a]; this.halfW[a] = this.halfW[b]; this.halfW[b] = t;
    t = this.halfH[a]; this.halfH[a] = this.halfH[b]; this.halfH[b] = t;
    t = this.halfD[a]; this.halfD[a] = this.halfD[b]; this.halfD[b] = t;
    t = this.isStatic[a]; this.isStatic[a] = this.isStatic[b]; this.isStatic[b] = t;
  }
}
