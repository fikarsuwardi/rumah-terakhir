/**
 * Keputusan akhir (Bab 6). Murni: tidak menyentuh DOM, Phaser, atau Web Audio.
 *
 * Setelah Arka mendengar rekaman terakhir Raka, cerita menyalakan flag `keputusan_dibuka`. Panel
 * Keputusan menampilkan nama yang sekarang tercatat di berkas (tuduhan terakhir, diubah lewat
 * panel Tersangka) dan tiga pilihan: buka kasus, tutup kasus, lindungi Raka. Satu keputusan,
 * satu kali, tidak bisa dibatalkan. Hasilnya dinilai oleh src/core/ending.ts.
 */
import { checkCondition } from './condition';
import type { Content } from './content';
import type { DecisionId, GameState } from './types';

/** Flag yang membuka tombol Keputusan di HUD (dinyalakan dialog sesudah rekaman terakhir). */
export const DECISION_OPEN_FLAG = 'keputusan_dibuka';
/** Flag yang menandai adegan penutup ending sudah selesai dan layar ending boleh tampil. */
export const ENDING_ARRIVED_FLAG = 'ending_tiba';

export interface DecisionOptionView {
  id: DecisionId;
  title: string;
  summary: string;
  /** Catatan tambahan yang syaratnya terpenuhi (mis. bahwa Raka masih hidup). */
  notes: string[];
}

export interface DecisionView {
  intro: string;
  /** Kalimat tentang nama yang tercatat di berkas. */
  filed: string;
  /** Belum ada tuduhan: panel menawarkan pergi ke panel Tersangka lebih dulu. */
  noName: boolean;
  confirm: string;
  options: DecisionOptionView[];
}

/** Keputusan bisa diambil: sudah dibuka cerita dan belum pernah diambil. */
export function decisionAvailable(state: GameState): boolean {
  return state.flags[DECISION_OPEN_FLAG] === true && state.decision === null;
}

export function decisionView(state: GameState, content: Content): DecisionView {
  const spec = content.decision;
  return {
    intro: spec.intro,
    filed: spec.filed[state.accusation ?? 'none'],
    noName: state.accusation === null,
    confirm: spec.confirm,
    options: spec.options.map((o) => ({
      id: o.id,
      title: o.title,
      summary: o.summary,
      notes: o.notes.filter((n) => checkCondition(n.when, state)).map((n) => n.text),
    })),
  };
}
