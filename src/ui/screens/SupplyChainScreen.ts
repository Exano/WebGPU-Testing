/**
 * SupplyChainScreen - Flow diagram: Resources -> Factory -> Store -> Customers
 */

import { Screen } from '../Screen';

export class SupplyChainScreen extends Screen {
  private contentEl: HTMLDivElement;

  constructor() {
    super('supply-chain-screen');
    this.el.style.cssText += 'top: 50%; left: 50%; transform: translate(-50%, -50%); width: 500px;';

    this.el.innerHTML = `
      <span class="close-btn" data-close>X</span>
      <h2>Supply Chain</h2>
      <div id="supply-chain-content" style="text-align: center;"></div>
    `;

    this.contentEl = this.el.querySelector('#supply-chain-content')!;
    this.el.querySelector('[data-close]')!.addEventListener('click', () => this.hide());
  }

  update(data: any): void {
    const resources = data?.totalResources ?? 0;
    const inProduction = data?.inProduction ?? 0;
    const products = data?.totalProducts ?? 0;
    const onShelf = data?.totalOnShelf ?? 0;

    this.contentEl.innerHTML = `
      <div style="display: flex; align-items: center; justify-content: center; gap: 8px; flex-wrap: wrap;">
        <div style="background: #2a3a2a; padding: 12px; border-radius: 4px;">
          <div style="color: #8c8;">Resources</div>
          <div style="font-size: 18px; color: #4f4;">${Math.floor(resources)}</div>
        </div>
        <div style="color: #555;">-></div>
        <div style="background: #3a2a2a; padding: 12px; border-radius: 4px;">
          <div style="color: #c88;">Factory</div>
          <div style="font-size: 18px; color: #f84;">${Math.floor(inProduction)}</div>
        </div>
        <div style="color: #555;">-></div>
        <div style="background: #2a2a3a; padding: 12px; border-radius: 4px;">
          <div style="color: #88c;">Warehouse</div>
          <div style="font-size: 18px; color: #48f;">${Math.floor(products)}</div>
        </div>
        <div style="color: #555;">-></div>
        <div style="background: #3a3a2a; padding: 12px; border-radius: 4px;">
          <div style="color: #cc8;">Shelves</div>
          <div style="font-size: 18px; color: #ff4;">${Math.floor(onShelf)}</div>
        </div>
      </div>
    `;
  }
}
