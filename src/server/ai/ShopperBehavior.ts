/**
 * ShopperBehavior - Enter -> browse aisles -> pick items -> checkout -> leave
 */

import { Sequence, Selector, Action, Wait, Repeater, BTStatus, type BTNode } from './BehaviorTree';
import { STORE_WIDTH, STORE_DEPTH } from '../../shared/constants';

export function createShopperBT(): BTNode {
  return new Sequence([
    // Walk to entrance
    new Action((_entity, ctx) => {
      return walkToward(ctx, 0, STORE_DEPTH / 2 - 2) ? BTStatus.Success : BTStatus.Running;
    }),
    // Browse 2-4 aisles
    new Repeater(
      new Sequence([
        new Action((_entity, ctx) => {
          // Pick random aisle position
          if (!ctx.agentData.browseTarget) {
            const row = Math.floor(Math.random() * 8);
            const seg = Math.floor(Math.random() * 3);
            const startX = -STORE_WIDTH / 2 + 5;
            const rowSpacing = (STORE_WIDTH - 10) / 8;
            ctx.agentData.browseTarget = {
              x: startX + row * rowSpacing + rowSpacing / 2,
              z: -STORE_DEPTH / 2 + 5 + seg * 6,
            };
          }
          const t = ctx.agentData.browseTarget;
          if (walkToward(ctx, t.x, t.z)) {
            ctx.agentData.browseTarget = null;
            return BTStatus.Success;
          }
          return BTStatus.Running;
        }),
        new Wait(1 + Math.random() * 2), // Browse shelf
      ]),
      2 + Math.floor(Math.random() * 3)
    ),
    // Walk to checkout
    new Action((_entity, ctx) => {
      return walkToward(ctx, -3 + Math.floor(Math.random() * 2) * 6, STORE_DEPTH / 2 - 3) ? BTStatus.Success : BTStatus.Running;
    }),
    new Wait(2 + Math.random() * 3), // Wait at checkout
    // Leave store
    new Action((_entity, ctx) => {
      return walkToward(ctx, 0, STORE_DEPTH / 2 + 2) ? BTStatus.Success : BTStatus.Running;
    }),
  ]);
}

function walkToward(ctx: any, targetX: number, targetZ: number): boolean {
  const dx = targetX - ctx.x;
  const dz = targetZ - ctx.z;
  const dist = Math.sqrt(dx * dx + dz * dz);

  if (dist < 0.5) return true;

  const speed = ctx.speed * ctx.dt;
  const nx = dx / dist;
  const nz = dz / dist;
  ctx.x += nx * Math.min(speed, dist);
  ctx.z += nz * Math.min(speed, dist);
  return false;
}
