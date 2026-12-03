/**
 * Angka penyeimbang untuk skor kebenaran, tuduhan, dan penilai ending.
 * Semua ambang ada di satu tempat supaya mudah disetel saat bab-bab lain selesai
 * (nilai sekarang masih sementara, lihat docs/roadmap.md).
 */
import type { SuspectId } from './types';

/** Pelaku sebenarnya. Satu-satunya tuduhan yang benar. */
export const CULPRIT: SuspectId = 'bima';

export const BALANCE = {
  truthMax: 100,
  /** Batas atas kecurigaan per tersangka. */
  suspicionMax: 100,
  /** Kecurigaan terhadap Bima minimal segini agar tuduhan ke Bima punya dasar bukti. */
  bimaProofThreshold: 8,
  /** Tuduhan benar dan berdasar bukti menambah kebenaran. */
  rightAccuseBonus: 15,
  /** Tuduhan salah (mis. menuduh Raka) mengurangi kebenaran. */
  wrongAccusePenalty: 20,

  /** Kebenaran minimal untuk ending Kebenaran Terbuka dan Keadilan Pahit. */
  truthOpenMin: 60,
  /** Kebenaran minimal untuk Ending Rahasia. */
  truthSecretMin: 85,
  /** Jumlah bukti jenis "ingatan" minimal untuk Ending Rahasia. */
  ingatanSecretMin: 3,
} as const;

/** Teks kualitatif keyakinan Arka untuk ditampilkan di panel bukti (skor aslinya tidak ditampilkan). */
export function truthLabel(truth: number): string {
  if (truth < 15) return 'Belum ada pegangan.';
  if (truth < 40) return 'Ada yang janggal, tapi belum bisa dibuktikan.';
  if (truth < 70) return 'Ceritanya mulai terbentuk, dengan lubang di sana-sini.';
  if (truth < 90) return 'Gambaran kejadian itu hampir utuh.';
  return 'Arka tahu apa yang sebenarnya terjadi.';
}
