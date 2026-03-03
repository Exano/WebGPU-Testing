/**
 * Screen - Base screen class with DOM element lifecycle
 */

export abstract class Screen {
  readonly el: HTMLDivElement;
  protected visible = false;

  constructor(id: string) {
    this.el = document.createElement('div');
    this.el.id = id;
    this.el.className = 'ui-screen';
    this.el.style.display = 'none';
    document.body.appendChild(this.el);
  }

  show(): void {
    this.visible = true;
    this.el.style.display = 'block';
    this.onShow();
  }

  hide(): void {
    this.visible = false;
    this.el.style.display = 'none';
    this.onHide();
  }

  toggle(): void {
    if (this.visible) this.hide();
    else this.show();
  }

  isVisible(): boolean {
    return this.visible;
  }

  abstract update(data: any): void;
  protected onShow(): void {}
  protected onHide(): void {}

  destroy(): void {
    this.el.remove();
  }
}
