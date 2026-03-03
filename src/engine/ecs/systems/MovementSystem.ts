/**
 * MovementSystem - Position3D += Velocity3D * dt
 */

import type { System } from '../SystemRunner';
import type { World } from '../World';
import { ComponentType } from '../Components';

export class MovementSystem implements System {
  update(dt: number, world: World): void {
    const mask = ComponentType.Position3D | ComponentType.Velocity3D;

    world.forEach(mask, (entity, index) => {
      world.position.x[index] += world.velocity.x[index] * dt;
      world.position.y[index] += world.velocity.y[index] * dt;
      world.position.z[index] += world.velocity.z[index] * dt;
    });
  }
}
