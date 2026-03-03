/**
 * AgentProfiles - Role definitions, colors, speeds
 */

import { AgentRole } from '../../engine/ecs/Components';

export interface AgentProfile {
  role: AgentRole;
  speed: number;
  color: [number, number, number];
  scaleY: number;
}

export const AGENT_PROFILES: Record<AgentRole, AgentProfile> = {
  [AgentRole.None]: { role: AgentRole.None, speed: 0, color: [0.5, 0.5, 0.5], scaleY: 1.6 },
  [AgentRole.Shopper]: { role: AgentRole.Shopper, speed: 2.0, color: [0.5, 0.9, 0.5], scaleY: 1.7 },
  [AgentRole.FactoryWorker]: { role: AgentRole.FactoryWorker, speed: 1.8, color: [0.9, 0.6, 0.2], scaleY: 1.8 },
  [AgentRole.TruckDriver]: { role: AgentRole.TruckDriver, speed: 1.5, color: [0.9, 0.9, 0.3], scaleY: 1.7 },
  [AgentRole.ShelfStocker]: { role: AgentRole.ShelfStocker, speed: 2.2, color: [0.6, 0.4, 0.2], scaleY: 1.8 },
  [AgentRole.Cashier]: { role: AgentRole.Cashier, speed: 1.0, color: [0.9, 0.6, 0.7], scaleY: 1.7 },
  [AgentRole.Manager]: { role: AgentRole.Manager, speed: 1.5, color: [0.2, 0.2, 0.7], scaleY: 1.8 },
};
