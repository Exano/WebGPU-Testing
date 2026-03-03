/**
 * ContractScreen - Create buy/sell contracts, active contract list
 */

import { Screen } from '../Screen';
import { RESOURCE_NAMES, Resource } from '../../shared/economy/ResourceTypes';

export class ContractScreen extends Screen {
  private listEl: HTMLDivElement;

  constructor() {
    super('contract-screen');
    this.el.style.cssText += 'top: 60px; right: 8px; width: 380px;';

    this.el.innerHTML = `
      <span class="close-btn" data-close>X</span>
      <h2>Contracts [Tab]</h2>
      <div style="margin-bottom: 12px;">
        <select id="contract-resource">
          ${Object.entries(RESOURCE_NAMES).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}
        </select>
        <input id="contract-qty" type="number" value="10" min="1" max="999" style="width: 60px;" placeholder="Qty">
        <input id="contract-price" type="number" value="5" min="0.1" step="0.1" style="width: 60px;" placeholder="$/u">
        <button id="contract-buy-btn">Buy</button>
      </div>
      <div id="contract-list"></div>
    `;

    this.listEl = this.el.querySelector('#contract-list')!;
    this.el.querySelector('[data-close]')!.addEventListener('click', () => this.hide());

    this.el.querySelector('#contract-buy-btn')!.addEventListener('click', () => {
      // Dispatch custom event for game to handle
      const resource = parseInt((this.el.querySelector('#contract-resource') as HTMLSelectElement).value);
      const qty = parseInt((this.el.querySelector('#contract-qty') as HTMLInputElement).value);
      const price = parseFloat((this.el.querySelector('#contract-price') as HTMLInputElement).value);
      window.dispatchEvent(new CustomEvent('contract:buy', { detail: { resource, qty, price } }));
    });
  }

  update(data: any): void {
    if (!data?.contracts) return;
    const contracts = data.contracts as any[];

    if (contracts.length === 0) {
      this.listEl.innerHTML = '<div style="color: #666;">No active contracts</div>';
      return;
    }

    this.listEl.innerHTML = `<table>
      <tr><th>Resource</th><th>Qty</th><th>$/u</th><th>Left</th></tr>
      ${contracts.map((c: any) => `
        <tr>
          <td>${RESOURCE_NAMES[c.resourceType as Resource] ?? '?'}</td>
          <td>${c.quantity}</td>
          <td>${c.pricePerUnit.toFixed(1)}</td>
          <td>${Math.ceil(c.remaining)}</td>
        </tr>
      `).join('')}
    </table>`;
  }
}
