/**
 * Panel Keputusan (Bab 6): nama yang tercatat di berkas, tiga pilihan, dan langkah konfirmasi.
 * Keputusan hanya bisa diambil sekali dan tidak bisa dibatalkan setelah dikonfirmasi. Aturannya di
 * src/core/decision.ts dan GameSession.decide; panel ini hanya menampilkan DecisionView dan
 * meneruskan perintah. Ramah sentuhan: semuanya ketuk.
 */
import { L } from '../i18n/lang';
import type { DecisionView } from '../core/decision';
import type { DecisionId } from '../core/types';
import { button, h } from './dom';

export interface DecisionPanelOptions {
  view: () => DecisionView;
  onDecide: (decision: DecisionId) => void;
  /** Pemain ingin mengubah nama di berkas: panel ini ditutup dan panel Tersangka dibuka. */
  onOpenAccuse: () => void;
  onClose: () => void;
}

export class DecisionPanel {
  readonly el: HTMLElement;
  private readonly body = h('div', 'panel__body board accuse');
  private readonly closeBtn: HTMLButtonElement;
  private picked: DecisionId | null = null;
  private confirming = false;
  private returnFocus: HTMLElement | null = null;

  constructor(private readonly opts: DecisionPanelOptions) {
    this.el = h('div', 'overlay');
    this.el.hidden = true;
    this.el.setAttribute('role', 'dialog');
    this.el.setAttribute('aria-modal', 'true');
    this.el.setAttribute('aria-label', L('Keputusan', 'Decision'));
    const card = h('section', 'panel panel--board');
    const head = h('div', 'panel__head');
    this.closeBtn = button(L('Tutup', 'Close'), 'btn btn--small', () => this.close());
    head.append(h('h2', 'panel__title', L('Keputusan', 'Decision')), this.closeBtn);
    card.append(head, this.body);
    this.el.append(card);
    this.el.addEventListener('click', (e) => {
      if (e.target === this.el) this.close();
    });
    window.addEventListener('keydown', (e) => {
      if (!this.el.hidden && e.key === 'Escape') this.close();
    });
  }

  get visible(): boolean {
    return !this.el.hidden;
  }

  open(returnFocus?: HTMLElement): void {
    this.picked = null;
    this.confirming = false;
    this.returnFocus = returnFocus ?? null;
    this.el.hidden = false;
    this.render();
    this.closeBtn.focus({ preventScroll: true });
  }

  close(): void {
    if (this.el.hidden) return;
    this.el.hidden = true;
    this.returnFocus?.focus({ preventScroll: true });
    this.opts.onClose();
  }

  private render(focusKey?: string): void {
    const active = document.activeElement as HTMLElement | null;
    const wantKey = focusKey ?? (active && this.body.contains(active) ? active.dataset.key : undefined);
    const scroll = this.body.scrollTop;
    const view = this.opts.view();
    this.body.replaceChildren();
    this.body.append(h('p', 'board__intro', view.intro));

    const filed = h('div', 'decision__filed');
    filed.append(h('p', 'decision__filed-text', view.filed));
    if (!this.confirming) {
      const change = button(view.noName ? L('Sebut nama di panel Tersangka', 'Name someone in the Suspects panel') : L('Ubah nama di panel Tersangka', 'Change the name in the Suspects panel'), 'btn btn--small', () => this.opts.onOpenAccuse());
      change.dataset.key = 'accuse';
      filed.append(change);
    }
    this.body.append(filed);

    const list = h('ul', 'suspects');
    for (const option of view.options) {
      const on = this.picked === option.id;
      const li = h('li');
      const card = button('', `suspect${on ? ' suspect--on' : ''}`, () => {
        if (this.confirming) return;
        this.picked = on ? null : option.id;
        this.render(`option:${option.id}`);
      });
      card.dataset.key = `option:${option.id}`;
      card.setAttribute('aria-pressed', String(on));
      card.disabled = this.confirming && !on;
      const head = h('span', 'suspect__head');
      head.append(h('span', 'suspect__name', option.title));
      card.append(head, h('span', 'suspect__summary', option.summary));
      if (on && option.notes.length > 0) {
        const notes = h('ul', 'suspect__notes');
        for (const text of option.notes) notes.append(h('li', undefined, text));
        card.append(notes);
      }
      li.append(card);
      list.append(li);
    }
    this.body.append(list);

    const bar = h('div', 'board__actions');
    const chosen = view.options.find((o) => o.id === this.picked);
    if (this.confirming && chosen) {
      bar.append(h('p', 'board__note', view.confirm));
      // Hanya huruf pertama yang dikecilkan: nama "Raka" tidak boleh ikut menjadi "raka".
      const yes = button(L(`Ya, ${chosen.title.charAt(0).toLowerCase()}${chosen.title.slice(1)}`, `Yes, ${chosen.title.charAt(0).toLowerCase()}${chosen.title.slice(1)}`), 'btn btn--primary', () => this.submit(chosen.id));
      yes.dataset.key = 'confirm';
      const no = button(L('Batal', 'Cancel'), 'btn', () => {
        this.confirming = false;
        this.render('decide');
      });
      no.dataset.key = 'cancel';
      bar.append(yes, no);
    } else {
      const go = button(L('Putuskan', 'Decide'), 'btn btn--primary', () => {
        this.confirming = true;
        this.render('confirm');
      });
      go.dataset.key = 'decide';
      go.disabled = !chosen;
      bar.append(go);
      if (!chosen) bar.append(h('p', 'board__note', L('Pilih satu keputusan untuk melihat akibatnya.', 'Pick one decision to see what it means.')));
    }
    this.body.append(bar);

    this.body.scrollTop = scroll;
    if (wantKey) {
      const target = Array.from(this.body.querySelectorAll<HTMLElement>('[data-key]')).find((n) => n.dataset.key === wantKey);
      if (target && !(target as HTMLButtonElement).disabled) target.focus({ preventScroll: true });
    }
  }

  private submit(decision: DecisionId): void {
    this.confirming = false;
    this.picked = null;
    this.close();
    this.opts.onDecide(decision);
  }
}
