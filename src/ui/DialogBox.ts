/**
 * Kotak dialog: papan nama, teks yang muncul perlahan, dan petunjuk lanjut. Ketuk di mana saja
 * pada kotak, atau tekan Enter/Spasi, untuk melanjutkan. Ketukan pertama menyelesaikan teks yang
 * sedang diketik, ketukan kedua lanjut ke baris berikutnya.
 */
import { L } from '../i18n/lang';
import type { CharacterDef, DialogueLine } from '../core/types';
import { h, prefersReducedMotion } from './dom';

/** Abaikan ketukan sesaat setelah baris baru muncul, supaya ketukan sebelumnya tidak ikut menembus. */
const GUARD_MS = 220;
const CHAR_MS = 22;

export class DialogBox {
  readonly el: HTMLElement;
  private readonly name = h('div', 'dialog__name');
  private readonly text = h('p', 'dialog__text');
  private readonly hint = h('div', 'dialog__hint', L('Ketuk untuk lanjut', 'Tap to continue'));
  private full = '';
  private shown = 0;
  private timer: number | null = null;
  private openedAt = 0;
  private enabled = true;

  constructor(private readonly onAdvance: () => void) {
    this.el = h('div', 'dialog');
    this.el.hidden = true;
    this.el.setAttribute('role', 'region');
    this.el.setAttribute('aria-label', 'Dialog');
    this.el.setAttribute('aria-live', 'polite');
    const box = h('div', 'dialog__box');
    box.append(this.name, this.text, this.hint);
    this.el.append(box);
    this.el.addEventListener('click', () => this.tap());
    window.addEventListener('keydown', (e) => {
      if (this.el.hidden || !this.enabled) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        this.tap();
      }
    });
  }

  get visible(): boolean {
    return !this.el.hidden;
  }

  /** Dimatikan sementara (mis. saat panel bukti terbuka) agar tombol tidak ganda. */
  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  show(line: DialogueLine, speaker: CharacterDef | undefined): void {
    this.el.hidden = false;
    this.openedAt = performance.now();
    const narration = !speaker || speaker.name === '';
    this.name.textContent = narration ? '' : speaker.name;
    this.name.style.color = narration ? '' : speaker.color;
    this.name.hidden = narration;
    this.el.classList.toggle('dialog--narration', narration);
    this.el.classList.toggle('dialog--voice', speaker?.id === 'suara');
    this.el.classList.toggle('dialog--tape', speaker?.id.startsWith('rek_') === true);
    this.full = line.text;
    this.shown = 0;
    this.stopTyping();
    this.hint.classList.remove('dialog__hint--on');
    if (prefersReducedMotion()) {
      this.finishTyping();
      return;
    }
    this.text.textContent = '';
    this.timer = window.setInterval(() => this.step(), CHAR_MS);
  }

  hide(): void {
    this.stopTyping();
    this.el.hidden = true;
  }

  private step(): void {
    this.shown = Math.min(this.full.length, this.shown + 1);
    this.text.textContent = this.full.slice(0, this.shown);
    if (this.shown >= this.full.length) this.finishTyping();
  }

  private finishTyping(): void {
    this.stopTyping();
    this.shown = this.full.length;
    this.text.textContent = this.full;
    this.hint.classList.add('dialog__hint--on');
  }

  private stopTyping(): void {
    if (this.timer !== null) window.clearInterval(this.timer);
    this.timer = null;
  }

  private tap(): void {
    if (performance.now() - this.openedAt < GUARD_MS) return;
    if (this.shown < this.full.length) {
      this.finishTyping();
      return;
    }
    this.onAdvance();
  }
}
