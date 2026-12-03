import { describe, expect, it } from 'vitest';
import { BALANCE } from '../src/core/balance';
import { evaluateEnding } from '../src/core/ending';
import { addEvidence } from '../src/core/evidence';
import { newGameState } from '../src/core/state';
import type { GameState } from '../src/core/types';
import { MINI_EVIDENCE, miniContent } from './helpers';

const catalog = Object.fromEntries(MINI_EVIDENCE.map((e) => [e.id, e]));

/** State yang sudah memenuhi semua syarat Kebenaran Terbuka. */
function strong(): GameState {
  const content = miniContent();
  const s = newGameState(content.chapters[0]);
  s.truth = 70;
  s.suspicion.bima = BALANCE.bimaProofThreshold;
  s.accusation = 'bima';
  s.decision = 'buka_kasus';
  return s;
}

function withIngatan(s: GameState, count: number): void {
  for (const id of ['ingatan_a', 'ingatan_b', 'ingatan_c'].slice(0, count)) addEvidence(s, catalog[id]);
}

describe('penilai ending', () => {
  it('Kebenaran Terbuka: Bima terbukti dan kasus dibuka', () => {
    expect(evaluateEnding(strong(), catalog).id).toBe('kebenaran_terbuka');
  });

  it('Keadilan Pahit: sama, tetapi rekaman Raka mengungkap keterlibatannya', () => {
    const s = strong();
    s.flags.raka_terlibat = true;
    expect(evaluateEnding(s, catalog).id).toBe('keadilan_pahit');
  });

  it('Ending Rahasia: melindungi Raka yang hidup dengan kebenaran hampir utuh', () => {
    const s = strong();
    s.decision = 'lindungi_raka';
    s.truth = BALANCE.truthSecretMin;
    s.flags.raka_hidup = true;
    withIngatan(s, BALANCE.ingatanSecretMin);
    s.truth = BALANCE.truthSecretMin;
    expect(evaluateEnding(s, catalog).id).toBe('rahasia');
  });

  it('Ending Rahasia lebih diutamakan daripada ending lain', () => {
    const s = strong();
    s.decision = 'lindungi_raka';
    s.flags.raka_hidup = true;
    s.flags.raka_terlibat = true;
    withIngatan(s, 3);
    s.truth = 100;
    expect(evaluateEnding(s, catalog).id).toBe('rahasia');
  });

  it('Rumah Menang: salah menuduh Raka', () => {
    const s = strong();
    s.accusation = 'raka';
    const r = evaluateEnding(s, catalog);
    expect(r.id).toBe('rumah_menang');
    expect(r.reasons.join(' ')).toContain('salah');
  });

  it('Rumah Menang: kasus ditutup meski semua bukti ada', () => {
    const s = strong();
    s.decision = 'tutup_kasus';
    const r = evaluateEnding(s, catalog);
    expect(r.id).toBe('rumah_menang');
    expect(r.reasons.join(' ')).toContain('diam');
  });

  it('Rumah Menang: tuduhan ke Bima tanpa bukti yang cukup', () => {
    const s = strong();
    s.suspicion.bima = BALANCE.bimaProofThreshold - 1;
    expect(evaluateEnding(s, catalog).id).toBe('rumah_menang');
  });

  it('Rumah Menang: kebenaran terkumpul belum cukup', () => {
    const s = strong();
    s.truth = BALANCE.truthOpenMin - 1;
    expect(evaluateEnding(s, catalog).id).toBe('rumah_menang');
  });

  it('Rumah Menang: belum ada keputusan atau tuduhan sama sekali', () => {
    const s = newGameState(miniContent().chapters[0]);
    const r = evaluateEnding(s, catalog);
    expect(r.id).toBe('rumah_menang');
    expect(r.reasons.length).toBeGreaterThan(0);
  });

  it('melindungi Raka tanpa syarat lengkap jatuh ke Rumah Menang, bukan ending lain', () => {
    const s = strong();
    s.decision = 'lindungi_raka';
    s.flags.raka_hidup = true;
    withIngatan(s, 2);
    const r = evaluateEnding(s, catalog);
    expect(r.id).toBe('rumah_menang');
    expect(r.reasons.join(' ')).toContain('melindungi Raka');
  });

  it('keadilan_pahit membutuhkan keputusan membuka kasus', () => {
    const s = strong();
    s.flags.raka_terlibat = true;
    s.decision = 'tutup_kasus';
    expect(evaluateEnding(s, catalog).id).toBe('rumah_menang');
  });

  it('tidak mengubah state yang dinilai', () => {
    const s = strong();
    const copy = JSON.stringify(s);
    evaluateEnding(s, catalog);
    expect(JSON.stringify(s)).toBe(copy);
  });

  it('selalu menghasilkan salah satu dari empat ending', () => {
    const allowed = ['kebenaran_terbuka', 'keadilan_pahit', 'rumah_menang', 'rahasia'];
    for (const decision of [null, 'buka_kasus', 'tutup_kasus', 'lindungi_raka'] as const) {
      for (const accusation of [null, 'raka', 'bima', 'pak_hadi'] as const) {
        for (const truth of [0, 50, 70, 100]) {
          const s = strong();
          s.decision = decision;
          s.accusation = accusation;
          s.truth = truth;
          expect(allowed).toContain(evaluateEnding(s, catalog).id);
        }
      }
    }
  });
});
