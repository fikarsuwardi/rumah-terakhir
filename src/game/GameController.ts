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
import { CONTENT } from '../core/content';
import { listEvidence } from '../core/evidence';
import {
  clearSave,
  hasSave,
  loadGame,
  loadSettings,
  saveGame,
  saveSettings,
  type KeyValueStore,
  type Settings,
} from '../core/save';
import { GameSession } from '../core/session';
import { formatClock } from '../core/state';
import { EVIDENCE_KIND_LABEL, type DialogueLine } from '../core/types';
import { App } from '../ui/App';
import { prefersReducedMotion } from '../ui/dom';
import { RoomBridge, type RoomView } from './bridge';

/** Jeda sebelum kartu akhir irisan muncul, supaya suara penutup sempat terdengar. */
const END_CARD_DELAY_MS = 5200;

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
  private endTimer: number | null = null;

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
        onEvidence: () => this.openEvidence(),
        onMenu: () => this.openMenu(),
        onPan: (direction) => this.bridge.panBy(direction),
      },
      onDialogAdvance: () => this.session?.advance(),
      onEvidenceClose: () => this.syncLocks(),
      endCard: {
        onExplore: () => this.syncLocks(),
        onTitle: () => this.returnToTitle(),
      },
    });

    this.bridge.on('hotspot', (id) => this.session?.interact(id));
    this.bridge.on('hover', (label) => this.app.hud.setCaption(label));
    this.bridge.on('pan', (state) => this.app.hud.setPan(state));

    this.engine.configure(this.settings);
    this.engine.arm();
    this.engine.setProfile('judul');
    this.app.title.setSoundLabel(this.settings.muted);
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
    this.stopListening = [
      session.onEvent((id) => this.onStoryEvent(id)),
      session.onChange(() => this.afterChange()),
    ];
    this.app.showGame();
    const game = await this.loadGame();
    game.loop.wake();
    if (this.session !== session) return;
    if (mode === 'new') session.begin();
    else session.resume();
    this.afterChange();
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
    if (this.endTimer !== null) window.clearTimeout(this.endTimer);
    this.endTimer = null;
  }

  private returnToTitle(): void {
    this.detach();
    this.session = null;
    this.game?.loop.sleep();
    this.app.showTitle();
    this.app.title.setHasSave(hasSave(this.storage, CONTENT));
    this.engine.setProfile('judul');
  }

  // ------------------------------------------------------------ peristiwa cerita

  private onStoryEvent(id: string): void {
    this.director.handle(id);
    if (id.startsWith('room:enter:')) {
      const room = CONTENT.rooms[id.slice('room:enter:'.length)];
      if (room) this.director.setProfile(room.audioProfile);
    } else if (id.startsWith('evidence:')) {
      const item = CONTENT.evidence[id.slice('evidence:'.length)];
      if (item) this.app.toast.show('Bukti baru', `${EVIDENCE_KIND_LABEL[item.kind]}: ${item.title}`);
    } else if (id === 'story:irisan_selesai') {
      if (this.endTimer !== null) window.clearTimeout(this.endTimer);
      this.endTimer = window.setTimeout(() => {
        this.endTimer = null;
        if (this.session) {
          this.app.endCard.show();
          this.syncLocks();
        }
      }, END_CARD_DELAY_MS);
    }
  }

  // ------------------------------------------------------------ menyegarkan UI

  private afterChange(): void {
    const s = this.session;
    if (!s) return;
    this.refreshHud(s);
    this.refreshView(s);
    this.refreshDialog(s);
    this.syncLocks();
    this.queueSave(s);
  }

  private refreshHud(s: GameSession): void {
    this.app.hud.setRoom(s.room.name, formatClock(s.state.minute));
    this.app.hud.setEvidenceCount(s.state.evidence.length);
    this.app.evidence.update(listEvidence(s.state, CONTENT.evidence), s.state.truth);
  }

  private refreshView(s: GameSession): void {
    const hotspots = s.visibleHotspots().map((def) => ({ def, seen: s.hasSeenHotspot(def.id) }));
    const lights = s.visibleLights();
    const key = [
      s.room.id,
      hotspots.map((h) => `${h.def.id}${h.seen ? '+' : '-'}`).join(','),
      lights.map((l) => `${l.x}:${l.y}`).join(','),
    ].join('|');
    if (key === this.lastViewKey) return;
    this.lastViewKey = key;
    const view: RoomView = { room: s.room, hotspots, lights };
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
    const panelOpen = this.app.evidence.visible || this.app.menu.visible || this.app.endCard.visible;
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
