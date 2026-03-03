/**
 * StoreLayout - Generate store entities: floor, walls, shelf rows, checkout, door
 */

import { World } from '../engine/ecs/World';
import { ComponentType, MeshTypeId } from '../engine/ecs/Components';
import { STORE_WIDTH, STORE_DEPTH, WALL_HEIGHT } from '../shared/constants';

export function createStore(world: World): void {
  const W = STORE_WIDTH;
  const D = STORE_DEPTH;
  const H = WALL_HEIGHT;
  const wallThick = 0.3;

  // Floor
  createBox(world, 0, -0.05, 0, W / 2, 0.05, D / 2, 0.2, 0.2, 0.22, MeshTypeId.Floor, false);

  // Walls - back
  createBox(world, 0, H / 2, -D / 2, W / 2, H / 2, wallThick / 2, 0.35, 0.35, 0.38, MeshTypeId.Wall, true);
  // Walls - left
  createBox(world, -W / 2, H / 2, 0, wallThick / 2, H / 2, D / 2, 0.35, 0.35, 0.38, MeshTypeId.Wall, true);
  // Walls - right
  createBox(world, W / 2, H / 2, 0, wallThick / 2, H / 2, D / 2, 0.35, 0.35, 0.38, MeshTypeId.Wall, true);
  // Walls - front left (with door gap)
  createBox(world, -W / 2 + 6, H / 2, D / 2, 6, H / 2, wallThick / 2, 0.35, 0.35, 0.38, MeshTypeId.Wall, true);
  // Walls - front right (with door gap)
  createBox(world, W / 2 - 6, H / 2, D / 2, 6, H / 2, wallThick / 2, 0.35, 0.35, 0.38, MeshTypeId.Wall, true);

  // 8 shelf rows - positioned in a grid
  const shelfRows = 8;
  const shelfWidth = 3.0;
  const shelfHeight = 1.8;
  const shelfDepth = 0.5;
  const startX = -W / 2 + 5;
  const rowSpacing = (W - 10) / shelfRows;

  for (let row = 0; row < shelfRows; row++) {
    const rx = startX + row * rowSpacing + rowSpacing / 2;

    // Each row has 3 shelf segments along Z
    for (let seg = 0; seg < 3; seg++) {
      const sz = -D / 2 + 5 + seg * 6;

      createBox(world, rx, shelfHeight / 2, sz,
                shelfWidth / 2, shelfHeight / 2, shelfDepth / 2,
                0.45, 0.35, 0.25, MeshTypeId.Shelf, true);
    }
  }

  // Checkout counters (2 at front)
  for (let i = 0; i < 2; i++) {
    const cx = -3 + i * 6;
    const cz = D / 2 - 3;
    createBox(world, cx, 0.5, cz, 1.5, 0.5, 0.4, 0.5, 0.5, 0.55, MeshTypeId.Counter, true);
  }
}

function createBox(
  world: World,
  x: number, y: number, z: number,
  hw: number, hh: number, hd: number,
  r: number, g: number, b: number,
  meshType: MeshTypeId,
  isStatic: boolean,
): number {
  const e = world.createEntity();
  const idx = world.getIndex(e);

  world.addComponent(e, ComponentType.Position3D);
  world.position.set(idx, x, y, z);

  world.addComponent(e, ComponentType.Scale);
  world.scale.set(idx, hw * 2, hh * 2, hd * 2);

  world.addComponent(e, ComponentType.Color);
  world.color.set(idx, r, g, b, 1);

  world.addComponent(e, ComponentType.MeshType);
  world.meshType.set(idx, meshType);

  if (isStatic) {
    world.addComponent(e, ComponentType.Collision);
    world.collision.set(idx, hw, hh, hd, true);
  }

  return e;
}
