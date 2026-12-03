/**
 * Sesi permainan: satu-satunya pintu untuk mengubah state cerita. Menyatukan ruangan, hotspot,
 * dialog, bukti, kebenaran, dan pemicu. UI dan Phaser hanya memanggil perintah di sini dan
 * mendengarkan peristiwa cerita; tidak ada yang menyentuh state langsung.
 *
 * Peristiwa cerita (id string) adalah satu-satunya jalur ke audio: sesi memancarkan, lapisan lain
 * (peta event audio, toast UI) mendengarkan. Pola id:
 *   chapter:<n>:start   room:enter:<id>   room:first:<id>   hotspot:<id>
 *   evidence:<id>       dialogue:end:<id> accuse:<suspect>  decision:<id>   story:<nama>
 *   recording:start:<id bukti>
 */
import { checkCondition } from './condition';
import type { Content } from './content';
import { firstPlayableChapter } from './content';
import { DialogueRunner } from './dialogue';
import { evaluateEnding, type EndingResult } from './ending';
import { addEvidence } from './evidence';
import { newGameState, parseClock } from './state';
import { accuse, adjustTruth, type AccuseResult } from './truth';
import type {
  ChapterDef,
  DecisionId,
  Effect,
  GameState,
  HotspotDef,
  RoomDef,
  RoomLight,
  StoryEventId,
  SuspectId,
} from './types';

type EventListener = (id: StoryEventId) => void;
type ChangeListener = () => void;

/** Keadaan sebuah rekaman di panel Bukti. */
export interface RecordingStatus {
  /** Bisa diputar sekarang. */
  playable: boolean;
  /** Sudah pernah didengar sampai habis. */
  heard: boolean;
  /** Alasan bila belum bisa diputar. */
  hint?: string;
}

/** Batas pengaman agar pemicu yang saling memicu tidak berputar selamanya. */
const MAX_TRIGGER_PASSES = 20;

export class GameSession {
  state: GameState;
  /** Dialog yang sedang tampil, atau null. Selama ada dialog, hotspot dikunci. */
  dialogue: DialogueRunner | null = null;

  private readonly queue: string[] = [];
  private readonly eventListeners = new Set<EventListener>();
  private readonly changeListeners = new Set<ChangeListener>();

  constructor(
    readonly content: Content,
    state?: GameState,
  ) {
    this.state = state ?? newGameState(firstPlayableChapter(content));
  }

  // ------------------------------------------------------------ pendengar

  /** Mendengarkan peristiwa cerita. Mengembalikan fungsi untuk berhenti mendengarkan. */
  onEvent(fn: EventListener): () => void {
    this.eventListeners.add(fn);
    return () => this.eventListeners.delete(fn);
  }

  /** Mendengarkan perubahan state (UI menyegarkan diri). */
  onChange(fn: ChangeListener): () => void {
    this.changeListeners.add(fn);
    return () => this.changeListeners.delete(fn);
  }

  private emit(id: StoryEventId): void {
    for (const fn of this.eventListeners) {
      try {
        fn(id);
      } catch (err) {
        // Gangguan di pendengar (mis. audio) tidak boleh menghentikan cerita.
        console.error(`Pendengar peristiwa gagal untuk ${id}`, err);
      }
    }
  }

  private notify(): void {
    for (const fn of this.changeListeners) {
      try {
        fn();
      } catch (err) {
        console.error('Pendengar perubahan gagal', err);
      }
    }
  }

  // ------------------------------------------------------------ pertanyaan

  get chapter(): ChapterDef {
    const found = this.content.chapters.find((c) => c.id === this.state.chapter);
    if (!found) throw new Error(`Bab ${this.state.chapter} tidak ada`);
    return found;
  }

  get room(): RoomDef {
    const found = this.content.rooms[this.state.roomId];
    if (!found) throw new Error(`Ruangan ${this.state.roomId} tidak ada`);
    return found;
  }

  /** Hotspot yang syaratnya terpenuhi di ruangan sekarang. */
  visibleHotspots(): HotspotDef[] {
    return this.room.hotspots.filter((h) => checkCondition(h.when, this.state));
  }

  /** Lampu yang menyala di ruangan sekarang. */
  visibleLights(): RoomLight[] {
    return (this.room.visual?.lights ?? []).filter((l) => checkCondition(l.when, this.state));
  }

  get locked(): boolean {
    return this.dialogue !== null;
  }

  hasSeenHotspot(id: string): boolean {
    return this.state.flags[`hotspot:${id}`] === true;
  }

  /** Keadaan rekaman di inventory, atau null bila bukti itu bukan rekaman yang sudah dimiliki. */
  recordingStatus(evidenceId: string): RecordingStatus | null {
    const def = this.content.evidence[evidenceId];
    const recording = def?.recording;
    if (!recording || !this.state.evidence.includes(evidenceId)) return null;
    const unlocked = checkCondition(recording.requires, this.state);
    return {
      playable: unlocked && !this.locked,
      heard: this.state.flags[recording.heardFlag] === true,
      hint: unlocked ? undefined : recording.lockedHint,
    };
  }

  /**
   * Memutar rekaman dari inventory: teksnya tampil sebagai dialog (subtitle), suaranya dipicu
   * peristiwa pada tiap baris. Mengembalikan false bila belum bisa diputar.
   */
  playRecording(evidenceId: string): boolean {
    const status = this.recordingStatus(evidenceId);
    const recording = this.content.evidence[evidenceId]?.recording;
    if (!status?.playable || !recording) return false;
    this.emit(`recording:start:${evidenceId}`);
    this.startDialogue(recording.dialogue);
    this.notify();
    return true;
  }

  // ------------------------------------------------------------ alur permainan

  /** Memulai permainan baru: peristiwa awal bab, masuk ruangan, lalu dialog pembuka. */
  begin(): void {
    this.emit(`chapter:${this.state.chapter}:start`);
    this.enterRoom(this.state.roomId);
    const opening = this.chapter.startDialogue;
    if (opening) this.startDialogue(opening);
    else this.runTriggers();
    this.notify();
  }

  /** Melanjutkan simpanan: hanya memulihkan suasana ruangan (tanpa peristiwa "pertama kali"). */
  resume(): void {
    this.emit(`room:enter:${this.state.roomId}`);
    this.runTriggers();
    this.notify();
  }

  /** Pemain menyentuh hotspot. Mengembalikan true bila ada interaksi yang berjalan. */
  interact(hotspotId: string): boolean {
    if (this.locked) return false;
    const hotspot = this.visibleHotspots().find((h) => h.id === hotspotId);
    if (!hotspot) return false;
    const interaction = hotspot.interactions.find((i) => checkCondition(i.when, this.state));
    if (!interaction) return false;

    this.state.flags[`hotspot:${hotspot.id}`] = true;
    this.emit(`hotspot:${hotspot.id}`);
    if (interaction.effects) this.applyEffects(interaction.effects);
    if (interaction.dialogue) this.startDialogue(interaction.dialogue);
    if (!this.dialogue) this.runTriggers();
    this.notify();
    return true;
  }

  /** Maju satu baris dialog. Tidak berbuat apa-apa bila tidak ada dialog. */
  advance(): void {
    const runner = this.dialogue;
    if (!runner) return;
    if (runner.advance() === null) this.finishDialogue(runner);
    this.notify();
  }

  startDialogue(id: string): void {
    if (this.dialogue) {
      this.queue.push(id);
      return;
    }
    const def = this.content.dialogues[id];
    if (!def) return;
    const runner = new DialogueRunner(
      def,
      () => this.state,
      (line) => {
        if (line.effects) this.applyEffects(line.effects);
      },
    );
    this.dialogue = runner;
    if (runner.start() === null) this.finishDialogue(runner);
  }

  private finishDialogue(runner: DialogueRunner): void {
    this.dialogue = null;
    // Rekaman yang sampai habis dianggap sudah didengar (syarat cerita memakai flag ini).
    for (const id of this.state.evidence) {
      const recording = this.content.evidence[id]?.recording;
      if (recording && recording.dialogue === runner.def.id) this.state.flags[recording.heardFlag] = true;
    }
    if (runner.def.onEnd) this.applyEffects(runner.def.onEnd);
    this.emit(`dialogue:end:${runner.def.id}`);
    const next = this.queue.shift();
    if (next && !this.dialogue) this.startDialogue(next);
    if (!this.dialogue) this.runTriggers();
  }

  /** Pindah ruangan. Peristiwa "pertama kali" hanya sekali seumur permainan. */
  enterRoom(id: string): void {
    if (!this.content.rooms[id]) return;
    this.state.roomId = id;
    this.emit(`room:enter:${id}`);
    if (!this.state.visited.includes(id)) {
      this.state.visited.push(id);
      this.emit(`room:first:${id}`);
    }
  }

  // ------------------------------------------------------------ tuduhan dan ending

  accuse(suspect: SuspectId): AccuseResult {
    const result = accuse(this.state, suspect);
    this.emit(`accuse:${suspect}`);
    this.notify();
    return result;
  }

  decide(decision: DecisionId): void {
    this.state.decision = decision;
    this.emit(`decision:${decision}`);
    this.notify();
  }

  ending(): EndingResult {
    return evaluateEnding(this.state, this.content.evidence);
  }

  // ------------------------------------------------------------ efek dan pemicu

  applyEffects(effects: readonly Effect[]): void {
    for (const effect of effects) this.applyEffect(effect);
  }

  private applyEffect(effect: Effect): void {
    switch (effect.type) {
      case 'evidence': {
        const def = this.content.evidence[effect.id];
        if (def && addEvidence(this.state, def)) this.emit(`evidence:${def.id}`);
        break;
      }
      case 'flag':
        this.state.flags[effect.flag] = effect.value ?? true;
        break;
      case 'room':
        this.enterRoom(effect.id);
        break;
      case 'truth':
        adjustTruth(this.state, effect.delta);
        break;
      case 'chapter':
        if (this.content.chapters.some((c) => c.id === effect.chapter)) {
          this.state.chapter = effect.chapter;
          this.emit(`chapter:${effect.chapter}:start`);
        }
        break;
      case 'event':
        this.emit(effect.id);
        break;
      case 'dialogue':
        this.queue.push(effect.id);
        break;
      case 'time':
        this.state.minute += effect.add;
        break;
      case 'clock':
        this.state.minute = Math.max(this.state.minute, parseClock(effect.at));
        break;
      case 'accuse':
        accuse(this.state, effect.suspect);
        this.emit(`accuse:${effect.suspect}`);
        break;
      case 'decision':
        this.state.decision = effect.id;
        this.emit(`decision:${effect.id}`);
        break;
    }
  }

  /**
   * Menjalankan pemicu yang syaratnya baru terpenuhi, masing-masing satu kali. Berhenti begitu ada
   * dialog yang dimulai (pemicu lain menunggu sampai dialog itu selesai).
   */
  private runTriggers(): void {
    for (let pass = 0; pass < MAX_TRIGGER_PASSES; pass++) {
      if (this.dialogue) return;
      const due = this.content.triggers.find(
        (t) => this.state.flags[`trigger:${t.id}`] !== true && checkCondition(t.when, this.state),
      );
      if (!due) {
        const next = this.queue.shift();
        if (next) {
          this.startDialogue(next);
          continue;
        }
        return;
      }
      this.state.flags[`trigger:${due.id}`] = true;
      this.applyEffects(due.effects);
      const next = this.queue.shift();
      if (next) this.startDialogue(next);
    }
  }
}
