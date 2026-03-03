/**
 * TradeScreen - Trade offer UI
 */

import { Screen } from '../Screen';
import { RESOURCE_NAMES, Resource } from '../../shared/economy/ResourceTypes';

export class TradeScreen extends Screen {
  private contentEl: HTMLDivElement;
  private targetId = 0;

  constructor() {
    super('trade-screen');
    this.el.style.cssText += 'top: 50%; left: 50%; transform: translate(-50%, -50%); width: 420px;';

    this.el.innerHTML = `
      <span class="close-btn" data-close>X</span>
      <h2>Trade</h2>
      <div id="trade-content">
        <div style="margin-bottom: 12px;">
          <label style="color: #999;">Trading with: <span id="trade-target">-</span></label>
        </div>
        <div style="display: flex; gap: 16px;">
          <div style="flex: 1;">
            <h3 style="color: #8c8; font-size: 12px; margin-bottom: 8px;">You Offer</h3>
            <select id="trade-offer-type">
              <option value="2">Money</option>
              ${Object.entries(RESOURCE_NAMES).map(([k, v]) => `<option value="0:${k}">${v}</option>`).join('')}
            </select>
            <input id="trade-offer-qty" type="number" value="100" min="1" style="width: 60px;" placeholder="Qty">
          </div>
          <div style="flex: 1;">
            <h3 style="color: #c88; font-size: 12px; margin-bottom: 8px;">You Request</h3>
            <select id="trade-request-type">
              <option value="2">Money</option>
              ${Object.entries(RESOURCE_NAMES).map(([k, v]) => `<option value="0:${k}">${v}</option>`).join('')}
            </select>
            <input id="trade-request-qty" type="number" value="10" min="1" style="width: 60px;" placeholder="Qty">
          </div>
        </div>
        <div style="margin-top: 12px; text-align: center;">
          <button id="trade-send-btn">Send Offer</button>
        </div>
        <div id="trade-pending" style="margin-top: 12px;"></div>
      </div>
    `;

    this.contentEl = this.el.querySelector('#trade-content')!;
    this.el.querySelector('[data-close]')!.addEventListener('click', () => this.hide());

    this.el.querySelector('#trade-send-btn')!.addEventListener('click', () => {
      const offerType = (this.el.querySelector('#trade-offer-type') as HTMLSelectElement).value;
      const offerQty = parseInt((this.el.querySelector('#trade-offer-qty') as HTMLInputElement).value);
      const requestType = (this.el.querySelector('#trade-request-type') as HTMLSelectElement).value;
      const requestQty = parseInt((this.el.querySelector('#trade-request-qty') as HTMLInputElement).value);

      const parseItem = (val: string, qty: number) => {
        if (val === '2') return { type: 2, id: 0, qty };
        const [type, id] = val.split(':');
        return { type: parseInt(type), id: parseInt(id), qty };
      };

      window.dispatchEvent(new CustomEvent('trade:offer', {
        detail: {
          targetId: this.targetId,
          offer: [parseItem(offerType, offerQty)],
          request: [parseItem(requestType, requestQty)],
        }
      }));
    });
  }

  setTarget(clientId: number, name: string): void {
    this.targetId = clientId;
    this.el.querySelector('#trade-target')!.textContent = name;
  }

  update(data: any): void {
    const pending = data?.pendingTrades as any[] ?? [];
    const pendingEl = this.el.querySelector('#trade-pending')!;

    if (pending.length === 0) {
      pendingEl.innerHTML = '';
      return;
    }

    pendingEl.innerHTML = `
      <h3 style="color: #cc8; font-size: 12px;">Pending Trades</h3>
      ${pending.map((t: any) => `
        <div style="border: 1px solid #333; padding: 8px; margin: 4px 0; border-radius: 2px;">
          <div>From: ${t.fromName ?? '#' + t.fromClientId}</div>
          <div style="color: #8c8;">${t.offerDesc ?? 'items'}</div>
          <div style="color: #c88;">${t.requestDesc ?? 'items'}</div>
          <button data-accept="${t.tradeId}">Accept</button>
          <button data-decline="${t.tradeId}">Decline</button>
        </div>
      `).join('')}
    `;

    pendingEl.querySelectorAll('[data-accept]').forEach(btn => {
      btn.addEventListener('click', () => {
        const tradeId = parseInt((btn as HTMLElement).dataset.accept!);
        window.dispatchEvent(new CustomEvent('trade:accept', { detail: { tradeId } }));
      });
    });

    pendingEl.querySelectorAll('[data-decline]').forEach(btn => {
      btn.addEventListener('click', () => {
        const tradeId = parseInt((btn as HTMLElement).dataset.decline!);
        window.dispatchEvent(new CustomEvent('trade:decline', { detail: { tradeId } }));
      });
    });
  }
}
