/**
 * DriverBehavior - Pickup cargo -> drive (timer) -> deliver
 */

import { Sequence, Action, Wait, Repeater, BTStatus, type BTNode } from './BehaviorTree';
import { STORE_DEPTH } from '../../shared/constants';

export function createDriverBT(): BTNode {
  const pickupZ = -STORE_DEPTH / 2 - 5;
  const deliverZ = STORE_DEPTH / 2 + 5;

  return new Repeater(
    new Sequence([
      // Drive to pickup (off-screen top)
      new Action((_entity, ctx) => {
        const dx = 15 - ctx.x, dz = pickupZ - ctx.z;
        const dist = Math.sqrt(dx * dx + dz * dz);
        if (dist < 1) return BTStatus.Success;
        const speed = ctx.speed * 2 * ctx.dt;
        ctx.x += (dx / dist) * Math.min(speed, dist);
        ctx.z += (dz / dist) * Math.min(speed, dist);
        return BTStatus.Running;
      }),
      new Wait(2), // Loading
      // Drive to delivery (off-screen bottom)
      new Action((_entity, ctx) => {
        const dx = -15 - ctx.x, dz = deliverZ - ctx.z;
        const dist = Math.sqrt(dx * dx + dz * dz);
        if (dist < 1) return BTStatus.Success;
        const speed = ctx.speed * 2 * ctx.dt;
        ctx.x += (dx / dist) * Math.min(speed, dist);
        ctx.z += (dz / dist) * Math.min(speed, dist);
        return BTStatus.Running;
      }),
      new Wait(2), // Unloading
    ]),
    0
  );
}
