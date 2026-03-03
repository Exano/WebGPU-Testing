/**
 * StockerBehavior - Warehouse -> grab products -> stock shelves -> repeat
 */

import { Sequence, Action, Wait, Repeater, BTStatus, type BTNode } from './BehaviorTree';
import { STORE_WIDTH, STORE_DEPTH } from '../../shared/constants';

export function createStockerBT(): BTNode {
  const warehouseX = STORE_WIDTH / 2 - 2;
  const warehouseZ = -STORE_DEPTH / 2 + 2;

  return new Repeater(
    new Sequence([
      // Go to warehouse
      walkTo(warehouseX, warehouseZ),
      new Wait(1.5), // Grab products
      // Go to random shelf
      new Action((_entity, ctx) => {
        if (!ctx.agentData.shelfTarget) {
          const row = Math.floor(Math.random() * 8);
          const seg = Math.floor(Math.random() * 3);
          const startX = -STORE_WIDTH / 2 + 5;
          const rowSpacing = (STORE_WIDTH - 10) / 8;
          ctx.agentData.shelfTarget = {
            x: startX + row * rowSpacing + rowSpacing / 2,
            z: -STORE_DEPTH / 2 + 5 + seg * 6,
          };
        }
        const t = ctx.agentData.shelfTarget;
        const dx = t.x - ctx.x, dz = t.z - ctx.z;
        const dist = Math.sqrt(dx * dx + dz * dz);
        if (dist < 0.5) { ctx.agentData.shelfTarget = null; return BTStatus.Success; }
        const speed = ctx.speed * ctx.dt;
        ctx.x += (dx / dist) * Math.min(speed, dist);
        ctx.z += (dz / dist) * Math.min(speed, dist);
        return BTStatus.Running;
      }),
      new Wait(2), // Stock shelf
    ]),
    0
  );
}

function walkTo(tx: number, tz: number): BTNode {
  return new Action((_entity, ctx) => {
    const dx = tx - ctx.x, dz = tz - ctx.z;
    const dist = Math.sqrt(dx * dx + dz * dz);
    if (dist < 0.5) return BTStatus.Success;
    const speed = ctx.speed * ctx.dt;
    ctx.x += (dx / dist) * Math.min(speed, dist);
    ctx.z += (dz / dist) * Math.min(speed, dist);
    return BTStatus.Running;
  });
}
