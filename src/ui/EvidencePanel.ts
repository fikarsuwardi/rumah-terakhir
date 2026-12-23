/** Panel bukti: daftar per jenis, penyaring, dan tampilan detail. Hanya membaca, tidak mengubah state. */
import { L } from '../i18n/lang';
import { truthLabel } from '../core/balance';
import type { ChapterProgress } from '../core/progress';
import type { RecordingStatus } from '../core/session';
import { EVIDENCE_KINDS, EVIDENCE_KIND_LABEL, type EvidenceDef, type EvidenceKind } from '../core/types';
import { button, h } from './dom';
import { progressLines } from './progressText';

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
  private progress: ChapterProgress | null = null;
  private filter: EvidenceKind | 'semua' = 'semua';
  private detail: EvidenceDef | null = null;
  private returnFocus: HTMLElement | null = null;
  /** Id bukti yang sudah pernah dilihat pemain di panel ini (sisanya diberi tanda Baru). */
  private readonly seen = new Set<string>();
  /** Bukti yang baru sejak panel terakhir dibuka. Tanda Baru bertahan selama panel ini terbuka. */
  private fresh = new Set<string>();
  /** Posisi gulir yang dipulihkan setelah render: 'baru' gulir ke bukti baru, angka dipulihkan apa adanya. */
  private pendingScroll: 'baru' | number | null = null;
  /** Posisi gulir daftar sebelum membuka detail, dipulihkan saat kembali ke daftar. */
  private listScroll = 0;
  /** Kunci tombol yang diberi fokus setelah render berikutnya (mis. bukti yang baru ditutup detailnya). */
  private pendingFocus: string | null = null;

  constructor(private readonly opts: EvidencePanelOptions) {
    this.el = h('div', 'overlay');
    this.el.hidden = true;
    this.el.setAttribute('role', 'dialog');
    this.el.setAttribute('aria-modal', 'true');
    this.el.setAttribute('aria-label', L('Bukti', 'Evidence'));
    const card = h('section', 'panel');
    const head = h('div', 'panel__head');
    this.closeBtn = button(L('Tutup', 'Close'), 'btn btn--small', () => this.close());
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

  /** Menandai bukti yang sudah ada (mis. dari simpanan) sebagai sudah dilihat, supaya tidak dianggap baru. */
  markSeen(ids: readonly string[]): void {
    for (const id of ids) this.seen.add(id);
  }

  open(items: EvidenceDef[], truth: number, progress: ChapterProgress, returnFocus?: HTMLElement): void {
    this.items = items;
    this.truth = truth;
    this.progress = progress;
    this.filter = 'semua';
    this.detail = null;
    this.returnFocus = returnFocus ?? null;
    this.fresh = new Set(items.filter((i) => !this.seen.has(i.id)).map((i) => i.id));
    for (const item of items) this.seen.add(item.id);
    this.pendingScroll = 'baru';
    this.el.hidden = false;
    this.render();
    this.closeBtn.focus({ preventScroll: true });
  }

  /** Menyegarkan isi bila bukti bertambah saat panel terbuka. */
  update(items: EvidenceDef[], truth: number, progress: ChapterProgress): void {
    this.items = items;
    this.truth = truth;
    this.progress = progress;
    if (!this.el.hidden) this.render();
  }

  close(): void {
    if (this.el.hidden) return;
    this.el.hidden = true;
    this.returnFocus?.focus({ preventScroll: true });
    this.opts.onClose();
  }

  private render(): void {
    // Render ulang karena bukti bertambah atau penyaring berganti tidak boleh melempar pemain ke atas.
    const keep = this.pendingScroll ?? this.body.scrollTop;
    this.pendingScroll = null;
    const active = document.activeElement as HTMLElement | null;
    const focusKey = this.pendingFocus ?? (active && this.body.contains(active) ? active.dataset.key : undefined);
    this.pendingFocus = null;
    this.body.replaceChildren();
    if (this.detail) {
      this.renderDetail(this.detail);
      this.body.scrollTop = 0;
      return;
    }
    this.renderList();
    if (keep === 'baru') {
      const first = this.body.querySelector<HTMLElement>('.evidence-item--new');
      if (first) first.scrollIntoView({ block: 'center' });
      else this.body.scrollTop = 0;
    } else {
      this.body.scrollTop = keep;
    }
    if (focusKey) {
      const target = Array.from(this.body.querySelectorAll<HTMLElement>('[data-key]')).find((n) => n.dataset.key === focusKey);
      target?.focus({ preventScroll: true });
    }
  }

  private renderList(): void {
    this.title.textContent = `${L('Bukti', 'Evidence')} (${this.items.length})`;
    if (this.progress) {
      const box = h('div', 'progress');
      box.append(...progressLines(this.progress).map((t) => h('p', undefined, t)));
      this.body.append(box);
    }
    this.body.append(h('p', 'panel__belief', `${L('Keyakinan Arka', 'What Arka believes')}: ${truthLabel(this.truth)}`));
    if (this.fresh.size > 0) {
      this.body.append(h('p', 'panel__new', L(`${this.fresh.size} bukti baru sejak terakhir kamu membuka panel ini. Ditandai Baru.`, `${this.fresh.size} new since you last opened this panel. Marked New.`)));
    }

    if (this.items.length === 0) {
      this.body.append(h('p', 'panel__empty', L('Belum ada bukti. Periksa benda-benda di sekitarmu.', 'No evidence yet. Examine the things around you.')));
      return;
    }

    const chips = h('div', 'chips');
    const addChip = (value: EvidenceKind | 'semua', label: string): void => {
      const chip = button(label, `chip${this.filter === value ? ' chip--on' : ''}`, () => {
        this.filter = value;
        this.pendingScroll = 0;
        this.render();
      });
      chip.dataset.key = `chip:${value}`;
      chip.setAttribute('aria-pressed', String(this.filter === value));
      chips.append(chip);
    };
    addChip('semua', `${L('Semua', 'All')} ${this.items.length}`);
    for (const kind of EVIDENCE_KINDS) {
      const n = this.items.filter((i) => i.kind === kind).length;
      if (n > 0) addChip(kind, `${EVIDENCE_KIND_LABEL[kind]} ${n}`);
    }
    this.body.append(chips);

    const list = h('ul', 'evidence-list');
    for (const item of this.items.filter((i) => this.filter === 'semua' || i.kind === this.filter)) {
      const li = h('li');
      const isNew = this.fresh.has(item.id);
      const open = button('', `evidence-item${isNew ? ' evidence-item--new' : ''}`, () => {
        this.listScroll = this.body.scrollTop;
        this.detail = item;
        this.render();
      });
      open.dataset.key = `item:${item.id}`;
      const head = h('span', 'evidence-item__head');
      head.append(h('span', `kind kind--${item.kind}`, EVIDENCE_KIND_LABEL[item.kind]));
      if (isNew) head.append(h('span', 'tag-new', L('Baru', 'New')));
      open.append(
        head,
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
    const play = button(status.heard ? L('Putar lagi', 'Play again') : L('Putar rekaman', 'Play recording'), 'btn btn--primary', () => this.opts.onPlay(item.id));
    play.disabled = !status.playable;
    const note = status.hint ?? (status.heard ? L('Sudah kamu dengar.', 'You have heard it.') : L('Belum didengar.', 'Not heard yet.'));
    box.append(play, h('p', 'recording__note', note));
    return box;
  }

  private renderDetail(item: EvidenceDef): void {
    this.title.textContent = item.title;
    const back = button(L('Kembali ke daftar', 'Back to the list'), 'btn btn--small', () => {
      this.detail = null;
      this.pendingScroll = this.listScroll;
      this.pendingFocus = `item:${item.id}`;
      this.render();
    });
    const meta = h('p', 'detail__meta');
    meta.append(h('span', `kind kind--${item.kind}`, EVIDENCE_KIND_LABEL[item.kind]), ` ${L('Ditemukan di Bab', 'Found in Chapter')} ${item.chapter}`);
    const text = h('div', 'detail__text');
    for (const para of item.text.split('\n\n')) text.append(h('p', undefined, para));
    this.body.append(back, meta);
    const recording = item.recording ? this.opts.status(item.id) : null;
    if (recording) this.body.append(this.renderRecording(item, recording));
    this.body.append(text);
    back.focus({ preventScroll: true });
  }
}
