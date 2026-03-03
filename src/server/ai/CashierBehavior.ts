/**
 * CashierBehavior - Wait at register -> process customers -> idle
 */

import { Sequence, Action, Wait, Repeater, BTStatus, type BTNode } from './BehaviorTree';
import { STORE_DEPTH } from '../../shared/constants';

export function createCashierBT(registerIndex: number): BTNode {
  const registerX = -3 + registerIndex * 6;
  const registerZ = STORE_DEPTH / 2 - 3;

  return new Repeater(
    new Sequence([
      // Walk to register
      new Action((_entity, ctx) => {
        const dx = registerX - ctx.x, dz = registerZ - ctx.z;
        const dist = Math.sqrt(dx * dx + dz * dz);
        if (dist < 0.5) return BTStatus.Success;
        const speed = ctx.speed * ctx.dt;
        ctx.x += (dx / dist) * Math.min(speed, dist);
        ctx.z += (dz / dist) * Math.min(speed, dist);
        return BTStatus.Running;
      }),
      // Wait for customers
      new Wait(3 + Math.random() * 5),
      // Process (just wait)
      new Wait(2 + Math.random() * 2),
    ]),
    0
  );
}
