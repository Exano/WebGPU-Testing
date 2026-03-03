/**
 * DemandCurves - Price elasticity, saturation, seasonal modifiers
 */

export interface DemandParams {
  elasticity: number;   // 0-1, how much demand drops with price increase
  saturation: number;   // 0-1, how saturated the market is
  baseDemand: number;   // units per game-hour
  seasonal: number;     // multiplier (0.5-2.0)
}

/** Calculate demand given current price and base price */
export function calculateDemand(
  currentPrice: number,
  basePrice: number,
  params: DemandParams,
): number {
  const priceRatio = currentPrice / basePrice;
  const priceEffect = Math.pow(1 / priceRatio, params.elasticity * 2);
  const saturationEffect = 1 - params.saturation * 0.5;

  return Math.max(0, params.baseDemand * priceEffect * saturationEffect * params.seasonal);
}

/** Default demand params per product category */
export function getDefaultDemand(category: string): DemandParams {
  switch (category) {
    case 'Food':
    case 'Beverages':
      return { elasticity: 0.3, saturation: 0, baseDemand: 20, seasonal: 1.0 };
    case 'Electronics':
      return { elasticity: 0.8, saturation: 0, baseDemand: 2, seasonal: 1.0 };
    case 'Clothing':
      return { elasticity: 0.6, saturation: 0, baseDemand: 5, seasonal: 1.0 };
    case 'Furniture':
      return { elasticity: 0.7, saturation: 0, baseDemand: 1, seasonal: 1.0 };
    case 'Cleaning':
    case 'Household':
      return { elasticity: 0.4, saturation: 0, baseDemand: 10, seasonal: 1.0 };
    default:
      return { elasticity: 0.5, saturation: 0, baseDemand: 5, seasonal: 1.0 };
  }
}
