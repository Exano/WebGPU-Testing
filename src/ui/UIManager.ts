/**
 * UIManager - Screen registry, show/hide/toggle, keyboard shortcuts
 */

import type { Screen } from './Screen';

export class UIManager {
  private screens = new Map<string, Screen>();
  private shortcuts = new Map<string, string>();
  private inputActive = false;

  constructor() {
    window.addEventListener('keydown', (e) => {
      if (this.inputActive) return;
      const screenId = this.shortcuts.get(e.code);
      if (screenId) {
        e.preventDefault();
        this.toggle(screenId);
      }
    });
  }

  register(id: string, screen: Screen, shortcut?: string): void {
    this.screens.set(id, screen);
    if (shortcut) this.shortcuts.set(shortcut, id);
  }

  show(id: string): void {
    this.screens.get(id)?.show();
  }

  hide(id: string): void {
    this.screens.get(id)?.hide();
  }

  toggle(id: string): void {
    this.screens.get(id)?.toggle();
  }

  hideAll(): void {
    for (const screen of this.screens.values()) {
      screen.hide();
    }
  }

  getScreen(id: string): Screen | undefined {
    return this.screens.get(id);
  }

  /** Set input active state - prevents shortcuts while typing */
  setInputActive(active: boolean): void {
    this.inputActive = active;
  }

  update(data: any): void {
    for (const screen of this.screens.values()) {
      if (screen.isVisible()) screen.update(data);
    }
  }
}
