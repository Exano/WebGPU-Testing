/**
 * ContractSystem - Buy/sell contracts with duration, auto-fill at market price
 */

import type { PlayerEconomy } from './EconomyEngine';
import { RESOURCE_BASE_PRICES, type Resource } from '../../shared/economy/ResourceTypes';

export interface Contract {
  id: number;
  buyerId: number;
  sellerId: number; // -1 = market NPC
  resourceType: Resource;
  quantity: number;
  pricePerUnit: number;
  remaining: number; // quantity remaining
  duration: number;  // seconds
}

let nextContractId = 1;

export class ContractSystem {
  private contracts: Contract[] = [];

  createBuyContract(buyerId: number, resourceType: Resource, quantity: number, maxPrice: number): Contract {
    const contract: Contract = {
      id: nextContractId++,
      buyerId,
      sellerId: -1,
      resourceType,
      quantity,
      pricePerUnit: Math.min(maxPrice, RESOURCE_BASE_PRICES[resourceType] * 1.2),
      remaining: quantity,
      duration: 60,
    };
    this.contracts.push(contract);
    return contract;
  }

  tick(dt: number, players: Map<number, PlayerEconomy>): void {
    for (let i = this.contracts.length - 1; i >= 0; i--) {
      const c = this.contracts[i];
      c.duration -= dt;

      if (c.duration <= 0 || c.remaining <= 0) {
        this.contracts.splice(i, 1);
        continue;
      }

      // Auto-fill from market (NPC seller)
      if (c.sellerId === -1) {
        const buyer = players.get(c.buyerId);
        if (!buyer) continue;

        const fillAmount = Math.min(c.remaining, 5 * dt); // 5 units/sec from market
        const cost = fillAmount * c.pricePerUnit;

        if (buyer.money >= cost) {
          buyer.money -= cost;
          buyer.resources[c.resourceType] += fillAmount;
          c.remaining -= fillAmount;
        }
      }
    }
  }

  getContracts(): Contract[] {
    return this.contracts;
  }

  getPlayerContracts(playerId: number): Contract[] {
    return this.contracts.filter(c => c.buyerId === playerId || c.sellerId === playerId);
  }
}
