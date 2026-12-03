import { describe, expect, it } from 'vitest';
import { addEvidence, countByKind, hasEvidence, listEvidence } from '../src/core/evidence';
import { newGameState } from '../src/core/state';
import { EVIDENCE_KINDS } from '../src/core/types';
import { miniContent } from './helpers';

function setup() {
  const content = miniContent();
  return { content, state: newGameState(content.chapters[0]) };
}

describe('inventory bukti', () => {
  it('menambah bukti baru dan mengembalikan true', () => {
    const { content, state } = setup();
    expect(addEvidence(state, content.evidence.foto)).toBe(true);
    expect(hasEvidence(state, 'foto')).toBe(true);
    expect(state.evidence).toEqual(['foto']);
  });

  it('menolak duplikat tanpa efek apa pun', () => {
    const { content, state } = setup();
    addEvidence(state, content.evidence.surat);
    const truth = state.truth;
    const bima = state.suspicion.bima;
    expect(addEvidence(state, content.evidence.surat)).toBe(false);
    expect(state.evidence).toEqual(['surat']);
    expect(state.truth).toBe(truth);
    expect(state.suspicion.bima).toBe(bima);
  });

  it('menambah kebenaran dan kecurigaan sesuai bukti', () => {
    const { content, state } = setup();
    addEvidence(state, content.evidence.surat);
    expect(state.truth).toBe(10);
    expect(state.suspicion.bima).toBe(4);
    addEvidence(state, content.evidence.pisau);
    expect(state.suspicion.raka).toBe(6);
    expect(state.truth).toBe(10);
  });

  it('menjepit kebenaran di 100', () => {
    const { content, state } = setup();
    state.truth = 98;
    addEvidence(state, content.evidence.surat);
    expect(state.truth).toBe(100);
  });

  it('mengurutkan menurut waktu ditemukan dan bisa difilter per jenis', () => {
    const { content, state } = setup();
    addEvidence(state, content.evidence.surat);
    addEvidence(state, content.evidence.foto);
    addEvidence(state, content.evidence.ingatan_a);
    expect(listEvidence(state, content.evidence).map((e) => e.id)).toEqual(['surat', 'foto', 'ingatan_a']);
    expect(listEvidence(state, content.evidence, 'foto').map((e) => e.id)).toEqual(['foto']);
  });

  it('melewati id yang tidak ada di katalog', () => {
    const { content, state } = setup();
    state.evidence.push('hantu');
    expect(listEvidence(state, content.evidence)).toEqual([]);
  });

  it('menghitung per jenis untuk semua jenis bukti', () => {
    const { content, state } = setup();
    addEvidence(state, content.evidence.ingatan_a);
    addEvidence(state, content.evidence.ingatan_b);
    addEvidence(state, content.evidence.pisau);
    const counts = countByKind(state, content.evidence);
    expect(Object.keys(counts).sort()).toEqual([...EVIDENCE_KINDS].sort());
    expect(counts.ingatan).toBe(2);
    expect(counts.bekas_darah).toBe(1);
    expect(counts.foto).toBe(0);
  });

  it('mendukung keenam jenis bukti yang diminta', () => {
    expect([...EVIDENCE_KINDS].sort()).toEqual(['bekas_darah', 'catatan', 'foto', 'ingatan', 'rekaman', 'surat']);
  });
});
