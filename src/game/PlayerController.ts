/**
 * PlayerController - WASD movement relative to camera facing, collision
 */

import type { World } from '../engine/ecs/World';
import type { InputManager } from '../engine/input/InputManager';
import type { Camera3D } from '../engine/renderer/Camera3D';
import { SimpleCollision } from '../engine/collision/SimpleCollision';
import { ComponentType, MeshTypeId } from '../engine/ecs/Components';
import { PLAYER_SPEED } from '../shared/constants';
import type { Entity } from '../engine/ecs/EntityPool';

export class PlayerController {
  readonly entity: Entity;
  private collision = new SimpleCollision();

  constructor(world: World, spawnX: number, spawnZ: number) {
    this.entity = world.createEntity();
    const idx = world.getIndex(this.entity);

    world.addComponent(this.entity, ComponentType.Position3D);
    world.position.set(idx, spawnX, 0.9, spawnZ);

    world.addComponent(this.entity, ComponentType.Scale);
    world.scale.set(idx, 0.6, 1.8, 0.6);

    world.addComponent(this.entity, ComponentType.Color);
    world.color.set(idx, 0.2, 0.6, 1.0, 1);

    world.addComponent(this.entity, ComponentType.MeshType);
    world.meshType.set(idx, MeshTypeId.Player);

    world.addComponent(this.entity, ComponentType.PlayerInput);
    world.addComponent(this.entity, ComponentType.Velocity3D);
  }

  update(dt: number, world: World, input: InputManager, camera: Camera3D): void {
    // Get movement input
    let mx = 0, mz = 0;
    if (input.isKeyDown('KeyW') || input.isKeyDown('ArrowUp')) mz -= 1;
    if (input.isKeyDown('KeyS') || input.isKeyDown('ArrowDown')) mz += 1;
    if (input.isKeyDown('KeyA') || input.isKeyDown('ArrowLeft')) mx -= 1;
    if (input.isKeyDown('KeyD') || input.isKeyDown('ArrowRight')) mx += 1;

    // Normalize diagonal movement
    const len = Math.sqrt(mx * mx + mz * mz);
    if (len > 0) { mx /= len; mz /= len; }

    // Transform relative to camera facing (XZ plane)
    const camForwardX = -Math.sin(camera.yaw);
    const camForwardZ = -Math.cos(camera.yaw);
    const camRightX = Math.cos(camera.yaw);
    const camRightZ = -Math.sin(camera.yaw);

    const worldMX = mx * camRightX + mz * camForwardX;
    const worldMZ = mx * camRightZ + mz * camForwardZ;

    // Apply movement
    const idx = world.getIndex(this.entity);
    world.position.x[idx] += worldMX * PLAYER_SPEED * dt;
    world.position.z[idx] += worldMZ * PLAYER_SPEED * dt;

    // Resolve collisions
    this.collision.resolve(world, this.entity);

    // Update camera target to follow player
    camera.target[0] = world.position.x[idx];
    camera.target[1] = 1.5;
    camera.target[2] = world.position.z[idx];
  }
}
