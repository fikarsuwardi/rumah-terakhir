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
 * Sisa anggaran Bab 6 sekitar 5 poin supaya jalur sempurna berakhir tepat di 100.
 *
 * Penyetelan akhir (1.0.0, setelah Bab 6): bukti Bab 6 menambah kebenaran 2 sampai 5 (kaset sisi A 2,
 * ingatan ketukan 1, tanda penghuni 1, kaset sisi B 1). Skor akhir menurut jalur (sebelum keputusan):
 *   sempurna (Bima disebut benar, tidak ada tuduhan salah): 91 + 5 + 4 sampai 5 = 100 (dijepit)
 *   Raka salah sekali lalu Bima benar: 76 + 4 sampai 5 = 80 sampai 81
 *   dua tuduhan salah lalu Bima benar: 56 + 4 sampai 5 = 60 sampai 61
 *   tanpa tuduhan sama sekali: 91 + 4 sampai 5 = 95 sampai 96 (tetapi tuduhan wajib untuk membuka kasus)
 * Karena itu: Terbuka dan Pahit 75 (satu tuduhan salah masih boleh, dua tidak), Rahasia 85 (hanya
 * jalur tanpa tuduhan salah, 80 sampai 81 tidak cukup). Jalur Rahasia juga butuh penanda opsional
 * (SECRET_MARKER), menggantikan hitungan ingatan yang sudah tidak membedakan siapa pun.
 */
import { L } from '../i18n/lang';
import type { SuspectId } from './types';

/** Pelaku sebenarnya. Satu-satunya tuduhan yang benar. */
export const CULPRIT: SuspectId = 'bima';

/**
 * Bukti opsional di Ruang di Bawah Papan (gelas seng yang masih basah). Hanya pemain yang
 * memeriksanya yang tahu bahwa seseorang masih memakai ruang itu: syarat tambahan Ending Rahasia.
 */
export const SECRET_MARKER = 'tanda_penghuni';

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

  /** Kebenaran minimal untuk ending Kebenaran Terbuka dan Keadilan Pahit (satu tuduhan salah masih lolos, dua tidak). */
  truthOpenMin: 75,
  /** Kebenaran minimal untuk Ending Rahasia (hanya jalur tanpa tuduhan salah). */
  truthSecretMin: 85,
} as const;

/** Teks kualitatif keyakinan Arka untuk ditampilkan di panel bukti (skor aslinya tidak ditampilkan). */
export function truthLabel(truth: number): string {
  if (truth < 15) return L('Belum ada pegangan.', 'Nothing to hold on to yet.');
  if (truth < 40) return L('Ada yang janggal, tapi belum bisa dibuktikan.', 'Something is off, but nothing can be proven yet.');
  if (truth < 70) return L('Ceritanya mulai terbentuk, dengan lubang di sana-sini.', 'The story is taking shape, with holes here and there.');
  if (truth < 90) return L('Gambaran kejadian itu hampir utuh.', 'The picture of that night is almost whole.');
  return L('Arka tahu apa yang sebenarnya terjadi.', 'Arka knows what really happened.');
}

/**
 * Teks kualitatif kecurigaan Arka pada satu tersangka (angkanya tidak pernah ditampilkan).
 * Ambang 8 sejajar dengan bimaProofThreshold: dari "Mencurigakan" ke atas, tuduhan punya dasar.
 */
export function suspicionLabel(suspicion: number): string {
  if (suspicion <= 0) return L('Tidak ada alasan menaruh curiga', 'No reason for suspicion');
  if (suspicion < 4) return L('Sedikit janggal', 'Slightly odd');
  if (suspicion < 8) return L('Ada yang tidak cocok', 'Something does not fit');
  if (suspicion < 12) return L('Mencurigakan', 'Suspicious');
  if (suspicion < 15) return L('Kuat dugaannya', 'Strongly suspected');
  return L('Hampir pasti', 'Almost certain');
}
