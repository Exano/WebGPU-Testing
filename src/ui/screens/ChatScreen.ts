/**
 * ChatScreen - In-game text chat overlay
 */

import { Screen } from '../Screen';

export class ChatScreen extends Screen {
  private messagesEl: HTMLDivElement;
  private inputEl: HTMLInputElement;
  private onSend: ((message: string) => void) | null = null;

  constructor() {
    super('chat-screen');

    this.el.innerHTML = `
      <div class="messages" id="chat-messages"></div>
      <input type="text" id="chat-input" placeholder="Type a message..." maxlength="200">
    `;

    this.messagesEl = this.el.querySelector('#chat-messages')!;
    this.inputEl = this.el.querySelector('#chat-input')!;

    this.inputEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const text = this.inputEl.value.trim();
        if (text && this.onSend) {
          this.onSend(text);
          this.inputEl.value = '';
        }
      }
      e.stopPropagation(); // Prevent game shortcuts
    });

    this.inputEl.addEventListener('focus', () => {
      window.dispatchEvent(new CustomEvent('ui:input-active', { detail: true }));
    });

    this.inputEl.addEventListener('blur', () => {
      window.dispatchEvent(new CustomEvent('ui:input-active', { detail: false }));
    });
  }

  setOnSend(fn: (message: string) => void): void {
    this.onSend = fn;
  }

  addMessage(name: string, text: string): void {
    const div = document.createElement('div');
    div.className = 'msg';
    div.innerHTML = `<span class="msg-name">${name}:</span> ${text}`;
    this.messagesEl.appendChild(div);
    this.messagesEl.scrollTop = this.messagesEl.scrollHeight;

    // Limit messages
    while (this.messagesEl.children.length > 50) {
      this.messagesEl.removeChild(this.messagesEl.firstChild!);
    }
  }

  update(_data: any): void {}

  protected onShow(): void {
    this.inputEl.focus();
  }
}
