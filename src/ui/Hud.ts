/** Bilah atas (nama ruangan, jam, tombol Papan, Bukti, Tersangka, dan Menu), keterangan hotspot, dan tombol geser tepi layar. */
import { button, h } from './dom';

export interface HudOptions {
  onBoard: () => void;
  onAccuse: () => void;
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
    this.boardBtn = button('Papan', 'hud__btn', () => opts.onBoard());
    this.boardBtn.append(this.boardDot);
    this.boardBtn.hidden = true;
    this.evidenceBtn = button('Bukti', 'hud__btn', () => opts.onEvidence());
    this.evidenceBtn.append(' ', this.badge);
    this.accuseBtn = button('Tersangka', 'hud__btn', () => opts.onAccuse());
    this.accuseBtn.append(this.accuseDot);
    this.accuseBtn.hidden = true;
    this.menuBtn = button('Menu', 'hud__btn', () => opts.onMenu());
    right.append(this.boardBtn, this.evidenceBtn, this.accuseBtn, this.menuBtn);
    bar.append(left, right);

    this.caption.setAttribute('aria-live', 'polite');
    this.panLeft = button('', 'pan pan--left', () => opts.onPan(-1));
    this.panLeft.setAttribute('aria-label', 'Geser pandangan ke kiri');
    this.panRight = button('', 'pan pan--right', () => opts.onPan(1));
    this.panRight.setAttribute('aria-label', 'Geser pandangan ke kanan');

    this.el.append(bar, this.caption, this.panLeft, this.panRight);
    this.setPan({ left: false, right: false });
  }

  setRoom(name: string, clock: string): void {
    this.room.textContent = name;
    this.clock.textContent = clock;
  }

  setEvidenceCount(count: number): void {
    this.badge.textContent = String(count);
    this.evidenceBtn.setAttribute('aria-label', `Bukti, ${count} terkumpul`);
  }

  /** Tombol Papan hanya ada setelah papan kronologi dibuka di cerita. `attention` menyalakan titik bahwa ada bagian yang siap disusun. */
  setBoard(available: boolean, attention: boolean): void {
    this.boardBtn.hidden = !available;
    this.boardDot.hidden = !attention;
    this.boardBtn.setAttribute('aria-label', attention ? 'Papan kronologi, ada bagian yang siap disusun' : 'Papan kronologi');
    this.right.classList.toggle('hud__right--many', !this.accuseBtn.hidden && available);
  }

  /**
   * Tombol Tersangka hanya ada setelah cerita membuka panel tuduhan (Bab 4). `attention` menyalakan
   * titik bahwa ada tuduhan yang sudah punya dasar. Di layar sempit empat tombol disusun dua baris.
   */
  setAccuse(available: boolean, attention: boolean): void {
    this.accuseBtn.hidden = !available;
    this.accuseDot.hidden = !attention;
    this.accuseBtn.setAttribute('aria-label', attention ? 'Tersangka, ada nama yang sudah bisa disebut' : 'Tersangka');
    this.right.classList.toggle('hud__right--many', available && !this.boardBtn.hidden);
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
