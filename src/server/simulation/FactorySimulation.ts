/**
 * FactorySimulation - Progress += throughput * dt, consume inputs, produce outputs
 */

import { RECIPES } from '../../shared/economy/RecipeDefinitions';

export class FactorySimulation {
  recipeId: number;
  progress = 0;
  throughput = 1;
  active = true;

  constructor(recipeId: number) {
    this.recipeId = recipeId;
  }

  /** Tick factory. Returns true if a batch was produced. */
  tick(dt: number, resources: Float64Array): boolean {
    if (!this.active) return false;

    const recipe = RECIPES[this.recipeId];
    if (!recipe) return false;

    // Check if we have enough resources
    for (const input of recipe.inputs) {
      if (resources[input.resource] < input.quantity) {
        return false; // Not enough resources
      }
    }

    this.progress += this.throughput * dt;

    if (this.progress >= recipe.productionTime) {
      this.progress -= recipe.productionTime;

      // Consume inputs
      for (const input of recipe.inputs) {
        resources[input.resource] -= input.quantity;
      }

      return true; // Produced!
    }

    return false;
  }

  getProgressPercent(): number {
    const recipe = RECIPES[this.recipeId];
    if (!recipe) return 0;
    return Math.min(1, this.progress / recipe.productionTime);
  }
}
