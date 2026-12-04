/**
 * Penilai ending. Murni: hanya membaca state dan katalog bukti, tidak mengubah apa pun.
 *
 * Urutan penilaian (yang pertama terpenuhi menang):
 * 1. rahasia            : Arka melindungi Raka yang ternyata masih hidup, dengan kebenaran hampir utuh
 *                         dan penanda opsional (SECRET_MARKER) sudah ditemukan.
 * 2. keadilan_pahit     : kasus dibuka penuh, dan rekaman Raka mengungkap keterlibatannya.
 * 3. kebenaran_terbuka  : kasus dibuka penuh, Bima terbukti sebagai pelaku.
 * 4. rumah_menang       : selain itu (salah tuduh, bukti kurang, atau kasus ditutup).
 */
import { BALANCE, CULPRIT, SECRET_MARKER } from './balance';
import type { EndingId, EvidenceDef, GameState } from './types';

export interface EndingResult {
  id: EndingId;
  /** Alasan singkat (Bahasa Indonesia), berguna untuk debug dan layar ringkasan. */
  reasons: string[];
}

/** `_catalog` dipertahankan supaya pemanggil lama tetap cocok; penanda opsional dibaca langsung dari daftar bukti. */
export function evaluateEnding(state: GameState, _catalog: Readonly<Record<string, EvidenceDef>>): EndingResult {
  const accusedCulprit = state.accusation === CULPRIT;
  const proof = state.suspicion[CULPRIT] >= BALANCE.bimaProofThreshold;
  const marker = state.evidence.includes(SECRET_MARKER);
  const decision = state.decision;

  const failures: string[] = [];
  if (decision === null) failures.push('Arka belum mengambil keputusan akhir.');
  if (decision === 'tutup_kasus') failures.push('Arka menutup kasus dan memilih diam, seperti keluarga Santosa.');
  if (!accusedCulprit) {
    failures.push(
      state.accusation === null ? 'Arka tidak menuduh siapa pun.' : 'Arka menuduh orang yang salah.',
    );
  }
  if (accusedCulprit && !proof) failures.push('Tuduhan kepada pelaku tidak didukung bukti yang cukup.');
  if (state.truth < BALANCE.truthOpenMin) failures.push('Kebenaran yang terkumpul belum cukup.');

  const openable = decision === 'buka_kasus' && accusedCulprit && proof && state.truth >= BALANCE.truthOpenMin;

  if (
    decision === 'lindungi_raka' &&
    accusedCulprit &&
    proof &&
    state.flags['raka_hidup'] === true &&
    state.truth >= BALANCE.truthSecretMin &&
    marker
  ) {
    return {
      id: 'rahasia',
      reasons: [
        'Arka mengetahui Raka masih hidup dan memilih melindunginya.',
        'Arka sudah melihat bahwa seseorang masih menjaga rumah ini.',
      ],
    };
  }
  if (openable && state.flags['raka_terlibat'] === true) {
    return {
      id: 'keadilan_pahit',
      reasons: ['Bima terbukti bersalah, tetapi rekaman Raka mengungkap bahwa ia ikut terlibat.'],
    };
  }
  if (openable) {
    return { id: 'kebenaran_terbuka', reasons: ['Bima terbukti sebagai pelaku dan kasus dibuka kembali.'] };
  }
  if (decision === 'lindungi_raka') failures.push('Syarat untuk melindungi Raka belum terpenuhi.');
  return { id: 'rumah_menang', reasons: failures };
}
