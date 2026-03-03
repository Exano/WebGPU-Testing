/**
 * TradeSystem - Offer -> accept/decline -> atomic transfer
 */

import type { EconomyEngine } from '../simulation/EconomyEngine';
import type { TradeItem, TradeOfferData } from './TradeProtocol';

export interface ActiveTrade {
  tradeId: number;
  fromClientId: number;
  toClientId: number;
  offer: TradeItem[];
  request: TradeItem[];
  createdAt: number;
}

export class TradeSystem {
  private trades = new Map<number, ActiveTrade>();
  private nextTradeId = 1;

  createOffer(fromClientId: number, toClientId: number, offer: TradeItem[], request: TradeItem[]): ActiveTrade {
    const trade: ActiveTrade = {
      tradeId: this.nextTradeId++,
      fromClientId,
      toClientId,
      offer,
      request,
      createdAt: Date.now(),
    };
    this.trades.set(trade.tradeId, trade);
    return trade;
  }

  getOffer(tradeId: number): ActiveTrade | undefined {
    return this.trades.get(tradeId);
  }

  /** Accept trade - atomic transfer. Returns true if successful */
  accept(tradeId: number, economy: EconomyEngine): boolean {
    const trade = this.trades.get(tradeId);
    if (!trade) return false;

    const fromEcon = economy.getPlayerEconomy(trade.fromClientId);
    const toEcon = economy.getPlayerEconomy(trade.toClientId);
    if (!fromEcon || !toEcon) {
      this.trades.delete(tradeId);
      return false;
    }

    // Validate "from" player has offered items
    for (const item of trade.offer) {
      if (item.type === 2) { // money
        if (fromEcon.money < item.qty) { this.trades.delete(tradeId); return false; }
      } else if (item.type === 0) { // resource
        if ((fromEcon.resources[item.id] ?? 0) < item.qty) { this.trades.delete(tradeId); return false; }
      } else if (item.type === 1) { // product
        if ((fromEcon.products[item.id] ?? 0) < item.qty) { this.trades.delete(tradeId); return false; }
      }
    }

    // Validate "to" player has requested items
    for (const item of trade.request) {
      if (item.type === 2) {
        if (toEcon.money < item.qty) { this.trades.delete(tradeId); return false; }
      } else if (item.type === 0) {
        if ((toEcon.resources[item.id] ?? 0) < item.qty) { this.trades.delete(tradeId); return false; }
      } else if (item.type === 1) {
        if ((toEcon.products[item.id] ?? 0) < item.qty) { this.trades.delete(tradeId); return false; }
      }
    }

    // Execute transfer: from -> to (offer items)
    for (const item of trade.offer) {
      if (item.type === 2) {
        fromEcon.money -= item.qty;
        toEcon.money += item.qty;
      } else if (item.type === 0) {
        fromEcon.resources[item.id] = (fromEcon.resources[item.id] ?? 0) - item.qty;
        toEcon.resources[item.id] = (toEcon.resources[item.id] ?? 0) + item.qty;
      } else if (item.type === 1) {
        fromEcon.products[item.id] = (fromEcon.products[item.id] ?? 0) - item.qty;
        toEcon.products[item.id] = (toEcon.products[item.id] ?? 0) + item.qty;
      }
    }

    // Execute transfer: to -> from (requested items)
    for (const item of trade.request) {
      if (item.type === 2) {
        toEcon.money -= item.qty;
        fromEcon.money += item.qty;
      } else if (item.type === 0) {
        toEcon.resources[item.id] = (toEcon.resources[item.id] ?? 0) - item.qty;
        fromEcon.resources[item.id] = (fromEcon.resources[item.id] ?? 0) + item.qty;
      } else if (item.type === 1) {
        toEcon.products[item.id] = (toEcon.products[item.id] ?? 0) - item.qty;
        fromEcon.products[item.id] = (fromEcon.products[item.id] ?? 0) + item.qty;
      }
    }

    this.trades.delete(tradeId);
    return true;
  }

  decline(tradeId: number): void {
    this.trades.delete(tradeId);
  }

  /** Remove expired trades (older than 60s) */
  cleanup(): void {
    const now = Date.now();
    for (const [id, trade] of this.trades) {
      if (now - trade.createdAt > 60000) this.trades.delete(id);
    }
  }

  getTradesForPlayer(clientId: number): ActiveTrade[] {
    return Array.from(this.trades.values()).filter(
      t => t.fromClientId === clientId || t.toClientId === clientId
    );
  }
}
