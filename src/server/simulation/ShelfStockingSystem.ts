/**
 * ShelfStockingSystem - Move products from warehouse to shelves
 */

import type { PlayerEconomy } from './EconomyEngine';
import { PRODUCTS } from '../../shared/economy/ProductDefinitions';

export class ShelfStockingSystem {
  private maxShelfStock = 50;

  tick(_dt: number, econ: PlayerEconomy): number {
    let stocked = 0;

    for (let i = 0; i < PRODUCTS.length; i++) {
      const available = econ.products[i];
      const space = this.maxShelfStock - econ.shelfStock[i];

      if (available > 0 && space > 0) {
        const toStock = Math.min(available, space, 5); // Stock up to 5 per tick
        econ.shelfStock[i] += toStock;
        econ.products[i] -= toStock;
        stocked += toStock;
      }
    }

    return stocked;
  }
}
