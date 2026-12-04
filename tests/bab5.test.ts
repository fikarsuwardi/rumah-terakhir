import { describe, expect, it } from 'vitest';
import dialogBab5 from '../story/dialog/bab5.json';
import { AUDIO_MAP } from '../src/audio/data';
import { AUDIO_PROFILES } from '../src/audio/data';
import { artFor } from '../src/core/artVariant';
import { audioProfileFor } from '../src/core/audioProfile';
import { BALANCE } from '../src/core/balance';
import { checkCondition } from '../src/core/condition';
import { CONTENT, RAW_CONTENT } from '../src/core/content';
import { evaluateEnding } from '../src/core/ending';
import { seededRng } from '../src/core/rng';
import { SAVE_VERSION, parseSave, serialize } from '../src/core/save';
import { GameSession } from '../src/core/session';
import { formatClock } from '../src/core/state';
import { validateContent } from '../src/core/validate';
import type { Condition, GameState } from '../src/core/types';
import { ROOM_ART_IDS } from '../src/game/roomArt';
import { finishDialogues } from './helpers';
import {
  BAB5_STEPS,
  SAVE_V3_BAB5_CARD,
  SAVE_V3_BAB5_CARD_RAKA,
  finishBab4,
  newGame,
  press,
  startBab4,
  startBab5,
  travel,
  type Bab5Step,
  type Game,
} from './playthrough';

const bab5Dialogues = dialogBab5.dialogues as unknown as {
  id: string;
  lines: { speaker: string; text: string; effects?: { type: string; id?: string }[] }[];
}[];
const bab5Evidence = RAW_CONTENT.evidence.filter((e) => e.chapter === 5);
const STRONG = ['permohonan_bima', 'buku_jaga_tahunan'];

/** Urutan acak langkah Bab 5 yang menghormati syarat tiap langkah. */
function randomValidOrder(rng: () => number): Bab5Step[] {
  const left = BAB5_STEPS.slice();
  const done = new Set<string>();
  const order: Bab5Step[] = [];
  while (left.length) {
    const ready = left.filter((s) => (s.needs ?? []).every((n) => done.has(n)));
    const pick = ready[Math.floor(rng() * ready.length)];
    order.push(pick);
    done.add(pick.name);
    left.splice(left.indexOf(pick), 1);
  }
  return order;
}

function runSteps(game: Game, steps: Bab5Step[]): void {
  for (const step of steps) step.run(game);
}

/** Menyelesaikan dialog yang berjalan sambil mencatat setiap baris yang benar-benar tampil. */
function readLines(session: GameSession): string[] {
  const out: string[] = [];
  let guard = 0;
  while (session.locked) {
    const text = session.dialogue?.current?.text;
    if (text) out.push(text);
    session.advance();
    if (++guard > 400) throw new Error('Dialog tidak kunjung selesai');
  }
  return out;
}

/** Sampai kartu Bab 5. `before` dijalankan sebelum kartu ditutup (mis. satu tuduhan). */
function atCard5(before?: (game: Game) => void): Game {
  const game = startBab4();
  finishBab4(game);
  expect(game.session.state.chapter).toBe(5);
  before?.(game);
  return game;
}

/** Menutup kartu Bab 5 dan membaca seluruh dialog pembuka. */
function openBab5(game: Game): string[] {
  game.session.dismissChapterCard(5);
  return readLines(game.session);
}

function accuseWrong(game: Game, suspect: 'raka' | 'pak_hadi'): void {
  const outcome = game.session.accuseWith(suspect, ['catatan_rak_pisau']);
  expect(outcome.kind).toBe('salah');
  finishDialogues(game.session);
}

function accuseRight(game: Game): void {
  expect(game.session.accuseWith('bima', STRONG).kind).toBe('benar');
  finishDialogues(game.session);
}

const COLD_TEXT = 'nama yang salah';
const CALM_TEXT = 'nama yang tepat';
const NEUTRAL_TEXT = 'belum memutuskan';

describe('Bab 5: awal bab', () => {
  it('kartu Bab 5 ditutup: pembuka berjalan sekali, jendela hitam, dan hitungan anak naik dari satu', () => {
    const game = startBab5();
    const { session, events } = game;
    expect(session.state.chapter).toBe(5);
    expect(session.chapter.status).toBe('tersedia');
    expect(session.state.flags.kartu_bab5_ditutup).toBe(true);
    expect(session.state.flags['trigger:bab5_mulai']).toBe(true);
    expect(session.room.id).toBe('ruang_tamu');
    expect(session.locked).toBe(false);
    expect(artFor(session.room, session.state)).toBe('ruang_tamu_gelap');
    // Pagi tidak masuk: jam sudah hampir enam, jendela tetap hitam.
    expect(CONTENT.chapters.find((c) => c.id === 5)).toMatchObject({ status: 'tersedia', startRoom: 'ruang_tamu', startTime: '05:49' });
    expect(session.state.minute).toBeGreaterThanOrEqual(5 * 60 + 40);
    expect(session.state.minute).toBeLessThan(6 * 60 + 15);
    expect(events).toContain('chapter:5:start');
    expect(events).toContain('story:rumah_menghembus');
    expect(events).toContain('story:hitung_2');
    // Menutup kartu lagi tidak mengulang pembuka.
    session.dismissChapterCard(5);
    expect(session.dialogue).toBeNull();
    expect(events.filter((e) => e === 'story:hitung_2')).toHaveLength(1);
  });

  it('sebelum Bab 5 ruangan masih seperti biasa: latar padam, pintu depan terbuka, tanpa kursi kelima', () => {
    const game = startBab4();
    const { session } = game;
    expect(artFor(session.room, session.state)).toBe('teras_fajar');
    travel(game, 'ruang_tamu');
    expect(artFor(session.room, session.state)).toBe('ruang_tamu_padam');
    expect(audioProfileFor(session.room, session.state)).toBe('padam');
    press(game, 'pintu_teras');
    expect(session.room.id).toBe('teras');
  });

  it('pintu depan menahan Arka selama Bab 5, tanpa menguncinya, dan terbuka lagi sesudahnya', () => {
    const game = startBab5();
    const { session } = game;
    expect(session.interact('pintu_teras')).toBe(true);
    expect(session.dialogue?.def.id).toBe('pintu_teras_bab5');
    finishDialogues(session);
    expect(session.room.id).toBe('ruang_tamu');
    // Rumah tidak menutup jalan ke dalam: tangga tetap terbuka.
    press(game, 'ke_tangga');
    expect(session.room.id).toBe('tangga');
    runSteps(game, BAB5_STEPS);
    expect(session.state.chapter).toBe(6);
    travel(game, 'ruang_tamu');
    press(game, 'pintu_teras');
    expect(session.room.id).toBe('teras');
  });
});

describe('Bab 5: lorong yang memanjang', () => {
  it('menuju dapur butuh tiga langkah di lorong: hitungan naik, pintu menutup di belakang, lalu dapur tertata untuk lima orang', () => {
    const game = startBab5();
    const { session, events } = game;
    travel(game, 'lorong');
    expect(artFor(session.room, session.state)).toBe('lorong_panjang');

    expect(session.interact('ke_dapur')).toBe(true);
    expect(session.dialogue?.def.id).toBe('lorong_panjang_1');
    finishDialogues(session);
    expect(session.room.id).toBe('lorong');
    expect(events).toContain('story:lorong_memanjang');

    expect(session.interact('ke_dapur')).toBe(true);
    expect(session.dialogue?.def.id).toBe('lorong_panjang_2');
    finishDialogues(session);
    expect(session.room.id).toBe('lorong');
    expect(events).toContain('story:pintu_belakang_tutup');
    expect(events).toContain('story:hitung_7');

    expect(session.interact('ke_dapur')).toBe(true);
    expect(session.dialogue?.def.id).toBe('lorong_panjang_3');
    finishDialogues(session);
    expect(session.room.id).toBe('dapur');
    expect(session.state.flags.lorong_ditempuh).toBe(true);
    expect(artFor(session.room, session.state)).toBe('dapur_tamu');

    // Lorong hanya panjang sekali: pulang dan kembali langsung sampai.
    press(game, 'dapur_ke_lorong');
    expect(artFor(session.room, session.state)).toBe('lorong_padam');
    expect(session.interact('ke_dapur')).toBe(true);
    expect(session.dialogue).toBeNull();
    expect(session.room.id).toBe('dapur');
  });

  it('meja lima piring harus dilihat dulu sebelum kursi kelima bisa diperiksa', () => {
    const game = startBab5();
    const { session } = game;
    travel(game, 'dapur');
    expect(session.visibleHotspots().map((h) => h.id)).toContain('meja_makan');
    expect(session.visibleHotspots().map((h) => h.id)).not.toContain('kursi_tamu');
    expect(session.interact('meja_makan')).toBe(true);
    expect(session.dialogue?.def.id).toBe('meja_lima');
    finishDialogues(session);
    expect(session.visibleHotspots().map((h) => h.id)).toContain('kursi_tamu');
    // Memeriksa meja lagi hanya mengingatkan, tidak mengulang kejadian.
    expect(session.interact('meja_makan')).toBe(true);
    expect(session.dialogue?.def.id).toBe('meja_lima_2');
    finishDialogues(session);
    expect(session.state.evidence).not.toContain('ingatan_kursi_tamu');
  });
});

describe('Bab 5: gerbang petunjuk, tidak ada jalan buntu', () => {
  it('telepon, meja rias, rak buku, dan dinding hitungan memberi dialog lama sampai syaratnya terpenuhi', () => {
    const game = startBab5();
    const { session } = game;
    travel(game, 'lorong');
    expect(session.interact('telepon_lorong')).toBe(true);
    expect(session.dialogue?.def.id).toBe('telepon_lorong_2');
    finishDialogues(session);
    expect(session.state.evidence).not.toContain('ingatan_ibu_menelepon');

    BAB5_STEPS[0].run(game);
    travel(game, 'kamar_nadia');
    for (const [hotspot, dialogue] of [
      ['meja_rias_nadia', 'bedak_nadia'],
      ['rak_buku_nadia', 'halaman_robek'],
    ] as const) {
      expect(session.interact(hotspot)).toBe(true);
      expect(session.dialogue?.def.id, hotspot).not.toBe(dialogue);
      finishDialogues(session);
    }
    BAB5_STEPS[1].run(game);

    travel(game, 'ruang_rahasia');
    expect(session.interact('coretan_dinding')).toBe(true);
    expect(session.dialogue?.def.id).not.toBe('hitungan_dinding');
    finishDialogues(session);
    BAB5_STEPS[2].run(game);
    travel(game, 'ruang_rahasia');
    expect(session.interact('coretan_dinding')).toBe(true);
    // Satu dari dua bukti kamar Nadia belum cukup.
    expect(session.dialogue?.def.id).not.toBe('hitungan_dinding');
    finishDialogues(session);
    expect(session.state.chapter).toBe(5);
  });

  it('telepon Bu Santosa baru bicara setelah kursi kelima, dan tiap dialog menunjuk ke tempat berikutnya', () => {
    const game = startBab5();
    BAB5_STEPS[0].run(game);
    const { session } = game;
    travel(game, 'lorong');
    expect(session.interact('telepon_lorong')).toBe(true);
    expect(session.dialogue?.def.id).toBe('telepon_ibu');
    const lines = readLines(session);
    expect(session.state.evidence).toContain('ingatan_ibu_menelepon');
    expect(lines.join(' ')).toContain('Nadia');
    // Setelah itu telepon kembali ke dialog lama, bukan memutar ingatan lagi.
    expect(session.interact('telepon_lorong')).toBe(true);
    expect(session.dialogue?.def.id).toBe('telepon_lorong_2');
    finishDialogues(session);
  });
});

describe('Bab 5: alur penuh', () => {
  it('dari kartu Bab 5 sampai kartu Bab 6: lima bukti, kebenaran 91, Bima tetap tertinggi, Raka tetap ambigu', () => {
    const game = startBab5();
    const { session, events } = game;
    expect(session.state.truth).toBe(84);
    runSteps(game, BAB5_STEPS);
    expect(session.state.chapter).toBe(6);
    expect(session.chapter.status).toBe('tersedia');
    expect(session.state.flags.bab5_selesai).toBe(true);
    expect(session.locked).toBe(false);
    expect(bab5Evidence).toHaveLength(5);
    for (const e of bab5Evidence) expect(session.state.evidence, e.id).toContain(e.id);
    expect(session.state.evidence).toHaveLength(30 + 5);
    // Anggaran kebenaran Bab 5: enam sampai delapan poin.
    const budget = bab5Evidence.reduce((n, e) => n + (e.truth ?? 0), 0);
    expect(budget).toBe(7);
    expect(budget).toBeGreaterThanOrEqual(6);
    expect(budget).toBeLessThanOrEqual(8);
    expect(session.state.truth).toBe(91);
    expect(session.state.suspicion).toEqual({ raka: 11, bima: 16, pak_hadi: 3 });
    expect(session.state.accusations).toEqual([]);
    // Pertanyaan terbuka untuk Bab 6 tidak dijawab.
    expect(session.state.flags.raka_terlibat).toBeUndefined();
    expect(session.state.flags.raka_hidup).toBeUndefined();
    expect(events).toContain('chapter:6:start');
    expect(events.filter((e) => e === 'chapter:6:start')).toHaveLength(1);
    expect(events).toContain('story:hampir_kebenaran');
    expect(events).toContain('story:ketukan_tolong');
    // Bab berakhir di ruang di bawah tangga, tempat Bab 6 dimulai.
    expect(session.room.id).toBe('ruang_rahasia');
    expect(formatClock(session.state.minute)).toMatch(/^06\.[0-5]\d$/);
  });

  it('urutan acak yang sah menghasilkan skor yang sama persis, tanpa jalan buntu', () => {
    const rng = seededRng(5505);
    for (let run = 0; run < 25; run++) {
      const order = randomValidOrder(rng);
      const game = startBab5();
      const label = order.map((o) => o.name).join(',');
      for (const step of order) {
        expect(game.session.state.chapter, `${label} sebelum ${step.name}`).toBe(5);
        step.run(game);
      }
      expect(game.session.state.chapter, label).toBe(6);
      expect(game.session.state.truth, label).toBe(91);
      expect(game.session.state.suspicion, label).toEqual({ raka: 11, bima: 16, pak_hadi: 3 });
      expect(game.session.state.evidence, label).toHaveLength(35);
      expect(game.events.filter((e) => e === 'chapter:6:start'), label).toHaveLength(1);
    }
  });

  it('simpanan di awal Bab 6 (kartu Bab 6 tersedia) langsung Lanjutkan ke pembuka Bab 6', () => {
    const game = startBab5();
    runSteps(game, BAB5_STEPS);
    const parsed = parseSave(serialize(game.session.state, 1), CONTENT);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.state.chapter).toBe(6);
    expect(parsed.state.truth).toBe(91);
    const resumed = new GameSession(CONTENT, parsed.state);
    resumed.resume();
    expect(resumed.chapter.status).toBe('tersedia');
    expect(resumed.dialogue?.def.id).toBe('bab6_mulai');
  });

  it('ambang ending disetel ulang di Bab 6 dan tanpa keputusan ending tetap Rumah Menang', () => {
    expect(BALANCE.truthOpenMin).toBe(75);
    expect(BALANCE.truthSecretMin).toBe(85);
    const game = startBab5();
    runSteps(game, BAB5_STEPS);
    expect(evaluateEnding(game.session.state, CONTENT.evidence).id).toBe('rumah_menang');
  });

  it('bukti Bab 5 hanya ingatan dan satu catatan, dan hanya yang menunjuk Bima menambah kecurigaan', () => {
    const kinds = bab5Evidence.map((e) => e.kind).sort();
    expect(kinds).toEqual(['catatan', 'ingatan', 'ingatan', 'ingatan', 'ingatan']);
    for (const e of bab5Evidence) expect(e.truth ?? 0, e.id).toBeGreaterThan(0);
    const leads = bab5Evidence.flatMap((e) => Object.entries(e.leads ?? {}));
    expect(leads).toEqual([['bima', 2]]);
  });

  it('halaman robek menunjuk bahwa rekaman terakhir ada dan di mana mencarinya, tanpa memutarnya', () => {
    const page = bab5Evidence.find((e) => e.id === 'catatan_halaman_robek');
    expect(page?.text).toContain('di bawah');
    expect(page?.text).toContain('kaset');
    expect(page?.recording).toBeUndefined();
    // Rekaman terakhir Raka adalah milik Bab 6: Bab 5 sendiri tidak punya rekaman yang bisa diputar.
    expect(RAW_CONTENT.evidence.filter((e) => e.chapter === 5 && e.recording)).toHaveLength(0);
  });
});

describe('Bab 5: rumah memihak ingatan', () => {
  it('tanpa tuduhan rumah menunggu: profil "sisi", pembuka netral', () => {
    const game = atCard5();
    const lines = openBab5(game).join(' ');
    expect(lines).toContain(NEUTRAL_TEXT);
    expect(lines).not.toContain(COLD_TEXT);
    expect(lines).not.toContain(CALM_TEXT);
    expect(audioProfileFor(game.session.room, game.session.state)).toBe('sisi');
    for (const id of ['tangga', 'lorong', 'dapur', 'lantai_atas', 'kamar_raka', 'ruang_kerja', 'kamar_nadia']) {
      expect(audioProfileFor(CONTENT.rooms[id], game.session.state), id).toBe('sisi');
    }
  });

  it('Raka pernah dituduh: rumah lebih dingin, dan jalan ke ending bab tetap terbuka', () => {
    const game = atCard5((g) => accuseWrong(g, 'raka'));
    expect(game.session.state.truth).toBe(64);
    const lines = openBab5(game).join(' ');
    expect(lines).toContain(COLD_TEXT);
    expect(lines).not.toContain(CALM_TEXT);
    expect(lines).not.toContain(NEUTRAL_TEXT);
    expect(audioProfileFor(game.session.room, game.session.state)).toBe('sisi_dingin');
    expect(game.events).toContain('story:sisi_dingin');
    runSteps(game, BAB5_STEPS);
    expect(game.session.state.chapter).toBe(6);
    // Hukuman hanya yang sudah terjadi di Bab 4: Bab 5 sendiri tidak menambah apa pun.
    expect(game.session.state.truth).toBe(64 + 7);
    expect(game.session.state.evidence).toHaveLength(35);
  });

  it('Pak Hadi pernah dituduh juga membuat rumah dingin', () => {
    const game = atCard5((g) => accuseWrong(g, 'pak_hadi'));
    openBab5(game);
    expect(audioProfileFor(game.session.room, game.session.state)).toBe('sisi_dingin');
  });

  it('Bima disebut dengan benar: rumah tenang, dan tidak ada hukuman tambahan', () => {
    const game = atCard5(accuseRight);
    expect(game.session.state.truth).toBe(89);
    const lines = openBab5(game).join(' ');
    expect(lines).toContain(CALM_TEXT);
    expect(lines).not.toContain(COLD_TEXT);
    expect(audioProfileFor(game.session.room, game.session.state)).toBe('sisi_tenang');
    expect(game.events).toContain('story:sisi_tenang');
    runSteps(game, BAB5_STEPS);
    expect(game.session.state.chapter).toBe(6);
    expect(game.session.state.truth).toBe(96);
  });

  it('kebohongan yang pernah diucapkan menang atas kebenaran: Raka lalu Bima tetap dingin', () => {
    const game = atCard5((g) => {
      accuseWrong(g, 'raka');
      accuseRight(g);
    });
    expect(game.session.state.truth).toBe(84 - 20 + 5);
    const lines = openBab5(game).join(' ');
    expect(lines).toContain(COLD_TEXT);
    expect(lines).not.toContain(CALM_TEXT);
    expect(audioProfileFor(game.session.room, game.session.state)).toBe('sisi_dingin');
    runSteps(game, BAB5_STEPS);
    expect(game.session.state.chapter).toBe(6);
  });

  it('menyebut nama di tengah Bab 5 menggeser sikap rumah mulai dari saat itu, termasuk penutup bab', () => {
    const game = startBab5();
    const { session } = game;
    expect(audioProfileFor(session.room, session.state)).toBe('sisi');
    BAB5_STEPS[0].run(game);
    accuseWrong(game, 'raka');
    expect(audioProfileFor(session.room, session.state)).toBe('sisi_dingin');
    // Penutup bab membaca keadaan sekarang, bukan keadaan saat bab dimulai.
    const closing: string[] = [];
    const orig = session.advance.bind(session);
    session.advance = () => {
      const text = session.dialogue?.current?.text;
      if (text && session.dialogue?.def.id === 'bab5_akhir') closing.push(text);
      orig();
    };
    runSteps(game, BAB5_STEPS.slice(1));
    expect(closing.join(' ')).toContain('Dingin di rumah itu');
    expect(closing.join(' ')).not.toContain('Rumah tidak bersuara lagi');
    expect(session.state.chapter).toBe(6);
  });

  it('ruang di bawah tangga dan rumah Pak Hadi tidak ikut memihak, dan lukisan tidak berubah menurut tuduhan', () => {
    const game = atCard5((g) => accuseWrong(g, 'raka'));
    openBab5(game);
    expect(audioProfileFor(CONTENT.rooms.ruang_rahasia, game.session.state)).toBe('rahasia');
    expect(audioProfileFor(CONTENT.rooms.rumah_hadi, game.session.state)).toBe('hadi');
    expect(audioProfileFor(CONTENT.rooms.teras, game.session.state)).toBe('luar');
    expect(artFor(CONTENT.rooms.ruang_tamu, game.session.state)).toBe('ruang_tamu_gelap');
  });
});

describe('Bab 5: suara', () => {
  it('hitungan anak naik sepanjang bab dan tidak pernah sampai enam puluh', () => {
    const game = startBab5();
    runSteps(game, BAB5_STEPS);
    const order = ['story:hitung_2', 'story:hitung_7', 'story:hitung_12', 'story:hitung_28', 'story:hitung_41', 'story:hitung_banyak', 'story:hitung_59'];
    const positions = order.map((id) => game.events.indexOf(id));
    expect(positions.every((p) => p >= 0)).toBe(true);
    // hitung_7 hanya terjadi saat lorong ditempuh, setelah pembuka.
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
    const text = bab5Dialogues.flatMap((d) => d.lines.map((l) => l.text)).join(' ');
    expect(text).toContain('Lima puluh sembilan');
    expect(text).not.toMatch(/Enam puluh\./);
    expect(AUDIO_MAP.events['story:hitung_59']).toBeTruthy();
  });

  it('hitungan: kemajuan jam, keheningan 2 sampai 3 detik, dan tiga ketukan "tolong" dari bawah memakai ketukan, bukan ketuk', () => {
    const game = startBab5();
    runSteps(game, BAB5_STEPS);
    expect(game.silences.length).toBeGreaterThanOrEqual(2);
    for (const d of game.silences) {
      expect(d).toBeGreaterThanOrEqual(2);
      expect(d).toBeLessThanOrEqual(3);
    }
    const tolong = AUDIO_MAP.events['story:ketukan_tolong'];
    expect(tolong.steps).toHaveLength(1);
    expect(tolong.steps[0]).toMatchObject({ type: 'play', sound: 'ketukan', direction: 'bawah' });
    // Kode ketukan di ingatan Nadia: satu ketukan memakai ketuk.
    expect(AUDIO_MAP.events['story:ketuk_meja'].steps[0]).toMatchObject({ sound: 'ketuk' });
    // Hening dulu, lalu napas rumah.
    const breath = AUDIO_MAP.events['story:rumah_menghembus'].steps;
    expect(breath[0].type).toBe('silence');
    expect(breath[1]).toMatchObject({ type: 'play', sound: 'hembus_rumah' });
    const lastSilence = AUDIO_MAP.events['story:hampir_kebenaran'].steps[0];
    expect(lastSilence).toMatchObject({ type: 'silence', duration: 3 });
  });

  it('semua peristiwa yang dipancarkan dialog Bab 5 punya suara di peta audio, pelan, dan tidak ada ledakan', () => {
    const ids = new Set<string>();
    for (const d of bab5Dialogues) {
      for (const l of d.lines) for (const e of l.effects ?? []) if (e.type === 'event' && e.id) ids.add(e.id);
    }
    expect(ids.size).toBeGreaterThan(20);
    for (const id of ids) {
      const def = AUDIO_MAP.events[id];
      expect(def, id).toBeTruthy();
      for (const step of def.steps) {
        if (step.type === 'play') expect(step.volume, id).toBeLessThanOrEqual(0.3);
      }
    }
  });

  it('suara baru dikenal, dan tiga profil memihak valid, berkolam sendiri, dan hanya dipasang di ruangan dalam', () => {
    for (const name of ['sisi', 'sisi_dingin', 'sisi_tenang']) {
      const profile = AUDIO_PROFILES.profiles[name];
      expect(profile, name).toBeTruthy();
      expect(profile.pool, name).toBe(name === 'sisi' ? 'sisi_malam' : name);
      // Hujan sudah berhenti sejak akhir Bab 4.
      expect(profile.layers.hujan ?? 0, name).toBe(0);
    }
    const poolSounds = new Set(Object.values(AUDIO_PROFILES.pools).flatMap((p) => p.map((e) => e.sound)));
    expect(poolSounds.has('hembus_rumah')).toBe(true);
    expect(poolSounds.has('dentang_piring')).toBe(true);
    const wired = RAW_CONTENT.rooms.filter((r) => (r.audioVariants ?? []).some((v) => v.profile === 'sisi_dingin')).map((r) => r.id);
    expect(wired.sort()).toEqual(['dapur', 'kamar_nadia', 'kamar_raka', 'lantai_atas', 'lorong', 'ruang_kerja', 'ruang_tamu', 'tangga']);
  });

  it('kalimat "Kamu sudah dengar?" tidak diucapkan utuh di Bab 5', () => {
    const texts = [
      ...bab5Dialogues.flatMap((d) => d.lines.map((l) => l.text)),
      ...bab5Evidence.map((e) => e.text),
      ...bab5Evidence.map((e) => e.summary),
    ];
    for (const t of texts) expect(t.toLowerCase().replace(/\s+/g, ' ')).not.toContain('kamu sudah dengar');
  });

  it('tak ada monster, sosok, atau serangan di teks Bab 5: rumah hanya memperdengarkan dan menutup jalan', () => {
    const text = [...bab5Dialogues.flatMap((d) => d.lines.map((l) => l.text)), ...bab5Evidence.map((e) => e.text)].join(' ').toLowerCase();
    for (const word of ['monster', 'hantu', 'menyerang arka', 'menerkam', 'jeritan', 'darah menetes']) {
      expect(text, word).not.toContain(word);
    }
  });
});

describe('Bab 5: syarat anyFlags dan validasi', () => {
  const base = { flags: { a: true }, chapter: 5, evidence: [], truth: 0 } as unknown as GameState;

  it('anyFlags terpenuhi bila paling sedikit satu flag true, dan bergabung dengan syarat lain secara DAN', () => {
    const cond: Condition = { anyFlags: ['a', 'b'] };
    expect(checkCondition(cond, base)).toBe(true);
    expect(checkCondition({ anyFlags: ['b', 'c'] }, base)).toBe(false);
    expect(checkCondition({ anyFlags: [] }, base)).toBe(false);
    expect(checkCondition({ anyFlags: ['a'], notFlags: ['a'] }, base)).toBe(false);
    expect(checkCondition({ anyFlags: ['a'], chapterMin: 6 }, base)).toBe(false);
    expect(checkCondition(undefined, base)).toBe(true);
  });

  it('validasi menolak flag papan yang tidak dikenal di anyFlags', () => {
    const raw = structuredClone(RAW_CONTENT);
    raw.rooms[0].hotspots[0].interactions[0].when = { anyFlags: ['papan_tidak_ada_selesai'] };
    const problems = validateContent(raw, { artIds: ROOM_ART_IDS, audioProfileIds: Object.keys(AUDIO_PROFILES.profiles) });
    expect(problems.some((p) => p.includes('papan_tidak_ada_selesai'))).toBe(true);
  });

  it('data Bab 5 yang sebenarnya valid dan tiga lukisan baru terdaftar', () => {
    expect(validateContent(RAW_CONTENT, { artIds: ROOM_ART_IDS, audioProfileIds: Object.keys(AUDIO_PROFILES.profiles) })).toEqual([]);
    for (const id of ['ruang_tamu_gelap', 'lorong_panjang', 'dapur_tamu']) expect(ROOM_ART_IDS).toContain(id);
  });

  it('hotspot baru tidak bertumpuk dengan hotspot lain di dapur', () => {
    const dapur = RAW_CONTENT.rooms.find((r) => r.id === 'dapur');
    const kursi = dapur?.hotspots.find((h) => h.id === 'kursi_tamu');
    expect(kursi).toBeTruthy();
    if (!dapur || !kursi) return;
    for (const other of dapur.hotspots) {
      if (other.id === kursi.id) continue;
      const overlap = kursi.x < other.x + other.w && other.x < kursi.x + kursi.w && kursi.y < other.y + other.h && other.y < kursi.y + kursi.h;
      expect(overlap, `kursi_tamu menimpa ${other.id}`).toBe(false);
    }
  });
});

describe('Bab 5: lanjutan simpanan 0.5.0', () => {
  it('SAVE_VERSION tetap 3: Bab 5 hanya menambah flag, bukti, dan efek, tanpa field baru', () => {
    expect(SAVE_VERSION).toBe(3);
  });

  it('simpanan 0.5.0 di kartu Bab 5 dimuat utuh', () => {
    const parsed = parseSave(SAVE_V3_BAB5_CARD, CONTENT);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    const { state } = parsed;
    expect(state.chapter).toBe(5);
    expect(state.roomId).toBe('ruang_tamu');
    expect(state.evidence).toHaveLength(30);
    expect(state.truth).toBe(84);
    expect(state.suspicion).toEqual({ raka: 11, bima: 14, pak_hadi: 3 });
    expect(state.accusations).toEqual([]);
    expect(state.flags.bab4_selesai).toBe(true);
    expect(state.flags.kartu_bab5_ditutup).toBeUndefined();
    expect(Object.keys(state.board)).toEqual(['fase1', 'fase2', 'fase3']);
  });

  it('Lanjutkan langsung masuk ke isi Bab 5 sampai kartu Bab 6', () => {
    const parsed = parseSave(SAVE_V3_BAB5_CARD, CONTENT);
    if (!parsed.ok) throw new Error(parsed.error);
    const game = newGame(parsed.state);
    const { session } = game;
    session.resume();
    // Bab 5 sudah bisa dimainkan, jadi dialog pembuka langsung berjalan tanpa kartu.
    expect(session.chapter.status).toBe('tersedia');
    expect(session.dialogue?.def.id).toBe('bab5_mulai');
    finishDialogues(session);
    expect(session.room.id).toBe('ruang_tamu');
    expect(artFor(session.room, session.state)).toBe('ruang_tamu_gelap');
    runSteps(game, BAB5_STEPS);
    expect(session.state.chapter).toBe(6);
    expect(session.state.truth).toBe(91);
    expect(session.state.suspicion).toEqual({ raka: 11, bima: 16, pak_hadi: 3 });
    expect(game.events).toContain('chapter:6:start');
  });

  it('simpanan di tengah Bab 5 bisa dilanjutkan dan tidak menggandakan bukti', () => {
    const game = startBab5();
    runSteps(game, BAB5_STEPS.filter((s) => ['kursi', 'telepon'].includes(s.name)));
    const parsed = parseSave(serialize(game.session.state, 9), CONTENT);
    if (!parsed.ok) throw new Error(parsed.error);
    const resumed = newGame(parsed.state);
    resumed.session.resume();
    expect(resumed.session.dialogue).toBeNull();
    runSteps(resumed, BAB5_STEPS.filter((s) => !['kursi', 'telepon'].includes(s.name)));
    expect(resumed.session.state.chapter).toBe(6);
    expect(resumed.session.state.truth).toBe(91);
    expect(resumed.session.state.evidence).toHaveLength(35);
  });

  it('seluruh alur Bab 1 sampai Bab 5 tanpa simpanan memberi hasil yang sama dengan simpanan 0.5.0', () => {
    const full = startBab5();
    runSteps(full, BAB5_STEPS);
    const fixture = parseSave(SAVE_V3_BAB5_CARD, CONTENT);
    if (!fixture.ok) throw new Error(fixture.error);
    const resumed = newGame(fixture.state);
    resumed.session.resume();
    finishDialogues(resumed.session);
    runSteps(resumed, BAB5_STEPS);
    expect(resumed.session.state.truth).toBe(full.session.state.truth);
    expect(resumed.session.state.suspicion).toEqual(full.session.state.suspicion);
    expect([...resumed.session.state.evidence].sort()).toEqual([...full.session.state.evidence].sort());
  });

  it('simpanan 0.5.0 yang sudah menyebut Bima dengan benar menjadi tenang saat dilanjutkan', () => {
    const parsed = parseSave(SAVE_V3_BAB5_CARD, CONTENT);
    if (!parsed.ok) throw new Error(parsed.error);
    const game = newGame(parsed.state);
    // Tuduhan dari panel Tersangka bisa dilakukan di kartu bab, sebelum Lanjutkan.
    accuseRight(game);
    expect(game.session.state.truth).toBe(89);
    game.session.resume();
    const lines = readLines(game.session).join(' ');
    expect(lines).toContain(CALM_TEXT);
    expect(audioProfileFor(game.session.room, game.session.state)).toBe('sisi_tenang');
    runSteps(game, BAB5_STEPS);
    expect(game.session.state.chapter).toBe(6);
    expect(game.session.state.truth).toBe(96);
  });

  it('simpanan 0.5.0 yang pernah menuduh Raka secara salah (kebenaran 64) dilanjutkan dengan rumah yang dingin', () => {
    const parsed = parseSave(SAVE_V3_BAB5_CARD_RAKA, CONTENT);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.state.chapter).toBe(5);
    expect(parsed.state.truth).toBe(64);
    expect(parsed.state.accusations).toEqual(['raka']);
    expect(parsed.state.flags['accused:raka']).toBe(true);
    const game = newGame(parsed.state);
    game.session.resume();
    expect(game.session.dialogue?.def.id).toBe('bab5_mulai');
    const lines = readLines(game.session).join(' ');
    expect(lines).toContain(COLD_TEXT);
    expect(audioProfileFor(game.session.room, game.session.state)).toBe('sisi_dingin');
    runSteps(game, BAB5_STEPS);
    expect(game.session.state.chapter).toBe(6);
    expect(game.session.state.truth).toBe(71);
  });
});
