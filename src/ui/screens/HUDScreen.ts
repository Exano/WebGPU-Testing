/**
 * HUDScreen - Money, game time, notification ticker (always visible)
 */

import { Screen } from '../Screen';

export class HUDScreen extends Screen {
  private moneyEl: HTMLSpanElement;
  private timeEl: HTMLSpanElement;
  private tickerEl: HTMLDivElement;

  constructor() {
    super('hud');
    this.el.className = ''; // Override - HUD has custom styles
    this.el.id = 'hud';

    this.el.innerHTML = `
      <div class="money">$<span id="hud-money">10,000</span></div>
      <div><span id="hud-time">00:00</span></div>
      <div id="hud-ticker" style="color: #ff8; font-size: 11px;"></div>
      <button id="hud-restart" style="margin-top: 8px; background: rgba(180,60,60,0.6); border: 1px solid rgba(200,80,80,0.5); color: #ddd; padding: 4px 10px; font: 11px monospace; cursor: pointer; border-radius: 2px; pointer-events: auto;">Restart</button>
    `;

    this.moneyEl = this.el.querySelector('#hud-money')!;
    this.timeEl = this.el.querySelector('#hud-time')!;
    this.tickerEl = this.el.querySelector('#hud-ticker')!;

    this.el.querySelector('#hud-restart')!.addEventListener('click', () => {
      location.reload();
    });

    this.show();
  }

  update(data: any): void {
    if (data?.money !== undefined) {
      this.moneyEl.textContent = Math.floor(data.money).toLocaleString();
    }
    if (data?.gameTime !== undefined) {
      const mins = Math.floor(data.gameTime / 60);
      const secs = Math.floor(data.gameTime % 60);
      this.timeEl.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    }
  }

  notify(message: string): void {
    this.tickerEl.textContent = message;
    setTimeout(() => { this.tickerEl.textContent = ''; }, 3000);
  }
}
