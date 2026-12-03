/**
 * Sistem "kebenaran". Skor naik saat Arka menemukan bukti asli (lihat EvidenceDef.truth) dan
 * turun bila ia menuduh orang yang salah. Pemain bisa salah menuduh Raka: bukti rekayasa Bima
 * menaikkan kecurigaan ke Raka, tetapi tuduhan itu salah dan menghukum skor.
 */
import { BALANCE, CULPRIT } from './balance';
import type { GameState, SuspectId } from './types';

export interface AccuseResult {
  suspect: SuspectId;
  /** Tuduhan jatuh pada pelaku sebenarnya. */
  correct: boolean;
  /** Tuduhan ke pelaku sebenarnya dan kecurigaan sudah cukup dari bukti. */
  supported: boolean;
  truthDelta: number;
}

/** Flag yang menandai hadiah tuduhan benar sudah diambil. */
export const BONUS_FLAG = 'tuduhan_benar_dihitung';

export function adjustTruth(state: GameState, delta: number): void {
  state.truth = Math.min(BALANCE.truthMax, Math.max(0, state.truth + delta));
}

/**
 * Menuduh seseorang. Aturan:
 * - tuduhan ke pelaku dan didukung bukti: kebenaran naik (hanya sekali, supaya mengulang tidak
 *   menggandakan hadiah);
 * - tuduhan ke pelaku tanpa bukti cukup: tidak ada perubahan (tebakan yang tak bisa dibuktikan);
 * - tuduhan ke orang lain: kebenaran turun.
 * Tuduhan boleh diganti, tetapi hukuman yang sudah terjadi tidak dikembalikan.
 */
export function accuse(state: GameState, suspect: SuspectId): AccuseResult {
  const correct = suspect === CULPRIT;
  const supported = correct && state.suspicion[suspect] >= BALANCE.bimaProofThreshold;
  const bonusTaken = state.flags[BONUS_FLAG] === true;
  const truthDelta = supported ? (bonusTaken ? 0 : BALANCE.rightAccuseBonus) : correct ? 0 : -BALANCE.wrongAccusePenalty;
  if (supported) state.flags[BONUS_FLAG] = true;
  const before = state.truth;
  adjustTruth(state, truthDelta);
  state.accusation = suspect;
  state.accusations.push(suspect);
  state.flags[`accused:${suspect}`] = true;
  // Selisih nyata setelah dijepit ke 0..100, supaya hasil jujur terhadap state.
  return { suspect, correct, supported, truthDelta: state.truth - before };
}
