/**
 * FactoryMapScreen - Top-down factory view with progress bars
 */

import { Screen } from '../Screen';
import { RECIPES } from '../../shared/economy/RecipeDefinitions';

export class FactoryMapScreen extends Screen {
  private contentEl: HTMLDivElement;

  constructor() {
    super('factory-screen');
    this.el.style.cssText += 'top: 60px; left: 8px; width: 350px;';

    this.el.innerHTML = `
      <span class="close-btn" data-close>X</span>
      <h2>Factories [M]</h2>
      <div id="factory-content"></div>
    `;

    this.contentEl = this.el.querySelector('#factory-content')!;
    this.el.querySelector('[data-close]')!.addEventListener('click', () => this.hide());
  }

  update(data: any): void {
    if (!data?.factories) return;
    const factories = data.factories as { recipeId: number; progress: number; active: boolean }[];

    if (factories.length === 0) {
      this.contentEl.innerHTML = '<div style="color: #666;">No factories</div>';
      return;
    }

    this.contentEl.innerHTML = factories.map((f, i) => {
      const recipe = RECIPES[f.recipeId];
      const pct = Math.floor(f.progress * 100);
      const barColor = f.active ? '#4a4' : '#666';
      return `
        <div style="margin-bottom: 10px;">
          <div>Factory ${i + 1}: ${recipe?.name ?? 'Unknown'}</div>
          <div style="background: #222; height: 12px; border-radius: 2px; overflow: hidden;">
            <div style="background: ${barColor}; width: ${pct}%; height: 100%;"></div>
          </div>
          <div style="color: #888; font-size: 11px;">${pct}% ${f.active ? '' : '(paused)'}</div>
        </div>
      `;
    }).join('');
  }
}
