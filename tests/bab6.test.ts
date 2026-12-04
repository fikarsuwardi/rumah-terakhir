import { describe, expect, it } from 'vitest';
import dialogBab6 from '../story/dialog/bab6.json';
import dialogEnding from '../story/dialog/ending.json';
import endingsJson from '../story/endings.json';
import { AUDIO_MAP } from '../src/audio/data';
import { artFor } from '../src/core/artVariant';
import { audioProfileFor } from '../src/core/audioProfile';
import { BALANCE, SECRET_MARKER } from '../src/core/balance';
import { CONTENT, RAW_CONTENT } from '../src/core/content';
import { decisionAvailable } from '../src/core/decision';
import { evaluateEnding } from '../src/core/ending';
import { SAVE_VERSION, parseSave, serialize } from '../src/core/save';
import { ENDING_IDS, type Effect } from '../src/core/types';
import { finishDialogues } from './helpers';
import {
  BAB6_STEPS,
  SAVE_V3_BAB6_CARD,
  STRONG_BIMA,
  decideAndFinish,
  newGame,
  openPlank,
  playBab6,
  press,
  startBab6,
  travel,
  type Game,
} from './playthrough';

type RawDialogue = { id: string; lines: { speaker: string; text: string; when?: unknown; effects?: Effect[] }[]; onEnd?: Effect[] };
const bab6Dialogues = dialogBab6.dialogues as unknown as RawDialogue[];
const endingDialogues = dialogEnding.dialogues as unknown as RawDialogue[];
const bab6Evidence = RAW_CONTENT.evidence.filter((e) => e.chapter === 6);

/** Bab 1 sampai 5 selesai, pembuka Bab 6 selesai (papan siap diketuk). */
const fresh = (): Game => startBab6();

describe('Bab 6: isi dan struktur', () => {
  it('Bab 6 tersedia: dimulai di ruang di bawah tangga sekitar 06.17 tanpa dialog awal (lewat pemicu kartu bab)', () => {
    const c6 = CONTENT.chapters.find((c) => c.id === 6);
    expect(c6).toMatchObject({ status: 'tersedia', startRoom: 'ruang_rahasia', startTime: '06:17' });
    expect(c6?.startDialogue).toBeUndefined();
    const trigger = CONTENT.triggers.find((t) => t.id === 'bab6_mulai');
    expect(trigger?.when.flags).toContain('kartu_bab6_ditutup');
  });

  it('empat bukti baru dengan anggaran kebenaran 5 (sekitar 5 poin), tiga di antaranya wajib dan satu opsional', () => {
    expect(bab6Evidence.map((e) => e.id).sort()).toEqual(['ingatan_ketukan_dijawab', 'kaset_raka_sisi_b', 'kaset_terakhir_raka', 'tanda_penghuni']);
    const budget = bab6Evidence.reduce((n, e) => n + (e.truth ?? 0), 0);
    expect(budget).toBe(5);
    expect(SECRET_MARKER).toBe('tanda_penghuni');
  });

  it('kaset terakhir punya dua sisi yang bisa diputar, dan hanya sisi B yang menyimpan pengakuan', () => {
    const a = CONTENT.evidence.kaset_terakhir_raka;
    const b = CONTENT.evidence.kaset_raka_sisi_b;
    expect(a.recording?.heardFlag).toBe('kaset_raka_a_didengar');
    expect(b.recording?.heardFlag).toBe('kaset_raka_b_didengar');
    const flagsSet = (id: string): string[] =>
      (bab6Dialogues.find((d) => d.id === id)?.lines ?? []).flatMap((l) => (l.effects ?? []).flatMap((e) => (e.type === 'flag' ? [e.flag] : [])));
    expect(flagsSet('kaset_raka_b_putar')).toContain('raka_terlibat');
    expect(flagsSet('kaset_raka_a_putar')).not.toContain('raka_terlibat');
    expect(flagsSet('kaset_raka_a_putar')).toContain('raka_hidup');
    expect(flagsSet('kaset_raka_b_putar')).not.toContain('raka_hidup');
  });

  it('suara keluarga di rekaman tetap tipis: setiap baris rekaman membawa peristiwa audio dan tidak ada sampel suara baru', () => {
    for (const id of ['kaset_raka_a_putar', 'kaset_raka_b_putar']) {
      const d = bab6Dialogues.find((x) => x.id === id) as RawDialogue;
      expect(d.lines.some((l) => l.speaker === 'rek_raka'), id).toBe(true);
      for (const line of d.lines.filter((l) => l.speaker === 'rek_raka' || l.speaker === 'suara')) {
        expect((line.effects ?? []).some((e) => e.type === 'event'), `${id}: ${line.text}`).toBe(true);
      }
    }
  });

  it('semua peristiwa story: yang dipakai dialog Bab 6 dan adegan ending ada di peta audio', () => {
    const used = new Set<string>();
    for (const d of [...bab6Dialogues, ...endingDialogues]) {
      for (const e of [...(d.onEnd ?? []), ...d.lines.flatMap((l) => l.effects ?? [])]) if (e.type === 'event') used.add(e.id);
    }
    expect(used.size).toBeGreaterThan(10);
    for (const id of used) expect(AUDIO_MAP.events[id], id).toBeTruthy();
    for (const id of ['recording:start:kaset_terakhir_raka', 'recording:start:kaset_raka_sisi_b', 'room:first:ruang_bawah', 'decision:buka_kasus', 'decision:tutup_kasus', 'decision:lindungi_raka']) {
      expect(AUDIO_MAP.events[id], id).toBeTruthy();
    }
  });

  it('ending Rahasia dijawab dua ketukan pelan dari bawah (bukan tiga "tolong" seperti di Bab 5)', () => {
    const steps = AUDIO_MAP.events['ending:rahasia'].steps.filter((s) => s.type === 'play');
    const knocks = steps.filter((s) => s.type === 'play' && (s.sound === 'ketuk' || s.sound === 'ketukan'));
    expect(knocks).toHaveLength(2);
    for (const k of knocks) {
      expect(k.type === 'play' && k.sound).toBe('ketuk');
      expect(k.type === 'play' && k.direction).toBe('bawah');
    }
    // Bisikan penutup tetap lebih dulu daripada jawaban dari bawah.
    const whisper = steps.find((s) => s.type === 'play' && s.sound === 'bisikan');
    expect(whisper && whisper.type === 'play' && whisper.delay).toBeLessThan(knocks[0].delay ?? 0);
  });

  it('"Kamu sudah dengar?" hanya ada di layar ending: tidak di dialog, bukti, tersangka, keputusan, atau papan', () => {
    const phrase = 'kamu sudah dengar';
    const clean = (label: string, value: unknown): void => {
      expect(JSON.stringify(value).toLowerCase().replace(/\s+/g, ' '), label).not.toContain(phrase);
    };
    clean('dialog', RAW_CONTENT.dialogues);
    clean('bukti', RAW_CONTENT.evidence);
    clean('tersangka', RAW_CONTENT.suspects);
    clean('keputusan', RAW_CONTENT.decision);
    clean('papan', RAW_CONTENT.board);
    clean('bab', RAW_CONTENT.chapters);
    clean('ruangan', RAW_CONTENT.rooms);
    // Di ending: hanya finalWhisper yang memuatnya, bukan epilog atau adegan.
    for (const e of RAW_CONTENT.endings) {
      expect(e.finalWhisper).toBe('Kamu sudah dengar?');
      clean(`epilog ${e.id}`, e.epilogue);
    }
    expect(JSON.stringify(endingsJson).toLowerCase()).toContain(phrase);
  });

  it('adegan ending tanpa jumpscare: tidak ada sosok yang diperlihatkan menyerang, dan semua berakhir dengan ending_tiba', () => {
    for (const d of endingDialogues) {
      expect(d.onEnd, d.id).toContainEqual({ type: 'flag', flag: 'ending_tiba' });
      const text = d.lines.map((l) => l.text).join(' ').toLowerCase();
      for (const banned of ['menusuk', 'menikam', 'berdarah', 'jeritan', 'menerkam', 'darah']) expect(text, `${d.id}: ${banned}`).not.toContain(banned);
    }
    for (const e of RAW_CONTENT.endings) {
      for (const p of e.epilogue) for (const banned of ['menusuk', 'menikam', 'menerkam']) expect(p.toLowerCase()).not.toContain(banned);
      expect(CONTENT.dialogues[e.scene], e.id).toBeTruthy();
    }
  });
});

describe('Bab 6: papan dan kode ketukan', () => {
  it('pembuka Bab 6 memindahkan Arka ke ruang di bawah tangga dan membuka papan ketuk, tanpa menghukum', () => {
    const game = fresh();
    const { session } = game;
    expect(session.room.id).toBe('ruang_rahasia');
    expect(session.state.flags.trigger_bab6_mulai ?? session.state.flags['trigger:bab6_mulai']).toBe(true);
    expect(session.state.flags.ketuk_mulai).toBe(true);
    const ids = session.visibleHotspots().map((h) => h.id);
    expect(ids).toEqual(expect.arrayContaining(['ketuk_satu', 'ketuk_dua', 'ketuk_tiga', 'selimut_lantai']));
    expect(ids).not.toContain('papan_terbuka_pintu');
    expect(session.state.evidence).toHaveLength(35);
    expect(session.state.truth).toBe(91);
  });

  it('pembuka Bab 6 juga bekerja bila pemain berada di ruangan lain (simpanan 0.6.0 yang menutup kartu lalu berjalan)', () => {
    const game = startBab6();
    // Simulasikan: state di Bab 6 tetapi di ruang tamu, pembuka belum berjalan.
    const state = JSON.parse(JSON.stringify(game.session.state));
    delete state.flags['trigger:bab6_mulai'];
    delete state.flags.ketuk_mulai;
    state.roomId = 'ruang_tamu';
    const resumed = new (game.session.constructor as typeof import('../src/core/session').GameSession)(CONTENT, state);
    resumed.resume();
    expect(resumed.dialogue?.def.id).toBe('bab6_mulai');
    finishDialogues(resumed);
    expect(resumed.room.id).toBe('ruang_rahasia');
    expect(resumed.state.flags.ketuk_mulai).toBe(true);
  });

  it('jawaban salah (dua atau tiga ketukan) hanya membuat rumah diam: skor, kecurigaan, dan hotspot tidak berubah', () => {
    const game = fresh();
    const { session, silences } = game;
    const before = JSON.stringify({ t: session.state.truth, s: session.state.suspicion, e: session.state.evidence });
    const silencesBefore = silences.length;
    press(game, 'ketuk_dua');
    press(game, 'ketuk_tiga');
    expect(JSON.stringify({ t: session.state.truth, s: session.state.suspicion, e: session.state.evidence })).toBe(before);
    expect(session.state.flags.papan_terbuka).toBeUndefined();
    expect(silences.length).toBeGreaterThan(silencesBefore);
    expect(session.visibleHotspots().map((h) => h.id)).toContain('ketuk_satu');
  });

  it('satu ketukan dijawab dua ketukan dari bawah, lalu satu lagi membuka papan; salah di tengah mengulang dari awal', () => {
    const game = fresh();
    const { session, events } = game;
    press(game, 'ketuk_satu');
    expect(session.state.flags.ketuk_langkah_1).toBe(true);
    expect(events).toContain('story:ketuk_bawah_dua');
    expect(session.state.flags.papan_terbuka).toBeUndefined();
    // Salah di tengah: kembali ke awal, papan masih tertutup.
    press(game, 'ketuk_tiga');
    expect(session.state.flags.ketuk_langkah_1).toBe(false);
    press(game, 'ketuk_satu');
    expect(session.state.flags.papan_terbuka).toBeUndefined();
    press(game, 'ketuk_satu');
    expect(session.state.flags.papan_terbuka).toBe(true);
    expect(events).toContain('story:papan_longgar');
    expect(session.state.evidence).toContain('ingatan_ketukan_dijawab');
    expect(session.state.truth).toBe(92);
  });

  it('setelah papan terbuka: hotspot ketuk dan selimut hilang, pintu ke bawah muncul, latar berganti', () => {
    const game = fresh();
    openPlank(game);
    const { session } = game;
    const ids = session.visibleHotspots().map((h) => h.id);
    expect(ids).toContain('papan_terbuka_pintu');
    for (const gone of ['ketuk_satu', 'ketuk_dua', 'ketuk_tiga', 'selimut_lantai']) expect(ids).not.toContain(gone);
    expect(artFor(session.room, session.state)).toBe('ruang_rahasia_terbuka');
    expect(formatTime(session.state.minute)).toMatch(/^06\.(2|3)\d$/);
  });

  it('kode ketukan tidak bisa dipakai sebelum pembuka Bab 6 dan tidak muncul di bab lain', () => {
    const game = fresh();
    const state = JSON.parse(JSON.stringify(game.session.state));
    for (const flag of ['ketuk_mulai']) delete state.flags[flag];
    const hotspotIds = (flags: Record<string, boolean>, chapter: number): string[] => {
      const room = CONTENT.rooms.ruang_rahasia;
      return room.hotspots.filter((h) => h.id.startsWith('ketuk_') && (!h.when?.chapterMin || chapter >= h.when.chapterMin) && (h.when?.flags ?? []).every((f) => flags[f])).map((h) => h.id);
    };
    expect(hotspotIds(state.flags, 6)).toEqual([]);
    expect(hotspotIds({ ketuk_mulai: true }, 5)).toEqual([]);
  });
});

function formatTime(minute: number): string {
  const h = Math.floor(minute / 60) % 24;
  const m = minute % 60;
  return `${String(h).padStart(2, '0')}.${String(m).padStart(2, '0')}`;
}

describe('Bab 6: ruang di bawah papan dan rekaman terakhir Raka', () => {
  it('turun lewat papan: ruang baru dengan profil audio sendiri, tanpa debu, dan jalan pulang', () => {
    const game = fresh();
    openPlank(game);
    travel(game, 'ruang_bawah');
    const { session, events } = game;
    expect(session.room.id).toBe('ruang_bawah');
    expect(events).toContain('room:first:ruang_bawah');
    expect(audioProfileFor(session.room, session.state)).toBe('bawah');
    expect(CONTENT.rooms.ruang_bawah.visual?.dust).toBe(0);
    travel(game, 'ruang_rahasia');
    expect(session.room.id).toBe('ruang_rahasia');
  });

  it('kaset: sisi A tidak bisa diputar sebelum ditemukan, lalu bisa diputar dan membuka keputusan', () => {
    const game = fresh();
    expect(game.session.playRecording('kaset_terakhir_raka')).toBe(false);
    openPlank(game);
    travel(game, 'ruang_bawah');
    press(game, 'pemutar_raka');
    const { session, events } = game;
    expect(session.state.evidence).toContain('kaset_terakhir_raka');
    expect(session.state.truth).toBe(92 + 2);
    expect(decisionAvailable(session.state)).toBe(false);
    expect(session.recordingStatus('kaset_terakhir_raka')).toMatchObject({ playable: true, heard: false });
    expect(session.playRecording('kaset_terakhir_raka')).toBe(true);
    expect(events).toContain('recording:start:kaset_terakhir_raka');
    finishDialogues(session);
    expect(session.state.flags.kaset_raka_a_didengar).toBe(true);
    expect(session.state.flags.keputusan_dibuka).toBe(true);
    expect(session.decisionAvailable).toBe(true);
    expect(session.state.flags.raka_terlibat).toBeUndefined();
    expect(session.state.flags.raka_hidup).toBeUndefined();
    expect(session.locked).toBe(false);
  });

  it('gelas seng sebelum sisi A: sisi A kemudian menyalakan raka_hidup', () => {
    const game = fresh();
    playBab6(game, ['gelas']);
    expect(game.session.state.evidence).toContain('tanda_penghuni');
    expect(game.session.state.flags.raka_hidup).toBe(true);
    expect(game.session.state.flags.raka_terlibat).toBeUndefined();
  });

  it('gelas seng sesudah sisi A: raka_hidup menyala dari gelas itu sendiri', () => {
    const game = fresh();
    openPlank(game);
    travel(game, 'ruang_bawah');
    press(game, 'pemutar_raka');
    expect(game.session.playRecording('kaset_terakhir_raka')).toBe(true);
    finishDialogues(game.session);
    expect(game.session.state.flags.raka_hidup).toBeUndefined();
    press(game, 'gelas_seng');
    expect(game.session.state.evidence).toContain('tanda_penghuni');
    expect(game.session.state.flags.raka_hidup).toBe(true);
  });

  it('gelas seng setelah sisi A diputar ulang juga cukup: memutar ulang sisi A mengisi raka_hidup', () => {
    const game = fresh();
    openPlank(game);
    travel(game, 'ruang_bawah');
    press(game, 'pemutar_raka');
    // Gelas ditemukan sebelum sisi A: bukti ada, flag belum (sisi A belum didengar).
    press(game, 'gelas_seng');
    expect(game.session.state.flags.raka_hidup).toBeUndefined();
    expect(game.session.playRecording('kaset_terakhir_raka')).toBe(true);
    finishDialogues(game.session);
    expect(game.session.state.flags.raka_hidup).toBe(true);
    // Memeriksa gelas lagi hanya memberi dialog singkat.
    const before = JSON.stringify(game.session.state.evidence);
    press(game, 'gelas_seng');
    expect(JSON.stringify(game.session.state.evidence)).toBe(before);
  });

  it('sisi B hanya muncul setelah sisi A didengar dan kaset dibalik; mendengarnya menyalakan raka_terlibat', () => {
    const game = fresh();
    openPlank(game);
    travel(game, 'ruang_bawah');
    press(game, 'pemutar_raka');
    // Sebelum sisi A selesai, memeriksa pemutar lagi hanya mengingatkan: tidak ada sisi B.
    press(game, 'pemutar_raka');
    expect(game.session.state.evidence).not.toContain('kaset_raka_sisi_b');
    expect(game.session.playRecording('kaset_terakhir_raka')).toBe(true);
    finishDialogues(game.session);
    expect(game.session.state.flags.raka_terlibat).toBeUndefined();
    press(game, 'pemutar_raka');
    expect(game.session.state.evidence).toContain('kaset_raka_sisi_b');
    expect(game.session.state.flags.raka_terlibat).toBeUndefined();
    expect(game.session.playRecording('kaset_raka_sisi_b')).toBe(true);
    finishDialogues(game.session);
    expect(game.session.state.flags.raka_terlibat).toBe(true);
    expect(game.session.state.flags.kaset_raka_b_didengar).toBe(true);
  });

  it('setiap kombinasi langkah opsional memberi kebenaran sesuai anggaran dan selalu membuka keputusan', () => {
    for (const optional of [[], ['gelas'], ['gelas', 'balik', 'putar_b'], ['balik', 'putar_b']]) {
      const game = fresh();
      playBab6(game, optional);
      // Ingatan ketukan 1 + kaset sisi A 2 wajib; gelas 1 dan sisi B 1 opsional (total 5).
      const expected = 1 + 2 + (optional.includes('gelas') ? 1 : 0) + (optional.includes('balik') ? 1 : 0);
      expect(game.session.state.truth - 91, optional.join(',')).toBe(expected);
      expect(game.session.decisionAvailable, optional.join(',')).toBe(true);
    }
    expect(BAB6_STEPS.filter((s) => !s.optional).map((s) => s.name)).toEqual(['ketuk', 'kaset', 'putar_a']);
  });

  it('suasana suara rekaman sisi A: keheningan sebelum angka enam puluh, dan tidak ada suara di atas volume 0,5', () => {
    const game = fresh();
    playBab6(game, ['gelas']);
    expect(game.events).toContain('story:enam_puluh');
    for (const p of game.plays) expect(p.volume).toBeLessThanOrEqual(0.5);
    for (const s of game.silences) {
      expect(s).toBeGreaterThanOrEqual(2);
      expect(s).toBeLessThanOrEqual(3);
    }
  });
});

describe('Bab 6: keputusan akhir', () => {
  it('panel Keputusan belum ada sebelum rekaman terakhir, dan keputusan sebelum itu ditolak', () => {
    const game = fresh();
    expect(game.session.decisionAvailable).toBe(false);
    expect(game.session.decide('buka_kasus')).toBeNull();
    expect(game.session.state.decision).toBeNull();
  });

  it('teks keputusan mengikuti nama di berkas dan pengetahuan Arka (raka_hidup, sisi B)', () => {
    const game = fresh();
    playBab6(game);
    const { session } = game;
    const none = session.decisionView();
    expect(none.noName).toBe(true);
    expect(none.filed).toContain('masih kosong');
    expect(none.options.map((o) => o.id)).toEqual(['buka_kasus', 'tutup_kasus', 'lindungi_raka']);
    expect(none.options[2].notes.join(' ')).toContain('belum yakin');
    session.accuseWith('bima', STRONG_BIMA);
    finishDialogues(session);
    expect(session.decisionView().filed).toContain('Bima');
    expect(session.decisionView().noName).toBe(false);
  });

  it('keputusan hanya sekali dan tidak bisa dibatalkan', () => {
    const game = fresh();
    playBab6(game);
    game.session.accuseWith('bima', STRONG_BIMA);
    finishDialogues(game.session);
    const first = game.session.decide('tutup_kasus');
    expect(first?.id).toBe('rumah_menang');
    expect(game.session.state.decision).toBe('tutup_kasus');
    finishDialogues(game.session);
    // Keputusan kedua (mis. membuka kasus) ditolak dan tidak mengubah apa pun.
    expect(game.session.decisionAvailable).toBe(false);
    expect(game.session.decide('buka_kasus')).toBeNull();
    expect(game.session.state.decision).toBe('tutup_kasus');
    expect(game.session.arrivedEnding?.id).toBe('rumah_menang');
  });

  it('keputusan tidak bisa diambil saat dialog berjalan, dan ending baru tiba setelah adegan selesai', () => {
    const game = fresh();
    playBab6(game);
    game.session.accuseWith('bima', STRONG_BIMA);
    expect(game.session.locked).toBe(true);
    expect(game.session.decide('buka_kasus')).toBeNull();
    finishDialogues(game.session);
    const result = game.session.decide('buka_kasus');
    expect(result?.id).toBe('kebenaran_terbuka');
    expect(game.session.locked).toBe(true);
    expect(game.session.arrivedEnding).toBeNull();
    expect(game.events).toContain('decision:buka_kasus');
    finishDialogues(game.session);
    expect(game.session.arrivedEnding?.id).toBe('kebenaran_terbuka');
    // Suara penutup hanya setelah layar ending memintanya.
    expect(game.events).not.toContain('ending:kebenaran_terbuka');
    game.session.revealFinalWhisper();
    expect(game.events).toContain('ending:kebenaran_terbuka');
  });

  it('menegaskan ulang Bima setelah nama terakhir berpindah ke orang lain tidak membuat keputusan buntu', () => {
    const game = fresh();
    playBab6(game);
    const { session } = game;
    expect(session.accuseWith('bima', STRONG_BIMA).kind).toBe('benar');
    finishDialogues(session);
    expect(session.accuseWith('pak_hadi', ['catatan_ronda_hadi']).kind).toBe('salah');
    finishDialogues(session);
    expect(session.state.accusation).toBe('pak_hadi');
    expect(session.accuseView().suspects.find((s) => s.id === 'bima')?.accused).toBe(false);
    const truth = session.state.truth;
    expect(session.accuseWith('bima', STRONG_BIMA).kind).toBe('benar');
    finishDialogues(session);
    expect(session.state.accusation).toBe('bima');
    expect(session.state.truth).toBe(truth);
    // Setelah Bima menjadi nama terakhir lagi, menyebutnya sekali lagi tidak berbuat apa-apa.
    expect(session.accuseWith('bima', STRONG_BIMA).kind).toBe('sudah');
  });
});

/** Satu jalur permainan lengkap: dari Mulai sampai ending, tanpa ada yang diloncati. */
interface Route {
  name: string;
  optional: string[];
  /** Tuduhan yang diucapkan di Bab 6 (nama dan bukti), berurutan. */
  accuse: ['raka' | 'bima' | 'pak_hadi', string[]][];
  decision: 'buka_kasus' | 'tutup_kasus' | 'lindungi_raka';
  ending: (typeof ENDING_IDS)[number];
  truth: [number, number];
}

const WRONG_RAKA: [string, string[]] = ['raka', ['catatan_rak_pisau', 'laci_kamar_raka']];
const WRONG_HADI: [string, string[]] = ['pak_hadi', ['catatan_ronda_hadi']];

const ROUTES: Route[] = [
  { name: 'Kebenaran Terbuka: Bima disebut, sisi B tidak didengar', optional: [], accuse: [['bima', STRONG_BIMA]], decision: 'buka_kasus', ending: 'kebenaran_terbuka', truth: [96, 100] },
  { name: 'Kebenaran Terbuka dengan gelas seng tetapi tanpa sisi B', optional: ['gelas'], accuse: [['bima', STRONG_BIMA]], decision: 'buka_kasus', ending: 'kebenaran_terbuka', truth: [99, 100] },
  { name: 'Keadilan Pahit: sisi B didengar, kasus dibuka', optional: ['balik', 'putar_b'], accuse: [['bima', STRONG_BIMA]], decision: 'buka_kasus', ending: 'keadilan_pahit', truth: [97, 100] },
  { name: 'Rahasia: gelas seng, Bima disebut, Raka dilindungi', optional: ['gelas'], accuse: [['bima', STRONG_BIMA]], decision: 'lindungi_raka', ending: 'rahasia', truth: [99, 100] },
  { name: 'Rahasia juga bisa dicapai dengan sisi B didengar', optional: ['gelas', 'balik', 'putar_b'], accuse: [['bima', STRONG_BIMA]], decision: 'lindungi_raka', ending: 'rahasia', truth: [100, 100] },
  { name: 'Rumah Menang: kasus ditutup', optional: ['gelas', 'balik', 'putar_b'], accuse: [['bima', STRONG_BIMA]], decision: 'tutup_kasus', ending: 'rumah_menang', truth: [100, 100] },
  { name: 'Rumah Menang: kasus dibuka tanpa menyebut siapa pun', optional: [], accuse: [], decision: 'buka_kasus', ending: 'rumah_menang', truth: [94, 96] },
  { name: 'Rumah Menang: kasus dibuka dengan nama yang salah (Raka)', optional: [], accuse: [WRONG_RAKA as Route['accuse'][number]], decision: 'buka_kasus', ending: 'rumah_menang', truth: [74, 76] },
  { name: 'Rumah Menang: melindungi Raka tanpa tahu ia hidup', optional: [], accuse: [['bima', STRONG_BIMA]], decision: 'lindungi_raka', ending: 'rumah_menang', truth: [96, 100] },
  { name: 'Rumah Menang: melindungi Raka tanpa menyebut Bima', optional: ['gelas'], accuse: [], decision: 'lindungi_raka', ending: 'rumah_menang', truth: [94, 96] },
  { name: 'Kebenaran Terbuka masih mungkin setelah satu tuduhan salah (Raka lalu Bima, kebenaran sekitar 80)', optional: [], accuse: [WRONG_RAKA as Route['accuse'][number], ['bima', STRONG_BIMA]], decision: 'buka_kasus', ending: 'kebenaran_terbuka', truth: [79, 82] },
  { name: 'Satu tuduhan salah menutup jalur Rahasia (kebenaran di bawah 85)', optional: ['gelas'], accuse: [WRONG_RAKA as Route['accuse'][number], ['bima', STRONG_BIMA]], decision: 'lindungi_raka', ending: 'rumah_menang', truth: [79, 82] },
  { name: 'Dua tuduhan salah lalu Bima: kebenaran di bawah 75, Rumah Menang', optional: ['balik', 'putar_b'], accuse: [WRONG_RAKA as Route['accuse'][number], WRONG_HADI as Route['accuse'][number], ['bima', STRONG_BIMA]], decision: 'buka_kasus', ending: 'rumah_menang', truth: [59, 62] },
];

describe('Bab 6: jalur menuju keempat ending (simulasi dari Mulai)', () => {
  for (const route of ROUTES) {
    it(route.name, () => {
      const game = fresh();
      playBab6(game, route.optional);
      for (const [suspect, evidence] of route.accuse) {
        game.session.accuseWith(suspect, evidence);
        finishDialogues(game.session);
      }
      const truth = game.session.state.truth;
      expect(truth).toBeGreaterThanOrEqual(route.truth[0]);
      expect(truth).toBeLessThanOrEqual(route.truth[1]);
      expect(decideAndFinish(game, route.decision)).toBe(route.ending);
      expect(game.session.state.flags[`ending:${route.ending}`]).toBe(true);
      // Penilai murni menghasilkan hasil yang sama dari state akhir.
      expect(evaluateEnding(game.session.state, CONTENT.evidence).id).toBe(route.ending);
    });
  }

  it('keempat ending benar-benar tercapai oleh jalur di atas, dan ambang disetel (75 dan 85)', () => {
    expect(new Set(ROUTES.map((r) => r.ending))).toEqual(new Set(ENDING_IDS));
    expect(BALANCE.truthOpenMin).toBe(75);
    expect(BALANCE.truthSecretMin).toBe(85);
    expect(BALANCE.bimaProofThreshold).toBe(8);
  });

  it('tuduhan benar di Bab 4 dan keputusan di Bab 6 menghasilkan Kebenaran Terbuka dengan kebenaran 100', () => {
    const game = fresh();
    expect(game.session.state.accusations).toEqual([]);
    playBab6(game, ['gelas']);
    game.session.accuseWith('bima', STRONG_BIMA);
    finishDialogues(game.session);
    expect(game.session.state.truth).toBe(100);
    expect(game.session.state.suspicion.bima).toBeGreaterThanOrEqual(BALANCE.bimaProofThreshold);
  });

  it('adegan ending Rumah Menang menyebut alasan sesuai keputusan, tanpa kekerasan eksplisit', () => {
    for (const decision of ['tutup_kasus', 'lindungi_raka', 'buka_kasus'] as const) {
      const game = fresh();
      playBab6(game);
      // Tanpa nama di berkas semua keputusan berakhir di Rumah Menang.
      const lines: string[] = [];
      expect(game.session.decide(decision)?.id).toBe('rumah_menang');
      while (game.session.locked) {
        lines.push(game.session.dialogue?.current?.text ?? '');
        game.session.advance();
      }
      const text = lines.join(' ');
      expect(text.length).toBeGreaterThan(200);
      if (decision === 'tutup_kasus') expect(text).toContain('Berkas ini sudah kutandatangani sekali');
      if (decision === 'lindungi_raka') expect(text).toContain('tidak ada yang kutulis');
      if (decision === 'buka_kasus') expect(text).toContain('nama yang kuyakini');
    }
  });
});

describe('Bab 6: lanjutan simpanan 0.6.0', () => {
  it('SAVE_VERSION tetap 3: Bab 6 hanya menambah flag, bukti, dan efek, tanpa field baru', () => {
    expect(SAVE_VERSION).toBe(3);
  });

  it('simpanan 0.6.0 di kartu Bab 6 dimuat utuh', () => {
    const parsed = parseSave(SAVE_V3_BAB6_CARD, CONTENT);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    const { state } = parsed;
    expect(state.chapter).toBe(6);
    expect(state.roomId).toBe('ruang_rahasia');
    expect(state.evidence).toHaveLength(35);
    expect(state.truth).toBe(91);
    expect(state.suspicion).toEqual({ raka: 11, bima: 16, pak_hadi: 3 });
    expect(state.accusations).toEqual([]);
    expect(state.decision).toBeNull();
    expect(state.flags.bab5_selesai).toBe(true);
    expect(state.flags.kartu_bab6_ditutup).toBeUndefined();
  });

  it('Lanjutkan langsung masuk ke isi Bab 6 (pembuka berjalan, papan ketuk siap), lalu sampai ending', () => {
    const parsed = parseSave(SAVE_V3_BAB6_CARD, CONTENT);
    if (!parsed.ok) throw new Error(parsed.error);
    const game = newGame(parsed.state);
    const { session } = game;
    session.resume();
    expect(session.chapter.status).toBe('tersedia');
    expect(session.state.flags.kartu_bab6_ditutup).toBe(true);
    expect(session.dialogue?.def.id).toBe('bab6_mulai');
    finishDialogues(session);
    expect(session.room.id).toBe('ruang_rahasia');
    expect(session.state.flags.ketuk_mulai).toBe(true);
    expect(session.visibleHotspots().map((h) => h.id)).toContain('ketuk_satu');
    playBab6(game, ['gelas']);
    session.accuseWith('bima', STRONG_BIMA);
    finishDialogues(session);
    expect(decideAndFinish(game, 'lindungi_raka')).toBe('rahasia');
  });

  it('seluruh alur Bab 1 sampai Bab 6 tanpa simpanan memberi hasil yang sama dengan simpanan 0.6.0', () => {
    const full = fresh();
    playBab6(full, ['gelas']);
    const fixture = parseSave(SAVE_V3_BAB6_CARD, CONTENT);
    if (!fixture.ok) throw new Error(fixture.error);
    const resumed = newGame(fixture.state);
    resumed.session.resume();
    finishDialogues(resumed.session);
    playBab6(resumed, ['gelas']);
    expect(resumed.session.state.truth).toBe(full.session.state.truth);
    expect(resumed.session.state.suspicion).toEqual(full.session.state.suspicion);
    expect([...resumed.session.state.evidence].sort()).toEqual([...full.session.state.evidence].sort());
  });

  it('simpanan di tengah Bab 6 (papan terbuka, kaset belum diputar) bisa dilanjutkan tanpa menggandakan bukti', () => {
    const game = fresh();
    openPlank(game);
    travel(game, 'ruang_bawah');
    press(game, 'pemutar_raka');
    const parsed = parseSave(serialize(game.session.state, 9), CONTENT);
    if (!parsed.ok) throw new Error(parsed.error);
    const resumed = newGame(parsed.state);
    resumed.session.resume();
    expect(resumed.session.dialogue).toBeNull();
    expect(resumed.session.room.id).toBe('ruang_bawah');
    expect(resumed.session.playRecording('kaset_terakhir_raka')).toBe(true);
    finishDialogues(resumed.session);
    expect(resumed.session.decisionAvailable).toBe(true);
    const ids = resumed.session.state.evidence;
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('simpanan setelah keputusan: Lanjutkan membawa pemain ke layar ending yang sudah tiba, bukan ke keputusan baru', () => {
    const game = fresh();
    playBab6(game, ['gelas']);
    game.session.accuseWith('bima', STRONG_BIMA);
    finishDialogues(game.session);
    expect(decideAndFinish(game, 'buka_kasus')).toBe('kebenaran_terbuka');
    const parsed = parseSave(serialize(game.session.state, 9), CONTENT);
    if (!parsed.ok) throw new Error(parsed.error);
    const resumed = newGame(parsed.state);
    resumed.session.resume();
    expect(resumed.session.decisionAvailable).toBe(false);
    expect(resumed.session.decide('tutup_kasus')).toBeNull();
    expect(resumed.session.arrivedEnding?.id).toBe('kebenaran_terbuka');
  });
});
