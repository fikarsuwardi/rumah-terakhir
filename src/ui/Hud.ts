/** Bilah atas (nama ruangan, jam, tombol Papan, Bukti, Tersangka, Keputusan, dan Menu), keterangan hotspot, dan tombol geser tepi layar. */
import { L } from '../i18n/lang';
import { button, h } from './dom';

export interface HudOptions {
  onBoard: () => void;
  onAccuse: () => void;
  onDecision: () => void;
  onEvidence: () => void;
  onMenu: () => void;
  onPan: (direction: -1 | 1) => void;
}

export class Hud {
  readonly el: HTMLElement;
  private readonly room = h('span', 'hud__room');
  private readonly clock = h('span', 'hud__clock');
  private readonly badge = h('span', 'hud__badge', '0');
  readonly boardBtn: HTMLButtonElement;
  private readonly boardDot = h('span', 'hud__dot');
  readonly evidenceBtn: HTMLButtonElement;
  readonly accuseBtn: HTMLButtonElement;
  private readonly accuseDot = h('span', 'hud__dot');
  readonly decisionBtn: HTMLButtonElement;
  private readonly right = h('div', 'hud__right');
  readonly menuBtn: HTMLButtonElement;
  private readonly caption = h('div', 'caption');
  private readonly panLeft: HTMLButtonElement;
  private readonly panRight: HTMLButtonElement;

  constructor(opts: HudOptions) {
    this.el = h('div', 'hud-layer');

    const bar = h('header', 'hud');
    const left = h('div', 'hud__left');
    left.append(this.room, this.clock);
    const right = this.right;
    this.boardBtn = button(L('Papan', 'Board'), 'hud__btn', () => opts.onBoard());
    this.boardBtn.append(this.boardDot);
    this.boardBtn.hidden = true;
    this.evidenceBtn = button(L('Bukti', 'Evidence'), 'hud__btn', () => opts.onEvidence());
    this.evidenceBtn.append(' ', this.badge);
    this.accuseBtn = button(L('Tersangka', 'Suspects'), 'hud__btn', () => opts.onAccuse());
    this.accuseBtn.append(this.accuseDot);
    this.accuseBtn.hidden = true;
    this.decisionBtn = button(L('Keputusan', 'Decision'), 'hud__btn', () => opts.onDecision());
    this.decisionBtn.hidden = true;
    this.menuBtn = button('Menu', 'hud__btn', () => opts.onMenu());
    right.append(this.boardBtn, this.evidenceBtn, this.accuseBtn, this.decisionBtn, this.menuBtn);
    bar.append(left, right);

    this.caption.setAttribute('aria-live', 'polite');
    this.panLeft = button('', 'pan pan--left', () => opts.onPan(-1));
    this.panLeft.setAttribute('aria-label', L('Geser pandangan ke kiri', 'Turn view left'));
    this.panRight = button('', 'pan pan--right', () => opts.onPan(1));
    this.panRight.setAttribute('aria-label', L('Geser pandangan ke kanan', 'Turn view right'));

    this.el.append(bar, this.caption, this.panLeft, this.panRight);
    this.setPan({ left: false, right: false });
  }

  setRoom(name: string, clock: string): void {
    this.room.textContent = name;
    this.clock.textContent = clock;
  }

  setEvidenceCount(count: number): void {
    this.badge.textContent = String(count);
    this.evidenceBtn.setAttribute('aria-label', L(`Bukti, ${count} terkumpul`, `Evidence, ${count} collected`));
  }

  /** Tombol Papan hanya ada setelah papan kronologi dibuka di cerita. `attention` menyalakan titik bahwa ada bagian yang siap disusun. */
  setBoard(available: boolean, attention: boolean): void {
    this.boardBtn.hidden = !available;
    this.boardDot.hidden = !attention;
    this.boardBtn.setAttribute('aria-label', attention ? L('Papan kronologi, ada bagian yang siap disusun', 'Timeline board, a part is ready to arrange') : L('Papan kronologi', 'Timeline board'));
    this.layout();
  }

  /**
   * Tombol Tersangka hanya ada setelah cerita membuka panel tuduhan (Bab 4). `attention` menyalakan
   * titik bahwa ada tuduhan yang sudah punya dasar. Di layar sempit empat tombol disusun dua baris.
   */
  setAccuse(available: boolean, attention: boolean): void {
    this.accuseBtn.hidden = !available;
    this.accuseDot.hidden = !attention;
    this.accuseBtn.setAttribute('aria-label', attention ? L('Tersangka, ada nama yang sudah bisa disebut', 'Suspects, a name can now be named') : L('Tersangka', 'Suspects'));
    this.layout();
  }

  /** Tombol Keputusan hanya ada setelah rekaman terakhir Raka didengar (Bab 6) dan sebelum keputusan diambil. */
  setDecision(available: boolean): void {
    this.decisionBtn.hidden = !available;
    this.layout();
  }

  /** Dua tombol opsional atau lebih: dua baris di layar sempit. Tiga: lebar lebih. */
  private layout(): void {
    const optional = [this.boardBtn, this.accuseBtn, this.decisionBtn].filter((b) => !b.hidden).length;
    this.right.classList.toggle('hud__right--many', optional >= 2);
    this.right.classList.toggle('hud__right--five', optional >= 3);
  }

  setCaption(text: string | null): void {
    this.caption.textContent = text ?? '';
    this.caption.classList.toggle('caption--on', Boolean(text));
  }

  setPan(state: { left: boolean; right: boolean }): void {
    this.panLeft.hidden = !state.left;
    this.panRight.hidden = !state.right;
  }

  show(): void {
    this.el.hidden = false;
  }

  hide(): void {
    this.el.hidden = true;
  }
}
