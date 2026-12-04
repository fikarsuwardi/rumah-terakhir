/**
 * Angka penyeimbang untuk skor kebenaran, tuduhan, dan penilai ending.
 * Semua ambang ada di satu tempat supaya mudah disetel saat bab-bab lain selesai
 * (nilai sekarang masih sementara, lihat docs/roadmap.md).
 *
 * Catatan setelah Bab 4 (0.5.0): bukti Bab 4 menambah kebenaran 14 (total 84), kecurigaan Bima
 * 10 (total 14), Pak Hadi 1 (total 3), Raka tetap 11. Tuduhan yang benar dan berdasar menambah 5
 * (turun dari 15 supaya Bab 4 tidak sendirian menghabiskan anggaran sampai 100), jadi pemain yang
 * menuduh Bima dengan benar berada di 89 setelah Bab 4. Sisa Bab 5 dan 6 sekitar 8 poin
 * masing-masing. Ambang di bawah sengaja belum diubah: Terbuka dan Pahit 60 sudah terlewati
 * sejak Bab 3, Rahasia 85. Setel ulang di Tahap 4 setelah Bab 6 ada (lihat roadmap).
 *
 * Catatan setelah Bab 5 (0.6.0): bukti Bab 5 menambah kebenaran 7 (total 91), kecurigaan Bima 2
 * (total 16), Raka dan Pak Hadi tidak berubah. Bab 5 tidak menghukum dan tidak menghadiahi apa pun
 * dari tuduhan: rumah hanya memihak lewat suara dan dialog, jadi jalur tuduhan tetap menghasilkan
 * 91 (tanpa tuduhan), 96 (Bima disebut benar), 71 (Raka disebut salah), atau 76 (Raka lalu Bima).
 * Sisa anggaran Bab 6 sekitar 5 poin supaya jalur sempurna berakhir tepat di 100. Ambang masih
 * belum diubah (usulan angka dan alasannya di docs/roadmap.md, Tahap 4).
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
  /**
   * Bukti yang dipilih pemain untuk mendukung tuduhan ke pelaku: jumlah "leads" ke pelaku dari bukti
   * yang dipilih minimal segini (mis. satu bukti bernilai 3 dan satu bernilai 1).
   */
  accuseSupportMin: 4,
  /** Paling banyak bukti yang boleh dipilih untuk satu tuduhan. */
  accuseMaxEvidence: 4,
  /** Tuduhan benar dan berdasar bukti menambah kebenaran (sekali seumur permainan). */
  rightAccuseBonus: 5,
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

/**
 * Teks kualitatif kecurigaan Arka pada satu tersangka (angkanya tidak pernah ditampilkan).
 * Ambang 8 sejajar dengan bimaProofThreshold: dari "Mencurigakan" ke atas, tuduhan punya dasar.
 */
export function suspicionLabel(suspicion: number): string {
  if (suspicion <= 0) return 'Tidak ada alasan menaruh curiga';
  if (suspicion < 4) return 'Sedikit janggal';
  if (suspicion < 8) return 'Ada yang tidak cocok';
  if (suspicion < 12) return 'Mencurigakan';
  if (suspicion < 15) return 'Kuat dugaannya';
  return 'Hampir pasti';
}
