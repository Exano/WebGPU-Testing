/**
 * ManagerBehavior - Patrol store -> supervise -> respond to events
 */

import { Sequence, Action, Wait, Repeater, BTStatus, type BTNode } from './BehaviorTree';
import { STORE_WIDTH, STORE_DEPTH } from '../../shared/constants';

export function createManagerBT(): BTNode {
  const patrolPoints = [
    { x: -STORE_WIDTH / 4, z: 0 },
    { x: STORE_WIDTH / 4, z: 0 },
    { x: 0, z: STORE_DEPTH / 4 },
    { x: 0, z: -STORE_DEPTH / 4 },
  ];

  let pointIdx = 0;

  return new Repeater(
    new Sequence([
      // Walk to next patrol point
      new Action((_entity, ctx) => {
        const target = patrolPoints[pointIdx % patrolPoints.length];
        const dx = target.x - ctx.x, dz = target.z - ctx.z;
        const dist = Math.sqrt(dx * dx + dz * dz);
        if (dist < 0.5) {
          pointIdx++;
          return BTStatus.Success;
        }
        const speed = ctx.speed * ctx.dt;
        ctx.x += (dx / dist) * Math.min(speed, dist);
        ctx.z += (dz / dist) * Math.min(speed, dist);
        return BTStatus.Running;
      }),
      // Supervise (pause)
      new Wait(2 + Math.random() * 3),
    ]),
    0
  );
}
