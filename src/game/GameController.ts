/**
 * Pengendali game: menyambungkan sesi cerita (core), UI HTML, adegan Phaser, audio, dan
 * penyimpanan. Tidak berisi aturan cerita; semua aturan ada di src/core dan data di story/ dan data/.
 *
 * Alur peristiwa: GameSession memancarkan peristiwa cerita -> AudioDirector memetakannya ke suara
 * (audio/event-map.json) -> AudioEngine membunyikan. Scene dan UI tidak pernah memanggil suara.
 */
import type Phaser from 'phaser';
import pkg from '../../package.json';
import { AUDIO_MAP, AUDIO_PROFILES } from '../audio/data';
import { AudioDirector } from '../audio/director';
import { AudioEngine } from '../audio/engine';
import type { AccuseView } from '../core/accusation';
import { artFor } from '../core/artVariant';
import { audioProfileFor } from '../core/audioProfile';
import { CONTENT } from '../core/content';
import type { DecisionView } from '../core/decision';
import { listEvidence } from '../core/evidence';
import {
  clearSave,
  hasSave,
  loadEndings,
  loadGame,
  loadSettings,
  recordEnding,
  saveGame,
  saveSettings,
  type KeyValueStore,
  type Settings,
} from '../core/save';
import { GameSession } from '../core/session';
import { formatClock } from '../core/state';
import { ENDING_IDS, EVIDENCE_KIND_LABEL, type DialogueLine } from '../core/types';
import { App } from '../ui/App';
import { prefersReducedMotion } from '../ui/dom';
import { RoomBridge, type RoomView } from './bridge';

/** Jeda sebelum kartu bab muncul, supaya suara penutup bab sempat terdengar. */
const CHAPTER_CARD_DELAY_MS = 5200;
/** Jeda kartu bab saat melanjutkan simpanan di bab yang belum selesai dibuat. */
const RESUME_CARD_DELAY_MS = 1800;

/** Tampilan panel Tersangka bila belum ada sesi (tidak pernah terlihat pemain). */
const EMPTY_ACCUSE: AccuseView = {
  intro: '',
  evidenceHint: '',
  confirm: '',
  messages: { noEvidence: '', unknown: '', notEnough: '', already: '' },
  suspects: [],
  maxEvidence: 0,
  attention: false,
};

/** Tampilan panel Keputusan bila belum ada sesi (tidak pernah terlihat pemain). */
const EMPTY_DECISION: DecisionView = { intro: '', filed: '', noName: true, confirm: '', options: [] };

/** localStorage bila bisa dipakai, kalau tidak (mode privat, diblokir) simpanan di memori saja. */
function safeStorage(): KeyValueStore {
  try {
    const probe = '__rt_probe__';
    window.localStorage.setItem(probe, '1');
    window.localStorage.removeItem(probe);
    return window.localStorage;
  } catch {
    const memory = new Map<string, string>();
    return {
      getItem: (k) => memory.get(k) ?? null,
      setItem: (k, v) => void memory.set(k, v),
      removeItem: (k) => void memory.delete(k),
    };
  }
}

export class GameController {
  private readonly storage = safeStorage();
  private settings: Settings = loadSettings(this.storage);
  private readonly engine = new AudioEngine(AUDIO_PROFILES);
  private readonly director = new AudioDirector(AUDIO_MAP, this.engine, Math.random);
  private readonly bridge = new RoomBridge(prefersReducedMotion());
  private readonly app: App;
  private session: GameSession | null = null;
  private game: Phaser.Game | null = null;
  private gameLoading: Promise<Phaser.Game> | null = null;
  private stopListening: (() => void)[] = [];
  private lastLine: DialogueLine | null = null;
  private lastViewKey = '';
  private saveQueued = false;
  private cardTimer: number | null = null;
  private profile = '';
  /** Layar ending sudah ditampilkan untuk sesi ini (supaya tidak dipasang dua kali). */
  private endingShown = false;

  constructor(root: HTMLElement) {
    this.app = new App(root, {
      title: {
        hasSave: hasSave(this.storage, CONTENT),
        version: pkg.version,
        onStart: () => void this.startNew(),
        onContinue: () => void this.continueGame(),
        onToggleSound: () => this.setMuted(!this.settings.muted),
      },
      menu: {
        onVolume: (volume) => this.updateSettings({ volume }),
        onMute: (muted) => this.setMuted(muted),
        onSave: () => this.saveNow(),
        onTitle: () => this.returnToTitle(),
        onClose: () => this.syncLocks(),
      },
      hud: {
        onBoard: () => this.openBoard(),
        onAccuse: () => this.openAccuse(),
        onDecision: () => this.openDecision(),
        onEvidence: () => this.openEvidence(),
        onMenu: () => this.openMenu(),
        onPan: (direction) => this.bridge.panBy(direction),
      },
      onDialogAdvance: () => this.session?.advance(),
      evidence: {
        onClose: () => this.syncLocks(),
        onPlay: (id) => this.playRecording(id),
        status: (id) => this.session?.recordingStatus(id) ?? null,
      },
      board: {
        view: () => this.session?.boardView() ?? { phases: [], attention: false },
        onPlace: (phaseId, cardId, slotIndex) => this.session?.placeCard(phaseId, cardId, slotIndex) ?? false,
        onLift: (phaseId, slotIndex) => this.session?.liftCard(phaseId, slotIndex) ?? false,
        onClear: (phaseId) => this.session?.clearBoardPhase(phaseId) ?? false,
        onCheck: (phaseId) => this.session?.checkBoard(phaseId) ?? { kind: 'tidak_bisa', messages: [], tries: 0 },
        onClose: () => this.syncLocks(),
      },
      accuse: {
        view: () => this.session?.accuseView() ?? EMPTY_ACCUSE,
        evidence: () => (this.session ? listEvidence(this.session.state, CONTENT.evidence) : []),
        onAccuse: (suspect, ids) => this.session?.accuseWith(suspect, ids) ?? { kind: 'tidak_bisa', suspect, truthDelta: 0 },
        onClose: () => this.syncLocks(),
      },
      decision: {
        view: () => this.session?.decisionView() ?? EMPTY_DECISION,
        onDecide: (decision) => void this.session?.decide(decision),
        onOpenAccuse: () => {
          this.app.decision.close();
          this.openAccuse();
        },
        onClose: () => this.syncLocks(),
      },
      ending: {
        onWhisper: () => this.session?.revealFinalWhisper(),
        onAgain: () => void this.startNew(),
        onTitle: () => this.returnToTitle(),
      },
      chapterCard: {
        onExplore: (chapter) => {
          this.session?.dismissChapterCard(chapter);
          this.syncLocks();
        },
        onTitle: () => this.returnToTitle(),
      },
    });

    this.bridge.on('hotspot', (id) => this.session?.interact(id));
    this.bridge.on('hover', (label) => this.app.hud.setCaption(label));
    this.bridge.on('pan', (state) => this.app.hud.setPan(state));

    this.engine.configure(this.settings);
    this.engine.arm();
    this.engine.setProfile('judul');
    this.profile = 'judul';
    this.app.title.setSoundLabel(this.settings.muted);
    this.refreshTitle();
    this.app.title.show();

    // Memuat kode Phaser di latar selagi pemain membaca layar judul.
    void import('./phaserGame');
  }

  // ------------------------------------------------------------ pengaturan

  private updateSettings(patch: Partial<Settings>): void {
    this.settings = { ...this.settings, ...patch };
    saveSettings(this.storage, this.settings);
    this.engine.configure(this.settings);
  }

  private setMuted(muted: boolean): void {
    this.updateSettings({ muted });
    this.app.title.setSoundLabel(muted);
  }

  // ------------------------------------------------------------ memulai dan melanjutkan

  private async startNew(): Promise<void> {
    clearSave(this.storage);
    await this.enter(new GameSession(CONTENT), 'new');
  }

  private async continueGame(): Promise<void> {
    const loaded = loadGame(this.storage, CONTENT);
    if (!loaded || !loaded.ok) {
      this.app.title.setHasSave(false);
      return;
    }
    await this.enter(new GameSession(CONTENT, loaded.state), 'resume');
  }

  private async enter(session: GameSession, mode: 'new' | 'resume'): Promise<void> {
    this.detach();
    this.session = session;
    this.lastLine = null;
    this.lastViewKey = '';
    this.profile = '';
    this.endingShown = false;
    this.stopListening = [
      session.onEvent((id) => this.onStoryEvent(id)),
      session.onChange(() => this.afterChange()),
    ];
    this.app.showGame();
    // Bukti dari simpanan bukan bukti baru di panel Bukti.
    this.app.evidence.markSeen(session.state.evidence);
    const game = await this.loadGame();
    game.loop.wake();
    if (this.session !== session) return;
    if (mode === 'new') session.begin();
    else session.resume();
    this.afterChange();
    // Simpanan di bab yang belum selesai dibuat: jelaskan di mana pemain berada.
    if (mode === 'resume' && session.chapter.status !== 'tersedia') this.scheduleChapterCard(session.chapter.id, RESUME_CARD_DELAY_MS);
  }

  private loadGame(): Promise<Phaser.Game> {
    if (this.game) return Promise.resolve(this.game);
    this.gameLoading ??= import('./phaserGame').then((m) => {
      this.game = m.createPhaserGame(this.app.stage, this.bridge);
      return this.game;
    });
    return this.gameLoading;
  }

  private detach(): void {
    for (const off of this.stopListening) off();
    this.stopListening = [];
    if (this.cardTimer !== null) window.clearTimeout(this.cardTimer);
    this.cardTimer = null;
  }

  private returnToTitle(): void {
    this.detach();
    this.session = null;
    this.game?.loop.sleep();
    this.app.showTitle();
    this.refreshTitle();
    this.engine.setProfile('judul');
    this.profile = 'judul';
  }

  /** Tombol Lanjutkan, kumpulan ending, dan label simpanan yang sudah tamat di layar judul. */
  private refreshTitle(): void {
    const loaded = loadGame(this.storage, CONTENT);
    this.app.title.setHasSave(loaded !== null && loaded.ok);
    this.app.title.setFinished(loaded !== null && loaded.ok && loaded.state.decision !== null && loaded.state.flags['ending_tiba'] === true);
    const reached = loadEndings(this.storage);
    this.app.title.setEndings(ENDING_IDS.map((id) => ({ title: CONTENT.endings[id].title, reached: reached.includes(id) })));
  }

  // ------------------------------------------------------------ peristiwa cerita

  private onStoryEvent(id: string): void {
    this.director.handle(id);
    const chapterStart = /^chapter:(\d+):start$/.exec(id);
    if (id.startsWith('evidence:')) {
      const item = CONTENT.evidence[id.slice('evidence:'.length)];
      if (item) this.app.toast.show('Bukti baru', `${EVIDENCE_KIND_LABEL[item.kind]}: ${item.title}`);
    } else if (chapterStart && Number(chapterStart[1]) > 1) {
      // Pindah ke bab berikutnya (selain bab pertama): kartu bab setelah suara penutup selesai.
      this.scheduleChapterCard(Number(chapterStart[1]), CHAPTER_CARD_DELAY_MS);
    }
  }

  /** Menampilkan kartu bab setelah jeda. Kartu hanya muncul bila sesi masih berjalan. */
  private scheduleChapterCard(chapter: number, delayMs: number): void {
    if (this.cardTimer !== null) window.clearTimeout(this.cardTimer);
    this.cardTimer = window.setTimeout(() => {
      this.cardTimer = null;
      const s = this.session;
      const def = CONTENT.chapters.find((c) => c.id === chapter);
      if (!s || !def) return;
      this.app.chapterCard.show({
        chapter: def.id,
        clock: formatClock(s.state.minute),
        title: def.title,
        summary: def.summary,
        planned: def.status !== 'tersedia',
      });
      this.syncLocks();
    }, delayMs);
  }

  // ------------------------------------------------------------ menyegarkan UI

  private afterChange(): void {
    const s = this.session;
    if (!s) return;
    this.refreshHud(s);
    this.refreshAudioProfile(s);
    this.refreshView(s);
    this.refreshDialog(s);
    this.syncEnding(s);
    this.syncLocks();
    this.queueSave(s);
  }

  /** Layar ending tampil sekali, setelah keputusan diambil dan adegan penutupnya selesai (juga saat memuat simpanan yang sudah tamat). */
  private syncEnding(s: GameSession): void {
    if (this.endingShown) return;
    const arrived = s.arrivedEnding;
    if (!arrived) return;
    this.endingShown = true;
    const def = CONTENT.endings[arrived.id];
    const reached = recordEnding(this.storage, arrived.id);
    this.app.ending.show({
      title: def.title,
      epilogue: def.epilogue,
      whisper: def.finalWhisper,
      reached: reached.length,
      total: ENDING_IDS.length,
    });
  }

  private refreshHud(s: GameSession): void {
    this.app.hud.setRoom(s.room.name, formatClock(s.state.minute));
    this.app.hud.setEvidenceCount(s.state.evidence.length);
    this.app.hud.setBoard(s.boardAvailable, s.boardAvailable && s.boardView().attention);
    this.app.hud.setAccuse(s.accuseAvailable, s.accuseAvailable && s.accuseView().attention);
    this.app.hud.setDecision(s.decisionAvailable);
    this.app.evidence.update(listEvidence(s.state, CONTENT.evidence), s.state.truth);
  }

  /** Suasana suara mengikuti ruangan dan progres (mis. dengung listrik hilang saat lampu padam). */
  private refreshAudioProfile(s: GameSession): void {
    const wanted = audioProfileFor(s.room, s.state);
    if (wanted === this.profile) return;
    this.profile = wanted;
    this.director.setProfile(wanted);
  }

  private refreshView(s: GameSession): void {
    const hotspots = s.visibleHotspots().map((def) => ({ def, seen: s.hasSeenHotspot(def.id) }));
    const lights = s.visibleLights();
    const art = artFor(s.room, s.state);
    const key = [
      s.room.id,
      art,
      hotspots.map((h) => `${h.def.id}${h.seen ? '+' : '-'}`).join(','),
      lights.map((l) => `${l.x}:${l.y}`).join(','),
    ].join('|');
    if (key === this.lastViewKey) return;
    this.lastViewKey = key;
    const view: RoomView = { room: s.room, art, hotspots, lights };
    this.bridge.setView(view);
  }

  private refreshDialog(s: GameSession): void {
    const line = s.dialogue?.current ?? null;
    if (line === this.lastLine) return;
    this.lastLine = line;
    if (line) this.app.dialog.show(line, CONTENT.characters[line.speaker]);
    else this.app.dialog.hide();
  }

  /** Dialog dan panel yang terbuka mengunci hotspot dan papan ketik adegan. */
  private syncLocks(): void {
    const panelOpen =
      this.app.evidence.visible ||
      this.app.board.visible ||
      this.app.accuse.visible ||
      this.app.decision.visible ||
      this.app.menu.visible ||
      this.app.chapterCard.visible ||
      this.app.ending.visible;
    this.app.dialog.setEnabled(!panelOpen);
    this.bridge.setLocked(panelOpen || Boolean(this.session?.locked));
  }

  // ------------------------------------------------------------ panel

  private openEvidence(): void {
    const s = this.session;
    if (!s) return;
    this.app.evidence.open(listEvidence(s.state, CONTENT.evidence), s.state.truth, this.app.hud.evidenceBtn);
    this.syncLocks();
  }

  private openBoard(): void {
    const s = this.session;
    if (!s || !s.boardAvailable || s.locked) return;
    s.openBoard();
    this.app.board.open(this.app.hud.boardBtn);
    this.syncLocks();
  }

  private openAccuse(): void {
    const s = this.session;
    if (!s || !s.accuseAvailable || s.locked) return;
    this.app.accuse.open(this.app.hud.accuseBtn);
    this.syncLocks();
  }

  private openDecision(): void {
    const s = this.session;
    if (!s || !s.decisionAvailable || s.locked) return;
    this.app.decision.open(this.app.hud.decisionBtn);
    this.syncLocks();
  }

  /** Memutar rekaman dari panel bukti: panel ditutup dulu, lalu teks rekaman tampil sebagai dialog. */
  private playRecording(id: string): void {
    const s = this.session;
    if (!s) return;
    this.app.evidence.close();
    s.playRecording(id);
  }

  private openMenu(): void {
    this.app.menu.open(this.settings.volume, this.settings.muted, this.app.hud.menuBtn);
    this.syncLocks();
  }

  // ------------------------------------------------------------ simpan

  /**
   * Menyimpan hanya saat tidak ada dialog berjalan, supaya simpanan tidak pernah berisi dialog
   * yang efeknya baru separuh diterapkan.
   */
  private queueSave(s: GameSession): void {
    if (this.saveQueued || s.locked) return;
    this.saveQueued = true;
    queueMicrotask(() => {
      this.saveQueued = false;
      if (this.session === s && !s.locked) saveGame(this.storage, s.state);
    });
  }

  private saveNow(): string {
    const s = this.session;
    if (!s) return '';
    if (s.locked) return 'Dialog sedang berjalan. Progres disimpan otomatis begitu dialog selesai.';
    return saveGame(this.storage, s.state) ? 'Tersimpan. Game juga menyimpan otomatis.' : 'Gagal menyimpan. Penyimpanan peramban mungkin diblokir.';
  }
}
