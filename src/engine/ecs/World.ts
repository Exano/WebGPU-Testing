/**
 * World - Main ECS container with bit-masked queries
 */

import { EntityPool, Entity, INVALID_ENTITY } from './EntityPool';
import {
  ComponentType,
  Position3DComponent, Velocity3DComponent, RotationComponent, ScaleComponent,
  ColorComponent, MeshTypeComponent, NetworkIdComponent, AgentStateComponent,
  ProductComponent, ShelfComponent, FactoryComponent, PlayerInputComponent,
  PathfindingComponent, ContractComponent, LifetimeComponent, CollisionComponent,
  type ComponentStorage,
} from './Components';

export class World {
  private entities: EntityPool;
  private componentMasks: Uint32Array;
  private capacity: number;

  readonly position: Position3DComponent;
  readonly velocity: Velocity3DComponent;
  readonly rotation: RotationComponent;
  readonly scale: ScaleComponent;
  readonly color: ColorComponent;
  readonly meshType: MeshTypeComponent;
  readonly networkId: NetworkIdComponent;
  readonly agentState: AgentStateComponent;
  readonly product: ProductComponent;
  readonly shelf: ShelfComponent;
  readonly factory: FactoryComponent;
  readonly playerInput: PlayerInputComponent;
  readonly pathfinding: PathfindingComponent;
  readonly contract: ContractComponent;
  readonly lifetime: LifetimeComponent;
  readonly collision: CollisionComponent;

  private allStorages: ComponentStorage[];

  constructor(maxEntities: number = 131072) {
    this.capacity = maxEntities;
    this.entities = new EntityPool(maxEntities);
    this.componentMasks = new Uint32Array(maxEntities);

    this.position = new Position3DComponent(maxEntities);
    this.velocity = new Velocity3DComponent(maxEntities);
    this.rotation = new RotationComponent(maxEntities);
    this.scale = new ScaleComponent(maxEntities);
    this.color = new ColorComponent(maxEntities);
    this.meshType = new MeshTypeComponent(maxEntities);
    this.networkId = new NetworkIdComponent(maxEntities);
    this.agentState = new AgentStateComponent(maxEntities);
    this.product = new ProductComponent(maxEntities);
    this.shelf = new ShelfComponent(maxEntities);
    this.factory = new FactoryComponent(maxEntities);
    this.playerInput = new PlayerInputComponent(maxEntities);
    this.pathfinding = new PathfindingComponent(maxEntities);
    this.contract = new ContractComponent(maxEntities);
    this.lifetime = new LifetimeComponent(maxEntities);
    this.collision = new CollisionComponent(maxEntities);

    this.allStorages = [
      this.position, this.velocity, this.rotation, this.scale,
      this.color, this.meshType, this.networkId, this.agentState,
      this.product, this.shelf, this.factory, this.playerInput,
      this.pathfinding, this.contract, this.lifetime, this.collision,
    ];
  }

  createEntity(): Entity {
    const entity = this.entities.create();
    this.componentMasks[entity] = 0;
    return entity;
  }

  destroyEntity(entity: Entity): boolean {
    if (!this.entities.has(entity)) return false;

    const destroyedIndex = this.entities.getDenseIndex(entity);
    const lastIndex = this.entities.getCount() - 1;

    if (destroyedIndex !== lastIndex) {
      for (const storage of this.allStorages) {
        storage.swap(destroyedIndex, lastIndex);
      }
    }

    this.componentMasks[entity] = 0;
    return this.entities.destroy(entity);
  }

  hasEntity(entity: Entity): boolean {
    return this.entities.has(entity);
  }

  getEntityCount(): number {
    return this.entities.getCount();
  }

  hasComponent(entity: Entity, type: ComponentType): boolean {
    return (this.componentMasks[entity] & type) !== 0;
  }

  hasComponents(entity: Entity, mask: number): boolean {
    return (this.componentMasks[entity] & mask) === mask;
  }

  addComponent(entity: Entity, type: ComponentType): void {
    this.componentMasks[entity] |= type;
  }

  removeComponent(entity: Entity, type: ComponentType): void {
    this.componentMasks[entity] &= ~type;
  }

  getIndex(entity: Entity): number {
    return this.entities.getDenseIndex(entity);
  }

  getMask(entity: Entity): number {
    return this.componentMasks[entity];
  }

  query(requiredMask: number, excludedMask: number = 0, out?: Entity[]): Entity[] {
    const results = out ?? [];
    results.length = 0;
    this.entities.forEach((entity) => {
      const mask = this.componentMasks[entity];
      if ((mask & requiredMask) === requiredMask && (mask & excludedMask) === 0) {
        results.push(entity);
      }
    });
    return results;
  }

  forEach(requiredMask: number, callback: (entity: Entity, index: number) => void, excludedMask: number = 0): void {
    this.entities.forEach((entity, index) => {
      const mask = this.componentMasks[entity];
      if ((mask & requiredMask) === requiredMask && (mask & excludedMask) === 0) {
        callback(entity, index);
      }
    });
  }

  clear(): void {
    this.entities.clear();
    this.componentMasks.fill(0);
    for (const storage of this.allStorages) storage.clear();
  }
}

export { INVALID_ENTITY } from './EntityPool';
export type { Entity } from './EntityPool';
export { ComponentType } from './Components';
