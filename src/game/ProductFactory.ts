/**
 * ProductFactory - Fill shelves with small colored product boxes
 */

import { World } from '../engine/ecs/World';
import { ComponentType, MeshTypeId } from '../engine/ecs/Components';
import { STORE_WIDTH, STORE_DEPTH } from '../shared/constants';

// Product colors by category
const PRODUCT_COLORS: [number, number, number][] = [
  [0.9, 0.3, 0.3], // Red - Food
  [0.3, 0.9, 0.3], // Green - Organic
  [0.3, 0.3, 0.9], // Blue - Electronics
  [0.9, 0.9, 0.3], // Yellow - Household
  [0.9, 0.5, 0.2], // Orange - Beverages
  [0.7, 0.3, 0.9], // Purple - Personal care
  [0.3, 0.9, 0.9], // Cyan - Cleaning
  [0.9, 0.6, 0.7], // Pink - Cosmetics
];

export function fillShelves(world: World): number {
  const W = STORE_WIDTH;
  const D = STORE_DEPTH;
  const shelfRows = 8;
  const startX = -W / 2 + 5;
  const rowSpacing = (W - 10) / shelfRows;
  let productCount = 0;

  for (let row = 0; row < shelfRows; row++) {
    const rx = startX + row * rowSpacing + rowSpacing / 2;
    const colorIdx = row % PRODUCT_COLORS.length;
    const [pr, pg, pb] = PRODUCT_COLORS[colorIdx];

    for (let seg = 0; seg < 3; seg++) {
      const sz = -D / 2 + 5 + seg * 6;

      // Products on shelf: small boxes in a grid pattern
      for (let px = -1; px <= 1; px++) {
        for (let pz = 0; pz < 3; pz++) {
          for (let py = 0; py < 2; py++) {
            const e = world.createEntity();
            const idx = world.getIndex(e);

            world.addComponent(e, ComponentType.Position3D);
            world.position.set(idx,
              rx + px * 0.35,
              0.3 + py * 0.35,
              sz + (pz - 1) * 0.35
            );

            world.addComponent(e, ComponentType.Scale);
            world.scale.set(idx, 0.25, 0.25, 0.25);

            world.addComponent(e, ComponentType.Color);
            // Slight variation per product
            world.color.set(idx,
              pr + (Math.random() - 0.5) * 0.1,
              pg + (Math.random() - 0.5) * 0.1,
              pb + (Math.random() - 0.5) * 0.1,
              1
            );

            world.addComponent(e, ComponentType.MeshType);
            world.meshType.set(idx, MeshTypeId.Product);

            world.addComponent(e, ComponentType.Product);
            world.product.set(idx, row * 10 + seg, 1 + Math.random() * 10);

            productCount++;
          }
        }
      }
    }
  }

  return productCount;
}
