/**
 * EconomyEngine - Master controller at 1Hz: demand, contracts, factory ticks
 */

import { RESOURCE_COUNT, RESOURCE_BASE_PRICES, type Resource } from '../../shared/economy/ResourceTypes';
import { PRODUCTS } from '../../shared/economy/ProductDefinitions';
import { RECIPES } from '../../shared/economy/RecipeDefinitions';
import { calculateDemand, getDefaultDemand, type DemandParams } from '../../shared/economy/DemandCurves';
import { FactorySimulation } from './FactorySimulation';
import { MarketPricing } from './MarketPricing';
import { ContractSystem } from './ContractSystem';

export interface PlayerEconomy {
  money: number;
  resources: Float64Array; // indexed by Resource enum
  products: Float64Array;  // indexed by product id
  factories: FactorySimulation[];
  prices: Float64Array;    // player-set prices per product
  shelfStock: Float64Array; // current stock on shelves
}

export class EconomyEngine {
  private players = new Map<number, PlayerEconomy>();
  readonly market: MarketPricing;
  readonly contracts: ContractSystem;
  private demandParams: DemandParams[] = [];
  private gameTime = 0;

  constructor() {
    this.market = new MarketPricing();
    this.contracts = new ContractSystem();

    // Initialize demand params per product
    for (const prod of PRODUCTS) {
      this.demandParams.push(getDefaultDemand(prod.category));
    }
  }

  createPlayerEconomy(playerId: number): PlayerEconomy {
    const econ: PlayerEconomy = {
      money: 10000,
      resources: new Float64Array(RESOURCE_COUNT),
      products: new Float64Array(PRODUCTS.length),
      factories: [],
      prices: new Float64Array(PRODUCTS.length),
      shelfStock: new Float64Array(PRODUCTS.length),
    };

    // Set default prices
    for (let i = 0; i < PRODUCTS.length; i++) {
      econ.prices[i] = PRODUCTS[i].basePrice;
    }

    // Give starting resources
    for (let i = 0; i < RESOURCE_COUNT; i++) {
      econ.resources[i] = 50;
    }

    // Start with one factory
    econ.factories.push(new FactorySimulation(0)); // Recipe 0 (Wooden Chair)

    this.players.set(playerId, econ);
    return econ;
  }

  getPlayerEconomy(playerId: number): PlayerEconomy | undefined {
    return this.players.get(playerId);
  }

  /** Called at 1Hz */
  tick(dt: number): void {
    this.gameTime += dt;

    // Update seasonal modifiers
    const season = Math.sin(this.gameTime * 0.01) * 0.3 + 1.0;
    for (const params of this.demandParams) {
      params.seasonal = season;
    }

    // Process each player's economy
    for (const [playerId, econ] of this.players) {
      // Tick factories
      for (const factory of econ.factories) {
        const produced = factory.tick(dt, econ.resources);
        if (produced) {
          const recipe = RECIPES[factory.recipeId];
          econ.products[recipe.outputProductId] += recipe.outputQuantity;
        }
      }

      // Auto-stock shelves from products
      for (let i = 0; i < PRODUCTS.length; i++) {
        const available = econ.products[i];
        const maxShelf = 50;
        const toStock = Math.min(available, maxShelf - econ.shelfStock[i]);
        if (toStock > 0) {
          econ.shelfStock[i] += toStock;
          econ.products[i] -= toStock;
        }
      }

      // Process demand / sales
      for (let i = 0; i < PRODUCTS.length; i++) {
        if (econ.shelfStock[i] <= 0) continue;
        const demand = calculateDemand(econ.prices[i], PRODUCTS[i].basePrice, this.demandParams[i]);
        const sold = Math.min(econ.shelfStock[i], demand * dt);
        if (sold > 0) {
          econ.shelfStock[i] -= sold;
          econ.money += sold * econ.prices[i];
        }
      }

      // Update market pricing
      this.market.updatePrices(econ.prices, econ.shelfStock);
    }

    // Process contracts
    this.contracts.tick(dt, this.players);
  }

  removePlayer(playerId: number): void {
    this.players.delete(playerId);
  }
}
