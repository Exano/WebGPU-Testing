/**
 * NetworkSyncSystem - Client-side prediction + server reconciliation
 *
 * Local player: trusts client prediction fully. Only corrects when
 * server disagrees significantly (wall collision, teleport, etc).
 *
 * Remote entities: snapshot interpolation via InterpolationBuffer
 * (renders in the past using server timestamps).
 */

import type { World, Entity } from '../../engine/ecs/World';
import { ComponentType, MeshTypeId } from '../../engine/ecs/Components';
import { NetworkClient, type NetworkEvent } from './NetworkClient';
import { InterpolationBuffer } from './Interpolation';

// Only correct local player if server position differs by more than this.
// Normal movement timing drift is well under this. This only fires when
// the server rejects a move (collision, boundary, etc).
const CORRECTION_THRESHOLD = 2.0;

// Above this, snap immediately (teleport/respawn)
const SNAP_THRESHOLD = 8.0;

export class NetworkSyncSystem {
  private netIdToEntity = new Map<number, Entity>();
  private interpolation = new InterpolationBuffer();

  // Server reconciliation for local player
  private serverPos = { x: 0, y: 0, z: 0 };
  private hasServerPos = false;
  private localPlayerEntity: Entity = -1;

  constructor(
    private client: NetworkClient,
    private world: World,
    private localPlayerNetId: () => number,
  ) {}

  /** Set the local player entity for server reconciliation */
  setLocalPlayerEntity(entity: Entity): void {
    this.localPlayerEntity = entity;
  }

  update(): void {
    const events = this.client.pollEvents();

    for (const event of events) {
      switch (event.type) {
        case 'spawn':
          this.handleSpawn(event.data);
          break;
        case 'destroy':
          this.handleDestroy(event.data.netId);
          break;
        case 'delta':
          this.handleDelta(event.data.entries, event.data.serverTimestamp);
          break;
      }
    }

    // Apply interpolated positions to remote entities
    for (const [netId, entity] of this.netIdToEntity) {
      if (netId === this.localPlayerNetId()) continue;
      const pos = this.interpolation.get(netId);
      if (pos) {
        const idx = this.world.getIndex(entity);
        this.world.position.x[idx] = pos.x;
        this.world.position.y[idx] = pos.y;
        this.world.position.z[idx] = pos.z;
      }
    }

    // Server reconciliation for local player:
    // Trust client prediction. Only correct on significant disagreement.
    if (this.hasServerPos && this.localPlayerEntity >= 0) {
      const idx = this.world.getIndex(this.localPlayerEntity);
      const dx = this.serverPos.x - this.world.position.x[idx];
      const dy = this.serverPos.y - this.world.position.y[idx];
      const dz = this.serverPos.z - this.world.position.z[idx];
      const error = Math.sqrt(dx * dx + dy * dy + dz * dz);

      if (error > SNAP_THRESHOLD) {
        // Teleport snap
        this.world.position.x[idx] = this.serverPos.x;
        this.world.position.y[idx] = this.serverPos.y;
        this.world.position.z[idx] = this.serverPos.z;
      } else if (error > CORRECTION_THRESHOLD) {
        // Server rejected our movement — smooth correction over a few frames
        // Move 30% of the way each time this triggers (which is once per server tick)
        this.world.position.x[idx] += dx * 0.3;
        this.world.position.y[idx] += dy * 0.3;
        this.world.position.z[idx] += dz * 0.3;
      }
      // Below CORRECTION_THRESHOLD: do nothing, trust the client
    }

    this.interpolation.pruneOld();
  }

  private handleSpawn(data: any): void {
    if (this.netIdToEntity.has(data.netId)) return;

    const entity = this.world.createEntity();
    const idx = this.world.getIndex(entity);

    this.world.addComponent(entity, ComponentType.Position3D);
    this.world.position.set(idx, data.x, data.y, data.z);

    this.world.addComponent(entity, ComponentType.Scale);
    this.world.scale.set(idx, data.sx, data.sy, data.sz);

    this.world.addComponent(entity, ComponentType.Color);
    this.world.color.set(idx, data.r, data.g, data.b, data.a);

    this.world.addComponent(entity, ComponentType.MeshType);
    this.world.meshType.set(idx, MeshTypeId.Player);

    this.world.addComponent(entity, ComponentType.NetworkId);
    this.world.networkId.set(idx, data.netId);

    this.netIdToEntity.set(data.netId, entity);
  }

  private handleDestroy(netId: number): void {
    const entity = this.netIdToEntity.get(netId);
    if (entity === undefined) return;
    this.world.destroyEntity(entity);
    this.netIdToEntity.delete(netId);
    this.interpolation.remove(netId);
  }

  private handleDelta(entries: { netId: number; x: number; y: number; z: number }[], serverTimestamp: number): void {
    for (const entry of entries) {
      if (entry.netId === this.localPlayerNetId()) {
        // Store server-authoritative position (checked in update() above threshold only)
        this.serverPos.x = entry.x;
        this.serverPos.y = entry.y;
        this.serverPos.z = entry.z;
        this.hasServerPos = true;
      } else {
        // Remote entity — feed into interpolation buffer
        this.interpolation.push(entry.netId, entry.x, entry.y, entry.z, serverTimestamp);
      }
    }
  }

  getEntityForNetId(netId: number): Entity | undefined {
    return this.netIdToEntity.get(netId);
  }
}
