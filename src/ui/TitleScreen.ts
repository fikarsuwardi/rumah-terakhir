/** Layar judul: suasana gelap, tombol Mulai dan Lanjutkan, catatan peringatan. */
import { button, h } from './dom';

export interface TitleOptions {
  hasSave: boolean;
  version: string;
  onStart: () => void;
  onContinue: () => void;
  onToggleSound: () => void;
}

/** Siluet rumah dengan satu jendela menyala di sisi kiri, jauh dari tombol. Digambar sebagai SVG, tanpa berkas gambar. */
const HOUSE_SVG = `
<svg class="title__house" viewBox="0 0 800 360" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
  <defs>
    <linearGradient id="td-ground" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#06090c"/><stop offset="1" stop-color="#020304"/>
    </linearGradient>
    <radialGradient id="td-glow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stop-color="#ffbf66" stop-opacity="0.55"/><stop offset="1" stop-color="#ffbf66" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <polygon points="150,200 400,70 650,200 650,330 150,330" fill="#0a0e12"/>
  <polygon points="130,206 400,58 670,206 640,206 400,80 160,206" fill="#05080b"/>
  <rect x="520" y="86" width="26" height="66" fill="#080c10"/>
  <rect x="552" y="230" width="58" height="46" fill="#05070a"/>
  <rect x="370" y="250" width="60" height="80" fill="#04060a"/>
  <circle cx="219" cy="253" r="64" fill="url(#td-glow)" class="title__glow"/>
  <rect x="190" y="230" width="58" height="46" fill="#d9a554" class="title__window"/>
  <path d="M219 230v46M190 253h58" stroke="#1a1208" stroke-width="3"/>
  <rect x="0" y="326" width="800" height="34" fill="url(#td-ground)"/>
  <path d="M60 330c4-40 6-60 2-96M70 330c-2-30 2-52 14-76M740 330c-4-34-2-58 6-90M730 330c2-26-2-44-14-60" stroke="#04070a" stroke-width="5" fill="none" stroke-linecap="round"/>
</svg>`;

/** Satu ending di kumpulan ending layar judul: judul tampil hanya bila sudah dicapai. */
export interface EndingTally {
  title: string;
  reached: boolean;
}

export class TitleScreen {
  readonly el: HTMLElement;
  private readonly endings = h('p', 'title__endings');
  private finished = false;
  private readonly startBtn: HTMLButtonElement;
  private readonly continueBtn: HTMLButtonElement;
  readonly soundBtn: HTMLButtonElement;
  private confirmTimer: number | null = null;
  private hasSave: boolean;

  constructor(private readonly opts: TitleOptions) {
    this.hasSave = opts.hasSave;
    this.endings.hidden = true;
    this.el = h('section', 'title');
    this.el.setAttribute('aria-label', 'Layar judul Rumah Terakhir');

    const scene = h('div', 'title__scene');
    scene.setAttribute('aria-hidden', 'true');
    scene.innerHTML = HOUSE_SVG;
    scene.append(h('div', 'title__fog title__fog--a'), h('div', 'title__fog title__fog--b'));

    const content = h('div', 'title__content');
    const heading = h('h1', 'title__name', 'Rumah Terakhir');
    const tagline = h('p', 'title__tagline', 'Rumah ini tidak lupa. Ia hanya menunggu ada yang mau mendengar.');

    const actions = h('div', 'title__actions');
    this.continueBtn = button('Lanjutkan', 'btn btn--primary', () => opts.onContinue());
    this.startBtn = button('Mulai', 'btn', () => this.onStartTap());
    actions.append(this.continueBtn, this.startBtn);

    const notes = h('div', 'title__notes');
    notes.append(
      h('p', undefined, 'Gunakan headphone. Game ini dimainkan dengan telinga.'),
      h('p', undefined, 'Peringatan isi: kematian dan kekerasan dalam rumah tangga. Tanpa jumpscare.'),
    );

    content.append(h('p', 'title__kicker', 'Horor investigasi'), heading, tagline, actions, notes, this.endings);

    this.soundBtn = button('', 'title__sound', () => opts.onToggleSound());
    const foot = h('p', 'title__version', `Bab 1 sampai 6, versi ${opts.version}`);
    this.el.append(scene, content, this.soundBtn, foot);
    this.refresh();
  }

  setHasSave(has: boolean): void {
    this.hasSave = has;
    this.refresh();
  }

  /** Simpanan yang ada sudah mencapai ending: Lanjutkan berganti nama karena isinya layar ending. */
  setFinished(finished: boolean): void {
    this.finished = finished;
    this.refresh();
  }

  /** Kumpulan ending: hanya tampil bila pemain pernah mencapai satu ending atau lebih. */
  setEndings(tally: EndingTally[]): void {
    const reached = tally.filter((e) => e.reached);
    this.endings.hidden = reached.length === 0;
    this.endings.textContent = `Akhir yang dicapai: ${reached.length} dari ${tally.length}. ${tally.map((e) => (e.reached ? e.title : '???')).join(', ')}.`;
  }

  setSoundLabel(muted: boolean): void {
    this.soundBtn.textContent = muted ? 'Suara: mati' : 'Suara: nyala';
    this.soundBtn.setAttribute('aria-pressed', String(muted));
  }

  show(): void {
    this.el.hidden = false;
    this.refresh();
    (this.hasSave ? this.continueBtn : this.startBtn).focus({ preventScroll: true });
  }

  hide(): void {
    this.el.hidden = true;
  }

  private refresh(): void {
    this.continueBtn.hidden = !this.hasSave;
    this.continueBtn.textContent = this.finished ? 'Lihat akhir lagi' : 'Lanjutkan';
    this.startBtn.classList.toggle('btn--primary', !this.hasSave);
    this.resetConfirm();
  }

  /** Dengan simpanan, Mulai meminta ketukan kedua supaya simpanan tidak terhapus tanpa sengaja. */
  private onStartTap(): void {
    if (!this.hasSave || this.confirmTimer !== null) {
      this.resetConfirm();
      this.opts.onStart();
      return;
    }
    this.startBtn.textContent = 'Timpa simpanan? Ketuk lagi';
    this.startBtn.classList.add('btn--warn');
    this.confirmTimer = window.setTimeout(() => this.resetConfirm(), 4000);
  }

  private resetConfirm(): void {
    if (this.confirmTimer !== null) window.clearTimeout(this.confirmTimer);
    this.confirmTimer = null;
    this.startBtn.textContent = this.hasSave ? 'Mulai baru' : 'Mulai';
    this.startBtn.classList.remove('btn--warn');
  }
}
