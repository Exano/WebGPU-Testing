/**
 * ProductDefinitions - Product catalog
 */

export interface ProductDef {
  id: number;
  name: string;
  recipeId: number;
  basePrice: number;
  category: string;
  color: [number, number, number];
}

export const PRODUCTS: ProductDef[] = [
  { id: 0, name: 'Wooden Chair', recipeId: 0, basePrice: 25, category: 'Furniture', color: [0.6, 0.4, 0.2] },
  { id: 1, name: 'Metal Can', recipeId: 1, basePrice: 2, category: 'Food', color: [0.7, 0.7, 0.7] },
  { id: 2, name: 'Plastic Container', recipeId: 2, basePrice: 5, category: 'Household', color: [0.3, 0.6, 0.9] },
  { id: 3, name: 'T-Shirt', recipeId: 3, basePrice: 15, category: 'Clothing', color: [0.9, 0.3, 0.3] },
  { id: 4, name: 'Glass Bottle', recipeId: 4, basePrice: 3, category: 'Beverages', color: [0.5, 0.8, 0.5] },
  { id: 5, name: 'Smartphone', recipeId: 5, basePrice: 200, category: 'Electronics', color: [0.2, 0.2, 0.2] },
  { id: 6, name: 'Cleaning Spray', recipeId: 6, basePrice: 8, category: 'Cleaning', color: [0.4, 0.8, 0.9] },
  { id: 7, name: 'Notebook', recipeId: 7, basePrice: 4, category: 'Stationery', color: [0.9, 0.9, 0.7] },
  { id: 8, name: 'Rubber Tire', recipeId: 8, basePrice: 40, category: 'Automotive', color: [0.15, 0.15, 0.15] },
  { id: 9, name: 'Ceramic Mug', recipeId: 9, basePrice: 10, category: 'Kitchen', color: [0.8, 0.6, 0.4] },
];
