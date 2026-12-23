/**
 * Kartu nama panggilan (permintaan pemilik 23 Des 2026, logika di `src/nama.ts`). Sebelum masuk
 * permainan kartunya wajib: tanpa Tutup atau Batal, Escape dan ketukan di latar tidak menutupnya,
 * fokus tetap di dalam kartu, dan Lanjut aktif mulai 2 karakter. Dari Pengaturan atau Menu kartunya
 * mengganti nama dan boleh dibatalkan.
 */
import { L } from '../i18n/lang';
import { NAMA_MAKS, namaSah, rapikanNamaPanggilan } from '../nama';
import { button, h } from './dom';

export interface NamePanelOptions {
  /** Nama yang sudah dirapikan dan sah. */
  onSave: (name: string) => void;
  /** Kartu ganti nama ditutup tanpa menyimpan. */
  onCancel: () => void;
}

export class NamePanel {
  readonly el: HTMLElement;
  private readonly card = h('section', 'panel panel--narrow namecard');
  private readonly closeBtn: HTMLButtonElement;
  private readonly lead = h('p', 'menu__note');
  private readonly input = h('input', 'review__input');
  private readonly saveBtn: HTMLButtonElement;
  private readonly cancelBtn: HTMLButtonElement;
  private required = false;

  constructor(private readonly opts: NamePanelOptions) {
    this.el = h('div', 'overlay overlay--name');
    this.el.hidden = true;
    this.el.setAttribute('role', 'dialog');
    this.el.setAttribute('aria-modal', 'true');
    this.el.setAttribute('aria-labelledby', 'name-title');

    const head = h('div', 'panel__head');
    const title = h('h2', 'panel__title', L('Nama panggilanmu', 'Your nickname'));
    title.id = 'name-title';
    this.closeBtn = button(L('Tutup', 'Close'), 'btn btn--small', () => this.cancel());
    head.append(title, this.closeBtn);

    this.lead.textContent = L('Mau dipanggil apa? Isi nama panggilan untuk mulai main.', 'What should we call you? Type a nickname to start playing.');

    // Satu kolom dalam form: Enter di papan ketik HP atau desktop ikut menyimpan.
    const form = h('form', 'namecard__form');
    form.noValidate = true;
    this.input.type = 'text';
    this.input.maxLength = NAMA_MAKS;
    this.input.setAttribute('autocomplete', 'nickname');
    this.input.setAttribute('autocapitalize', 'words');
    this.input.setAttribute('enterkeyhint', 'done');
    this.input.spellcheck = false;
    this.input.setAttribute('aria-label', L('Nama panggilan', 'Nickname'));
    this.input.placeholder = L('2 sampai 20 karakter', '2 to 20 characters');
    this.input.addEventListener('input', () => this.refresh());

    this.saveBtn = h('button', 'btn btn--primary');
    this.saveBtn.type = 'submit';
    this.cancelBtn = button(L('Batal', 'Cancel'), 'btn', () => this.cancel());
    const actions = h('div', 'menu__row');
    actions.append(this.saveBtn, this.cancelBtn);

    form.append(
      this.input,
      h('p', 'menu__note', L('Hanya untuk statistik pemain. Hanya pembuat game yang melihatnya, dan bisa diubah di Pengaturan.', 'Only for player statistics. Only the game maker sees it, and you can change it in Settings.')),
      actions,
    );
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      this.save();
    });

    this.card.append(head, this.lead, form);
    this.el.append(this.card);
    this.el.addEventListener('click', (e) => {
      if (e.target !== this.el) return;
      // Kartu wajib tidak tertutup; ketukan di latar mengembalikan kursor ke kolom nama.
      if (this.required) this.input.focus({ preventScroll: true });
      else this.cancel();
    });
    // Fase tangkap: kartu ini di atas Pengaturan, jadi Escape dan Tab tidak boleh sampai ke bawahnya.
    window.addEventListener(
      'keydown',
      (e) => {
        if (this.el.hidden) return;
        if (e.key === 'Escape') {
          e.stopPropagation();
          e.preventDefault();
          if (!this.required) this.cancel();
        } else if (e.key === 'Tab') {
          this.trapFocus(e);
        }
      },
      true,
    );
  }

  get visible(): boolean {
    return !this.el.hidden;
  }

  /** `required`: kartu wajib sebelum masuk permainan. Selain itu kartu ganti nama. */
  open(current: string, required: boolean): void {
    this.required = required;
    this.input.value = current;
    this.lead.hidden = !required;
    this.closeBtn.hidden = required;
    this.cancelBtn.hidden = required;
    this.saveBtn.textContent = required ? L('Lanjut', 'Continue') : L('Simpan', 'Save');
    this.refresh();
    this.el.hidden = false;
    this.input.focus({ preventScroll: true });
  }

  /** Ditutup paksa (mis. kembali ke layar judul), tanpa memanggil apa pun. */
  close(): void {
    this.el.hidden = true;
  }

  private refresh(): void {
    this.saveBtn.disabled = !namaSah(rapikanNamaPanggilan(this.input.value));
  }

  private save(): void {
    const name = rapikanNamaPanggilan(this.input.value);
    if (!namaSah(name)) return;
    this.el.hidden = true;
    this.opts.onSave(name);
  }

  private cancel(): void {
    if (this.el.hidden || this.required) return;
    this.el.hidden = true;
    this.opts.onCancel();
  }

  private trapFocus(e: KeyboardEvent): void {
    const items = [...this.card.querySelectorAll<HTMLElement>('button, input')].filter((n) => !n.hidden && !(n as HTMLButtonElement).disabled);
    if (items.length === 0) return;
    const first = items[0]!;
    const last = items[items.length - 1]!;
    const active = document.activeElement;
    if (!this.card.contains(active)) {
      e.preventDefault();
      first.focus();
    } else if (e.shiftKey && active === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && active === last) {
      e.preventDefault();
      first.focus();
    }
  }
}
