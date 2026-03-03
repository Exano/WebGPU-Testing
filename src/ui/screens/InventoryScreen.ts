/**
 * InventoryScreen - Raw materials and product quantities
 */

import { Screen } from '../Screen';
import { RESOURCE_NAMES, RESOURCE_COUNT, type Resource } from '../../shared/economy/ResourceTypes';
import { PRODUCTS } from '../../shared/economy/ProductDefinitions';

export class InventoryScreen extends Screen {
  private resourcesEl: HTMLDivElement;
  private productsEl: HTMLDivElement;

  constructor() {
    super('inventory-screen');
    this.el.style.cssText += 'top: 60px; right: 8px; width: 320px;';

    this.el.innerHTML = `
      <span class="close-btn" data-close>X</span>
      <h2>Inventory [I]</h2>
      <h3 style="color: #999; font-size: 12px; margin: 8px 0 4px;">Raw Materials</h3>
      <div id="inv-resources"></div>
      <h3 style="color: #999; font-size: 12px; margin: 8px 0 4px;">Products</h3>
      <div id="inv-products"></div>
    `;

    this.resourcesEl = this.el.querySelector('#inv-resources')!;
    this.productsEl = this.el.querySelector('#inv-products')!;
    this.el.querySelector('[data-close]')!.addEventListener('click', () => this.hide());
  }

  update(data: any): void {
    const resources = data?.resources as number[] ?? [];
    const products = data?.products as number[] ?? [];

    this.resourcesEl.innerHTML = `<table>
      ${Array.from({ length: RESOURCE_COUNT }, (_, i) =>
        `<tr><td>${RESOURCE_NAMES[i as Resource]}</td><td style="text-align: right;">${Math.floor(resources[i] ?? 0)}</td></tr>`
      ).join('')}
    </table>`;

    this.productsEl.innerHTML = `<table>
      ${PRODUCTS.map((p, i) =>
        `<tr><td>${p.name}</td><td style="text-align: right;">${Math.floor(products[i] ?? 0)}</td></tr>`
      ).join('')}
    </table>`;
  }
}
