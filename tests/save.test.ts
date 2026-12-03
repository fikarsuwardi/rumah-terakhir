import { describe, expect, it } from 'vitest';
import {
  DEFAULT_SETTINGS,
  MIGRATIONS,
  SAVE_KEY,
  SAVE_VERSION,
  SETTINGS_KEY,
  clearSave,
  hasSave,
  loadGame,
  loadSettings,
  parseSave,
  sanitizeState,
  saveGame,
  saveSettings,
  serialize,
  type KeyValueStore,
} from '../src/core/save';
import { addEvidence } from '../src/core/evidence';
import { newGameState } from '../src/core/state';
import { fakeStore, miniContent } from './helpers';

function played() {
  const content = miniContent();
  const state = newGameState(content.chapters[0]);
  addEvidence(state, content.evidence.surat);
  addEvidence(state, content.evidence.foto);
  state.roomId = 'b';
  state.visited = ['a', 'b'];
  state.flags.meja_dilihat = true;
  state.minute = 175;
  state.accusation = 'raka';
  state.accusations = ['raka'];
  state.decision = 'tutup_kasus';
  return { content, state };
}

describe('simpan dan muat', () => {
  it('menyimpan lalu memuat memberi state yang sama persis', () => {
    const { content, state } = played();
    const store = fakeStore();
    expect(saveGame(store, state, 1234)).toBe(true);
    const loaded = loadGame(store, content);
    expect(loaded).not.toBeNull();
    expect(loaded && loaded.ok && loaded.state).toEqual(state);
    expect(loaded && loaded.ok && loaded.savedAt).toBe(1234);
  });

  it('menulis nomor versi skema di simpanan', () => {
    const { state } = played();
    const envelope = JSON.parse(serialize(state, 1)) as { version: number };
    expect(envelope.version).toBe(SAVE_VERSION);
  });

  it('memuat dari penyimpanan kosong mengembalikan null', () => {
    expect(loadGame(fakeStore(), miniContent())).toBeNull();
    expect(hasSave(fakeStore(), miniContent())).toBe(false);
  });

  it('hasSave benar untuk simpanan sah dan salah untuk yang rusak', () => {
    const { content, state } = played();
    const store = fakeStore();
    saveGame(store, state);
    expect(hasSave(store, content)).toBe(true);
    store.setItem(SAVE_KEY, '{rusak');
    expect(hasSave(store, content)).toBe(false);
  });

  it('clearSave menghapus simpanan', () => {
    const { content, state } = played();
    const store = fakeStore();
    saveGame(store, state);
    clearSave(store);
    expect(hasSave(store, content)).toBe(false);
  });

  it('saveGame mengembalikan false bila penyimpanan menolak (penuh atau diblokir)', () => {
    const { state } = played();
    const blocked: KeyValueStore = {
      getItem: () => null,
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
      removeItem: () => undefined,
    };
    expect(saveGame(blocked, state)).toBe(false);
  });

  it('loadGame tidak melempar bila getItem gagal', () => {
    const blocked: KeyValueStore = {
      getItem: () => {
        throw new Error('SecurityError');
      },
      setItem: () => undefined,
      removeItem: () => undefined,
    };
    expect(loadGame(blocked, miniContent())).toBeNull();
  });
});

describe('simpanan yang bermasalah', () => {
  const content = miniContent();

  it('menolak JSON rusak', () => {
    const r = parseSave('bukan json', content);
    expect(r.ok).toBe(false);
  });

  it('menolak bentuk yang tidak dikenal', () => {
    expect(parseSave('[]', content).ok).toBe(false);
    expect(parseSave('{"state":{}}', content).ok).toBe(false);
    expect(parseSave('{"version":0,"state":{}}', content).ok).toBe(false);
    expect(parseSave('{"version":1.5,"state":{}}', content).ok).toBe(false);
  });

  it('menolak simpanan dari versi yang lebih baru dengan pesan jelas', () => {
    const r = parseSave(JSON.stringify({ version: SAVE_VERSION + 1, savedAt: 1, state: {} }), content);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toContain('lebih baru');
  });

  it('menolak isi simpanan yang tidak masuk akal', () => {
    const r = parseSave(JSON.stringify({ version: SAVE_VERSION, savedAt: 1, state: { chapter: 99 } }), content);
    expect(r.ok).toBe(false);
  });

  it('migrasi berjalan berurutan dari versi lama ke versi sekarang', () => {
    const { state } = played();
    const old = { version: 1, savedAt: 7, state: { ...state, evidence: undefined, bukti: state.evidence } };
    const migrations = {
      1: (e: { version: number; savedAt: number; state: unknown }) => {
        const s = e.state as Record<string, unknown>;
        return { ...e, state: { ...s, evidence: s.bukti } };
      },
    };
    const r = parseSave(JSON.stringify(old), content, migrations, 2);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.state.evidence).toEqual(state.evidence);
  });

  it('gagal dengan sopan bila langkah migrasi hilang', () => {
    const r = parseSave(JSON.stringify({ version: 1, savedAt: 1, state: {} }), content, {}, 3);
    expect(r.ok).toBe(false);
  });

  it('tabel migrasi bawaan kosong selama baru ada versi 1', () => {
    expect(SAVE_VERSION).toBe(1);
    expect(Object.keys(MIGRATIONS)).toEqual([]);
  });
});

describe('merapikan state yang dimuat', () => {
  const content = miniContent();

  it('membuang bukti tak dikenal dan duplikat', () => {
    const s = sanitizeState({ chapter: 1, evidence: ['foto', 'foto', 'hantu', 7, 'surat'] }, content);
    expect(s?.evidence).toEqual(['foto', 'surat']);
  });

  it('mengganti ruangan yang hilang dengan ruangan awal bab', () => {
    const s = sanitizeState({ chapter: 1, roomId: 'ruang_gaib' }, content);
    expect(s?.roomId).toBe('a');
  });

  it('menjepit angka dan membuang nilai liar', () => {
    const s = sanitizeState(
      { chapter: 1, truth: 9999, minute: -5, suspicion: { raka: 500, bima: 'x' }, accusation: 'siapa', decision: 'bakar', flags: { a: true, b: 'ya' } },
      content,
    );
    expect(s?.truth).toBe(100);
    expect(s?.minute).toBe(0);
    expect(s?.suspicion).toEqual({ raka: 100, bima: 0, pak_hadi: 0 });
    expect(s?.accusation).toBeNull();
    expect(s?.decision).toBeNull();
    expect(s?.flags).toEqual({ a: true });
  });

  it('menolak bab yang belum tersedia atau tidak ada', () => {
    expect(sanitizeState({ chapter: 2 }, content)).toBeNull();
    expect(sanitizeState({ chapter: 'satu' }, content)).toBeNull();
    expect(sanitizeState(null, content)).toBeNull();
  });
});

describe('pengaturan', () => {
  it('memberi bawaan bila belum ada atau rusak', () => {
    const store = fakeStore();
    expect(loadSettings(store)).toEqual(DEFAULT_SETTINGS);
    store.setItem(SETTINGS_KEY, 'rusak');
    expect(loadSettings(store)).toEqual(DEFAULT_SETTINGS);
  });

  it('menyimpan dan memuat volume serta bisu', () => {
    const store = fakeStore();
    saveSettings(store, { volume: 0.3, muted: true });
    expect(loadSettings(store)).toEqual({ volume: 0.3, muted: true });
  });

  it('menjepit volume ke 0 sampai 1', () => {
    const store = fakeStore();
    store.setItem(SETTINGS_KEY, JSON.stringify({ volume: 5, muted: false }));
    expect(loadSettings(store).volume).toBe(1);
    store.setItem(SETTINGS_KEY, JSON.stringify({ volume: -2 }));
    expect(loadSettings(store).volume).toBe(0);
  });
});
