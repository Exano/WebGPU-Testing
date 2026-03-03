/**
 * SimpleCollision - Player vs static collidables with push-out resolution
 */

import { aabbFromCenter, aabbPushOutXZ, type AABB } from './AABB';
import type { World } from '../ecs/World';
import { ComponentType } from '../ecs/Components';

export class SimpleCollision {
  /** Resolve player entity against all static collision entities */
  resolve(world: World, playerEntity: number): void {
    const pi = world.getIndex(playerEntity);
    const px = world.position.x[pi];
    const py = world.position.y[pi];
    const pz = world.position.z[pi];

    // Player collision box (0.3 half-width, 0.9 half-height, 0.3 half-depth)
    const playerAABB = aabbFromCenter(px, py, pz, 0.3, 0.9, 0.3);

    const mask = ComponentType.Position3D | ComponentType.Collision;
    let newX = px;
    let newZ = pz;

    world.forEach(mask, (entity, index) => {
      if (entity === playerEntity) return;
      if (!world.collision.isStatic[index]) return;

      const ox = world.position.x[index];
      const oy = world.position.y[index];
      const oz = world.position.z[index];
      const hw = world.collision.halfW[index];
      const hh = world.collision.halfH[index];
      const hd = world.collision.halfD[index];

      const obstAABB = aabbFromCenter(ox, oy, oz, hw, hh, hd);
      const moverAABB = aabbFromCenter(newX, py, newZ, 0.3, 0.9, 0.3);

      const push = aabbPushOutXZ(moverAABB, obstAABB);
      if (push) {
        newX += push.dx;
        newZ += push.dz;
      }
    });

    world.position.x[pi] = newX;
    world.position.z[pi] = newZ;
  }
}
