/**
 * PricingScreen - Set prices, view demand info
 */

import { Screen } from '../Screen';
import { PRODUCTS } from '../../shared/economy/ProductDefinitions';

export class PricingScreen extends Screen {
  private contentEl: HTMLDivElement;

  constructor() {
    super('pricing-screen');
    this.el.style.cssText += 'top: 60px; left: 8px; width: 400px;';

    this.el.innerHTML = `
      <span class="close-btn" data-close>X</span>
      <h2>Pricing [P]</h2>
      <div id="pricing-content"></div>
    `;

    this.contentEl = this.el.querySelector('#pricing-content')!;
    this.el.querySelector('[data-close]')!.addEventListener('click', () => this.hide());
  }

  update(data: any): void {
    const prices = data?.prices as number[] ?? [];
    const marketPrices = data?.marketPrices as number[] ?? [];
    const shelfStock = data?.shelfStock as number[] ?? [];

    this.contentEl.innerHTML = `<table>
      <tr><th>Product</th><th>Your Price</th><th>Market</th><th>Stock</th></tr>
      ${PRODUCTS.map((p, i) => {
        const price = (prices[i] ?? p.basePrice).toFixed(1);
        const market = (marketPrices[i] ?? p.basePrice).toFixed(1);
        const stock = Math.floor(shelfStock[i] ?? 0);
        return `<tr>
          <td>${p.name}</td>
          <td>$${price}</td>
          <td style="color: #888;">$${market}</td>
          <td>${stock}</td>
        </tr>`;
      }).join('')}
    </table>`;
  }
}
