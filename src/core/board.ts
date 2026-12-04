/**
 * Papan kronologi (mulai Bab 3): pemain menaruh kepingan kejadian pada jamnya. Logika murni, tanpa
 * DOM. Papan terdiri dari beberapa bagian yang dikerjakan berurutan. Susunan salah tidak dihukum
 * dengan skor: rumah hanya bereaksi, makin jelas bila pemain terus mencoba.
 *
 * Aturan umpan balik (dari reaksi paling halus ke paling terang):
 *   percobaan salah ke-1  : hanya reaksi rumah (kualitatif).
 *   percobaan salah ke-2  : ditambah berapa kepingan yang terasa kokoh.
 *   percobaan salah ke-3+ : ditambah petunjuk Arka, satu per percobaan.
 * Kepingan menyesatkan (tanpa slot, mis. "versi berkas 2014") yang ikut ditaruh memicu reaksi khusus.
 */
import { L } from '../i18n/lang';
import { checkCondition } from './condition';
import { formatClock, parseClock } from './state';
import type { BoardCardDef, BoardDef, BoardPhaseDef, BoardPhaseState, GameState } from './types';

/** Flag yang dinyalakan saat sebuah bagian papan selesai. Cerita memakainya sebagai syarat. */
export function phaseSolvedFlag(phaseId: string): string {
  return `papan_${phaseId}_selesai`;
}

/** Kepingan asli: punya slot yang benar. Kepingan tanpa slot adalah umpan. */
export function realCards(phase: BoardPhaseDef): BoardCardDef[] {
  return phase.cards.filter((c) => c.slot !== undefined);
}

export function isPhaseSolved(state: GameState, phase: BoardPhaseDef): boolean {
  return state.flags[phaseSolvedFlag(phase.id)] === true;
}

/** Bagian ke-n baru bisa dikerjakan setelah bagian sebelumnya selesai. */
export function isPhaseOpen(state: GameState, board: BoardDef, phaseId: string): boolean {
  const index = board.phases.findIndex((p) => p.id === phaseId);
  if (index < 0) return false;
  return index === 0 || isPhaseSolved(state, board.phases[index - 1] as BoardPhaseDef);
}

export function isCardAvailable(state: GameState, card: BoardCardDef): boolean {
  return checkCondition(card.requires, state);
}

/** Semua kepingan asli di bagian ini sudah bisa dipakai (buktinya sudah lengkap). */
export function isPhaseReady(state: GameState, phase: BoardPhaseDef): boolean {
  return realCards(phase).every((c) => isCardAvailable(state, c));
}

/** Susunan solusi: id kepingan per slot menurut urutan slot. */
export function solutionOf(phase: BoardPhaseDef): (string | null)[] {
  return phase.slots.map((slot) => phase.cards.find((c) => c.slot === slot.id)?.id ?? null);
}

/** Mengambil (dan membuat bila perlu) susunan sebuah bagian di state. */
export function phaseState(state: GameState, phase: BoardPhaseDef): BoardPhaseState {
  let current = state.board[phase.id];
  if (!current || current.slots.length !== phase.slots.length) {
    current = { slots: phase.slots.map(() => null), tries: current?.tries ?? 0 };
    state.board[phase.id] = current;
  }
  return current;
}

function findCard(phase: BoardPhaseDef, cardId: string): BoardCardDef | undefined {
  return phase.cards.find((c) => c.id === cardId);
}

/**
 * Menaruh kepingan di sebuah slot. Kepingan yang sudah ada di slot lain dipindah, kepingan yang
 * digantikan kembali ke baki. Mengembalikan false bila perintahnya tidak sah (bagian terkunci
 * atau sudah selesai, kepingan belum tersedia, slot di luar batas).
 */
export function placeCard(
  state: GameState,
  board: BoardDef,
  phaseId: string,
  cardId: string,
  slotIndex: number,
): boolean {
  const phase = board.phases.find((p) => p.id === phaseId);
  if (!phase || !isPhaseOpen(state, board, phaseId) || isPhaseSolved(state, phase)) return false;
  const card = findCard(phase, cardId);
  if (!card || !isCardAvailable(state, card)) return false;
  if (!Number.isInteger(slotIndex) || slotIndex < 0 || slotIndex >= phase.slots.length) return false;
  const current = phaseState(state, phase);
  const from = current.slots.indexOf(cardId);
  if (from === slotIndex) return true;
  const displaced = current.slots[slotIndex] ?? null;
  current.slots[slotIndex] = cardId;
  if (from >= 0) current.slots[from] = displaced;
  return true;
}

/** Mengangkat kepingan dari slot kembali ke baki. */
export function liftCard(state: GameState, board: BoardDef, phaseId: string, slotIndex: number): boolean {
  const phase = board.phases.find((p) => p.id === phaseId);
  if (!phase || !isPhaseOpen(state, board, phaseId) || isPhaseSolved(state, phase)) return false;
  if (!Number.isInteger(slotIndex) || slotIndex < 0 || slotIndex >= phase.slots.length) return false;
  const current = phaseState(state, phase);
  if (current.slots[slotIndex] === null) return false;
  current.slots[slotIndex] = null;
  return true;
}

/** Mengosongkan semua slot sebuah bagian (jumlah percobaan salah tidak ikut dihapus). */
export function clearPhase(state: GameState, board: BoardDef, phaseId: string): boolean {
  const phase = board.phases.find((p) => p.id === phaseId);
  if (!phase || !isPhaseOpen(state, board, phaseId) || isPhaseSolved(state, phase)) return false;
  const current = phaseState(state, phase);
  current.slots = phase.slots.map(() => null);
  return true;
}

export interface PhaseCheck {
  /** Slot yang berisi kepingan yang benar. */
  correct: number;
  /** Slot yang terisi. */
  filled: number;
  /** Jumlah slot. */
  total: number;
  /** Ada kepingan menyesatkan di salah satu slot. */
  decoyPlaced: boolean;
  /** Semua slot benar. */
  solved: boolean;
}

/** Membandingkan susunan dengan solusi. Tidak mengubah state. */
export function checkPhase(state: GameState, phase: BoardPhaseDef): PhaseCheck {
  const current = state.board[phase.id];
  const slots = current && current.slots.length === phase.slots.length ? current.slots : phase.slots.map(() => null);
  const solution = solutionOf(phase);
  let correct = 0;
  let filled = 0;
  let decoyPlaced = false;
  slots.forEach((id, i) => {
    if (id === null) return;
    filled += 1;
    if (id === solution[i]) correct += 1;
    if (findCard(phase, id)?.slot === undefined) decoyPlaced = true;
  });
  return { correct, filled, total: phase.slots.length, decoyPlaced, solved: correct === phase.slots.length };
}

export type BoardOutcomeKind = 'tidak_bisa' | 'belum_penuh' | 'salah' | 'bohong' | 'benar';

export interface BoardOutcome {
  kind: BoardOutcomeKind;
  /** Kalimat untuk pemain, urut dari reaksi rumah ke petunjuk. Boleh kosong. */
  messages: string[];
  /** Jumlah percobaan salah sampai sekarang. */
  tries: number;
}

/**
 * Memeriksa susunan. Susunan yang belum penuh tidak dihitung percobaan. Susunan salah menambah
 * percobaan dan menghasilkan umpan balik bertingkat. Susunan benar menandai bagian selesai
 * (dialog dan peristiwa dipasang oleh GameSession).
 */
export function resolvePhase(state: GameState, board: BoardDef, phaseId: string): BoardOutcome {
  const phase = board.phases.find((p) => p.id === phaseId);
  if (!phase || !isPhaseOpen(state, board, phaseId) || isPhaseSolved(state, phase)) {
    return { kind: 'tidak_bisa', messages: [], tries: 0 };
  }
  const current = phaseState(state, phase);
  const result = checkPhase(state, phase);
  if (result.filled < result.total) {
    return {
      kind: 'belum_penuh',
      messages: [L('Masih ada jam yang kosong. Isi semuanya dulu, baru rumah bisa menjawab.', 'Some hours are still empty. Fill them all first, then the house can answer.')],
      tries: current.tries,
    };
  }
  if (result.solved) {
    state.flags[phaseSolvedFlag(phase.id)] = true;
    return { kind: 'benar', messages: [], tries: current.tries };
  }
  current.tries += 1;
  const messages: string[] = [];
  if (result.decoyPlaced) messages.push(phase.lie);
  else if (phase.wrong.length > 0) messages.push(phase.wrong[(current.tries - 1) % phase.wrong.length] as string);
  if (current.tries >= 2) messages.push(firmText(result.correct));
  if (current.tries >= 3 && phase.hints.length > 0) {
    messages.push(phase.hints[Math.min(current.tries - 3, phase.hints.length - 1)] as string);
  }
  return { kind: result.decoyPlaced ? 'bohong' : 'salah', messages, tries: current.tries };
}

function firmText(correct: number): string {
  if (correct === 0) return L('Tidak satu pun kepingan terasa kokoh.', 'Not a single piece feels solid.');
  if (correct === 1) return L('Satu kepingan terasa kokoh.', 'One piece feels solid.');
  return L(`${correct} kepingan terasa kokoh.`, `${correct} pieces feel solid.`);
}

// ------------------------------------------------------------ tampilan (view model)

export interface BoardSlotView {
  id: string;
  /** Jam malam kejadian, penulisan Indonesia ("19.30"). */
  time: string;
  /** Kepingan yang terpasang, atau null. */
  card: BoardCardView | null;
}

export interface BoardCardView {
  id: string;
  title: string;
  text: string;
  source: string;
}

export interface BoardLockedView {
  id: string;
  hint: string;
}

export type BoardPhaseStatus = 'terkunci' | 'berjalan' | 'selesai';

export interface BoardPhaseView {
  id: string;
  title: string;
  intro: string;
  status: BoardPhaseStatus;
  slots: BoardSlotView[];
  /** Kepingan yang tersedia tapi belum terpasang, menurut urutan di data. */
  tray: BoardCardView[];
  /** Kepingan yang belum bisa dipakai karena buktinya belum ada. */
  locked: BoardLockedView[];
  /** Semua kepingan asli sudah bisa dipakai. */
  ready: boolean;
  tries: number;
}

export interface BoardView {
  phases: BoardPhaseView[];
  /** Ada bagian yang sudah siap dikerjakan dan belum selesai (titik perhatian di HUD). */
  attention: boolean;
}

function cardView(card: BoardCardDef): BoardCardView {
  return { id: card.id, title: card.title, text: card.text, source: card.source };
}

/** Menyusun tampilan papan dari state. Tidak mengubah state. */
export function boardView(state: GameState, board: BoardDef): BoardView {
  let attention = false;
  const phases = board.phases.map((phase): BoardPhaseView => {
    const open = isPhaseOpen(state, board, phase.id);
    const solved = isPhaseSolved(state, phase);
    const status: BoardPhaseStatus = solved ? 'selesai' : open ? 'berjalan' : 'terkunci';
    const saved = state.board[phase.id];
    const placed = saved && saved.slots.length === phase.slots.length ? saved.slots : phase.slots.map(() => null);
    const ready = isPhaseReady(state, phase);
    if (status === 'berjalan' && ready) attention = true;
    return {
      id: phase.id,
      title: phase.title,
      intro: phase.intro,
      status,
      ready,
      tries: saved?.tries ?? 0,
      slots: phase.slots.map((slot, i) => {
        const id = placed[i];
        const card = id ? findCard(phase, id) : undefined;
        return { id: slot.id, time: formatClock(parseClock(slot.time)), card: card ? cardView(card) : null };
      }),
      tray:
        status === 'berjalan'
          ? phase.cards.filter((c) => isCardAvailable(state, c) && !placed.includes(c.id)).map(cardView)
          : [],
      locked:
        status === 'berjalan'
          ? phase.cards
              .filter((c) => !isCardAvailable(state, c) && c.slot !== undefined)
              .map((c) => ({ id: c.id, hint: c.lockedHint ?? L('Belum ada buktinya.', 'No evidence for this yet.') }))
          : [],
    };
  });
  return { phases, attention };
}
