import { describe, expect, it } from 'vitest';
import {
  DEFAULT_SETTINGS,
  ENDINGS_KEY,
  MIGRATIONS,
  SAVE_KEY,
  SAVE_VERSION,
  SETTINGS_KEY,
  clearSave,
  hasSave,
  loadEndings,
  loadGame,
  loadSettings,
  parseSave,
  recordEnding,
  sanitizeState,
  saveGame,
  saveSettings,
  serialize,
  type KeyValueStore,
} from '../src/core/save';
import { CONTENT } from '../src/core/content';
import { addEvidence } from '../src/core/evidence';
import { formatClock, newGameState } from '../src/core/state';
import { fakeStore, miniContent } from './helpers';
import { SAVE_V2_BAB2_CARD, SAVE_V2_BAB3_CARD } from './playthrough';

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

  it('tabel migrasi bawaan punya satu langkah per versi lama', () => {
    expect(SAVE_VERSION).toBe(3);
    expect(Object.keys(MIGRATIONS)).toEqual(['1', '2']);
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

  it('menerima bab yang belum bisa dimainkan (simpanan di awal Bab 2) dengan nilai cadangan dari bab pertama', () => {
    const s = sanitizeState({ chapter: 2, roomId: 'b', minute: 193, evidence: ['foto'] }, content);
    expect(s?.chapter).toBe(2);
    expect(s?.roomId).toBe('b');
    expect(s?.minute).toBe(193);
    expect(s?.evidence).toEqual(['foto']);
    const bare = sanitizeState({ chapter: 2, roomId: 'hilang' }, content);
    expect(bare?.roomId).toBe('a');
    expect(bare?.minute).toBe(161);
  });

  it('menolak bab yang tidak ada atau bentuk yang salah', () => {
    expect(sanitizeState({ chapter: 99 }, content)).toBeNull();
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

/** Simpanan nyata dari game 0.1.0 yang sudah sampai akhir irisan (kartu "Satu menit lagi"). */
const SAVE_V1_FINISHED_SLICE =
  '{"version":1,"savedAt":1796318880274,"state":{"chapter":1,"roomId":"teras","minute":192,"visited":["teras","ruang_tamu"],' +
  '"flags":{"bab1_tiba_selesai":true,"hotspot:pintu_depan":true,"pintu_depan_dibuka":true,"hotspot:jam_besar":true,' +
  '"hotspot:foto_keluarga":true,"hotspot:pintu_teras":true,"hotspot:kotak_surat":true,"trigger:bab1_menit_terakhir":true,' +
  '"lampu_mati":true,"irisan_bab1_selesai":true},"evidence":["catatan_laporan","ingatan_jam","foto_keluarga","surat_untuk_raka"],' +
  '"truth":12,"suspicion":{"raka":0,"bima":2,"pak_hadi":0},"accusation":null,"accusations":[],"decision":null}}';

/** Simpanan 0.1.0 di tengah irisan (belum sampai akhir). */
const SAVE_V1_MID_SLICE =
  '{"version":1,"savedAt":1796318000000,"state":{"chapter":1,"roomId":"ruang_tamu","minute":179,"visited":["teras","ruang_tamu"],' +
  '"flags":{"bab1_tiba_selesai":true,"pintu_depan_dibuka":true,"hotspot:foto_keluarga":true},' +
  '"evidence":["catatan_laporan","foto_keluarga"],"truth":5,"suspicion":{"raka":0,"bima":0,"pak_hadi":0},' +
  '"accusation":null,"accusations":[],"decision":null}}';

describe('migrasi simpanan 0.1.0 ke 0.2.0', () => {
  it('simpanan irisan yang sudah selesai dikembalikan ke sebelum akhir lama, bukti dan progres utuh', () => {
    const r = parseSave(SAVE_V1_FINISHED_SLICE, CONTENT);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.state.chapter).toBe(1);
    expect(r.state.flags.irisan_bab1_selesai).toBeUndefined();
    expect(r.state.flags['trigger:bab1_menit_terakhir']).toBeUndefined();
    expect(r.state.flags.lampu_mati).toBeUndefined();
    expect(r.state.flags.pintu_depan_dibuka).toBe(true);
    expect(r.state.evidence).toEqual(['catatan_laporan', 'ingatan_jam', 'foto_keluarga', 'surat_untuk_raka']);
    // 03.12 dikurangi 10 menit akhir lama: sama dengan pemain yang baru selesai memeriksa semua benda lama.
    expect(formatClock(r.state.minute)).toBe('03.02');
    expect(r.state.truth).toBe(12);
    expect(r.state.visited).toEqual(['teras', 'ruang_tamu']);
    expect(r.savedAt).toBe(1796318880274);
  });

  it('simpanan di tengah irisan tidak diubah sama sekali', () => {
    const r = parseSave(SAVE_V1_MID_SLICE, CONTENT);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(formatClock(r.state.minute)).toBe('02.59');
    expect(r.state.flags).toEqual({ bab1_tiba_selesai: true, pintu_depan_dibuka: true, 'hotspot:foto_keluarga': true });
    expect(r.state.evidence).toEqual(['catatan_laporan', 'foto_keluarga']);
  });

  it('simpanan lama yang dimigrasi bisa dilanjutkan sampai Bab 2 dan jamnya tidak melewati 03.13', async () => {
    const { GameSession } = await import('../src/core/session');
    const { finishDialogues } = await import('./helpers');
    const r = parseSave(SAVE_V1_FINISHED_SLICE, CONTENT);
    if (!r.ok) throw new Error('simpanan lama harus bisa dimuat');
    const session = new GameSession(CONTENT, r.state);
    session.resume();
    // Pemain 0.1.0 berada di teras, lalu menjelajahi ruangan baru.
    const walk: string[] = [
      'pintu_depan',
      'ke_tangga',
      'noda_tangga',
      'jejak_lembap',
      'panel_bawah_tangga',
      'tangga_ke_lorong',
      'telepon_lorong',
      'ke_dapur',
      'kursi_makan',
      'rak_pisau',
    ];
    for (const id of walk) {
      expect(session.interact(id)).toBe(true);
      finishDialogues(session);
    }
    expect(session.state.chapter).toBe(2);
    expect(formatClock(session.state.minute)).toBe('03.13');
  });

  it('simpanan asli 0.2.0 di kartu Bab 2 (skema versi 2) dimuat lewat migrasi: papan kosong, isi lain tidak berubah', () => {
    expect(SAVE_VERSION).toBe(3);
    const store = fakeStore();
    store.setItem(SAVE_KEY, SAVE_V2_BAB2_CARD);
    expect(hasSave(store, CONTENT)).toBe(true);
    const loaded = loadGame(store, CONTENT);
    expect(loaded?.ok).toBe(true);
    if (!loaded?.ok) return;
    const { state } = loaded;
    expect(state.chapter).toBe(2);
    expect(state.roomId).toBe('tangga');
    expect(formatClock(state.minute)).toBe('03.13');
    expect(state.evidence).toHaveLength(8);
    expect(state.truth).toBe(23);
    expect(state.suspicion).toEqual({ raka: 3, bima: 2, pak_hadi: 0 });
    expect(state.flags.lampu_mati).toBe(true);
    expect(state.flags['trigger:bab1_0313']).toBe(true);
    expect(state.flags.bab1_selesai).toBe(true);
    // Isi Bab 2 belum disentuh: tidak ada flag, bukti, atau ruangan Bab 2 di simpanan itu.
    expect(state.board).toEqual({});
    expect(state.visited).toEqual(['teras', 'ruang_tamu', 'tangga', 'lorong', 'dapur']);
    expect(Object.keys(state.flags).filter((f) => f.startsWith('bab2_') || f.includes('kunci'))).toEqual([]);
  });

  it('simpanan Bab 2 dari 0.2.0 bisa dimuat ulang dan dilanjutkan', () => {
    const state = newGameState(CONTENT.chapters[0]);
    state.chapter = 2;
    state.roomId = 'tangga';
    state.minute = 193;
    state.flags.bab1_selesai = true;
    const store = fakeStore();
    expect(saveGame(store, state)).toBe(true);
    const loaded = loadGame(store, CONTENT);
    expect(loaded?.ok).toBe(true);
    if (loaded?.ok) {
      expect(loaded.state.chapter).toBe(2);
      expect(loaded.state.roomId).toBe('tangga');
      expect(loaded.state.flags.bab1_selesai).toBe(true);
    }
    expect(hasSave(store, CONTENT)).toBe(true);
  });
});

describe('migrasi simpanan 0.3.0 (skema 2) ke 0.4.0 (skema 3)', () => {
  it('migrasi v2 menambah papan kosong dan tidak mengubah apa pun yang lain', () => {
    const envelope = JSON.parse(SAVE_V2_BAB3_CARD) as { version: number; state: Record<string, unknown> };
    const migrated = MIGRATIONS[2]({ version: 2, savedAt: 1, state: envelope.state });
    const state = migrated.state as Record<string, unknown>;
    expect(state.board).toEqual({});
    const { board: _board, ...rest } = state;
    expect(rest).toEqual(envelope.state);
  });

  it('migrasi v2 mempertahankan papan yang sudah ada dan tidak melempar untuk bentuk aneh', () => {
    expect((MIGRATIONS[2]({ version: 2, savedAt: 1, state: { board: { a: 1 } } }).state as { board: unknown }).board).toEqual({ a: 1 });
    expect(MIGRATIONS[2]({ version: 2, savedAt: 1, state: 'rusak' }).state).toBe('rusak');
    expect((MIGRATIONS[2]({ version: 2, savedAt: 1, state: { board: 'x' } }).state as { board: unknown }).board).toEqual({});
  });

  it('simpanan asli 0.3.0 di kartu Bab 3 dimuat lewat migrasi dari skema 2 tanpa kehilangan bukti', () => {
    const store = fakeStore();
    store.setItem(SAVE_KEY, SAVE_V2_BAB3_CARD);
    expect(hasSave(store, CONTENT)).toBe(true);
    const loaded = loadGame(store, CONTENT);
    expect(loaded?.ok).toBe(true);
    if (!loaded?.ok) return;
    expect(loaded.state.chapter).toBe(3);
    expect(loaded.state.roomId).toBe('ruang_rahasia');
    expect(loaded.state.evidence).toHaveLength(16);
    expect(loaded.state.truth).toBe(51);
    expect(loaded.state.board).toEqual({});
    // Disimpan ulang, simpanan itu kini berskema 3.
    const again = JSON.parse(serialize(loaded.state, 9)) as { version: number };
    expect(again.version).toBe(3);
  });

  it('simpanan 0.2.0 di kartu Bab 2 bermigrasi berantai dari skema 2 ke 3', () => {
    const loaded = parseSave(SAVE_V2_BAB2_CARD, CONTENT);
    expect(loaded.ok).toBe(true);
    if (loaded.ok) expect(loaded.state.board).toEqual({});
  });

  it('simpanan 0.1.0 (skema 1) bermigrasi berantai sampai skema 3', () => {
    const state = newGameState(CONTENT.chapters[0]);
    const loaded = parseSave(JSON.stringify({ version: 1, savedAt: 3, state }), CONTENT);
    expect(loaded.ok).toBe(true);
    if (loaded.ok) expect(loaded.state.board).toEqual({});
  });
});

describe('merapikan papan yang dimuat', () => {
  const phase = CONTENT.board.phases[0];
  const stateWith = (board: unknown, flags: Record<string, boolean> = {}) => {
    const state = newGameState(CONTENT.chapters[2]);
    state.flags = flags;
    return sanitizeState({ ...state, board }, CONTENT);
  };

  it('membuang kepingan tak dikenal, duplikat, dan jumlah slot yang salah', () => {
    const state = stateWith({
      fase1: { slots: ['p1_kaset', 'p1_kaset', 'hantu', 'p1_makan'], tries: 4 },
      fase_hantu: { slots: ['x'], tries: 1 },
    });
    expect(Object.keys(state?.board ?? {})).toEqual(['fase1']);
    expect(state?.board.fase1).toEqual({ slots: ['p1_kaset', null, null], tries: 4 });
  });

  it('menjepit jumlah percobaan dan menolak bentuk yang rusak tanpa melempar', () => {
    expect(stateWith({ fase1: { slots: 'rusak', tries: -5 } })?.board.fase1).toEqual({ slots: [null, null, null], tries: 0 });
    expect(stateWith({ fase1: { slots: [], tries: 99999 } })?.board.fase1.tries).toBe(999);
    expect(stateWith('rusak')?.board).toEqual({});
    expect(stateWith(null)?.board).toEqual({});
  });

  it('bagian yang flag selesainya aktif selalu berisi jawaban yang benar, walau datanya hilang atau diubah', () => {
    const state = stateWith({}, { papan_fase1_selesai: true });
    expect(state?.board.fase1.slots).toEqual(phase.slots.map((s) => phase.cards.find((c) => c.slot === s.id)?.id));
    const tampered = stateWith({ fase1: { slots: ['p1_selot', 'p1_kaset', 'p1_makan'], tries: 2 } }, { papan_fase1_selesai: true });
    expect(tampered?.board.fase1.slots).toEqual(['p1_makan', 'p1_kaset', 'p1_selot']);
    expect(tampered?.board.fase1.tries).toBe(2);
  });
});

describe('ending yang sudah dicapai', () => {
  it('kosong sebelum ada yang dicapai, dan data rusak diabaikan tanpa melempar', () => {
    const store = fakeStore();
    expect(loadEndings(store)).toEqual([]);
    for (const junk of ['bukan json', '{"a":1}', '"rahasia"', 'null', '[1,2,"hantu"]']) {
      store.setItem(ENDINGS_KEY, junk);
      expect(loadEndings(store), junk).toEqual([]);
    }
  });

  it('mencatat ending tanpa menggandakan, selalu menurut urutan ENDING_IDS', () => {
    const store = fakeStore();
    expect(recordEnding(store, 'rahasia')).toEqual(['rahasia']);
    expect(recordEnding(store, 'kebenaran_terbuka')).toEqual(['kebenaran_terbuka', 'rahasia']);
    expect(recordEnding(store, 'rahasia')).toEqual(['kebenaran_terbuka', 'rahasia']);
    expect(loadEndings(store)).toEqual(['kebenaran_terbuka', 'rahasia']);
  });

  it('id tak dikenal di data lama dibuang saat ending baru dicatat', () => {
    const store = fakeStore();
    store.setItem(ENDINGS_KEY, JSON.stringify(['hantu', 'rumah_menang']));
    expect(recordEnding(store, 'keadilan_pahit')).toEqual(['keadilan_pahit', 'rumah_menang']);
  });

  it('penyimpanan yang menolak tulis tidak mematikan game', () => {
    const store: KeyValueStore = {
      getItem: () => null,
      setItem: () => {
        throw new Error('penuh');
      },
      removeItem: () => undefined,
    };
    expect(recordEnding(store, 'rumah_menang')).toEqual(['rumah_menang']);
  });

  it('catatan ending terpisah dari simpanan permainan: hapus simpanan tidak menghapus ending', () => {
    const store = fakeStore();
    recordEnding(store, 'kebenaran_terbuka');
    clearSave(store);
    expect(loadEndings(store)).toEqual(['kebenaran_terbuka']);
  });
});
