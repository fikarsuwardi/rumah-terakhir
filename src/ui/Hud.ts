/** Bilah atas (nama ruangan, jam, tombol Bukti dan Menu), keterangan hotspot, dan tombol geser tepi layar. */
import { button, h } from './dom';

export interface HudOptions {
  onEvidence: () => void;
  onMenu: () => void;
  onPan: (direction: -1 | 1) => void;
}

export class Hud {
  readonly el: HTMLElement;
  private readonly room = h('span', 'hud__room');
  private readonly clock = h('span', 'hud__clock');
  private readonly badge = h('span', 'hud__badge', '0');
  readonly evidenceBtn: HTMLButtonElement;
  readonly menuBtn: HTMLButtonElement;
  private readonly caption = h('div', 'caption');
  private readonly panLeft: HTMLButtonElement;
  private readonly panRight: HTMLButtonElement;

  constructor(opts: HudOptions) {
    this.el = h('div', 'hud-layer');

    const bar = h('header', 'hud');
    const left = h('div', 'hud__left');
    left.append(this.room, this.clock);
    const right = h('div', 'hud__right');
    this.evidenceBtn = button('Bukti', 'hud__btn', () => opts.onEvidence());
    this.evidenceBtn.append(' ', this.badge);
    this.menuBtn = button('Menu', 'hud__btn', () => opts.onMenu());
    right.append(this.evidenceBtn, this.menuBtn);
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
