/**
 * Tuduhan di panel Tersangka (mulai Bab 4). Murni: tidak menyentuh DOM, Phaser, atau Web Audio.
 *
 * Pemain memilih satu tersangka dan beberapa bukti pendukung. Hasilnya:
 *   tidak_bisa     : dialog sedang berjalan atau panel belum dibuka cerita. Tidak ada perubahan.
 *   tidak_dikenal  : namanya belum diketahui Arka (mis. Bima sebelum dokumen adopsi). Tidak ada perubahan.
 *   tanpa_bukti    : tidak ada bukti dipilih. Tidak ada perubahan.
 *   sudah          : nama itu sudah pernah disebut. Tidak ada perubahan (mencegah mengulang hukuman
 *                    atau hadiah yang sama). Pengecualian: Bima yang sudah disebut benar tetapi bukan
 *                    lagi nama terakhir boleh ditegaskan ulang (hasil `benar`, kebenaran tidak berubah).
 *   belum_cukup    : pelaku sebenarnya dituduh, tetapi kecurigaan atau bukti yang dipilih belum cukup.
 *                    Tidak tercatat dan tidak ada hukuman: pemain boleh mencari bukti lagi dan mencoba.
 *   salah          : orang lain dituduh. Kebenaran turun, tuduhan tercatat, rumah bereaksi.
 *   benar          : pelaku dituduh dengan bukti yang menunjuknya. Kebenaran naik sekali, tercatat.
 *
 * Tuduhan benar menyalakan flag `tuduhan_bima_berdasar`, dan salah menyalakan `accused:<id>` (dari
 * accuse di truth.ts). Bab 5 dan 6 membaca state.accusation, state.accusations, dan flag itu.
 */
import { BALANCE, CULPRIT, suspicionLabel } from './balance';
import { checkCondition } from './condition';
import type { Content } from './content';
import { accuse } from './truth';
import type { GameState, SuspectDef, SuspectId } from './types';
import { SUSPECTS } from './types';

export const ACCUSATION_RIGHT_FLAG = 'tuduhan_bima_berdasar';
/** Flag yang membuka panel Tersangka (dinyalakan dialog pembuka Bab 4). */
export const ACCUSE_OPEN_FLAG = 'tuduhan_dibuka';

export type AccuseKind = 'tidak_bisa' | 'tidak_dikenal' | 'tanpa_bukti' | 'sudah' | 'belum_cukup' | 'salah' | 'benar';

export interface AccusationOutcome {
  kind: AccuseKind;
  suspect: SuspectId;
  /** Perubahan kebenaran yang benar-benar terjadi. */
  truthDelta: number;
}

export interface SuspectView {
  id: SuspectId;
  /** Nama yang boleh ditampilkan (nama samaran bila belum diketahui). */
  name: string;
  summary: string;
  known: boolean;
  /** Teks kualitatif kecurigaan (kosong bila namanya belum diketahui). */
  suspicion: string;
  /** Sudah pernah dituduh. */
  accused: boolean;
  notes: string[];
}

export interface AccuseView {
  intro: string;
  evidenceHint: string;
  confirm: string;
  messages: Content['suspects']['messages'];
  suspects: SuspectView[];
  /** Paling banyak bukti yang boleh dipilih. */
  maxEvidence: number;
  /** Titik perhatian di HUD: tuduhan ke pelaku sudah punya dasar tetapi belum diucapkan. */
  attention: boolean;
}

export function accuseAvailable(state: GameState): boolean {
  return state.flags[ACCUSE_OPEN_FLAG] === true;
}

export function isSuspectKnown(def: SuspectDef, state: GameState): boolean {
  return checkCondition(def.known, state);
}

/** Sudah disebut dan tidak bisa disebut lagi. Bima yang tidak lagi menjadi nama terakhir boleh ditegaskan ulang. */
function isAccused(state: GameState, id: SuspectId): boolean {
  return state.accusations.includes(id) && !(id === CULPRIT && state.accusation !== CULPRIT);
}

export function accuseView(state: GameState, content: Content): AccuseView {
  const spec = content.suspects;
  const suspects: SuspectView[] = [];
  for (const id of SUSPECTS) {
    const def = spec.suspects.find((s) => s.id === id);
    if (!def) continue;
    const known = isSuspectKnown(def, state);
    suspects.push({
      id,
      name: known ? def.name : (def.hiddenName ?? def.name),
      summary: known ? def.summary : (def.hiddenSummary ?? def.summary),
      known,
      suspicion: known ? suspicionLabel(state.suspicion[id]) : '',
      accused: isAccused(state, id),
      notes: known ? def.notes.filter((n) => checkCondition(n.when, state)).map((n) => n.text) : [],
    });
  }
  const culprit = suspects.find((s) => s.id === CULPRIT);
  const ready =
    accuseAvailable(state) && culprit?.known === true && !culprit.accused && state.suspicion[CULPRIT] >= BALANCE.bimaProofThreshold;
  return {
    intro: spec.intro,
    evidenceHint: spec.evidenceHint,
    confirm: spec.confirm,
    messages: spec.messages,
    suspects,
    maxEvidence: BALANCE.accuseMaxEvidence,
    attention: ready,
  };
}

/** Jumlah "leads" ke tersangka dari bukti yang dipilih (bukti yang tidak dimiliki diabaikan). */
export function supportOf(
  state: GameState,
  content: Content,
  suspect: SuspectId,
  evidenceIds: readonly string[],
): { ids: string[]; support: number } {
  const ids: string[] = [];
  for (const id of evidenceIds) {
    if (state.evidence.includes(id) && content.evidence[id] && !ids.includes(id)) ids.push(id);
  }
  const limited = ids.slice(0, BALANCE.accuseMaxEvidence);
  const support = limited.reduce((sum, id) => sum + (content.evidence[id]?.leads?.[suspect] ?? 0), 0);
  return { ids: limited, support };
}

/** Menjalankan satu tuduhan. Mengubah state hanya untuk hasil `salah` dan `benar`. */
export function resolveAccusation(
  state: GameState,
  content: Content,
  suspect: SuspectId,
  evidenceIds: readonly string[],
): AccusationOutcome {
  const def = content.suspects.suspects.find((s) => s.id === suspect);
  if (!def || !isSuspectKnown(def, state)) return { kind: 'tidak_dikenal', suspect, truthDelta: 0 };
  const { ids, support } = supportOf(state, content, suspect, evidenceIds);
  if (ids.length === 0) return { kind: 'tanpa_bukti', suspect, truthDelta: 0 };
  if (state.accusations.includes(suspect)) {
    // Bima sudah pernah disebut dengan benar, tetapi nama terakhir di berkas kini orang lain (mis. Pak
    // Hadi disebut belakangan). Arka boleh menegaskan lagi supaya keputusan akhir tidak buntu.
    // Tanpa hadiah dan tanpa hukuman: kebenaran tidak berubah.
    if (suspect === CULPRIT && state.accusation !== CULPRIT) {
      state.accusation = CULPRIT;
      return { kind: 'benar', suspect, truthDelta: 0 };
    }
    return { kind: 'sudah', suspect, truthDelta: 0 };
  }

  if (suspect !== CULPRIT) {
    const result = accuse(state, suspect);
    return { kind: 'salah', suspect, truthDelta: result.truthDelta };
  }
  if (state.suspicion[suspect] < BALANCE.bimaProofThreshold || support < BALANCE.accuseSupportMin) {
    return { kind: 'belum_cukup', suspect, truthDelta: 0 };
  }
  const result = accuse(state, suspect);
  state.flags[ACCUSATION_RIGHT_FLAG] = true;
  return { kind: 'benar', suspect, truthDelta: result.truthDelta };
}
