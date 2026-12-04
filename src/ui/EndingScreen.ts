/**
 * Layar ending: judul ending, epilog yang muncul paragraf demi paragraf, lalu bisikan penutup
 * ("Kamu sudah dengar?"), lalu tombol Main lagi dan Kembali ke layar judul. Semua teks dari
 * story/endings.json. Kalimat penutup HANYA tampil di sini. Ketuk di mana saja (selain tombol)
 * memunculkan semuanya sekaligus. Tidak ada jumpscare: hanya teks yang muncul pelan.
 */
import { L } from '../i18n/lang';
import { button, h } from './dom';

export interface EndingScreenInfo {
  title: string;
  epilogue: string[];
  whisper: string;
  /** Jumlah ending yang sudah dicapai (termasuk yang ini) dan jumlah seluruhnya. */
  reached: number;
  total: number;
}

export interface EndingScreenOptions {
  /** Layar meminta suara penutup (keheningan lalu bisikan). Dipanggil sekali per tampil. */
  onWhisper: () => void;
  onAgain: () => void;
  onTitle: () => void;
}

/** Jeda (ms) antar paragraf, dan sebelum bisikan dan tombol. */
const FIRST_DELAY_MS = 1600;
const PARAGRAPH_GAP_MS = 2800;
/** Bisikan terdengar 3,4 detik setelah peristiwanya (keheningan 3 detik lebih dulu): teks mengikuti. */
const WHISPER_TEXT_DELAY_MS = 3400;

export class EndingScreen {
  readonly el: HTMLElement;
  private readonly kicker = h('p', 'end__kicker', L('Akhir', 'Ending'));
  private readonly title = h('h2', 'ending__title');
  private readonly body = h('div', 'ending__body');
  private readonly whisper = h('p', 'ending__whisper');
  private readonly tally = h('p', 'ending__tally');
  private readonly actions = h('div', 'ending__actions');
  private timers: number[] = [];
  private paragraphs: HTMLElement[] = [];
  private whispered = false;

  constructor(private readonly opts: EndingScreenOptions) {
    this.el = h('div', 'overlay overlay--ending');
    this.el.hidden = true;
    this.el.setAttribute('role', 'dialog');
    this.el.setAttribute('aria-modal', 'true');
    this.el.setAttribute('aria-label', L('Akhir permainan', 'End of the game'));
    const card = h('section', 'ending');
    this.actions.append(
      button(L('Main lagi', 'Play again'), 'btn btn--primary', () => {
        this.hide();
        opts.onAgain();
      }),
      button(L('Kembali ke layar judul', 'Back to the title screen'), 'btn', () => {
        this.hide();
        opts.onTitle();
      }),
    );
    card.append(this.kicker, this.title, this.body, this.whisper, this.tally, this.actions);
    this.el.append(card);
    this.el.addEventListener('click', (e) => {
      if (!(e.target as HTMLElement).closest('button')) this.revealAll();
    });
  }

  get visible(): boolean {
    return !this.el.hidden;
  }

  show(info: EndingScreenInfo): void {
    this.clearTimers();
    this.whispered = false;
    this.title.textContent = info.title;
    this.whisper.textContent = info.whisper;
    this.whisper.classList.remove('ending__whisper--on');
    this.tally.textContent = L(`Akhir yang sudah kamu capai: ${info.reached} dari ${info.total}.`, `Endings you have reached: ${info.reached} of ${info.total}.`);
    this.tally.classList.remove('ending__tally--on');
    this.actions.classList.remove('ending__actions--on');
    this.paragraphs = info.epilogue.map((text) => h('p', 'ending__p', text));
    this.body.replaceChildren(...this.paragraphs);
    this.el.hidden = false;
    this.after(FIRST_DELAY_MS, () => this.reveal(0));
  }

  hide(): void {
    this.clearTimers();
    this.el.hidden = true;
  }

  /** Menampilkan paragraf ke-`i`, lalu menjadwalkan berikutnya atau bisikan penutup. */
  private reveal(i: number): void {
    if (i >= this.paragraphs.length) {
      this.after(PARAGRAPH_GAP_MS - 800, () => this.startWhisper());
      return;
    }
    this.paragraphs[i].classList.add('ending__p--on');
    this.after(PARAGRAPH_GAP_MS, () => this.reveal(i + 1));
  }

  private startWhisper(): void {
    if (this.whispered) return;
    this.whispered = true;
    this.opts.onWhisper();
    this.after(WHISPER_TEXT_DELAY_MS, () => {
      this.whisper.classList.add('ending__whisper--on');
      this.after(1800, () => this.showActions());
    });
  }

  private showActions(): void {
    this.tally.classList.add('ending__tally--on');
    this.actions.classList.add('ending__actions--on');
    (this.actions.querySelector('button') as HTMLButtonElement | null)?.focus({ preventScroll: true });
  }

  /** Ketukan di layar: semua paragraf tampil, suara penutup tetap dimainkan sekali. */
  private revealAll(): void {
    if (this.el.hidden) return;
    this.clearTimers();
    for (const p of this.paragraphs) p.classList.add('ending__p--on');
    if (!this.whispered) {
      this.whispered = true;
      this.opts.onWhisper();
      this.after(WHISPER_TEXT_DELAY_MS, () => {
        this.whisper.classList.add('ending__whisper--on');
        this.after(1200, () => this.showActions());
      });
    } else if (!this.whisper.classList.contains('ending__whisper--on')) {
      this.after(WHISPER_TEXT_DELAY_MS, () => {
        this.whisper.classList.add('ending__whisper--on');
        this.after(1200, () => this.showActions());
      });
    } else {
      this.showActions();
    }
  }

  private after(ms: number, fn: () => void): void {
    this.timers.push(window.setTimeout(fn, ms));
  }

  private clearTimers(): void {
    for (const t of this.timers) window.clearTimeout(t);
    this.timers = [];
  }
}
