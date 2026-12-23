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
import type { Content } from '../core/content';
import type { DecisionView } from '../core/decision';
import { listEvidence } from '../core/evidence';
import { chapterProgress, currentObjective } from '../core/progress';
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
import { L, saveLang, type Lang } from '../i18n/lang';
import { bolehKirim } from '../kunjungan';
import { JadwalKartu, OPSI_GEO, bacaJawaban, bolehKirimLokasi, bolehTanya, isiLokasi, kirimLokasi, simpanJawaban, type JawabanLokasi } from '../lokasi';
import { bacaNama, buatSinkronNama, simpanNama } from '../nama';
import { bacaReview, bolehReview, draftDari, idPerangkat, isiReview, kirimReview, simpanReview, type DraftReview, type HasilKirim } from '../review';
import { App } from '../ui/App';
import type { ReviewState } from '../ui/MenuPanel';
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
  /** Jalan masuk permainan yang menunggu kartu nama wajib diisi. */
  private afterName: (() => void) | null = null;
  /** Mengirim nama panggilan yang belum diterima laporan (hanya situs live dan itch.io). */
  private readonly syncName = buatSinkronNama({
    store: this.storage,
    boleh: () => {
      try {
        return bolehKirim(location.hostname, navigator.onLine !== false, new URLSearchParams(location.search).has('debug'), import.meta.env.DEV);
      } catch {
        return false;
      }
    },
    perangkat: () => idPerangkat(this.storage),
  });
  /** Kartu izin lokasi opsional, sekali per perangkat (src/lokasi.ts). */
  private readonly locationCard = new JadwalKartu(
    () => bolehTanya(location.hostname, 'geolocation' in navigator, bacaJawaban(this.storage)),
    (visible) => this.app.location.setVisible(visible),
  );

  constructor(
    root: HTMLElement,
    private readonly content: Content,
  ) {
    this.app = new App(root, {
      title: {
        hasSave: hasSave(this.storage, content),
        // Setiap jalan masuk permainan meminta nama panggilan dulu, sekali per perangkat (src/nama.ts).
        onStart: () => this.withName(() => void this.startNew()),
        onContinue: () => this.withName(() => void this.continueGame()),
        onToggleSound: () => this.setMuted(!this.settings.muted),
        onSettings: () => this.openSettings(),
      },
      menu: {
        version: pkg.version,
        onVolume: (volume) => this.updateSettings({ volume }),
        onMute: (muted) => this.setMuted(muted),
        onSave: () => this.saveNow(),
        onTitle: () => this.returnToTitle(),
        onLang: (l) => this.changeLang(l),
        onReview: () => this.openReview(),
        onName: () => this.app.name.open(bacaNama(this.storage)?.name ?? '', false),
        onClose: () => this.syncLocks(),
      },
      name: {
        onSave: (name) => this.saveName(name),
        onCancel: () => this.app.menu.focusName(),
      },
      review: {
        onSend: (draft, website) => this.sendReview(draft, website),
        onClose: () => this.app.menu.focusReview(),
      },
      hud: {
        onBoard: () => this.openBoard(),
        onAccuse: () => this.openAccuse(),
        onDecision: () => this.openDecision(),
        onEvidence: () => this.openEvidence(),
        onMenu: () => this.openMenu(),
        onGoal: () => this.openCase(),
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
        evidence: () => (this.session ? listEvidence(this.session.state, this.content.evidence) : []),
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
        onAgain: () => this.withName(() => void this.startNew()),
        onTitle: () => this.returnToTitle(),
      },
      chapterCard: {
        onExplore: (chapter) => {
          this.session?.dismissChapterCard(chapter);
          this.syncLocks();
        },
        onTitle: () => this.returnToTitle(),
      },
      caseFile: { spec: content.caseFile, onClose: () => this.syncLocks() },
      onLocation: (answer) => this.answerLocation(answer),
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

    // Nama yang belum terkirim dicoba lagi setiap halaman dibuka dan saat kembali online.
    void this.syncName();
    window.addEventListener('online', () => void this.syncName());
  }

  // ------------------------------------------------------------ nama panggilan

  /**
   * Menjalankan `next` bila perangkat ini sudah punya nama panggilan; kalau belum, kartu nama wajib
   * muncul dulu. Simpanan dan `GameState` tidak disentuh, jadi pemain lama tetap bisa Lanjutkan.
   */
  private withName(next: () => void): void {
    if (bacaNama(this.storage)) {
      next();
      return;
    }
    this.afterName = next;
    this.app.name.open('', true);
  }

  private saveName(name: string): void {
    simpanNama(name, this.storage);
    void this.syncName();
    const next = this.afterName;
    this.afterName = null;
    if (next) {
      next();
      return;
    }
    this.app.menu.setName(name);
    this.app.menu.focusName();
  }

  // ------------------------------------------------------------ lokasi (opsional)

  private answerLocation(answer: JawabanLokasi): void {
    simpanJawaban(answer, this.storage);
    this.locationCard.selesai();
    if (answer === 'boleh') this.locate();
  }

  /** Setelah Boleh: browser meminta izinnya sendiri; posisi kasar dikirim sekali (hanya situs live). */
  private locate(): void {
    try {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const isi = isiLokasi(idPerangkat(this.storage), pos.coords);
          const debug = new URLSearchParams(location.search).has('debug');
          if (isi && bolehKirimLokasi(location.hostname, debug, import.meta.env.DEV)) void kirimLokasi(isi);
        },
        () => undefined,
        OPSI_GEO,
      );
    } catch {
      // Lokasi ini opsional.
    }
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
    await this.enter(new GameSession(this.content), 'new');
  }

  private async continueGame(): Promise<void> {
    const loaded = loadGame(this.storage, this.content);
    if (!loaded || !loaded.ok) {
      this.app.title.setHasSave(false);
      return;
    }
    await this.enter(new GameSession(this.content, loaded.state), 'resume');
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
    // Permainan baru dibuka dengan prolog, supaya pemain tahu ini kasus apa sebelum adegan pertama.
    const prologue = mode === 'new' ? new Promise<void>((done) => this.app.caseFile.openPrologue(done)) : null;
    this.syncLocks();
    const game = await this.loadGame();
    game.loop.wake();
    await prologue;
    if (this.session !== session) return;
    if (mode === 'new') session.begin();
    else session.resume();
    this.locationCard.mulai();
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
    this.locationCard.berhenti();
    this.game?.loop.sleep();
    this.app.showTitle();
    this.refreshTitle();
    this.engine.setProfile('judul');
    this.profile = 'judul';
  }

  /** Tombol Lanjutkan, kumpulan ending, dan label simpanan yang sudah tamat di layar judul. */
  private refreshTitle(): void {
    const loaded = loadGame(this.storage, this.content);
    this.app.title.setHasSave(loaded !== null && loaded.ok);
    this.app.title.setFinished(loaded !== null && loaded.ok && loaded.state.decision !== null && loaded.state.flags['ending_tiba'] === true);
    const reached = loadEndings(this.storage);
    this.app.title.setEndings(ENDING_IDS.map((id) => ({ title: this.content.endings[id].title, reached: reached.includes(id) })));
  }

  // ------------------------------------------------------------ peristiwa cerita

  private onStoryEvent(id: string): void {
    this.director.handle(id);
    const chapterStart = /^chapter:(\d+):start$/.exec(id);
    if (id.startsWith('evidence:')) {
      const item = this.content.evidence[id.slice('evidence:'.length)];
      const p = this.session ? chapterProgress(this.session.state, this.content) : null;
      if (item) this.app.toast.show(`${L('Bukti baru', 'New evidence')}${p ? ` ${p.found}/${p.total}` : ''}`, `${EVIDENCE_KIND_LABEL[item.kind]}: ${item.title}`);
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
      const def = this.content.chapters.find((c) => c.id === chapter);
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
    const def = this.content.endings[arrived.id];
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
    const progress = chapterProgress(s.state, this.content);
    this.app.hud.setEvidenceCount(progress.found, progress.total);
    this.app.hud.setGoal(currentObjective(s.state, this.content.caseFile.objectives)?.text ?? null);
    this.app.hud.setBoard(s.boardAvailable, s.boardAvailable && s.boardView().attention);
    this.app.hud.setAccuse(s.accuseAvailable, s.accuseAvailable && s.accuseView().attention);
    this.app.hud.setDecision(s.decisionAvailable);
    this.app.evidence.update(listEvidence(s.state, this.content.evidence), s.state.truth, progress);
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
    if (line) this.app.dialog.show(line, this.content.characters[line.speaker]);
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
      this.app.caseFile.visible ||
      this.app.ending.visible;
    this.app.dialog.setEnabled(!panelOpen);
    const locked = panelOpen || Boolean(this.session?.locked);
    this.bridge.setLocked(locked);
    this.locationCard.setTenang(this.session !== null && !locked);
  }

  // ------------------------------------------------------------ panel

  private openEvidence(): void {
    const s = this.session;
    if (!s) return;
    this.app.evidence.open(listEvidence(s.state, this.content.evidence), s.state.truth, chapterProgress(s.state, this.content), this.app.hud.evidenceBtn);
    this.syncLocks();
  }

  /** Berkas kasus: tujuan sekarang, hitungan bukti, ringkasan perkara, dan cara menyelidiki. */
  private openCase(): void {
    const s = this.session;
    if (!s) return;
    const goal = currentObjective(s.state, this.content.caseFile.objectives);
    this.app.caseFile.open(goal?.text ?? null, chapterProgress(s.state, this.content), this.app.hud.goalBtn);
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
    this.app.menu.setName(bacaNama(this.storage)?.name ?? null);
    this.app.menu.open('game', this.settings.volume, this.settings.muted, this.reviewState(), this.app.hud.menuBtn);
    this.syncLocks();
  }

  /** Pengaturan dari layar judul: panel yang sama dengan Menu, tanpa simpan dan kembali ke judul. */
  private openSettings(): void {
    this.app.menu.setName(bacaNama(this.storage)?.name ?? null);
    this.app.menu.open('judul', this.settings.volume, this.settings.muted, this.reviewState(), this.app.title.settingsBtn);
  }

  // ------------------------------------------------------------ bahasa

  /** Menyimpan pilihan bahasa lalu memuat ulang. Progres sudah tersimpan otomatis bila tidak ada dialog. */
  private changeLang(l: Lang): string | null {
    const s = this.session;
    if (s?.locked) return L('Ganti bahasa setelah dialog selesai, supaya progresmu tidak hilang.', 'Change the language after the dialogue ends, so your progress is not lost.');
    if (s) saveGame(this.storage, s.state);
    saveLang(l);
    window.location.reload();
    return null;
  }

  // ------------------------------------------------------------ review

  /** Bagian Review di Pengaturan dan Menu: hanya setelah pemain pernah bermain. */
  private reviewState(): ReviewState {
    const sent = bacaReview(this.storage);
    const allowed = bolehReview({
      adaSave: hasSave(this.storage, this.content),
      adaEnding: loadEndings(this.storage).length > 0,
      adaReview: sent !== null,
      diGame: this.session !== null,
    });
    if (!allowed) return null;
    return sent ? 'ubah' : 'tulis';
  }

  private openReview(): void {
    this.app.review.open(draftDari(bacaReview(this.storage)));
  }

  private async sendReview(draft: DraftReview, website: string): Promise<HasilKirim> {
    const isi = isiReview(draft, idPerangkat(this.storage), website);
    if (!isi) return 'gagal';
    const result = await kirimReview(isi, navigator.onLine);
    if (result === 'ok') {
      simpanReview(isi, new Date().toISOString(), this.storage);
      this.app.menu.setReview('ubah');
    }
    return result;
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
    if (s.locked) return L('Dialog sedang berjalan. Progres disimpan otomatis begitu dialog selesai.', 'A dialogue is running. Progress saves automatically once it ends.');
    return saveGame(this.storage, s.state)
      ? L('Tersimpan. Game juga menyimpan otomatis.', 'Saved. The game also saves automatically.')
      : L('Gagal menyimpan. Penyimpanan peramban mungkin diblokir.', 'Could not save. Browser storage may be blocked.');
  }
}
