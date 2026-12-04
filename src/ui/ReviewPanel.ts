/**
 * Formulir review pemain, dibuka dari bagian Review di Pengaturan atau Menu. Logika kiriman ada di
 * `src/review.ts`; di sini hanya tampilan dan pembacaan isi formulir. Tanpa pop-up otomatis dan
 * tidak pernah muncul di layar ending.
 */
import { L } from '../i18n/lang';
import { NAMA_MAKS, TEKS_MAKS, type DraftReview, type HasilKirim } from '../review';
import { button, h } from './dom';

export interface ReviewPanelOptions {
  /** Mengirim isi formulir. `website` adalah kolom jebakan bot. */
  onSend: (draft: DraftReview, website: string) => Promise<HasilKirim>;
  onClose: () => void;
}

function pesan(p: 'skor' | Exclude<HasilKirim, 'ok'>): string {
  switch (p) {
    case 'skor':
      return L('Pilih skor 1 sampai 10.', 'Pick a score from 1 to 10.');
    case 'offline':
      return L('Kamu sedang offline. Sambungkan internet lalu coba lagi.', 'You are offline. Connect to the internet and try again.');
    case 'gagal':
      return L('Review gagal dikirim. Coba lagi nanti.', 'The review could not be sent. Try again later.');
    default:
      return L('Sedang terlalu banyak review. Coba lagi nanti.', 'Too many reviews right now. Try again later.');
  }
}

export class ReviewPanel {
  readonly el: HTMLElement;
  private readonly form = h('div', 'review');
  private readonly done = h('div', 'review');
  private readonly scores: HTMLInputElement[] = [];
  private readonly scoreSet = h('fieldset', 'review__scores');
  private readonly text = h('textarea', 'review__text');
  private readonly name = h('input', 'review__input');
  private readonly anon = h('input');
  private readonly trap = h('input');
  private readonly msg = h('p', 'review__msg');
  private readonly sendBtn: HTMLButtonElement;
  private sending = false;

  constructor(private readonly opts: ReviewPanelOptions) {
    this.el = h('div', 'overlay overlay--review');
    this.el.hidden = true;
    this.el.setAttribute('role', 'dialog');
    this.el.setAttribute('aria-modal', 'true');
    this.el.setAttribute('aria-label', L('Review kamu', 'Your review'));

    const card = h('section', 'panel panel--narrow');
    const head = h('div', 'panel__head');
    head.append(h('h2', 'panel__title', L('Review kamu', 'Your review')), button(L('Tutup', 'Close'), 'btn btn--small', () => this.close()));

    this.scoreSet.append(h('legend', 'review__label', L('Skor (1 sampai 10)', 'Score (1 to 10)')));
    const grid = h('div', 'review__grid');
    for (let n = 1; n <= 10; n++) {
      const label = h('label', 'review__score');
      const input = h('input');
      input.type = 'radio';
      input.name = 'review-score';
      input.value = String(n);
      input.setAttribute('aria-label', `${L('Skor', 'Score')} ${n}`);
      input.addEventListener('change', () => this.scoreSet.classList.remove('review__scores--bad'));
      const face = h('span', undefined, String(n));
      face.setAttribute('aria-hidden', 'true');
      label.append(input, face);
      grid.append(label);
      this.scores.push(input);
    }
    this.scoreSet.append(grid);

    const textLabel = h('label', 'review__label', L('Review (boleh kosong)', 'Review (optional)'));
    this.text.id = 'review-text';
    textLabel.htmlFor = 'review-text';
    this.text.maxLength = TEKS_MAKS;
    this.text.rows = 5;
    this.text.placeholder = L('Apa yang kamu suka? Apa yang bisa lebih baik?', 'What did you like? What could be better?');

    const nameLabel = h('label', 'review__label', L('Nama', 'Name'));
    this.name.id = 'review-name';
    nameLabel.htmlFor = 'review-name';
    this.name.type = 'text';
    this.name.maxLength = NAMA_MAKS;
    this.name.setAttribute('autocomplete', 'nickname');
    this.name.placeholder = L('Namamu', 'Your name');

    const anonLabel = h('label', 'review__toggle');
    this.anon.type = 'checkbox';
    this.anon.addEventListener('change', () => (this.name.disabled = this.anon.checked));
    anonLabel.append(this.anon, document.createTextNode(` ${L('Kirim sebagai anonim', 'Send anonymously')}`));

    // Kolom jebakan bot: tersembunyi dari manusia dan pembaca layar.
    const trapBox = h('div', 'review__trap');
    trapBox.setAttribute('aria-hidden', 'true');
    this.trap.type = 'text';
    this.trap.name = 'website';
    this.trap.tabIndex = -1;
    this.trap.autocomplete = 'off';
    trapBox.append(this.trap);

    this.msg.setAttribute('role', 'status');
    this.msg.setAttribute('aria-live', 'polite');
    this.sendBtn = button(L('Kirim review', 'Send review'), 'btn btn--primary', () => void this.send());
    const actions = h('div', 'menu__row');
    actions.append(this.sendBtn, button(L('Batal', 'Cancel'), 'btn', () => this.close()));

    this.form.append(
      this.scoreSet,
      textLabel,
      this.text,
      nameLabel,
      this.name,
      anonLabel,
      trapBox,
      h('p', 'menu__note', L('Review hanya dibaca pembuat game dan tidak ditampilkan ke publik. Kalau dikirim lagi, review lamamu diganti.', 'Only the game maker reads reviews and they are never shown publicly. Sending again replaces your old review.')),
      this.msg,
      actions,
    );

    this.done.append(
      h('p', 'review__msg review__msg--ok', L('Terima kasih! Review kamu sudah terkirim.', 'Thank you! Your review has been sent.')),
      button(L('Tutup', 'Close'), 'btn', () => this.close()),
    );

    card.append(head, this.form, this.done);
    this.el.append(card);
    this.el.addEventListener('click', (e) => {
      if (e.target === this.el) this.close();
    });
    // Fase tangkap: Escape menutup formulir ini saja, bukan Menu di bawahnya.
    window.addEventListener(
      'keydown',
      (e) => {
        if (this.el.hidden || e.key !== 'Escape') return;
        e.stopPropagation();
        this.close();
      },
      true,
    );
  }

  get visible(): boolean {
    return !this.el.hidden;
  }

  open(draft: DraftReview): void {
    for (const input of this.scores) input.checked = Number(input.value) === draft.score;
    this.text.value = draft.text;
    this.name.value = draft.name;
    this.anon.checked = draft.anonymous;
    this.name.disabled = draft.anonymous;
    this.trap.value = '';
    this.setMessage(null);
    this.scoreSet.classList.remove('review__scores--bad');
    this.form.hidden = false;
    this.done.hidden = true;
    this.setSending(false);
    this.el.hidden = false;
    (this.scores.find((s) => s.checked) ?? this.scores[0])?.focus({ preventScroll: true });
  }

  close(): void {
    if (this.el.hidden) return;
    this.el.hidden = true;
    this.opts.onClose();
  }

  private async send(): Promise<void> {
    if (this.sending) return;
    const picked = this.scores.find((s) => s.checked);
    const draft: DraftReview = {
      score: picked ? Number(picked.value) : null,
      text: this.text.value,
      name: this.name.value,
      anonymous: this.anon.checked,
    };
    if (draft.score === null) {
      this.scoreSet.classList.add('review__scores--bad');
      this.setMessage(pesan('skor'));
      return;
    }
    this.setMessage(null);
    this.setSending(true);
    const result = await this.opts.onSend(draft, this.trap.value);
    this.setSending(false);
    if (result === 'ok') {
      this.form.hidden = true;
      this.done.hidden = false;
      return;
    }
    this.setMessage(pesan(result));
  }

  private setSending(sending: boolean): void {
    this.sending = sending;
    this.sendBtn.disabled = sending;
    this.form.setAttribute('aria-busy', String(sending));
    this.sendBtn.textContent = sending ? L('Mengirim...', 'Sending...') : L('Kirim review', 'Send review');
  }

  private setMessage(text: string | null): void {
    this.msg.textContent = text ?? '';
    this.msg.classList.toggle('review__msg--bad', Boolean(text));
  }
}
