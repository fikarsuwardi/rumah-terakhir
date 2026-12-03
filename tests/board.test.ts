import { describe, expect, it } from 'vitest';
import {
  boardView,
  checkPhase,
  clearPhase,
  isPhaseOpen,
  isPhaseSolved,
  liftCard,
  phaseSolvedFlag,
  placeCard,
  realCards,
  resolvePhase,
  solutionOf,
} from '../src/core/board';
import { CONTENT, RAW_CONTENT } from '../src/core/content';
import { parseClock } from '../src/core/state';
import { newGameState } from '../src/core/state';
import type { BoardDef, GameState } from '../src/core/types';
import { miniContent } from './helpers';

/** Papan kecil untuk menguji logika: dua bagian, satu kepingan menyesatkan, satu kepingan butuh bukti. */
const BOARD: BoardDef = {
  phases: [
    {
      id: 'a',
      title: 'Bagian A',
      intro: 'Susun.',
      slots: [
        { id: 's1', time: '19:30' },
        { id: 's2', time: '21:10' },
        { id: 's3', time: '22:45' },
      ],
      cards: [
        { id: 'c3', title: 'Tiga', text: 't', source: 'x', slot: 's3' },
        { id: 'umpan', title: 'Umpan', text: 't', source: 'berkas' },
        { id: 'c1', title: 'Satu', text: 't', source: 'x', slot: 's1' },
        { id: 'c2', title: 'Dua', text: 't', source: 'x', slot: 's2', requires: { evidence: ['foto'] }, lockedHint: 'Cari foto.' },
      ],
      wrong: ['Kursi bergeser.', 'Kursi bergeser lagi.'],
      lie: 'Kertas basah.',
      hints: ['Petunjuk satu.', 'Petunjuk dua.'],
      solvedDialogue: 'ulang',
    },
    {
      id: 'b',
      title: 'Bagian B',
      intro: 'Susun lagi.',
      slots: [
        { id: 't1', time: '01:30' },
        { id: 't2', time: '02:50' },
      ],
      cards: [
        { id: 'd2', title: 'Dua', text: 't', source: 'x', slot: 't2' },
        { id: 'd1', title: 'Satu', text: 't', source: 'x', slot: 't1' },
      ],
      wrong: ['Langkah berhenti.'],
      lie: 'Kertas basah.',
      hints: ['Petunjuk.'],
      solvedDialogue: 'ulang',
    },
  ],
};

function fresh(): GameState {
  const content = miniContent();
  return newGameState(content.chapters[0]);
}

function withFoto(): GameState {
  const state = fresh();
  state.evidence.push('foto');
  return state;
}

function fill(state: GameState, phaseId: string, ids: (string | null)[]): void {
  ids.forEach((id, i) => {
    if (id) expect(placeCard(state, BOARD, phaseId, id, i), `${id} di slot ${i}`).toBe(true);
  });
}

describe('papan: tampilan', () => {
  it('bagian berikutnya terkunci sampai bagian sebelumnya selesai', () => {
    const state = withFoto();
    expect(boardView(state, BOARD).phases.map((p) => p.status)).toEqual(['berjalan', 'terkunci']);
    expect(isPhaseOpen(state, BOARD, 'b')).toBe(false);
    expect(placeCard(state, BOARD, 'b', 'd1', 0)).toBe(false);
    fill(state, 'a', ['c1', 'c2', 'c3']);
    expect(resolvePhase(state, BOARD, 'a').kind).toBe('benar');
    expect(boardView(state, BOARD).phases.map((p) => p.status)).toEqual(['selesai', 'berjalan']);
  });

  it('baki memuat kepingan yang tersedia menurut urutan data, kepingan tanpa bukti jadi petunjuk terkunci', () => {
    const state = fresh();
    const a = boardView(state, BOARD).phases[0];
    expect(a.tray.map((c) => c.id)).toEqual(['c3', 'umpan', 'c1']);
    expect(a.locked).toEqual([{ id: 'c2', hint: 'Cari foto.' }]);
    expect(a.ready).toBe(false);
    state.evidence.push('foto');
    const b = boardView(state, BOARD).phases[0];
    expect(b.tray.map((c) => c.id)).toEqual(['c3', 'umpan', 'c1', 'c2']);
    expect(b.locked).toEqual([]);
    expect(b.ready).toBe(true);
  });

  it('jam tampil dengan penulisan Indonesia dan kepingan yang terpasang hilang dari baki', () => {
    const state = withFoto();
    fill(state, 'a', ['c1']);
    const a = boardView(state, BOARD).phases[0];
    expect(a.slots.map((s) => s.time)).toEqual(['19.30', '21.10', '22.45']);
    expect(a.slots[0].card?.id).toBe('c1');
    expect(a.slots[1].card).toBeNull();
    expect(a.tray.map((c) => c.id)).not.toContain('c1');
  });

  it('titik perhatian menyala hanya bila bagian aktif sudah siap dan belum selesai', () => {
    const state = fresh();
    expect(boardView(state, BOARD).attention).toBe(false);
    state.evidence.push('foto');
    expect(boardView(state, BOARD).attention).toBe(true);
    fill(state, 'a', ['c1', 'c2', 'c3']);
    resolvePhase(state, BOARD, 'a');
    expect(boardView(state, BOARD).attention).toBe(true);
    fill(state, 'b', ['d1', 'd2']);
    resolvePhase(state, BOARD, 'b');
    expect(boardView(state, BOARD).attention).toBe(false);
  });
});

describe('papan: menaruh dan mengangkat kepingan', () => {
  it('menaruh, memindahkan ke slot lain, dan menukar dengan kepingan yang sudah ada', () => {
    const state = withFoto();
    expect(placeCard(state, BOARD, 'a', 'c1', 0)).toBe(true);
    expect(placeCard(state, BOARD, 'a', 'c2', 1)).toBe(true);
    // Pindah ke slot kosong: slot lama kosong.
    expect(placeCard(state, BOARD, 'a', 'c1', 2)).toBe(true);
    expect(state.board.a.slots).toEqual([null, 'c2', 'c1']);
    // Pindah ke slot terisi: bertukar.
    expect(placeCard(state, BOARD, 'a', 'c1', 1)).toBe(true);
    expect(state.board.a.slots).toEqual([null, 'c1', 'c2']);
  });

  it('kepingan dari baki yang menimpa slot terisi mengembalikan kepingan lama ke baki', () => {
    const state = withFoto();
    fill(state, 'a', ['c1']);
    expect(placeCard(state, BOARD, 'a', 'c3', 0)).toBe(true);
    expect(state.board.a.slots[0]).toBe('c3');
    expect(boardView(state, BOARD).phases[0].tray.map((c) => c.id)).toContain('c1');
  });

  it('menolak perintah yang tidak sah dan tidak mengubah state', () => {
    const state = fresh();
    const before = JSON.stringify(state);
    expect(placeCard(state, BOARD, 'a', 'c2', 0)).toBe(false);
    expect(placeCard(state, BOARD, 'a', 'hantu', 0)).toBe(false);
    expect(placeCard(state, BOARD, 'a', 'c1', 3)).toBe(false);
    expect(placeCard(state, BOARD, 'a', 'c1', -1)).toBe(false);
    expect(placeCard(state, BOARD, 'a', 'c1', 0.5)).toBe(false);
    expect(placeCard(state, BOARD, 'z', 'c1', 0)).toBe(false);
    expect(JSON.stringify(state)).toBe(before);
  });

  it('mengangkat kepingan dan mengosongkan bagian', () => {
    const state = withFoto();
    fill(state, 'a', ['c1', 'c2']);
    expect(liftCard(state, BOARD, 'a', 0)).toBe(true);
    expect(state.board.a.slots).toEqual([null, 'c2', null]);
    expect(liftCard(state, BOARD, 'a', 0)).toBe(false);
    expect(clearPhase(state, BOARD, 'a')).toBe(true);
    expect(state.board.a.slots).toEqual([null, null, null]);
  });

  it('bagian yang sudah selesai tidak bisa diubah lagi', () => {
    const state = withFoto();
    fill(state, 'a', ['c1', 'c2', 'c3']);
    resolvePhase(state, BOARD, 'a');
    expect(isPhaseSolved(state, BOARD.phases[0])).toBe(true);
    expect(placeCard(state, BOARD, 'a', 'c1', 1)).toBe(false);
    expect(liftCard(state, BOARD, 'a', 0)).toBe(false);
    expect(clearPhase(state, BOARD, 'a')).toBe(false);
    expect(resolvePhase(state, BOARD, 'a').kind).toBe('tidak_bisa');
  });
});

describe('papan: memeriksa susunan', () => {
  it('menghitung slot benar, terisi, dan kepingan menyesatkan', () => {
    const state = withFoto();
    fill(state, 'a', ['c1', 'c3', 'umpan']);
    expect(checkPhase(state, BOARD.phases[0])).toEqual({ correct: 1, filled: 3, total: 3, decoyPlaced: true, solved: false });
    clearPhase(state, BOARD, 'a');
    fill(state, 'a', ['c1', 'c2']);
    expect(checkPhase(state, BOARD.phases[0])).toEqual({ correct: 2, filled: 2, total: 3, decoyPlaced: false, solved: false });
  });

  it('susunan yang belum penuh tidak dihitung sebagai percobaan', () => {
    const state = withFoto();
    fill(state, 'a', ['c1']);
    const outcome = resolvePhase(state, BOARD, 'a');
    expect(outcome.kind).toBe('belum_penuh');
    expect(outcome.tries).toBe(0);
    expect(state.board.a.tries).toBe(0);
  });

  it('umpan balik bertingkat: reaksi rumah, lalu jumlah yang kokoh, lalu petunjuk satu per satu', () => {
    const state = withFoto();
    fill(state, 'a', ['c1', 'c3', 'c2']);
    const first = resolvePhase(state, BOARD, 'a');
    expect(first.kind).toBe('salah');
    expect(first.messages).toEqual(['Kursi bergeser.']);
    const second = resolvePhase(state, BOARD, 'a');
    expect(second.messages).toEqual(['Kursi bergeser lagi.', 'Satu kepingan terasa kokoh.']);
    const third = resolvePhase(state, BOARD, 'a');
    expect(third.messages).toEqual(['Kursi bergeser.', 'Satu kepingan terasa kokoh.', 'Petunjuk satu.']);
    const fourth = resolvePhase(state, BOARD, 'a');
    expect(fourth.messages.at(-1)).toBe('Petunjuk dua.');
    // Petunjuk habis: yang terakhir diulang, tidak pernah kosong atau melewati batas.
    const fifth = resolvePhase(state, BOARD, 'a');
    expect(fifth.messages.at(-1)).toBe('Petunjuk dua.');
    expect(state.board.a.tries).toBe(5);
  });

  it('jumlah yang kokoh memakai kata yang tepat untuk nol, satu, dan banyak', () => {
    const second = (ids: (string | null)[]): string[] => {
      const state = withFoto();
      fill(state, 'a', ids);
      resolvePhase(state, BOARD, 'a');
      return resolvePhase(state, BOARD, 'a').messages;
    };
    expect(second(['c2', 'c3', 'c1'])).toContain('Tidak satu pun kepingan terasa kokoh.');
    expect(second(['c1', 'c3', 'c2'])).toContain('Satu kepingan terasa kokoh.');
    expect(second(['c1', 'c2', 'umpan'])).toContain('2 kepingan terasa kokoh.');
  });

  it('kepingan menyesatkan memberi reaksi bohong, bukan reaksi salah biasa', () => {
    const state = withFoto();
    fill(state, 'a', ['c1', 'c2', 'umpan']);
    const outcome = resolvePhase(state, BOARD, 'a');
    expect(outcome.kind).toBe('bohong');
    expect(outcome.messages[0]).toBe('Kertas basah.');
  });

  it('susunan benar menyalakan flag selesai dan membuka bagian berikutnya tanpa menghitung percobaan lagi', () => {
    const state = withFoto();
    fill(state, 'a', ['c1', 'c3', 'c2']);
    resolvePhase(state, BOARD, 'a');
    clearPhase(state, BOARD, 'a');
    fill(state, 'a', ['c1', 'c2', 'c3']);
    const outcome = resolvePhase(state, BOARD, 'a');
    expect(outcome.kind).toBe('benar');
    expect(state.flags[phaseSolvedFlag('a')]).toBe(true);
    expect(state.flags['papan_a_selesai']).toBe(true);
    expect(isPhaseOpen(state, BOARD, 'b')).toBe(true);
  });

  it('percobaan salah tidak mengubah skor kebenaran atau kecurigaan', () => {
    const state = withFoto();
    state.truth = 40;
    state.suspicion.raka = 5;
    fill(state, 'a', ['c1', 'c3', 'umpan']);
    for (let i = 0; i < 6; i++) resolvePhase(state, BOARD, 'a');
    expect(state.truth).toBe(40);
    expect(state.suspicion.raka).toBe(5);
  });
});

describe('papan: isi game yang sebenarnya', () => {
  const phases = CONTENT.board.phases;

  it('tiga bagian berurutan: awal malam, dini hari, menjelang pagi', () => {
    expect(phases.map((p) => p.id)).toEqual(['fase1', 'fase2', 'fase3']);
    expect(phases.map((p) => p.slots.length)).toEqual([3, 3, 3]);
  });

  it('jam di papan menaik dan mengikuti kronologi, termasuk 21.10 dan 04.10 dari Bab 2', () => {
    const times = phases.flatMap((p) => p.slots.map((s) => s.time));
    expect(times).toEqual(['19:30', '21:10', '22:45', '01:30', '02:50', '03:05', '03:13', '03:30', '04:10']);
    // 19.30 sampai 22.45 di malam hari, sisanya sesudah tengah malam.
    const minutes = times.map((t) => (parseClock(t) < 12 * 60 ? parseClock(t) + 1440 : parseClock(t)));
    for (let i = 1; i < minutes.length; i++) expect(minutes[i], times[i]).toBeGreaterThan(minutes[i - 1]);
  });

  it('tiap jam punya tepat satu kepingan benar, dan kepingan menyesatkan tidak punya jam', () => {
    for (const phase of phases) {
      const real = realCards(phase);
      expect(real, phase.id).toHaveLength(phase.slots.length);
      expect(new Set(real.map((c) => c.slot)).size, phase.id).toBe(phase.slots.length);
      expect(solutionOf(phase).every((id) => id !== null), phase.id).toBe(true);
    }
    expect(phases[0].cards.filter((c) => c.slot === undefined)).toHaveLength(0);
    expect(phases[1].cards.filter((c) => c.slot === undefined).map((c) => c.id)).toEqual(['p2_berkas']);
    expect(phases[2].cards.filter((c) => c.slot === undefined).map((c) => c.id)).toEqual(['p3_berkas']);
  });

  it('urutan kepingan di baki tidak sama dengan urutan jawaban, supaya jawabannya tidak tinggal disalin', () => {
    for (const phase of phases) {
      const trayOrder = realCards(phase).map((c) => c.id);
      const answerOrder = solutionOf(phase);
      expect(trayOrder, phase.id).not.toEqual(answerOrder);
      // Kepingan pertama di baki bukan jawaban untuk jam pertama.
      expect(phase.cards[0].slot, phase.id).not.toBe(phase.slots[0].id);
    }
  });

  it('kepingan asli bergantung pada bukti yang bisa didapat dan selalu punya petunjuk bila terkunci', () => {
    const evidenceIds = new Set(RAW_CONTENT.evidence.map((e) => e.id));
    for (const phase of phases) {
      for (const card of phase.cards) {
        for (const id of card.requires?.evidence ?? []) expect(evidenceIds.has(id), `${card.id}: ${id}`).toBe(true);
        if (card.requires) expect(card.lockedHint, card.id).toBeTruthy();
        if (card.slot === undefined) expect(card.requires, `umpan ${card.id} tidak boleh terkunci`).toBeUndefined();
      }
    }
  });

  it('setiap bagian punya reaksi salah, reaksi bohong, dan petunjuk Arka, dan dialog selesainya ada', () => {
    for (const phase of phases) {
      expect(phase.wrong.length, phase.id).toBeGreaterThan(0);
      expect(phase.lie.length, phase.id).toBeGreaterThan(0);
      expect(phase.hints.length, phase.id).toBeGreaterThanOrEqual(2);
      expect(CONTENT.dialogues[phase.solvedDialogue], phase.id).toBeTruthy();
    }
  });

  it('bagian dengan kepingan menyesatkan memberi petunjuk yang menunjuk ke berkas', () => {
    for (const phase of [phases[1], phases[2]]) expect(phase.hints.join(' ').toLowerCase(), phase.id).toContain('berkas');
  });
});
