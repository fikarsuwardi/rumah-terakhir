/**
 * Simpan dan muat progres. Penyimpanan dibungkus antarmuka KeyValueStore supaya bisa dites tanpa
 * browser (di browser: localStorage). Setiap simpanan membawa nomor versi skema; simpanan lama
 * dimigrasi selangkah demi selangkah, simpanan dari versi yang lebih baru ditolak dengan sopan.
 */
import { BALANCE } from './balance';
import { isPhaseSolved, solutionOf } from './board';
import type { Content } from './content';
import { firstPlayableChapter } from './content';
import { emptySuspicion, newGameState, parseClock } from './state';
import type { BoardPhaseState, DecisionId, EndingId, GameState, SuspectId } from './types';
import { DECISIONS, ENDING_IDS, SUSPECTS } from './types';

/** Naikkan saat bentuk GameState berubah, lalu tambahkan fungsi migrasinya di MIGRATIONS. */
export const SAVE_VERSION = 3;
export const SAVE_KEY = 'rt:save';
export const SETTINGS_KEY = 'rt:settings';
/** Ending yang pernah dicapai pemain, terpisah dari simpanan supaya tidak hilang saat Mulai baru. */
export const ENDINGS_KEY = 'rt:endings';

export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface SaveEnvelope {
  version: number;
  savedAt: number;
  state: unknown;
}

/** Migrasi dari versi N ke N+1. Kunci adalah versi asal. */
export type Migrations = Record<number, (envelope: SaveEnvelope) => SaveEnvelope>;

/**
 * Versi 1 (game 0.1.0) mengakhiri irisan Bab 1 dengan pemicu "bab1_menit_terakhir": jam maju 10
 * menit, lampu padam, dan penanda irisan selesai. Di 0.2.0 akhir itu diganti peristiwa 03.13 yang
 * baru terjadi setelah semua bukti Bab 1 ditemukan. Simpanan irisan yang sudah selesai dikembalikan
 * ke sebelum akhir lama supaya pemain bisa menjelajahi ruangan baru lalu mengalami akhir yang baru.
 */
function migrateV1(envelope: SaveEnvelope): SaveEnvelope {
  const raw = envelope.state;
  if (!isRecord(raw) || !isRecord(raw.flags)) return envelope;
  const flags: Record<string, unknown> = { ...raw.flags };
  const finishedOldSlice = flags['irisan_bab1_selesai'] === true || flags['trigger:bab1_menit_terakhir'] === true;
  if (!finishedOldSlice) return envelope;
  delete flags['irisan_bab1_selesai'];
  delete flags['trigger:bab1_menit_terakhir'];
  delete flags['lampu_mati'];
  const OLD_FINALE_MINUTES = 10;
  const minute = typeof raw.minute === 'number' && Number.isFinite(raw.minute) ? raw.minute : 0;
  return {
    ...envelope,
    state: { ...raw, flags, minute: Math.max(parseClock('02:41'), minute - OLD_FINALE_MINUTES) },
  };
}

/**
 * Versi 2 (game 0.3.0) belum punya papan kronologi. Versi 3 menambah state.board (kosong untuk
 * simpanan lama). Simpanan di kartu Bab 3 tidak perlu diubah lagi: Bab 3 yang kini bisa dimainkan
 * langsung dimulai saat dimuat (GameSession.resume menyalakan flag kartu bab yang sudah ditutup).
 */
function migrateV2(envelope: SaveEnvelope): SaveEnvelope {
  const raw = envelope.state;
  if (!isRecord(raw)) return envelope;
  return { ...envelope, state: { ...raw, board: isRecord(raw.board) ? raw.board : {} } };
}

export const MIGRATIONS: Migrations = { 1: migrateV1, 2: migrateV2 };

export type ParseResult = { ok: true; state: GameState; savedAt: number } | { ok: false; error: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
}

/**
 * Merapikan data mentah menjadi GameState yang aman: id yang tidak dikenal dibuang, angka dijepit,
 * ruangan yang hilang diganti ruangan awal bab. Mengembalikan null bila bentuknya tidak masuk akal.
 */
export function sanitizeState(raw: unknown, content: Content): GameState | null {
  if (!isRecord(raw)) return null;
  const chapter = content.chapters.find((c) => c.id === raw.chapter);
  if (!chapter) return null;
  // Bab yang belum bisa dimainkan (mis. Bab 2 sewaktu masih dibuat) tetap bisa tercatat di simpanan:
  // nilai cadangan diambil dari bab pertama yang tersedia.
  const base = newGameState(chapter.status === 'tersedia' ? chapter : firstPlayableChapter(content));

  const roomId = typeof raw.roomId === 'string' && content.rooms[raw.roomId] ? raw.roomId : base.roomId;

  const evidence: string[] = [];
  if (Array.isArray(raw.evidence)) {
    for (const id of raw.evidence) {
      if (typeof id === 'string' && content.evidence[id] && !evidence.includes(id)) evidence.push(id);
    }
  }

  const visited: string[] = [];
  if (Array.isArray(raw.visited)) {
    for (const id of raw.visited) {
      if (typeof id === 'string' && content.rooms[id] && !visited.includes(id)) visited.push(id);
    }
  }

  const flags: Record<string, boolean> = {};
  if (isRecord(raw.flags)) {
    for (const [key, value] of Object.entries(raw.flags)) if (typeof value === 'boolean') flags[key] = value;
  }

  const suspicion = emptySuspicion();
  if (isRecord(raw.suspicion)) {
    for (const s of SUSPECTS) suspicion[s] = clampNumber(raw.suspicion[s], 0, BALANCE.suspicionMax, 0);
  }

  const accusations: SuspectId[] = Array.isArray(raw.accusations)
    ? raw.accusations.filter((s): s is SuspectId => SUSPECTS.includes(s as SuspectId))
    : [];
  const accusation = SUSPECTS.includes(raw.accusation as SuspectId) ? (raw.accusation as SuspectId) : null;
  const decision = DECISIONS.includes(raw.decision as DecisionId) ? (raw.decision as DecisionId) : null;

  const board = sanitizeBoard(raw.board, flags, content);

  return {
    chapter: chapter.id,
    roomId,
    minute: clampNumber(raw.minute, 0, 100000, base.minute),
    visited,
    flags,
    evidence,
    truth: clampNumber(raw.truth, 0, BALANCE.truthMax, 0),
    suspicion,
    accusation,
    accusations,
    decision,
    board,
  };
}

/**
 * Merapikan papan: bagian atau kepingan yang tidak dikenal dibuang, duplikat dibuang, panjang slot
 * disesuaikan. Bagian yang sudah selesai (flag-nya aktif) diisi ulang dengan solusinya.
 */
function sanitizeBoard(raw: unknown, flags: Record<string, boolean>, content: Content): Record<string, BoardPhaseState> {
  const out: Record<string, BoardPhaseState> = {};
  const saved = isRecord(raw) ? raw : {};
  const probe = { flags } as GameState;
  for (const phase of content.board.phases) {
    const entry = saved[phase.id];
    const tries = isRecord(entry) ? Math.floor(clampNumber(entry.tries, 0, 999, 0)) : 0;
    if (isPhaseSolved(probe, phase)) {
      out[phase.id] = { slots: solutionOf(phase), tries };
      continue;
    }
    if (!isRecord(entry)) continue;
    const used = new Set<string>();
    const slots = phase.slots.map((_, i) => {
      const id = Array.isArray(entry.slots) ? entry.slots[i] : null;
      if (typeof id !== 'string' || used.has(id) || !phase.cards.some((c) => c.id === id)) return null;
      used.add(id);
      return id;
    });
    out[phase.id] = { slots, tries };
  }
  return out;
}

export function serialize(state: GameState, now: number): string {
  const envelope: SaveEnvelope = { version: SAVE_VERSION, savedAt: now, state };
  return JSON.stringify(envelope);
}

/** Membaca teks simpanan. Tidak pernah melempar galat: hasil gagal membawa pesan Bahasa Indonesia. */
export function parseSave(
  text: string,
  content: Content,
  migrations: Migrations = MIGRATIONS,
  currentVersion: number = SAVE_VERSION,
): ParseResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, error: 'Simpanan rusak dan tidak bisa dibaca.' };
  }
  if (!isRecord(parsed) || typeof parsed.version !== 'number' || !Number.isInteger(parsed.version)) {
    return { ok: false, error: 'Simpanan tidak dikenali.' };
  }
  if (parsed.version > currentVersion) {
    return { ok: false, error: 'Simpanan ini dibuat oleh versi game yang lebih baru.' };
  }
  if (parsed.version < 1) return { ok: false, error: 'Simpanan tidak dikenali.' };

  let envelope: SaveEnvelope = {
    version: parsed.version,
    savedAt: typeof parsed.savedAt === 'number' ? parsed.savedAt : 0,
    state: parsed.state,
  };
  while (envelope.version < currentVersion) {
    const step = migrations[envelope.version];
    if (!step) return { ok: false, error: 'Simpanan lama tidak bisa dimigrasi.' };
    envelope = { ...step(envelope), version: envelope.version + 1 };
  }

  const state = sanitizeState(envelope.state, content);
  if (!state) return { ok: false, error: 'Isi simpanan tidak valid.' };
  return { ok: true, state, savedAt: envelope.savedAt };
}

/** Menyimpan progres. Mengembalikan false bila gagal (mis. penyimpanan penuh atau diblokir). */
export function saveGame(store: KeyValueStore, state: GameState, now: number = Date.now()): boolean {
  try {
    store.setItem(SAVE_KEY, serialize(state, now));
    return true;
  } catch {
    return false;
  }
}

export function loadGame(store: KeyValueStore, content: Content): ParseResult | null {
  let text: string | null;
  try {
    text = store.getItem(SAVE_KEY);
  } catch {
    return null;
  }
  if (text === null) return null;
  return parseSave(text, content);
}

/** Ada simpanan yang bisa dimuat. */
export function hasSave(store: KeyValueStore, content: Content): boolean {
  const result = loadGame(store, content);
  return result !== null && result.ok;
}

export function clearSave(store: KeyValueStore): void {
  try {
    store.removeItem(SAVE_KEY);
  } catch {
    // Penyimpanan diblokir: tidak ada yang perlu dihapus.
  }
}

// ------------------------------------------------------------ pengaturan

export interface Settings {
  /** 0 sampai 1. */
  volume: number;
  muted: boolean;
}

export const DEFAULT_SETTINGS: Settings = { volume: 0.7, muted: false };

export function loadSettings(store: KeyValueStore): Settings {
  try {
    const text = store.getItem(SETTINGS_KEY);
    if (text === null) return { ...DEFAULT_SETTINGS };
    const raw: unknown = JSON.parse(text);
    if (!isRecord(raw)) return { ...DEFAULT_SETTINGS };
    return {
      volume: clampNumber(raw.volume, 0, 1, DEFAULT_SETTINGS.volume),
      muted: raw.muted === true,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(store: KeyValueStore, settings: Settings): void {
  try {
    store.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Pengaturan tidak tersimpan, game tetap jalan.
  }
}

// ------------------------------------------------------------ ending yang sudah dicapai

/** Ending yang pernah dicapai menurut urutan ENDING_IDS. Data rusak atau id tak dikenal diabaikan. */
export function loadEndings(store: KeyValueStore): EndingId[] {
  try {
    const text = store.getItem(ENDINGS_KEY);
    if (text === null) return [];
    const raw: unknown = JSON.parse(text);
    if (!Array.isArray(raw)) return [];
    return ENDING_IDS.filter((id) => raw.includes(id));
  } catch {
    return [];
  }
}

/** Mencatat ending yang baru dicapai dan mengembalikan daftar terbarunya. Gagal menyimpan tidak melempar galat. */
export function recordEnding(store: KeyValueStore, id: EndingId): EndingId[] {
  const reached = ENDING_IDS.filter((e) => e === id || loadEndings(store).includes(e));
  try {
    store.setItem(ENDINGS_KEY, JSON.stringify(reached));
  } catch {
    // Catatan tidak tersimpan, game tetap jalan.
  }
  return reached;
}
