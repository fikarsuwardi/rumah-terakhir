import { describe, expect, it } from 'vitest';
import dialogBab2 from '../story/dialog/bab2.json';
import { artFor } from '../src/core/artVariant';
import { CONTENT } from '../src/core/content';
import { seededRng } from '../src/core/rng';
import { parseSave } from '../src/core/save';
import { GameSession } from '../src/core/session';
import { formatClock } from '../src/core/state';
import { finishDialogues } from './helpers';
import {
  BAB2_STEPS,
  DOORS,
  SAVE_V2_BAB2_CARD,
  doBab2Step,
  newGame,
  playBab1,
  press,
  start,
  travel,
  type Bab2Step,
  type Game,
} from './playthrough';

/** Permainan baru yang sudah menamatkan Bab 1 dan berdiri di kaki tangga pukul 03.13 (awal Bab 2). */
function atBab2(): Game {
  const game = start();
  playBab1(game);
  expect(game.session.state.chapter).toBe(2);
  return game;
}

/** Memainkan semua langkah Bab 2 menurut urutan yang diberikan. */
function playSteps(game: Game, steps: Bab2Step[]): void {
  for (const step of steps) doBab2Step(game, step);
}

/** Urutan acak yang tetap menghormati syarat (kunci sebelum kamar Nadia, buku harian sebelum panel). */
function randomValidOrder(rng: () => number): Bab2Step[] {
  const left = BAB2_STEPS.slice();
  const done = new Set<string>();
  const order: Bab2Step[] = [];
  while (left.length) {
    const ready = left.filter((s) => (s.needs ?? []).every((n) => done.has(n)));
    const pick = ready[Math.floor(rng() * ready.length)];
    order.push(pick);
    done.add(pick.name);
    left.splice(left.indexOf(pick), 1);
  }
  return order;
}

describe('Bab 2: tata letak dan gerbang petunjuk', () => {
  it('kaki tangga membuka jalan ke lantai atas hanya sejak Bab 2', () => {
    const game = start();
    press(game, 'pintu_depan');
    travel(game, 'tangga');
    expect(game.session.visibleHotspots().map((h) => h.id)).not.toContain('tangga_naik');
    const later = atBab2();
    expect(later.session.visibleHotspots().map((h) => h.id)).toContain('tangga_naik');
  });

  it('naik tangga pertama kali memberi dialog, lalu pintu membawa langsung ke lorong atas', () => {
    const game = atBab2();
    game.session.interact('tangga_naik');
    expect(game.session.dialogue?.def.id).toBe('atas_masuk');
    finishDialogues(game.session);
    expect(game.session.room.id).toBe('lantai_atas');
    expect(game.session.visibleHotspots().map((h) => h.id).sort()).toEqual([
      'atas_ke_tangga',
      'pintu_kamar_raka',
      'pintu_ruang_kerja',
      'telepon_atas',
    ]);
    press(game, 'atas_ke_tangga');
    expect(game.session.room.id).toBe('tangga');
    game.session.interact('tangga_naik');
    expect(game.session.dialogue).toBeNull();
    expect(game.session.room.id).toBe('lantai_atas');
  });

  it('kamar Raka dan ruang kerja dibuka dengan satu dialog, lalu bisa dilalui bolak-balik', () => {
    const game = atBab2();
    travel(game, 'kamar_raka');
    expect(game.events).toContain('story:buka_kamar_raka');
    travel(game, 'ruang_kerja');
    travel(game, 'kamar_raka');
    travel(game, 'lantai_atas');
    expect(game.session.state.visited).toEqual(
      expect.arrayContaining(['lantai_atas', 'kamar_raka', 'ruang_kerja']),
    );
  });

  it('gerbang petunjuk: kamar Nadia terkunci, kunci hanya ketemu lewat foto asli dan jam besar', () => {
    const game = atBab2();
    travel(game, 'lorong');
    game.session.interact('pintu_kamar_nadia');
    expect(game.session.dialogue?.def.id).toBe('kamar_nadia_3');
    finishDialogues(game.session);
    expect(game.session.room.id).toBe('lorong');

    // Tanpa foto asli, jam besar tidak membuka apa-apa.
    travel(game, 'ruang_tamu');
    game.session.interact('jam_besar');
    expect(game.session.dialogue?.def.id).not.toBe('jam_kunci');
    finishDialogues(game.session);
    expect(game.session.state.flags.kunci_nadia_ditemukan).toBeUndefined();

    // Kursi makan hanya umpan: tidak memberi kunci.
    press(game, 'foto_keluarga');
    expect(game.session.state.evidence).toContain('foto_asli_keluarga');
    travel(game, 'dapur');
    press(game, 'kursi_makan');
    expect(game.session.state.flags.kunci_nadia_ditemukan).toBeUndefined();

    travel(game, 'ruang_tamu');
    press(game, 'jam_besar');
    expect(game.session.state.flags.kunci_nadia_ditemukan).toBe(true);
    travel(game, 'lorong');
    game.session.interact('pintu_kamar_nadia');
    expect(game.session.dialogue?.def.id).toBe('nadia_kunci_pintu');
    finishDialogues(game.session);
    expect(game.session.room.id).toBe('kamar_nadia');
    expect(game.events).toContain('story:kunci_kamar_nadia');
    // Setelah dibuka, pintu langsung membawa masuk.
    press(game, 'kamar_nadia_ke_lorong');
    game.session.interact('pintu_kamar_nadia');
    expect(game.session.dialogue).toBeNull();
    expect(game.session.room.id).toBe('kamar_nadia');
  });

  it('ruang di bawah tangga hanya terbuka setelah buku harian Nadia ditemukan', () => {
    const game = atBab2();
    travel(game, 'tangga');
    game.session.interact('panel_bawah_tangga');
    expect(game.session.state.flags.ruang_rahasia_dibuka).toBeUndefined();
    finishDialogues(game.session);
    expect(game.session.room.id).toBe('tangga');

    const steps = BAB2_STEPS.filter((s) => ['foto', 'kunci', 'buku'].includes(s.name));
    playSteps(game, steps);
    travel(game, 'ruang_rahasia');
    expect(game.session.state.flags.ruang_rahasia_dibuka).toBe(true);
    expect(game.events).toContain('story:panel_terbuka');
    expect(game.events).toContain('story:dekat_ruang_rahasia');
    expect(game.session.visibleHotspots().map((h) => h.id).sort()).toEqual([
      'coretan_dinding',
      'kotak_dokumen',
      'rahasia_ke_tangga',
      'selimut_lantai',
    ]);
    expect(game.session.visibleLights().length).toBeGreaterThan(0);
  });

  it('setiap pintu punya jalan pulang, dan peta pintu uji sama dengan data ruangan', () => {
    for (const room of Object.values(CONTENT.rooms)) {
      const doors = DOORS[room.id];
      expect(doors, `DOORS tidak punya ${room.id}`).toBeTruthy();
      for (const hotspotId of Object.values(doors)) {
        expect(room.hotspots.some((h) => h.id === hotspotId), `${room.id} tidak punya ${hotspotId}`).toBe(true);
      }
    }
  });
});

describe('Bab 2: rekaman', () => {
  it('rekaman hanya bisa diputar setelah dimiliki dan setelah pemutar kaset ditemukan', () => {
    const game = atBab2();
    const { session } = game;
    expect(session.recordingStatus('rekaman_ayah')).toBeNull();
    expect(session.recordingStatus('buku_harian_nadia')).toBeNull();
    expect(session.playRecording('rekaman_ayah')).toBe(false);

    // Kaset keluarga sudah ada di tangan, tetapi pemutarnya belum ketemu: petunjuk tampil.
    playSteps(game, BAB2_STEPS.filter((s) => ['foto', 'kunci', 'kaset'].includes(s.name)));
    const locked = session.recordingStatus('kaset_keluarga');
    expect(locked?.playable).toBe(false);
    expect(locked?.hint).toMatch(/pemutar/i);
    expect(session.playRecording('kaset_keluarga')).toBe(false);

    doBab2Step(game, BAB2_STEPS.find((s) => s.name === 'meja_kerja') as Bab2Step);
    expect(session.recordingStatus('kaset_keluarga')).toMatchObject({ playable: true, heard: false });
    expect(session.recordingStatus('rekaman_ayah')).toMatchObject({ playable: true, heard: false });
  });

  it('memutar rekaman: teks tampil sebagai subtitle, suara mengikuti baris, flag didengar terisi', () => {
    const game = atBab2();
    playSteps(game, BAB2_STEPS.filter((s) => ['meja_kerja'].includes(s.name)));
    const { session, events, plays } = game;
    const before = events.length;
    expect(session.playRecording('rekaman_ayah')).toBe(true);
    expect(session.dialogue?.def.id).toBe('rekaman_ayah_putar');
    // Pemutar tidak bisa dipicu dua kali selagi dialog berjalan.
    expect(session.playRecording('rekaman_ayah')).toBe(false);
    const speakers = new Set<string>();
    while (session.locked) {
      const line = session.dialogue?.current;
      if (line) speakers.add(line.speaker);
      session.advance();
    }
    expect(speakers.has('rek_pak_santosa')).toBe(true);
    expect(speakers.has('rek_raka')).toBe(true);
    expect(session.state.flags.rekaman_ayah_didengar).toBe(true);
    const fresh = events.slice(before);
    expect(fresh[0]).toBe('recording:start:rekaman_ayah');
    expect(fresh).toContain('story:kaset_pria');
    expect(fresh).toContain('story:kaset_ketukan');
    expect(fresh).toContain('story:kaset_berhenti');
    // Rumah menjawab sesudahnya: keheningan lalu ketukan dari bawah lantai.
    expect(fresh).toContain('story:ketukan_dari_bawah');
    expect(fresh.indexOf('story:ketukan_dari_bawah')).toBeGreaterThan(fresh.indexOf('story:kaset_berhenti'));
    const sounds = plays.map((p) => p.sound);
    expect(sounds).toContain('kaset_putar');
    expect(sounds).toContain('kaset_pria');
    expect(sounds).toContain('kaset_berhenti');
  });

  it('mendengar ulang tidak menambah waktu dan tidak mengulang kejadian di dunia nyata', () => {
    const game = atBab2();
    playSteps(game, BAB2_STEPS.filter((s) => ['foto', 'kunci', 'kaset', 'meja_kerja'].includes(s.name)));
    const { session, events } = game;
    expect(session.playRecording('kaset_keluarga')).toBe(true);
    finishDialogues(session);
    expect(events.filter((e) => e === 'story:pintu_atas_terbuka')).toHaveLength(1);
    expect(session.state.flags.pintu_atas_terbuka).toBe(true);
    const minute = session.state.minute;
    expect(session.playRecording('kaset_keluarga')).toBe(true);
    finishDialogues(session);
    expect(session.state.minute).toBe(minute);
    expect(events.filter((e) => e === 'story:pintu_atas_terbuka')).toHaveLength(1);
    expect(session.recordingStatus('kaset_keluarga')?.heard).toBe(true);
  });

  it('kalimat penutup "Kamu sudah dengar?" tidak diucapkan utuh di Bab 2, hanya dirujuk', () => {
    const bab2 = new Set(BAB2_STEPS.flatMap((s) => (s.evidence ? [s.evidence] : [])));
    for (const d of dialogBab2.dialogues) {
      for (const line of d.lines) expect(line.text.toLowerCase(), d.id).not.toContain('kamu sudah dengar');
    }
    for (const id of bab2) {
      const e = CONTENT.evidence[id];
      expect(`${e.summary} ${e.text}`.toLowerCase(), id).not.toContain('kamu sudah dengar');
    }
  });
});

describe('Bab 2: kap lampu dan latar', () => {
  it('ruangan dalam rumah memakai latar "padam" setelah lampu mati, ruangan atas tidak berubah', () => {
    const game = start();
    for (const id of ['ruang_tamu', 'tangga', 'lorong', 'dapur']) {
      expect(artFor(CONTENT.rooms[id], game.session.state), id).toBe(id);
    }
    playBab1(game);
    for (const id of ['ruang_tamu', 'tangga', 'lorong', 'dapur']) {
      expect(artFor(CONTENT.rooms[id], game.session.state), id).toBe(`${id}_padam`);
    }
    for (const id of ['lantai_atas', 'kamar_raka', 'ruang_kerja', 'kamar_nadia', 'ruang_rahasia']) {
      expect(artFor(CONTENT.rooms[id], game.session.state), id).toBe(id);
    }
    expect(artFor(CONTENT.rooms.teras, game.session.state)).toBe('teras');
  });
});

describe('Bab 2: alur penuh', () => {
  it('dari Mulai sampai kartu Bab 3: delapan bukti, dua rekaman, kebenaran 51, lalu Bab 3', () => {
    const game = atBab2();
    const { session, events, plays, silences } = game;
    expect(session.state.truth).toBe(23);
    playSteps(game, BAB2_STEPS);

    expect(session.state.chapter).toBe(3);
    expect(session.chapter.status).toBe('direncanakan');
    expect(session.state.flags.bab2_selesai).toBe(true);
    expect(session.locked).toBe(false);
    expect(session.room.id).toBe('ruang_rahasia');
    expect(session.state.evidence).toHaveLength(8 + 8);
    expect(session.state.truth).toBe(51);
    // Raka tampak paling mencurigakan karena bukti yang direkayasa, Bima baru samar muncul.
    expect(session.state.suspicion).toEqual({ raka: 9, bima: 4, pak_hadi: 1 });
    expect(session.state.suspicion.raka).toBeGreaterThan(session.state.suspicion.bima);
    // Waktu: awal Bab 2 03.13, semua langkah selesai sebelum 04.30.
    expect(session.state.minute).toBeGreaterThan(3 * 60 + 13 + 30);
    expect(session.state.minute).toBeLessThan(4 * 60 + 30);

    const order = [
      'chapter:2:start',
      'story:buka_kamar_raka',
      'story:kunci_kamar_nadia',
      'story:panel_terbuka',
      'recording:start:rekaman_ayah',
      'recording:start:kaset_keluarga',
      'story:hampir_kebenaran',
      'story:jam_tik',
      'story:bisikan_hitung',
      'chapter:3:start',
    ];
    for (const id of order) expect(events, id).toContain(id);
    expect(events.indexOf('story:hampir_kebenaran')).toBeGreaterThan(events.indexOf('recording:start:kaset_keluarga'));
    expect(events.indexOf('story:bisikan_hitung')).toBeGreaterThan(events.indexOf('story:jam_tik'));
    expect(events.indexOf('chapter:3:start')).toBeGreaterThan(events.indexOf('story:bisikan_hitung'));
    expect(events.filter((e) => e === 'chapter:3:start')).toHaveLength(1);

    // Audio: suara keluarga dari kaset, pintu atas terbuka, jam berdetak sekali, tidak ada suara keras.
    const sounds = plays.map((p) => p.sound);
    for (const sound of ['kaset_putar', 'kaset_pria', 'kaset_wanita', 'kaset_anak', 'kaset_berhenti', 'kunci_putar', 'jam_tik', 'pintu_terbuka']) {
      expect(sounds, sound).toContain(sound);
    }
    expect(plays.filter((p) => p.sound === 'jam_tik')).toHaveLength(1);
    for (const p of plays) expect(p.volume).toBeLessThanOrEqual(0.5);
    for (const s of silences) {
      expect(s).toBeGreaterThanOrEqual(2);
      expect(s).toBeLessThanOrEqual(3);
    }
  });

  it('30 urutan acak yang sah semuanya berakhir di Bab 3 dengan kebenaran 51', () => {
    const rng = seededRng(4012);
    for (let run = 0; run < 30; run++) {
      const order = randomValidOrder(rng);
      const game = atBab2();
      for (const [i, step] of order.entries()) {
        expect(game.session.state.chapter, `urutan ${order.map((o) => o.name).join(',')} langkah ${i}`).toBe(2);
        doBab2Step(game, step);
      }
      const label = order.map((o) => o.name).join(',');
      expect(game.session.state.chapter, label).toBe(3);
      expect(game.session.state.truth, label).toBe(51);
      expect(game.session.state.suspicion, label).toEqual({ raka: 9, bima: 4, pak_hadi: 1 });
      expect(game.events.filter((e) => e === 'chapter:3:start'), label).toHaveLength(1);
    }
  });

  it('semua bukti terkumpul tetapi rekaman belum diputar: Arka mengingatkan, Bab 2 belum berakhir', () => {
    const game = atBab2();
    const collect = BAB2_STEPS.filter((s) => !s.play);
    const seen = new Set<string>();
    const order = collect.slice();
    // Urutan sah: foto, kunci, lalu sisanya.
    for (const step of order) {
      travel(game, step.room);
      game.session.interact(step.hotspot);
      while (game.session.locked) {
        const id = game.session.dialogue?.def.id;
        if (id) seen.add(id);
        game.session.advance();
      }
    }
    expect(seen.has('bab2_putar_rekaman')).toBe(true);
    expect(game.session.state.chapter).toBe(2);
    expect(game.session.state.flags.bab2_selesai).toBeUndefined();
    // Memutar satu rekaman belum cukup, dua-duanya baru menutup bab.
    doBab2Step(game, BAB2_STEPS.find((s) => s.name === 'putar_ayah') as Bab2Step);
    expect(game.session.state.chapter).toBe(2);
    doBab2Step(game, BAB2_STEPS.find((s) => s.name === 'putar_kaset') as Bab2Step);
    expect(game.session.state.chapter).toBe(3);
  });

  it('simpanan Bab 3 dibuat di awal Bab 3 dan bisa dimuat ulang', () => {
    const game = atBab2();
    playSteps(game, BAB2_STEPS);
    const resumed = new GameSession(CONTENT, JSON.parse(JSON.stringify(game.session.state)));
    resumed.resume();
    expect(resumed.state.chapter).toBe(3);
    expect(resumed.chapter.title).toBe('Malam Pembunuhan');
    expect(resumed.state.evidence).toHaveLength(16);
  });
});

describe('Bab 2: lanjutan simpanan 0.2.0', () => {
  it('simpanan 0.2.0 di kartu Bab 2 langsung bisa dilanjutkan ke isi Bab 2 sampai kartu Bab 3', () => {
    const parsed = parseSave(SAVE_V2_BAB2_CARD, CONTENT);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.state.chapter).toBe(2);
    expect(parsed.state.roomId).toBe('tangga');
    expect(formatClock(parsed.state.minute)).toBe('03.13');

    const game = newGame();
    const session = new GameSession(CONTENT, parsed.state);
    // Memakai sesi dari simpanan, tetapi tetap merekam peristiwa dan suara lewat permainan uji.
    const loaded: Game = { ...game, session };
    session.onEvent((id) => {
      game.events.push(id);
    });
    session.resume();
    expect(session.chapter.status).toBe('tersedia');
    expect(session.dialogue).toBeNull();
    expect(artFor(session.room, session.state)).toBe('tangga_padam');
    expect(session.visibleHotspots().map((h) => h.id)).toContain('tangga_naik');

    playSteps(loaded, BAB2_STEPS);
    expect(session.state.chapter).toBe(3);
    expect(session.state.truth).toBe(51);
    expect(session.state.flags.bab2_selesai).toBe(true);
    expect(game.events).toContain('chapter:3:start');
  });
});
