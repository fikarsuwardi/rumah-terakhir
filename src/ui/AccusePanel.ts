/**
 * Panel Tersangka (mulai Bab 4): daftar orang yang bisa disebut Arka, catatan kualitatif tentang
 * masing-masing, dan aksi tuduhan (pilih orang, pilih bukti, lalu sebut namanya). Angka kecurigaan
 * tidak pernah tampil. Aturannya ada di src/core/accusation.ts; panel ini hanya menampilkan
 * AccuseView dan meneruskan perintah. Ramah sentuhan: semuanya ketuk.
 */
import { L } from '../i18n/lang';
import type { AccusationOutcome, AccuseView, SuspectView } from '../core/accusation';
import { EVIDENCE_KIND_LABEL, type EvidenceDef, type SuspectId } from '../core/types';
import { button, h } from './dom';

export interface AccusePanelOptions {
  view: () => AccuseView;
  /** Bukti yang dimiliki pemain menurut urutan ditemukan. */
  evidence: () => EvidenceDef[];
  onAccuse: (suspect: SuspectId, evidenceIds: string[]) => AccusationOutcome;
  onClose: () => void;
}

export class AccusePanel {
  readonly el: HTMLElement;
  private readonly body = h('div', 'panel__body board accuse');
  private readonly closeBtn: HTMLButtonElement;
  private suspect: SuspectId | null = null;
  private picked: string[] = [];
  private confirming = false;
  private message = '';
  private returnFocus: HTMLElement | null = null;

  constructor(private readonly opts: AccusePanelOptions) {
    this.el = h('div', 'overlay');
    this.el.hidden = true;
    this.el.setAttribute('role', 'dialog');
    this.el.setAttribute('aria-modal', 'true');
    this.el.setAttribute('aria-label', L('Tersangka', 'Suspects'));
    const card = h('section', 'panel panel--board');
    const head = h('div', 'panel__head');
    this.closeBtn = button(L('Tutup', 'Close'), 'btn btn--small', () => this.close());
    head.append(h('h2', 'panel__title', L('Tersangka', 'Suspects')), this.closeBtn);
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
    this.suspect = null;
    this.picked = [];
    this.confirming = false;
    this.message = '';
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
    this.body.replaceChildren();
    this.body.append(h('p', 'board__intro', view.intro));
    this.body.append(this.renderSuspects(view));
    const chosen = view.suspects.find((s) => s.id === this.suspect);
    if (chosen && chosen.known && !chosen.accused) this.body.append(this.renderEvidence(view));
    else if (chosen && chosen.accused) this.body.append(h('p', 'board__done', view.messages.already));
    this.body.append(this.renderMessage());
    this.body.append(this.renderActions(view, chosen));
    this.body.scrollTop = scroll;
    if (wantKey) {
      const target = Array.from(this.body.querySelectorAll<HTMLElement>('[data-key]')).find((n) => n.dataset.key === wantKey);
      if (target && !(target as HTMLButtonElement).disabled) target.focus({ preventScroll: true });
    }
  }

  private renderSuspects(view: AccuseView): HTMLElement {
    const list = h('ul', 'suspects');
    for (const s of view.suspects) {
      const on = this.suspect === s.id;
      const li = h('li');
      const card = button('', `suspect${on ? ' suspect--on' : ''}${s.known ? '' : ' suspect--unknown'}${s.accused ? ' suspect--accused' : ''}`, () => {
        this.suspect = on ? null : s.id;
        this.picked = [];
        this.confirming = false;
        this.message = '';
        this.render(`suspect:${s.id}`);
      });
      card.dataset.key = `suspect:${s.id}`;
      card.setAttribute('aria-pressed', String(on));
      const head = h('span', 'suspect__head');
      head.append(h('span', 'suspect__name', s.name));
      if (s.accused) head.append(h('span', 'tag-new suspect__tag', L('Sudah disebut', 'Already named')));
      card.append(head, h('span', 'suspect__summary', s.summary));
      if (s.known) card.append(h('span', 'suspect__level', `${L('Dugaan Arka', 'Arka suspects')}: ${s.suspicion}`));
      if (on) card.append(this.renderNotes(s));
      li.append(card);
      list.append(li);
    }
    return list;
  }

  private renderNotes(s: SuspectView): HTMLElement {
    const notes = h('ul', 'suspect__notes');
    if (s.notes.length === 0) {
      notes.append(h('li', undefined, s.known ? L('Belum ada catatan yang menunjuk orang ini.', 'No notes point to this person yet.') : L('Belum ada yang bisa dicatat.', 'Nothing to note yet.')));
    }
    for (const text of s.notes) notes.append(h('li', undefined, text));
    return notes;
  }

  private renderEvidence(view: AccuseView): HTMLElement {
    const wrap = h('div', 'board__tray-wrap');
    wrap.append(h('h3', 'board__subtitle', `${L('Bukti', 'Evidence')} (${this.picked.length} ${L('dari', 'of')} ${view.maxEvidence})`));
    wrap.append(h('p', 'board__note', view.evidenceHint));
    const list = h('ul', 'board__tray');
    const items = this.opts.evidence().slice().reverse();
    for (const item of items) {
      const on = this.picked.includes(item.id);
      const full = !on && this.picked.length >= view.maxEvidence;
      const li = h('li');
      const btn = button('', `bcard${on ? ' bcard--sel' : ''}`, () => this.toggle(item.id));
      btn.dataset.key = `pick:${item.id}`;
      btn.disabled = full;
      btn.setAttribute('aria-pressed', String(on));
      btn.append(h('span', 'bcard__title', item.title), h('span', 'bcard__source', EVIDENCE_KIND_LABEL[item.kind]));
      li.append(btn);
      list.append(li);
    }
    wrap.append(list);
    return wrap;
  }

  private renderMessage(): HTMLElement {
    const box = h('div', 'board__msg board__msg--wrong');
    box.setAttribute('role', 'status');
    box.setAttribute('aria-live', 'polite');
    if (this.message) box.append(h('p', undefined, this.message));
    return box;
  }

  private renderActions(view: AccuseView, chosen: SuspectView | undefined): HTMLElement {
    const bar = h('div', 'board__actions');
    if (this.confirming && chosen) {
      bar.append(h('p', 'board__note', view.confirm));
      const yes = button(L(`Ya, sebut ${chosen.name}`, `Yes, name ${chosen.name}`), 'btn btn--primary', () => this.submit());
      yes.dataset.key = 'confirm';
      const no = button(L('Batal', 'Cancel'), 'btn', () => {
        this.confirming = false;
        this.render('accuse');
      });
      no.dataset.key = 'cancel';
      bar.append(yes, no);
      return bar;
    }
    const can = Boolean(chosen && chosen.known && !chosen.accused);
    const go = button(L('Sebut nama', 'Name them'), 'btn btn--primary', () => {
      if (this.picked.length === 0) this.submit();
      else {
        this.confirming = true;
        this.message = '';
        this.render('confirm');
      }
    });
    go.dataset.key = 'accuse';
    go.disabled = !can;
    bar.append(go);
    if (!chosen) bar.append(h('p', 'board__note', L('Pilih satu orang untuk melihat catatannya.', 'Pick one person to see the notes.')));
    else if (!chosen.known) bar.append(h('p', 'board__note', view.messages.unknown));
    return bar;
  }

  // ------------------------------------------------------------ aksi

  private toggle(id: string): void {
    const at = this.picked.indexOf(id);
    if (at >= 0) this.picked.splice(at, 1);
    else this.picked.push(id);
    this.message = '';
    this.render(`pick:${id}`);
  }

  private submit(): void {
    const suspect = this.suspect;
    if (!suspect) return;
    this.confirming = false;
    const view = this.opts.view();
    const outcome = this.opts.onAccuse(suspect, this.picked.slice());
    if (outcome.kind === 'salah' || outcome.kind === 'benar') {
      // Rumah menanggapi lewat dialog; panel ditutup supaya pemain mendengarnya.
      this.suspect = null;
      this.picked = [];
      this.close();
      return;
    }
    const text: Record<string, string> = {
      tidak_dikenal: view.messages.unknown,
      tanpa_bukti: view.messages.noEvidence,
      sudah: view.messages.already,
      belum_cukup: view.messages.notEnough,
    };
    this.message = text[outcome.kind] ?? '';
    this.render('accuse');
  }
}
