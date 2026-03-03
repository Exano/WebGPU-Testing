/**
 * PlayerListScreen - Online players list with trade button
 */

import { Screen } from '../Screen';

export class PlayerListScreen extends Screen {
  private listEl: HTMLDivElement;

  constructor() {
    super('player-list-screen');
    this.el.style.cssText += 'top: 60px; right: 8px; width: 250px;';

    this.el.innerHTML = `
      <span class="close-btn" data-close>X</span>
      <h2>Players [L]</h2>
      <div id="player-list-content"></div>
    `;

    this.listEl = this.el.querySelector('#player-list-content')!;
    this.el.querySelector('[data-close]')!.addEventListener('click', () => this.hide());
  }

  update(data: any): void {
    const players = data?.onlinePlayers as { clientId: number; name: string }[] ?? [];

    if (players.length === 0) {
      this.listEl.innerHTML = '<div style="color: #666;">No other players online</div>';
      return;
    }

    this.listEl.innerHTML = players.map(p => `
      <div style="display: flex; justify-content: space-between; align-items: center; padding: 4px 0; border-bottom: 1px solid #222;">
        <span style="color: #8af;">${p.name}</span>
        <button data-trade="${p.clientId}" data-name="${p.name}" style="font-size: 11px; padding: 2px 8px;">Trade</button>
      </div>
    `).join('');

    this.listEl.querySelectorAll('[data-trade]').forEach(btn => {
      btn.addEventListener('click', () => {
        const clientId = parseInt((btn as HTMLElement).dataset.trade!);
        const name = (btn as HTMLElement).dataset.name!;
        window.dispatchEvent(new CustomEvent('trade:open', { detail: { clientId, name } }));
      });
    });
  }
}
