/**
 * Akar UI: menyusun lapisan (panggung Phaser, vinyet, HUD, dialog, panel, judul) dan memberi
 * akses ke komponennya. Tidak berisi logika permainan; GameController yang menyambungkannya.
 */
import { AccusePanel, type AccusePanelOptions } from './AccusePanel';
import { BoardPanel, type BoardPanelOptions } from './BoardPanel';
import { CasePanel, type CasePanelOptions } from './CasePanel';
import { DecisionPanel, type DecisionPanelOptions } from './DecisionPanel';
import { DialogBox } from './DialogBox';
import { EndingScreen, type EndingScreenOptions } from './EndingScreen';
import { ChapterCard } from './ChapterCard';
import { EvidencePanel } from './EvidencePanel';
import { Hud } from './Hud';
import { LocationCard } from './LocationCard';
import { MenuPanel, type MenuOptions } from './MenuPanel';
import { NamePanel, type NamePanelOptions } from './NamePanel';
import { ReviewPanel, type ReviewPanelOptions } from './ReviewPanel';
import { TitleScreen, type TitleOptions } from './TitleScreen';
import { Toast } from './Toast';
import type { RecordingStatus } from '../core/session';
import type { JawabanLokasi } from '../lokasi';
import { h } from './dom';

export interface AppOptions {
  title: TitleOptions;
  menu: MenuOptions;
  review: ReviewPanelOptions;
  name: NamePanelOptions;
  hud: { onBoard: () => void; onAccuse: () => void; onDecision: () => void; onEvidence: () => void; onMenu: () => void; onGoal: () => void; onPan: (direction: -1 | 1) => void };
  onDialogAdvance: () => void;
  evidence: {
    onClose: () => void;
    onPlay: (evidenceId: string) => void;
    status: (evidenceId: string) => RecordingStatus | null;
  };
  board: BoardPanelOptions;
  accuse: AccusePanelOptions;
  decision: DecisionPanelOptions;
  ending: EndingScreenOptions;
  chapterCard: { onExplore: (chapter: number) => void; onTitle: () => void };
  caseFile: CasePanelOptions;
  onLocation: (answer: JawabanLokasi) => void;
}

export class App {
  /** Induk kanvas Phaser. */
  readonly stage = h('div', 'stage');
  readonly title: TitleScreen;
  readonly hud: Hud;
  readonly dialog: DialogBox;
  readonly evidence: EvidencePanel;
  readonly board: BoardPanel;
  readonly accuse: AccusePanel;
  readonly decision: DecisionPanel;
  readonly ending: EndingScreen;
  readonly menu: MenuPanel;
  readonly review: ReviewPanel;
  readonly name: NamePanel;
  readonly toast = new Toast();
  readonly chapterCard: ChapterCard;
  readonly caseFile: CasePanel;
  readonly location: LocationCard;
  private readonly game: HTMLElement;

  constructor(readonly root: HTMLElement, opts: AppOptions) {
    this.title = new TitleScreen(opts.title);
    this.hud = new Hud(opts.hud);
    this.dialog = new DialogBox(opts.onDialogAdvance);
    this.evidence = new EvidencePanel(opts.evidence);
    this.board = new BoardPanel(opts.board);
    this.accuse = new AccusePanel(opts.accuse);
    this.decision = new DecisionPanel(opts.decision);
    this.ending = new EndingScreen(opts.ending);
    this.menu = new MenuPanel(opts.menu);
    this.review = new ReviewPanel(opts.review);
    this.name = new NamePanel(opts.name);
    this.chapterCard = new ChapterCard(opts.chapterCard);
    this.caseFile = new CasePanel(opts.caseFile);
    this.location = new LocationCard(opts.onLocation);

    const vignette = h('div', 'vignette');
    vignette.setAttribute('aria-hidden', 'true');
    const game = h('div', 'game');
    game.hidden = true;
    game.append(this.stage, vignette, this.hud.el, this.toast.el, this.dialog.el, this.location.el);
    this.game = game;

    root.replaceChildren(game, this.title.el, this.evidence.el, this.board.el, this.accuse.el, this.decision.el, this.menu.el, this.review.el, this.caseFile.el, this.chapterCard.el, this.ending.el, this.name.el);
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
    this.board.close();
    this.accuse.close();
    this.decision.close();
    this.review.close();
    this.menu.close();
    this.chapterCard.hide();
    this.caseFile.close();
    this.ending.hide();
    this.game.hidden = true;
    this.title.show();
  }
}
