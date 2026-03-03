/**
 * ResourceTypes - 10 raw materials
 */

export enum Resource {
  Wood = 0,
  Metal = 1,
  Plastic = 2,
  Fabric = 3,
  Glass = 4,
  Electronics = 5,
  Chemical = 6,
  Paper = 7,
  Rubber = 8,
  Ceramic = 9,
}

export const RESOURCE_NAMES: Record<Resource, string> = {
  [Resource.Wood]: 'Wood',
  [Resource.Metal]: 'Metal',
  [Resource.Plastic]: 'Plastic',
  [Resource.Fabric]: 'Fabric',
  [Resource.Glass]: 'Glass',
  [Resource.Electronics]: 'Electronics',
  [Resource.Chemical]: 'Chemical',
  [Resource.Paper]: 'Paper',
  [Resource.Rubber]: 'Rubber',
  [Resource.Ceramic]: 'Ceramic',
};

export const RESOURCE_BASE_PRICES: Record<Resource, number> = {
  [Resource.Wood]: 2,
  [Resource.Metal]: 5,
  [Resource.Plastic]: 3,
  [Resource.Fabric]: 4,
  [Resource.Glass]: 6,
  [Resource.Electronics]: 15,
  [Resource.Chemical]: 8,
  [Resource.Paper]: 1,
  [Resource.Rubber]: 4,
  [Resource.Ceramic]: 5,
};

export const RESOURCE_COUNT = 10;
