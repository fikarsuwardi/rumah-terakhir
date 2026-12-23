/**
 * Kartu kecil yang menanyakan lokasi kasar (logika dan jadwalnya di `src/lokasi.ts`). Letaknya di
 * bawah layar, di dalam lapisan permainan: bukan dialog, tidak mengambil fokus, tidak mengunci
 * adegan, dan tertutup layar judul dan panel apa pun.
 */
import { L } from '../i18n/lang';
import type { JawabanLokasi } from '../lokasi';
import { button, h } from './dom';

/** Ketukan yang jatuh tepat saat kartu muncul (maksudnya untuk yang ada di baliknya) diabaikan. */
const GUARD_MS = 350;

export class LocationCard {
  readonly el = h('div', 'loccard');
  private shownAt = 0;

  constructor(private readonly onAnswer: (answer: JawabanLokasi) => void) {
    const ask = h(
      'p',
      'loccard__text',
      L(
        'Boleh tahu kira-kira kamu bermain dari mana? Hanya untuk statistik pemain milik pembuat game, disimpan kasar sekitar 1 km.',
        "Mind sharing roughly where you are playing from? Only for the game maker's player statistics, stored to about 1 km.",
      ),
    );
    ask.id = 'loccard-text';
    this.el.hidden = true;
    this.el.setAttribute('role', 'group');
    this.el.setAttribute('aria-labelledby', ask.id);
    const actions = h('div', 'loccard__actions');
    actions.append(
      button(L('Tidak', 'No'), 'btn btn--small', () => this.answer('tidak')),
      button(L('Boleh', 'Sure'), 'btn btn--small', () => this.answer('boleh')),
    );
    this.el.append(ask, actions);
  }

  setVisible(visible: boolean): void {
    if (visible) this.shownAt = performance.now();
    this.el.hidden = !visible;
  }

  private answer(answer: JawabanLokasi): void {
    if (performance.now() - this.shownAt < GUARD_MS) return;
    this.onAnswer(answer);
  }
}
