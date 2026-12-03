/** Menu jeda: volume, bisu, simpan, cara bermain, dan kembali ke layar judul. */
import { button, h } from './dom';

export interface MenuOptions {
  onVolume: (volume: number) => void;
  onMute: (muted: boolean) => void;
  /** Mengembalikan pesan hasil untuk ditampilkan. */
  onSave: () => string;
  onTitle: () => void;
  onClose: () => void;
}

export class MenuPanel {
  readonly el: HTMLElement;
  private readonly slider: HTMLInputElement;
  private readonly muteBtn: HTMLButtonElement;
  private readonly status = h('p', 'panel__status');
  private muted = false;
  private returnFocus: HTMLElement | null = null;

  constructor(private readonly opts: MenuOptions) {
    this.el = h('div', 'overlay');
    this.el.hidden = true;
    this.el.setAttribute('role', 'dialog');
    this.el.setAttribute('aria-modal', 'true');
    this.el.setAttribute('aria-label', 'Menu');

    const card = h('section', 'panel panel--narrow');
    const head = h('div', 'panel__head');
    head.append(h('h2', 'panel__title', 'Menu'), button('Tutup', 'btn btn--small', () => this.close()));

    const volume = h('div', 'field');
    const label = h('label', 'field__label', 'Volume');
    this.slider = h('input');
    this.slider.type = 'range';
    this.slider.min = '0';
    this.slider.max = '100';
    this.slider.step = '5';
    this.slider.id = 'menu-volume';
    label.htmlFor = 'menu-volume';
    this.slider.addEventListener('input', () => opts.onVolume(Number(this.slider.value) / 100));
    this.muteBtn = button('', 'btn btn--small', () => {
      this.muted = !this.muted;
      this.renderMute();
      opts.onMute(this.muted);
    });
    volume.append(label, this.slider, this.muteBtn);

    const save = button('Simpan sekarang', 'btn', () => {
      this.status.textContent = opts.onSave();
    });
    const toTitle = button('Kembali ke layar judul', 'btn', () => {
      this.close();
      opts.onTitle();
    });

    const help = h('div', 'help');
    help.append(
      h('h3', 'help__title', 'Cara bermain'),
      h('p', undefined, 'Periksa benda yang berpendar samar. Ketuk atau klik untuk memeriksa, seret atau pakai tombol panah di tepi layar untuk melihat sekeliling.'),
      h('p', undefined, 'Papan ketik: panah kiri dan kanan menggeser pandangan, panah atas dan bawah memilih benda, Enter memeriksa.'),
      h('p', undefined, 'Semua bukti ada di tombol Bukti. Tidak ada yang mengejarmu. Rumah ini hanya mengamati.'),
    );

    card.append(head, volume, this.status, save, toTitle, help);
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

  open(volume: number, muted: boolean, returnFocus?: HTMLElement): void {
    this.slider.value = String(Math.round(volume * 100));
    this.muted = muted;
    this.renderMute();
    this.status.textContent = '';
    this.returnFocus = returnFocus ?? null;
    this.el.hidden = false;
    this.slider.focus({ preventScroll: true });
  }

  close(): void {
    if (this.el.hidden) return;
    this.el.hidden = true;
    this.returnFocus?.focus({ preventScroll: true });
    this.opts.onClose();
  }

  private renderMute(): void {
    this.muteBtn.textContent = this.muted ? 'Suara mati' : 'Suara nyala';
    this.muteBtn.setAttribute('aria-pressed', String(this.muted));
  }
}
