/**
 * RenderBridgeSystem - Sync ECS entities to BoxRenderer instance buffer
 */

import type { System } from '../SystemRunner';
import type { World } from '../World';
import type { BoxRenderer } from '../../renderer/BoxRenderer';
import { ComponentType } from '../Components';

export class RenderBridgeSystem implements System {
  constructor(private boxes: BoxRenderer) {}

  update(_dt: number, world: World): void {
    const mask = ComponentType.Position3D | ComponentType.Scale | ComponentType.Color;
    let count = 0;

    world.forEach(mask, (_entity, index) => {
      this.boxes.setInstance(
        count,
        world.position.x[index],
        world.position.y[index],
        world.position.z[index],
        world.scale.x[index],
        world.scale.y[index],
        world.scale.z[index],
        world.color.r[index],
        world.color.g[index],
        world.color.b[index],
        world.color.a[index],
      );
      count++;
    });

    this.boxes.instanceCount = count;
  }
}
