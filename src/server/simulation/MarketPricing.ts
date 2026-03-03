/**
 * MarketPricing - Dynamic pricing: demand-driven, competitor-aware
 */

import { PRODUCTS } from '../../shared/economy/ProductDefinitions';

export class MarketPricing {
  private marketPrices: Float64Array;

  constructor() {
    this.marketPrices = new Float64Array(PRODUCTS.length);
    for (let i = 0; i < PRODUCTS.length; i++) {
      this.marketPrices[i] = PRODUCTS[i].basePrice;
    }
  }

  updatePrices(playerPrices: Float64Array, shelfStock: Float64Array): void {
    for (let i = 0; i < PRODUCTS.length; i++) {
      const basePrice = PRODUCTS[i].basePrice;
      const stock = shelfStock[i];

      // Low stock -> price increase, high stock -> price decrease
      let stockMultiplier = 1.0;
      if (stock < 10) {
        stockMultiplier = 1.0 + (10 - stock) * 0.05;
      } else if (stock > 40) {
        stockMultiplier = 1.0 - (stock - 40) * 0.02;
      }

      stockMultiplier = Math.max(0.5, Math.min(2.0, stockMultiplier));
      this.marketPrices[i] = basePrice * stockMultiplier;
    }
  }

  getMarketPrice(productId: number): number {
    return this.marketPrices[productId] ?? 0;
  }

  getAllPrices(): Float64Array {
    return this.marketPrices;
  }
}
