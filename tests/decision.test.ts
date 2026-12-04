import { describe, expect, it } from 'vitest';
import { DECISION_OPEN_FLAG, ENDING_ARRIVED_FLAG, decisionAvailable, decisionView } from '../src/core/decision';
import { newGameState } from '../src/core/state';
import { miniContent } from './helpers';

function stateFor() {
  const content = miniContent();
  return { content, state: newGameState(content.chapters[0]) };
}

describe('keputusan akhir (murni)', () => {
  it('baru tersedia setelah cerita membuka flag, dan hanya selama belum ada keputusan', () => {
    const { state } = stateFor();
    expect(decisionAvailable(state)).toBe(false);
    state.flags[DECISION_OPEN_FLAG] = true;
    expect(decisionAvailable(state)).toBe(true);
    state.decision = 'tutup_kasus';
    expect(decisionAvailable(state)).toBe(false);
  });

  it('kalimat berkas mengikuti tuduhan terakhir, dan noName hanya bila belum ada nama', () => {
    const { content, state } = stateFor();
    expect(decisionView(state, content)).toMatchObject({ filed: 'n', noName: true });
    state.accusation = 'raka';
    expect(decisionView(state, content)).toMatchObject({ filed: 'r', noName: false });
    state.accusation = 'bima';
    expect(decisionView(state, content).filed).toBe('b');
    state.accusation = 'pak_hadi';
    expect(decisionView(state, content).filed).toBe('p');
  });

  it('catatan opsi hanya muncul bila syaratnya terpenuhi, dan urutan opsi tetap', () => {
    const { content, state } = stateFor();
    const before = decisionView(state, content);
    expect(before.options.map((o) => o.id)).toEqual(['buka_kasus', 'tutup_kasus', 'lindungi_raka']);
    expect(before.options[2].notes).toEqual([]);
    state.flags.raka_hidup = true;
    expect(decisionView(state, content).options[2].notes).toEqual(['hidup']);
  });

  it('tampilan tidak mengubah state', () => {
    const { content, state } = stateFor();
    const snapshot = JSON.stringify(state);
    decisionView(state, content);
    decisionAvailable(state);
    expect(JSON.stringify(state)).toBe(snapshot);
  });

  it('nama flag penanda tidak bentrok dengan flag ending atau keputusan', () => {
    expect(DECISION_OPEN_FLAG).toBe('keputusan_dibuka');
    expect(ENDING_ARRIVED_FLAG).toBe('ending_tiba');
  });
});
