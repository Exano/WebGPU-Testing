/**
 * RecipeDefinitions - Input -> output recipes with production time
 */

import { Resource } from './ResourceTypes';

export interface Recipe {
  id: number;
  name: string;
  inputs: { resource: Resource; quantity: number }[];
  outputProductId: number;
  outputQuantity: number;
  productionTime: number; // seconds
}

export const RECIPES: Recipe[] = [
  {
    id: 0, name: 'Wooden Chair',
    inputs: [{ resource: Resource.Wood, quantity: 3 }],
    outputProductId: 0, outputQuantity: 1, productionTime: 10,
  },
  {
    id: 1, name: 'Metal Can',
    inputs: [{ resource: Resource.Metal, quantity: 1 }],
    outputProductId: 1, outputQuantity: 10, productionTime: 5,
  },
  {
    id: 2, name: 'Plastic Container',
    inputs: [{ resource: Resource.Plastic, quantity: 2 }],
    outputProductId: 2, outputQuantity: 5, productionTime: 4,
  },
  {
    id: 3, name: 'T-Shirt',
    inputs: [{ resource: Resource.Fabric, quantity: 2 }, { resource: Resource.Chemical, quantity: 1 }],
    outputProductId: 3, outputQuantity: 3, productionTime: 8,
  },
  {
    id: 4, name: 'Glass Bottle',
    inputs: [{ resource: Resource.Glass, quantity: 2 }],
    outputProductId: 4, outputQuantity: 6, productionTime: 6,
  },
  {
    id: 5, name: 'Smartphone',
    inputs: [{ resource: Resource.Electronics, quantity: 3 }, { resource: Resource.Glass, quantity: 1 }, { resource: Resource.Metal, quantity: 1 }],
    outputProductId: 5, outputQuantity: 1, productionTime: 20,
  },
  {
    id: 6, name: 'Cleaning Spray',
    inputs: [{ resource: Resource.Chemical, quantity: 2 }, { resource: Resource.Plastic, quantity: 1 }],
    outputProductId: 6, outputQuantity: 4, productionTime: 6,
  },
  {
    id: 7, name: 'Notebook',
    inputs: [{ resource: Resource.Paper, quantity: 5 }],
    outputProductId: 7, outputQuantity: 10, productionTime: 3,
  },
  {
    id: 8, name: 'Rubber Tire',
    inputs: [{ resource: Resource.Rubber, quantity: 4 }, { resource: Resource.Metal, quantity: 1 }],
    outputProductId: 8, outputQuantity: 2, productionTime: 12,
  },
  {
    id: 9, name: 'Ceramic Mug',
    inputs: [{ resource: Resource.Ceramic, quantity: 2 }],
    outputProductId: 9, outputQuantity: 4, productionTime: 7,
  },
];
