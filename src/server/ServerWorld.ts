/**
 * ServerWorld - Server-side ECS world with network entity management
 */

import { World, Entity, ComponentType } from '../engine/ecs/World';
import { AgentRole, MeshTypeId } from '../engine/ecs/Components';

let nextNetId = 1;

export class ServerWorld {
  readonly world = new World();
  readonly netIdToEntity = new Map<number, Entity>();
  readonly entityToNetId = new Map<Entity, number>();

  createNetworkedEntity(): { entity: Entity; netId: number } {
    const entity = this.world.createEntity();
    const netId = nextNetId++;
    const idx = this.world.getIndex(entity);

    this.world.addComponent(entity, ComponentType.NetworkId);
    this.world.networkId.set(idx, netId);

    this.netIdToEntity.set(netId, entity);
    this.entityToNetId.set(entity, netId);

    return { entity, netId };
  }

  createPlayerEntity(name: string): { entity: Entity; netId: number } {
    const { entity, netId } = this.createNetworkedEntity();
    const idx = this.world.getIndex(entity);

    this.world.addComponent(entity, ComponentType.Position3D);
    this.world.position.set(idx, 0, 0.9, 12);

    this.world.addComponent(entity, ComponentType.Scale);
    this.world.scale.set(idx, 0.6, 1.8, 0.6);

    this.world.addComponent(entity, ComponentType.Color);
    this.world.color.set(idx, 0.2, 0.6, 1.0, 1);

    this.world.addComponent(entity, ComponentType.MeshType);
    this.world.meshType.set(idx, MeshTypeId.Player);

    this.world.addComponent(entity, ComponentType.Velocity3D);
    this.world.addComponent(entity, ComponentType.PlayerInput);

    return { entity, netId };
  }

  destroyNetworkedEntity(entity: Entity): void {
    const netId = this.entityToNetId.get(entity);
    if (netId !== undefined) {
      this.netIdToEntity.delete(netId);
      this.entityToNetId.delete(entity);
    }
    this.world.destroyEntity(entity);
  }

  /** Get all networked entities with position for delta updates */
  getNetworkedPositions(): { netId: number; x: number; y: number; z: number }[] {
    const results: { netId: number; x: number; y: number; z: number }[] = [];
    const mask = ComponentType.Position3D | ComponentType.NetworkId;

    this.world.forEach(mask, (entity, index) => {
      const netId = this.world.networkId.netId[index];
      results.push({
        netId,
        x: this.world.position.x[index],
        y: this.world.position.y[index],
        z: this.world.position.z[index],
      });
    });

    return results;
  }
}
