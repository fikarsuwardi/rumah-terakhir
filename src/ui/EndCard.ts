/** Kartu penutup irisan: dipakai setelah bagian yang sudah dibangun selesai. */
import { button, h } from './dom';

export class EndCard {
  readonly el: HTMLElement;

  constructor(opts: { onExplore: () => void; onTitle: () => void }) {
    this.el = h('div', 'overlay overlay--dark');
    this.el.hidden = true;
    this.el.setAttribute('role', 'dialog');
    this.el.setAttribute('aria-modal', 'true');
    this.el.setAttribute('aria-label', 'Akhir irisan');
    const card = h('section', 'panel panel--narrow panel--end');
    const actions = h('div', 'panel__actions');
    actions.append(
      button('Terus menjelajah', 'btn', () => {
        this.hide();
        opts.onExplore();
      }),
      button('Kembali ke layar judul', 'btn btn--primary', () => {
        this.hide();
        opts.onTitle();
      }),
    );
    card.append(
      h('p', 'end__time', '03.12'),
      h('h2', 'panel__title', 'Satu menit lagi'),
      h('p', undefined, 'Itu bagian Bab 1 yang sudah bisa dimainkan. Suara anak itu belum terdengar. Bab 1 selengkapnya, Bab 2 sampai 6, teka-teki, dan keempat ending masih dikerjakan.'),
      actions,
    );
    this.el.append(card);
  }

  show(): void {
    this.el.hidden = false;
    (this.el.querySelector('button') as HTMLButtonElement | null)?.focus({ preventScroll: true });
  }

  hide(): void {
    this.el.hidden = true;
  }

  get visible(): boolean {
    return !this.el.hidden;
  }
}
