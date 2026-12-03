/** Pemberitahuan singkat, mis. "Bukti baru: Foto keluarga Santosa". Tidak menghalangi apa pun. */
import { h } from './dom';

export class Toast {
  readonly el: HTMLElement;
  private timer: number | null = null;

  constructor() {
    this.el = h('div', 'toast');
    this.el.setAttribute('role', 'status');
    this.el.setAttribute('aria-live', 'polite');
  }

  show(title: string, detail: string): void {
    this.el.replaceChildren(h('span', 'toast__title', title), h('span', 'toast__detail', detail));
    this.el.classList.add('toast--on');
    if (this.timer !== null) window.clearTimeout(this.timer);
    this.timer = window.setTimeout(() => this.el.classList.remove('toast--on'), 3800);
  }

  clear(): void {
    if (this.timer !== null) window.clearTimeout(this.timer);
    this.el.classList.remove('toast--on');
  }
}
