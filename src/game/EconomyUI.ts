/**
 * EconomyUI - Client-side economy data received from server
 */

export interface ClientEconomyData {
  money: number;
  resources: number[];
  products: number[];
  shelfStock: number[];
  prices: number[];
  marketPrices: number[];
}

export class EconomyUI {
  data: ClientEconomyData = {
    money: 0,
    resources: [],
    products: [],
    shelfStock: [],
    prices: [],
    marketPrices: [],
  };

  update(serverData: Partial<ClientEconomyData>): void {
    Object.assign(this.data, serverData);
  }
}
