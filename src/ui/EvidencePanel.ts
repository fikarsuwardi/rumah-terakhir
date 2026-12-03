/** Panel bukti: daftar per jenis, penyaring, dan tampilan detail. Hanya membaca, tidak mengubah state. */
import { truthLabel } from '../core/balance';
import type { RecordingStatus } from '../core/session';
import { EVIDENCE_KINDS, EVIDENCE_KIND_LABEL, type EvidenceDef, type EvidenceKind } from '../core/types';
import { button, h } from './dom';

export interface EvidencePanelOptions {
  onClose: () => void;
  onPlay: (evidenceId: string) => void;
  /** Status pemutaran bila bukti ini rekaman yang dimiliki pemain, kalau tidak null. */
  status: (evidenceId: string) => RecordingStatus | null;
}

export class EvidencePanel {
  readonly el: HTMLElement;
  private readonly body = h('div', 'panel__body');
  private readonly title = h('h2', 'panel__title');
  private readonly closeBtn: HTMLButtonElement;
  private items: EvidenceDef[] = [];
  private truth = 0;
  private filter: EvidenceKind | 'semua' = 'semua';
  private detail: EvidenceDef | null = null;
  private returnFocus: HTMLElement | null = null;

  constructor(private readonly opts: EvidencePanelOptions) {
    this.el = h('div', 'overlay');
    this.el.hidden = true;
    this.el.setAttribute('role', 'dialog');
    this.el.setAttribute('aria-modal', 'true');
    this.el.setAttribute('aria-label', 'Bukti');
    const card = h('section', 'panel');
    const head = h('div', 'panel__head');
    this.closeBtn = button('Tutup', 'btn btn--small', () => this.close());
    head.append(this.title, this.closeBtn);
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

  open(items: EvidenceDef[], truth: number, returnFocus?: HTMLElement): void {
    this.items = items;
    this.truth = truth;
    this.filter = 'semua';
    this.detail = null;
    this.returnFocus = returnFocus ?? null;
    this.el.hidden = false;
    this.render();
    this.closeBtn.focus({ preventScroll: true });
  }

  /** Menyegarkan isi bila bukti bertambah saat panel terbuka. */
  update(items: EvidenceDef[], truth: number): void {
    this.items = items;
    this.truth = truth;
    if (!this.el.hidden) this.render();
  }

  close(): void {
    if (this.el.hidden) return;
    this.el.hidden = true;
    this.returnFocus?.focus({ preventScroll: true });
    this.opts.onClose();
  }

  private render(): void {
    this.body.replaceChildren();
    if (this.detail) this.renderDetail(this.detail);
    else this.renderList();
  }

  private renderList(): void {
    this.title.textContent = `Bukti (${this.items.length})`;
    this.body.append(h('p', 'panel__belief', `Keyakinan Arka: ${truthLabel(this.truth)}`));

    if (this.items.length === 0) {
      this.body.append(h('p', 'panel__empty', 'Belum ada bukti. Periksa benda-benda di sekitarmu.'));
      return;
    }

    const chips = h('div', 'chips');
    const addChip = (value: EvidenceKind | 'semua', label: string): void => {
      const chip = button(label, `chip${this.filter === value ? ' chip--on' : ''}`, () => {
        this.filter = value;
        this.render();
      });
      chip.setAttribute('aria-pressed', String(this.filter === value));
      chips.append(chip);
    };
    addChip('semua', `Semua ${this.items.length}`);
    for (const kind of EVIDENCE_KINDS) {
      const n = this.items.filter((i) => i.kind === kind).length;
      if (n > 0) addChip(kind, `${EVIDENCE_KIND_LABEL[kind]} ${n}`);
    }
    this.body.append(chips);

    const list = h('ul', 'evidence-list');
    for (const item of this.items.filter((i) => this.filter === 'semua' || i.kind === this.filter)) {
      const li = h('li');
      const open = button('', 'evidence-item', () => {
        this.detail = item;
        this.render();
      });
      open.append(
        h('span', `kind kind--${item.kind}`, EVIDENCE_KIND_LABEL[item.kind]),
        h('span', 'evidence-item__title', item.title),
        h('span', 'evidence-item__summary', item.summary),
      );
      li.append(open);
      list.append(li);
    }
    this.body.append(list);
  }

  /** Tombol putar rekaman: aktif bila pemutarnya sudah ada, kalau tidak menampilkan petunjuk. */
  private renderRecording(item: EvidenceDef, status: RecordingStatus): HTMLElement {
    const box = h('div', 'recording');
    const play = button(status.heard ? 'Putar lagi' : 'Putar rekaman', 'btn btn--primary', () => this.opts.onPlay(item.id));
    play.disabled = !status.playable;
    const note = status.hint ?? (status.heard ? 'Sudah kamu dengar.' : 'Belum didengar.');
    box.append(play, h('p', 'recording__note', note));
    return box;
  }

  private renderDetail(item: EvidenceDef): void {
    this.title.textContent = item.title;
    const back = button('Kembali ke daftar', 'btn btn--small', () => {
      this.detail = null;
      this.render();
    });
    const meta = h('p', 'detail__meta');
    meta.append(h('span', `kind kind--${item.kind}`, EVIDENCE_KIND_LABEL[item.kind]), ` Ditemukan di Bab ${item.chapter}`);
    const text = h('div', 'detail__text');
    for (const para of item.text.split('\n\n')) text.append(h('p', undefined, para));
    this.body.append(back, meta);
    const recording = item.recording ? this.opts.status(item.id) : null;
    if (recording) this.body.append(this.renderRecording(item, recording));
    this.body.append(text);
    back.focus({ preventScroll: true });
  }
}
