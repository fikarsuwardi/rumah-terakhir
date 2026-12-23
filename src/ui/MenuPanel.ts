/**
 * Menu jeda dan Pengaturan. Dari layar judul (Pengaturan): volume, bahasa, nama panggilan, review,
 * dukungan.
 * Di dalam game (Menu): ditambah simpan, kembali ke layar judul, dan cara bermain.
 */
import { L, LANG_NAMES, LANGS, lang, type Lang } from '../i18n/lang';
import { button, h } from './dom';

/**
 * Halaman Ko-fi dan Trakteer pemilik (permintaan pemilik 30 Nov dan 4 Des 2026): keduanya selalu
 * tampil di bahasa apa pun. Tautan biasa, tanpa SDK atau kode pembayaran.
 */
export const KOFI_URL = 'https://ko-fi.com/freebenchtools/tip/';
export const TRAKTEER_URL = 'https://trakteer.id/fikarsuwardi/tip';

export interface MenuOptions {
  version: string;
  onVolume: (volume: number) => void;
  onMute: (muted: boolean) => void;
  /** Mengembalikan pesan hasil untuk ditampilkan. */
  onSave: () => string;
  onTitle: () => void;
  /** Ganti bahasa. Mengembalikan pesan bila belum bisa (mis. dialog sedang berjalan), atau null bila halaman dimuat ulang. */
  onLang: (l: Lang) => string | null;
  onReview: () => void;
  /** Membuka kartu ganti nama panggilan. */
  onName: () => void;
  onClose: () => void;
}

/** Di mana panel dibuka. */
export type MenuMode = 'judul' | 'game';
/** Bagian Review: null bila pemain belum pernah main, 'ubah' bila sudah pernah mengirim. */
export type ReviewState = 'tulis' | 'ubah' | null;

export class MenuPanel {
  readonly el: HTMLElement;
  private readonly title = h('h2', 'panel__title');
  private readonly slider: HTMLInputElement;
  private readonly muteBtn: HTMLButtonElement;
  private readonly status = h('p', 'panel__status');
  private readonly gameOnly: HTMLElement[];
  private readonly reviewPart = h('div', 'menu__part');
  private readonly reviewBtn: HTMLButtonElement;
  private readonly nameText = h('p', 'menu__name');
  private readonly nameBtn: HTMLButtonElement;
  private muted = false;
  private returnFocus: HTMLElement | null = null;

  constructor(private readonly opts: MenuOptions) {
    this.el = h('div', 'overlay');
    this.el.hidden = true;
    this.el.setAttribute('role', 'dialog');
    this.el.setAttribute('aria-modal', 'true');

    const card = h('section', 'panel panel--narrow');
    const head = h('div', 'panel__head');
    head.append(this.title, button(L('Tutup', 'Close'), 'btn btn--small', () => this.close()));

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

    const langPart = h('div', 'menu__part');
    const langRow = h('div', 'menu__row');
    langRow.setAttribute('role', 'group');
    langRow.setAttribute('aria-label', L('Bahasa', 'Language'));
    for (const l of LANGS) {
      const b = button(LANG_NAMES[l], `btn btn--small${l === lang() ? ' btn--primary' : ''}`, () => {
        if (l === lang()) return;
        const msg = opts.onLang(l);
        if (msg) this.status.textContent = msg;
      });
      b.lang = l;
      b.setAttribute('aria-pressed', String(l === lang()));
      langRow.append(b);
    }
    langPart.append(h('h3', 'menu__title', L('Bahasa', 'Language')), langRow);

    const namePart = h('div', 'menu__part');
    this.nameBtn = button('', 'btn', () => opts.onName());
    namePart.append(h('h3', 'menu__title', L('Nama panggilan', 'Nickname')), this.nameText, this.nameBtn);

    const save = button(L('Simpan sekarang', 'Save now'), 'btn', () => {
      this.status.textContent = opts.onSave();
    });
    const toTitle = button(L('Kembali ke layar judul', 'Back to the title screen'), 'btn', () => {
      this.close();
      opts.onTitle();
    });

    this.reviewBtn = button('', 'btn', () => opts.onReview());
    this.reviewPart.append(
      h('h3', 'menu__title', 'Review'),
      h('p', 'menu__note', L('Ceritakan pendapatmu ke pembuat game. Hanya pembuat game yang membacanya.', 'Tell the game maker what you think. Only the game maker reads it.')),
      this.reviewBtn,
    );

    const support = h('div', 'menu__part');
    const supportLinks = h('div', 'menu__row');
    for (const [label, url] of [['Ko-fi', KOFI_URL], ['Trakteer', TRAKTEER_URL]]) {
      const link = h('a', 'btn btn--link', label);
      link.href = url;
      link.target = '_blank';
      link.rel = 'noopener';
      supportLinks.append(link);
    }
    support.append(
      h('h3', 'menu__title', L('Dukung pembuat game', 'Support the game maker')),
      h('p', 'menu__note', L('Game ini gratis. Kalau kamu suka, kamu bisa mendukung pembuatnya lewat Ko-fi atau Trakteer.', 'This game is free. If you enjoy it, you can support its maker on Ko-fi or Trakteer.')),
      supportLinks,
    );

    const help = h('div', 'help');
    help.append(
      h('h3', 'help__title', L('Cara bermain', 'How to play')),
      h('p', undefined, L('Periksa benda yang berpendar samar. Ketuk atau klik untuk memeriksa, seret atau pakai tombol panah di tepi layar untuk melihat sekeliling.', 'Examine the objects that glow faintly. Tap or click to examine, drag or use the arrow buttons at the screen edges to look around.')),
      h('p', undefined, L('Papan ketik: panah kiri dan kanan menggeser pandangan, panah atas dan bawah memilih benda, Enter memeriksa.', 'Keyboard: left and right arrows turn the view, up and down arrows pick an object, Enter examines it.')),
      h('p', undefined, L('Semua bukti ada di tombol Bukti. Tidak ada yang mengejarmu. Rumah ini hanya mengamati.', 'All evidence is under the Evidence button. Nothing chases you. The house only watches.')),
      h('p', undefined, L('Pakai headphone kalau bisa. Banyak petunjuk ada di suara.', 'Use headphones if you can. Many clues are in the sound.')),
    );

    const stats = h('p', 'menu__note', L('Setiap kunjungan dihitung untuk statistik kami: jenis perangkat, perkiraan kota, dan nama panggilanmu. Alamat IP tidak disimpan.', 'Each visit is counted for our statistics: device type, approximate city, and your nickname. IP addresses are not stored.'));
    const locationNote = h('p', 'menu__note', L('Kalau kamu menjawab Boleh di kartu lokasi, lokasi kasarmu (sekitar 1 km) juga dihitung.', 'If you answer Sure on the location card, your rough location (about 1 km) is counted too.'));
    const version = h('p', 'menu__version', `Rumah Terakhir ${opts.version}`);

    this.gameOnly = [save, toTitle, help];
    card.append(head, volume, langPart, namePart, this.status, save, toTitle, this.reviewPart, support, help, stats, locationNote, version);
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

  open(mode: MenuMode, volume: number, muted: boolean, review: ReviewState, returnFocus?: HTMLElement): void {
    const name = mode === 'game' ? 'Menu' : L('Pengaturan', 'Settings');
    this.title.textContent = name;
    this.el.setAttribute('aria-label', name);
    for (const node of this.gameOnly) node.hidden = mode !== 'game';
    this.slider.value = String(Math.round(volume * 100));
    this.muted = muted;
    this.renderMute();
    this.setReview(review);
    this.status.textContent = '';
    this.returnFocus = returnFocus ?? null;
    this.el.hidden = false;
    this.slider.focus({ preventScroll: true });
  }

  /** Bagian Review muncul setelah pemain pernah bermain; labelnya berubah setelah review terkirim. */
  setReview(review: ReviewState): void {
    this.reviewPart.hidden = review === null;
    this.reviewBtn.textContent = review === 'ubah' ? L('Ubah review', 'Edit review') : L('Tulis review', 'Write a review');
  }

  /** Nama panggilan saat ini, atau null bila belum diisi. */
  setName(name: string | null): void {
    this.nameText.textContent = name ?? L('Belum diisi', 'Not set yet');
    this.nameText.classList.toggle('menu__name--empty', name === null);
    this.nameBtn.textContent = name === null ? L('Isi nama', 'Set nickname') : L('Ubah nama', 'Change nickname');
  }

  /** Fokus kembali ke tombol nama setelah kartu nama ditutup. */
  focusName(): void {
    if (!this.el.hidden) this.nameBtn.focus({ preventScroll: true });
  }

  /** Fokus kembali ke tombol Review setelah formulir review ditutup. */
  focusReview(): void {
    if (!this.el.hidden && !this.reviewPart.hidden) this.reviewBtn.focus({ preventScroll: true });
  }

  close(): void {
    if (this.el.hidden) return;
    this.el.hidden = true;
    this.returnFocus?.focus({ preventScroll: true });
    this.opts.onClose();
  }

  private renderMute(): void {
    this.muteBtn.textContent = this.muted ? L('Suara mati', 'Sound off') : L('Suara nyala', 'Sound on');
    this.muteBtn.setAttribute('aria-pressed', String(this.muted));
  }
}
