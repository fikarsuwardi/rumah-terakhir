/**
 * Kartu bab: muncul saat cerita berpindah ke bab berikutnya. Bila bab itu sudah bisa dimainkan,
 * kartu menjadi pembuka ("Lanjut"). Bila belum selesai dibuat, kartu menjelaskan bahwa kemajuan
 * sudah tercatat (juga saat melanjutkan simpanan di bab itu). Isinya dari story/chapters.json,
 * jadi tidak ada teks cerita di sini.
 */
import { button, h } from './dom';

export interface ChapterCardInfo {
  chapter: number;
  /** Jam game, mis. "03.13". */
  clock: string;
  title: string;
  summary: string;
  /** Bab belum bisa dimainkan: kartu menjelaskan bahwa kemajuan sudah tercatat. Bab yang sudah tersedia tampil sebagai pembuka. */
  planned: boolean;
}

export class ChapterCard {
  readonly el: HTMLElement;
  private readonly kicker = h('p', 'end__kicker');
  private readonly time = h('p', 'end__time');
  private readonly title = h('h2', 'panel__title');
  private readonly summary = h('p', 'end__summary');
  private readonly note = h('p', 'end__note');
  private readonly exploreBtn: HTMLButtonElement;

  private chapter = 0;

  constructor(opts: { onExplore: (chapter: number) => void; onTitle: () => void }) {
    this.el = h('div', 'overlay overlay--dark');
    this.el.hidden = true;
    this.el.setAttribute('role', 'dialog');
    this.el.setAttribute('aria-modal', 'true');
    this.el.setAttribute('aria-label', 'Kartu bab');
    const card = h('section', 'panel panel--narrow panel--end');
    const actions = h('div', 'panel__actions');
    this.exploreBtn = button('Lanjut', 'btn', () => {
      this.hide();
      opts.onExplore(this.chapter);
    });
    actions.append(
      this.exploreBtn,
      button('Kembali ke layar judul', 'btn btn--primary', () => {
        this.hide();
        opts.onTitle();
      }),
    );
    card.append(this.kicker, this.time, this.title, this.summary, this.note, actions);
    this.el.append(card);
  }

  show(info: ChapterCardInfo): void {
    this.chapter = info.chapter;
    this.kicker.textContent = `Bab ${info.chapter}`;
    this.time.textContent = info.clock;
    this.title.textContent = info.title;
    this.summary.textContent = info.summary;
    this.note.textContent = info.planned
      ? `Bab ${info.chapter} sedang dibuat. Kemajuanmu sudah tercatat di awal bab ini, jadi saat Bab ${info.chapter} siap, Lanjutkan akan membawamu ke sana. Sementara itu rumahnya masih bisa dijelajahi.`
      : '';
    this.note.hidden = !info.planned;
    this.exploreBtn.textContent = info.planned ? 'Terus menjelajah' : 'Lanjut';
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
