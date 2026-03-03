/**
 * WorkerBehavior - Go to station -> produce -> take break -> repeat
 */

import { Sequence, Action, Wait, Repeater, BTStatus, type BTNode } from './BehaviorTree';

export function createWorkerBT(stationX: number, stationZ: number): BTNode {
  return new Repeater(
    new Sequence([
      // Walk to station
      new Action((_entity, ctx) => {
        const dx = stationX - ctx.x;
        const dz = stationZ - ctx.z;
        const dist = Math.sqrt(dx * dx + dz * dz);
        if (dist < 0.5) return BTStatus.Success;
        const speed = ctx.speed * ctx.dt;
        ctx.x += (dx / dist) * Math.min(speed, dist);
        ctx.z += (dz / dist) * Math.min(speed, dist);
        return BTStatus.Running;
      }),
      // Work
      new Wait(5 + Math.random() * 5),
      // Take break - wander a bit
      new Action((_entity, ctx) => {
        if (!ctx.agentData.breakTarget) {
          ctx.agentData.breakTarget = {
            x: stationX + (Math.random() - 0.5) * 4,
            z: stationZ + (Math.random() - 0.5) * 4,
          };
        }
        const t = ctx.agentData.breakTarget;
        const dx = t.x - ctx.x, dz = t.z - ctx.z;
        const dist = Math.sqrt(dx * dx + dz * dz);
        if (dist < 0.5) { ctx.agentData.breakTarget = null; return BTStatus.Success; }
        const speed = ctx.speed * ctx.dt;
        ctx.x += (dx / dist) * Math.min(speed, dist);
        ctx.z += (dz / dist) * Math.min(speed, dist);
        return BTStatus.Running;
      }),
      new Wait(2 + Math.random() * 2),
    ]),
    0 // repeat forever
  );
}
