/**
 * Berkas kasus: prolog sebelum permainan baru, dan ringkasan kasus yang bisa dibuka lagi kapan saja
 * lewat baris Tujuan. Isinya dari story/case.json, jadi tidak ada teks cerita di sini.
 */
import { L } from '../i18n/lang';
import type { ChapterProgress } from '../core/progress';
import type { CaseDef } from '../core/types';
import { button, h } from './dom';
import { progressLines } from './progressText';

export interface CasePanelOptions {
  spec: CaseDef;
  onClose: () => void;
}

export class CasePanel {
  readonly el: HTMLElement;
  private readonly title = h('h2', 'panel__title');
  private readonly body = h('div', 'panel__body');
  private readonly closeBtn: HTMLButtonElement;
  private returnFocus: HTMLElement | null = null;
  /** Prolog: hanya bisa ditutup dengan tombolnya, lalu permainan dimulai. */
  private onStart: (() => void) | null = null;

  constructor(private readonly opts: CasePanelOptions) {
    this.el = h('div', 'overlay');
    this.el.hidden = true;
    this.el.setAttribute('role', 'dialog');
    this.el.setAttribute('aria-modal', 'true');
    this.el.setAttribute('aria-label', L('Berkas kasus', 'Case file'));
    const card = h('section', 'panel panel--case');
    const head = h('div', 'panel__head');
    this.closeBtn = button(L('Tutup', 'Close'), 'btn btn--small', () => this.close());
    head.append(this.title, this.closeBtn);
    card.append(head, this.body);
    this.el.append(card);
    this.el.addEventListener('click', (e) => {
      if (e.target === this.el && !this.onStart) this.close();
    });
    window.addEventListener('keydown', (e) => {
      if (!this.el.hidden && e.key === 'Escape' && !this.onStart) this.close();
    });
  }

  get visible(): boolean {
    return !this.el.hidden;
  }

  /** Prolog sebelum permainan baru. `onStart` berjalan saat pemain menekan tombolnya. */
  openPrologue(onStart: () => void): void {
    const { spec } = this.opts;
    this.onStart = onStart;
    this.returnFocus = null;
    this.title.textContent = L('Prolog', 'Prologue');
    this.closeBtn.hidden = true;
    const start = button(L('Mulai penyelidikan', 'Begin the investigation'), 'btn btn--primary case__start', () => {
      const run = this.onStart;
      this.close();
      run?.();
    });
    this.body.replaceChildren(...spec.prologue.map((p) => h('p', 'case__story', p)), this.section(L('Tugasmu', 'Your task'), h('p', undefined, spec.task)), start);
    this.show();
    start.focus({ preventScroll: true });
  }

  /** Ringkasan kasus di tengah permainan. */
  open(objective: string | null, progress: ChapterProgress, returnFocus?: HTMLElement): void {
    const { spec } = this.opts;
    this.onStart = null;
    this.returnFocus = returnFocus ?? null;
    this.title.textContent = spec.title;
    this.closeBtn.hidden = false;
    const facts = h('dl', 'case__facts');
    for (const f of spec.facts) facts.append(h('dt', undefined, f.label), h('dd', undefined, f.text));
    const guide = h('ol', 'case__guide');
    for (const g of spec.guide) guide.append(h('li', undefined, g));
    this.body.replaceChildren(
      ...(objective ? [this.section(L('Tujuan sekarang', 'Current goal'), h('p', 'case__goal', objective))] : []),
      this.section(L('Bukti', 'Evidence'), ...progressLines(progress).map((t) => h('p', undefined, t))),
      this.section(L('Kasus', 'The case'), facts),
      this.section(L('Tugasmu', 'Your task'), h('p', undefined, spec.task)),
      this.section(L('Cara menyelidiki', 'How to investigate'), guide),
    );
    this.show();
    this.closeBtn.focus({ preventScroll: true });
  }

  close(): void {
    if (this.el.hidden) return;
    this.el.hidden = true;
    this.onStart = null;
    this.returnFocus?.focus({ preventScroll: true });
    this.opts.onClose();
  }

  private show(): void {
    this.el.classList.toggle('overlay--dark', this.onStart !== null);
    this.el.hidden = false;
    this.body.scrollTop = 0;
  }

  private section(title: string, ...content: HTMLElement[]): HTMLElement {
    const box = h('section', 'case__part');
    box.append(h('h3', 'case__label', title), ...content);
    return box;
  }
}
