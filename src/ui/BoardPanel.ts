/**
 * Papan kronologi: pemain menyusun kepingan kejadian pada jamnya. Ramah sentuhan: ketuk kepingan
 * untuk memilih, lalu ketuk jam untuk menaruhnya (tanpa seret). Mengetuk jam yang terisi, tanpa
 * kepingan terpilih, mengangkat kepingannya kembali ke baki. Logikanya ada di src/core/board.ts;
 * panel ini hanya menampilkan BoardView dan meneruskan perintah.
 */
import { L } from '../i18n/lang';
import type { BoardCardView, BoardOutcome, BoardPhaseView, BoardView } from '../core/board';
import { button, h } from './dom';

export interface BoardPanelOptions {
  view: () => BoardView;
  onPlace: (phaseId: string, cardId: string, slotIndex: number) => boolean;
  onLift: (phaseId: string, slotIndex: number) => boolean;
  onClear: (phaseId: string) => boolean;
  onCheck: (phaseId: string) => BoardOutcome;
  onClose: () => void;
}

type MessageKind = 'info' | 'wrong' | 'lie';

export class BoardPanel {
  readonly el: HTMLElement;
  private readonly body = h('div', 'panel__body board');
  private readonly closeBtn: HTMLButtonElement;
  private phaseId = '';
  private selected: string | null = null;
  private messages: string[] = [];
  private messageKind: MessageKind = 'info';
  private returnFocus: HTMLElement | null = null;

  constructor(private readonly opts: BoardPanelOptions) {
    this.el = h('div', 'overlay');
    this.el.hidden = true;
    this.el.setAttribute('role', 'dialog');
    this.el.setAttribute('aria-modal', 'true');
    this.el.setAttribute('aria-label', L('Papan kronologi', 'Timeline board'));
    const card = h('section', 'panel panel--board');
    const head = h('div', 'panel__head');
    this.closeBtn = button(L('Tutup', 'Close'), 'btn btn--small', () => this.close());
    head.append(h('h2', 'panel__title', L('Papan kronologi', 'Timeline board')), this.closeBtn);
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
    const view = this.opts.view();
    // Mulai di bagian yang sedang dikerjakan (atau yang terakhir selesai bila semuanya sudah rapi).
    const current = view.phases.find((p) => p.status === 'berjalan') ?? view.phases[view.phases.length - 1];
    this.phaseId = current ? current.id : '';
    this.selected = null;
    this.messages = [];
    this.messageKind = 'info';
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

  // ------------------------------------------------------------ render

  private render(focusKey?: string): void {
    const active = document.activeElement as HTMLElement | null;
    const wantKey = focusKey ?? (active && this.body.contains(active) ? active.dataset.key : undefined);
    const scroll = this.body.scrollTop;
    const view = this.opts.view();
    const phase = view.phases.find((p) => p.id === this.phaseId) ?? view.phases[0];
    this.body.replaceChildren();
    if (!phase) {
      this.body.append(h('p', 'panel__empty', L('Papan masih kosong.', 'The board is still empty.')));
      return;
    }
    this.phaseId = phase.id;
    this.body.append(this.renderTabs(view, phase));
    this.body.append(h('p', 'board__intro', phase.intro));
    this.body.append(this.renderSlots(phase));
    if (phase.status === 'berjalan') this.body.append(this.renderTray(phase));
    else this.body.append(h('p', 'board__done', phase.status === 'selesai' ? L('Bagian ini sudah tersusun. Rumah mengingatnya persis seperti ini.', 'This part is in place. The house remembers it exactly like this.') : L('Selesaikan bagian sebelumnya dulu.', 'Finish the previous part first.')));
    this.body.append(this.renderMessage());
    this.body.append(this.renderActions(phase));
    this.body.scrollTop = scroll;
    if (wantKey) {
      const target = Array.from(this.body.querySelectorAll<HTMLElement>('[data-key]')).find((n) => n.dataset.key === wantKey);
      if (target && !(target as HTMLButtonElement).disabled) target.focus({ preventScroll: true });
    }
  }

  private renderTabs(view: BoardView, current: BoardPhaseView): HTMLElement {
    const tabs = h('div', 'chips');
    tabs.setAttribute('role', 'tablist');
    view.phases.forEach((phase, i) => {
      const suffix = phase.status === 'selesai' ? L(', selesai', ', done') : phase.status === 'terkunci' ? L(', terkunci', ', locked') : '';
      const tab = button(`${i + 1}. ${phase.title}`, `chip${phase.id === current.id ? ' chip--on' : ''}${phase.status === 'selesai' ? ' chip--done' : ''}`, () => {
        this.phaseId = phase.id;
        this.selected = null;
        this.messages = [];
        this.render(`tab:${phase.id}`);
      });
      tab.dataset.key = `tab:${phase.id}`;
      tab.setAttribute('role', 'tab');
      tab.setAttribute('aria-selected', String(phase.id === current.id));
      tab.setAttribute('aria-label', `${phase.title}${suffix}`);
      tab.disabled = phase.status === 'terkunci';
      tabs.append(tab);
    });
    return tabs;
  }

  private renderSlots(phase: BoardPhaseView): HTMLElement {
    const list = h('ol', 'board__slots');
    const open = phase.status === 'berjalan';
    phase.slots.forEach((slot, i) => {
      const li = h('li');
      const filled = slot.card !== null;
      const btn = button('', `slot${filled ? ' slot--filled' : ''}${open && this.selected ? ' slot--target' : ''}`, () => this.tapSlot(phase, i));
      btn.dataset.key = `slot:${i}`;
      btn.disabled = !open;
      const label = filled ? L(`Jam ${slot.time}, berisi ${slot.card?.title}.`, `${slot.time}, holding ${slot.card?.title}.`) : L(`Jam ${slot.time}, kosong.`, `${slot.time}, empty.`);
      btn.setAttribute('aria-label', open && filled && !this.selected ? `${label} ${L('Ketuk untuk mengangkatnya.', 'Tap to lift it.')}` : label);
      btn.append(h('span', 'slot__time', slot.time));
      btn.append(h('span', 'slot__card', slot.card ? slot.card.title : open ? (this.selected ? L('Ketuk untuk menaruh di sini', 'Tap to place it here') : L('Kosong', 'Empty')) : L('Kosong', 'Empty')));
      li.append(btn);
      list.append(li);
    });
    return list;
  }

  private renderTray(phase: BoardPhaseView): HTMLElement {
    const wrap = h('div', 'board__tray-wrap');
    wrap.append(h('h3', 'board__subtitle', L('Kepingan', 'Pieces')));
    if (phase.tray.length === 0 && phase.locked.length === 0) {
      wrap.append(h('p', 'panel__empty', L('Semua kepingan sudah di papan.', 'Every piece is on the board.')));
    }
    const tray = h('ul', 'board__tray');
    for (const card of phase.tray) {
      const li = h('li');
      li.append(this.cardButton(card));
      tray.append(li);
    }
    for (const locked of phase.locked) {
      const li = h('li');
      const ghost = h('div', 'bcard bcard--locked');
      ghost.append(h('span', 'bcard__title', L('Belum ada kepingan', 'No piece yet')), h('span', 'bcard__text', locked.hint));
      li.append(ghost);
      tray.append(li);
    }
    wrap.append(tray);
    return wrap;
  }

  private cardButton(card: BoardCardView): HTMLButtonElement {
    const on = this.selected === card.id;
    const btn = button('', `bcard${on ? ' bcard--sel' : ''}`, () => {
      this.selected = this.selected === card.id ? null : card.id;
      this.messages = [];
      this.render(`card:${card.id}`);
    });
    btn.dataset.key = `card:${card.id}`;
    btn.setAttribute('aria-pressed', String(on));
    btn.append(h('span', 'bcard__title', card.title), h('span', 'bcard__text', card.text), h('span', 'bcard__source', `Dari: ${card.source}`));
    return btn;
  }

  private renderMessage(): HTMLElement {
    const box = h('div', `board__msg board__msg--${this.messageKind}`);
    box.setAttribute('role', 'status');
    box.setAttribute('aria-live', 'polite');
    for (const text of this.messages) box.append(h('p', undefined, text));
    return box;
  }

  private renderActions(phase: BoardPhaseView): HTMLElement {
    const bar = h('div', 'board__actions');
    const open = phase.status === 'berjalan';
    const check = button(L('Periksa susunan', 'Check the order'), 'btn btn--primary', () => this.check(phase));
    check.dataset.key = 'check';
    check.disabled = !open || !phase.ready;
    const clear = button(L('Kosongkan', 'Clear'), 'btn', () => {
      if (this.opts.onClear(phase.id)) this.afterChange([], 'info', 'clear');
    });
    clear.dataset.key = 'clear';
    clear.disabled = !open || phase.slots.every((s) => s.card === null);
    bar.append(check, clear);
    if (open && !phase.ready) bar.append(h('p', 'board__note', L('Kumpulkan dulu bukti yang kurang. Kepingan yang belum ada tampil sebagai petunjuk.', 'Gather the missing evidence first. Pieces you do not have yet show as hints.')));
    return bar;
  }

  // ------------------------------------------------------------ aksi

  private tapSlot(phase: BoardPhaseView, index: number): void {
    if (this.selected) {
      const card = this.selected;
      this.selected = null;
      if (this.opts.onPlace(phase.id, card, index)) this.afterChange([], 'info', `slot:${index}`);
      else this.render(`slot:${index}`);
      return;
    }
    if (phase.slots[index]?.card && this.opts.onLift(phase.id, index)) this.afterChange([], 'info', `slot:${index}`);
  }

  private check(phase: BoardPhaseView): void {
    this.selected = null;
    const outcome = this.opts.onCheck(phase.id);
    if (outcome.kind === 'benar') {
      this.close();
      return;
    }
    const kind: MessageKind = outcome.kind === 'bohong' ? 'lie' : outcome.kind === 'salah' ? 'wrong' : 'info';
    this.afterChange(outcome.messages, kind, 'check');
  }

  private afterChange(messages: string[], kind: MessageKind, focusKey: string): void {
    this.messages = messages;
    this.messageKind = kind;
    this.render(focusKey);
  }
}
