/**
 * Akar UI: menyusun lapisan (panggung Phaser, vinyet, HUD, dialog, panel, judul) dan memberi
 * akses ke komponennya. Tidak berisi logika permainan; GameController yang menyambungkannya.
 */
import { DialogBox } from './DialogBox';
import { ChapterCard } from './ChapterCard';
import { EvidencePanel } from './EvidencePanel';
import { Hud } from './Hud';
import { MenuPanel, type MenuOptions } from './MenuPanel';
import { TitleScreen, type TitleOptions } from './TitleScreen';
import { Toast } from './Toast';
import type { RecordingStatus } from '../core/session';
import { h } from './dom';

export interface AppOptions {
  title: TitleOptions;
  menu: MenuOptions;
  hud: { onEvidence: () => void; onMenu: () => void; onPan: (direction: -1 | 1) => void };
  onDialogAdvance: () => void;
  evidence: {
    onClose: () => void;
    onPlay: (evidenceId: string) => void;
    status: (evidenceId: string) => RecordingStatus | null;
  };
  chapterCard: { onExplore: () => void; onTitle: () => void };
}

export class App {
  /** Induk kanvas Phaser. */
  readonly stage = h('div', 'stage');
  readonly title: TitleScreen;
  readonly hud: Hud;
  readonly dialog: DialogBox;
  readonly evidence: EvidencePanel;
  readonly menu: MenuPanel;
  readonly toast = new Toast();
  readonly chapterCard: ChapterCard;
  private readonly game: HTMLElement;

  constructor(readonly root: HTMLElement, opts: AppOptions) {
    this.title = new TitleScreen(opts.title);
    this.hud = new Hud(opts.hud);
    this.dialog = new DialogBox(opts.onDialogAdvance);
    this.evidence = new EvidencePanel(opts.evidence);
    this.menu = new MenuPanel(opts.menu);
    this.chapterCard = new ChapterCard(opts.chapterCard);

    const vignette = h('div', 'vignette');
    vignette.setAttribute('aria-hidden', 'true');
    const game = h('div', 'game');
    game.hidden = true;
    game.append(this.stage, vignette, this.hud.el, this.toast.el, this.dialog.el);
    this.game = game;

    root.replaceChildren(game, this.title.el, this.evidence.el, this.menu.el, this.chapterCard.el);
  }

  showGame(): void {
    this.game.hidden = false;
    this.title.hide();
  }

  showTitle(): void {
    this.dialog.hide();
    this.toast.clear();
    this.hud.setCaption(null);
    this.evidence.close();
    this.menu.close();
    this.chapterCard.hide();
    this.game.hidden = true;
    this.title.show();
  }
}
