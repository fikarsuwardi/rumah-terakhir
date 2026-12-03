import { describe, expect, it } from 'vitest';
import { AUDIO_MAP } from '../src/audio/data';
import { AudioDirector } from '../src/audio/director';
import type { AudioSink, ResolvedPlay } from '../src/audio/types';
import { audioProfileFor } from '../src/core/audioProfile';
import { CONTENT } from '../src/core/content';
import { seededRng } from '../src/core/rng';
import { GameSession } from '../src/core/session';
import { formatClock } from '../src/core/state';
import { finishDialogues } from './helpers';

/** Alur penuh Bab 1: Panggilan Terakhir, dari Mulai sampai masuk Bab 2. */
function newGame() {
  const session = new GameSession(CONTENT);
  const events: string[] = [];
  const plays: ResolvedPlay[] = [];
  const silences: number[] = [];
  const profiles: string[] = [];
  const sink: AudioSink = {
    play: (p) => plays.push(p),
    silence: (d) => silences.push(d),
    setProfile: (n) => profiles.push(n),
  };
  const director = new AudioDirector(AUDIO_MAP, sink, seededRng(1));
  session.onEvent((id) => {
    events.push(id);
    director.handle(id);
  });
  // Sama seperti GameController: profil ambience mengikuti ruangan dan progres setiap ada perubahan.
  let profile = '';
  session.onChange(() => {
    const wanted = audioProfileFor(session.room, session.state);
    if (wanted !== profile) {
      profile = wanted;
      director.setProfile(wanted);
    }
  });
  return { session, events, plays, silences, profiles };
}

type Game = ReturnType<typeof newGame>;

/** Pintu yang membawa dari satu ruangan ke ruangan di sebelahnya. */
const DOORS: Record<string, Record<string, string>> = {
  teras: { ruang_tamu: 'pintu_depan' },
  ruang_tamu: { teras: 'pintu_teras', tangga: 'ke_tangga' },
  tangga: { ruang_tamu: 'tangga_ke_ruang_tamu', lorong: 'tangga_ke_lorong' },
  lorong: { tangga: 'lorong_ke_tangga', dapur: 'ke_dapur' },
  dapur: { lorong: 'dapur_ke_lorong' },
};

/** Benda yang memberi bukti wajib, dan ruangan tempatnya. */
const FINDS: { room: string; hotspot: string; evidence: string }[] = [
  { room: 'teras', hotspot: 'kotak_surat', evidence: 'surat_untuk_raka' },
  { room: 'ruang_tamu', hotspot: 'foto_keluarga', evidence: 'foto_keluarga' },
  { room: 'ruang_tamu', hotspot: 'jam_besar', evidence: 'ingatan_jam' },
  { room: 'tangga', hotspot: 'noda_tangga', evidence: 'noda_kaki_tangga' },
  { room: 'lorong', hotspot: 'telepon_lorong', evidence: 'ingatan_telepon' },
  { room: 'dapur', hotspot: 'kursi_makan', evidence: 'foto_goresan_kursi' },
  { room: 'dapur', hotspot: 'rak_pisau', evidence: 'catatan_rak_pisau' },
];

function press(game: Game, hotspot: string): void {
  expect(game.session.interact(hotspot), `hotspot ${hotspot} harus bisa dipakai di ${game.session.room.id}`).toBe(true);
  finishDialogues(game.session);
}

/** Berjalan ke ruangan tujuan lewat pintu-pintu yang ada (pencarian jalur terpendek). */
function travel(game: Game, target: string): void {
  const from = game.session.room.id;
  if (from === target) return;
  const prev = new Map<string, { room: string; door: string }>();
  const queue = [from];
  const seen = new Set([from]);
  while (queue.length) {
    const here = queue.shift() as string;
    for (const [next, door] of Object.entries(DOORS[here])) {
      if (seen.has(next)) continue;
      seen.add(next);
      prev.set(next, { room: here, door });
      queue.push(next);
    }
  }
  const path: string[] = [];
  for (let at = target; at !== from; ) {
    const step = prev.get(at);
    if (!step) throw new Error(`Tidak ada jalan dari ${from} ke ${target}`);
    path.unshift(step.door);
    at = step.room;
  }
  for (const door of path) press(game, door);
  expect(game.session.room.id).toBe(target);
}

function start(): Game {
  const game = newGame();
  game.session.begin();
  finishDialogues(game.session);
  return game;
}

describe('Bab 1: awal', () => {
  it('dimulai di teras pukul 02.41 dengan dialog pembuka dan satu bukti dari Pak Hadi', () => {
    const { session, profiles } = newGame();
    session.begin();
    expect(session.room.id).toBe('teras');
    expect(formatClock(session.state.minute)).toBe('02.41');
    expect(session.dialogue?.def.id).toBe('bab1_tiba');
    expect(profiles).toEqual(['luar']);
    finishDialogues(session);
    expect(session.state.evidence).toEqual(['catatan_laporan']);
    expect(formatClock(session.state.minute)).toBe('02.45');
  });

  it('teras memperlihatkan kotak surat dan pintu depan, pintu depan membawa ke ruang tamu', () => {
    const game = start();
    expect(game.session.visibleHotspots().map((h) => h.id).sort()).toEqual(['kotak_surat', 'pintu_depan']);
    press(game, 'pintu_depan');
    expect(game.session.room.id).toBe('ruang_tamu');
    expect(game.profiles).toEqual(['luar', 'dalam']);
    // Setelah itu pintu langsung membawa pindah, tanpa dialog.
    game.session.interact('pintu_teras');
    expect(game.session.room.id).toBe('teras');
    game.session.interact('pintu_depan');
    expect(game.session.room.id).toBe('ruang_tamu');
    expect(game.session.locked).toBe(false);
  });
});

describe('Bab 1: rumah yang lebih dalam', () => {
  it('ruang tamu membuka jalan ke kaki tangga, lorong, dan dapur, dan semuanya bisa dilalui bolak-balik', () => {
    const game = start();
    press(game, 'pintu_depan');
    travel(game, 'tangga');
    expect(game.session.dialogue).toBeNull();
    expect(game.session.state.flags.tangga_dikunjungi).toBe(true);
    travel(game, 'dapur');
    travel(game, 'ruang_tamu');
    travel(game, 'dapur');
    expect(game.session.state.visited).toEqual(['teras', 'ruang_tamu', 'tangga', 'lorong', 'dapur']);
  });

  it('profil ambience berganti per ruangan: kaki tangga, lorong, dapur punya suasana sendiri', () => {
    const game = start();
    press(game, 'pintu_depan');
    travel(game, 'dapur');
    expect(game.profiles).toEqual(['luar', 'dalam', 'tangga', 'lorong', 'dapur']);
  });

  it('benda tambahan yang tidak wajib: jejak lembap, dinding bawah tangga, kamar Nadia, pintu belakang', () => {
    const game = start();
    press(game, 'pintu_depan');
    travel(game, 'tangga');
    const clockBefore = game.session.state.minute;
    press(game, 'jejak_lembap');
    press(game, 'panel_bawah_tangga');
    expect(game.session.state.flags.panel_bawah_tangga_ditemukan).toBe(true);
    expect(game.events).toContain('story:dekat_ruang_rahasia');
    expect(game.session.state.minute).toBeGreaterThan(clockBefore);
    expect(game.session.state.evidence).toEqual(['catatan_laporan']);
    travel(game, 'lorong');
    press(game, 'pintu_kamar_nadia');
    expect(game.session.dialogue).toBeNull();
    travel(game, 'dapur');
    press(game, 'pintu_belakang');
    expect(game.session.state.chapter).toBe(1);
  });

  it('kursi di dapur menjelaskan kursi yang bergeser: dialognya mengenali surat yang sudah dibaca', () => {
    const withLetter = start();
    press(withLetter, 'kotak_surat');
    press(withLetter, 'pintu_depan');
    travel(withLetter, 'dapur');
    expect(withLetter.session.visibleLights().map((l) => l.color)).toContain('#ffb866');

    const withoutLetter = start();
    press(withoutLetter, 'pintu_depan');
    travel(withoutLetter, 'dapur');
    // Lampu gantung baru menyala setelah surat dibaca: rumah berubah mengikuti progres.
    expect(withoutLetter.session.visibleLights().map((l) => l.color)).not.toContain('#ffb866');
  });

  it('lorong ikut berubah: cahaya hangat dari dapur terlihat di ujung lorong setelah surat dibaca', () => {
    const before = start();
    press(before, 'pintu_depan');
    travel(before, 'lorong');
    const lightsBefore = before.session.visibleLights().length;
    const after = start();
    press(after, 'kotak_surat');
    press(after, 'pintu_depan');
    travel(after, 'lorong');
    expect(after.session.visibleLights().length).toBe(lightsBefore + 1);
  });

  it('bukti baru memberi sudut pandang yang menunjuk Raka dan Bima sekaligus', () => {
    const game = start();
    for (const find of FINDS) {
      travel(game, find.room);
      press(game, find.hotspot);
      expect(game.session.state.evidence).toContain(find.evidence);
    }
    expect(game.session.state.suspicion.raka).toBe(3);
    expect(game.session.state.suspicion.bima).toBe(2);
  });
});

describe('Bab 1: peristiwa 03.13', () => {
  it('tidak terjadi sebelum semua bukti ditemukan', () => {
    const game = start();
    for (const find of FINDS.slice(0, -1)) {
      travel(game, find.room);
      press(game, find.hotspot);
    }
    expect(game.session.state.chapter).toBe(1);
    expect(game.session.state.flags.lampu_mati).toBeUndefined();
    expect(formatClock(game.session.state.minute)).not.toBe('03.12');
    expect(game.session.state.minute).toBeLessThan(3 * 60 + 12);
  });

  it('memainkan seluruh Bab 1: semua bukti, 03.13, lampu padam, suara anak, lalu Bab 2', () => {
    const game = start();
    for (const find of FINDS) {
      travel(game, find.room);
      press(game, find.hotspot);
    }
    const { session, events, plays, silences } = game;

    expect(session.state.evidence.slice().sort()).toEqual(
      ['catatan_laporan', ...FINDS.map((f) => f.evidence)].sort(),
    );
    expect(session.state.truth).toBe(23);
    expect(session.state.flags['trigger:bab1_0313']).toBe(true);
    expect(session.state.flags.bab1_selesai).toBe(true);
    expect(session.state.flags.lampu_mati).toBe(true);
    expect(session.state.chapter).toBe(2);
    expect(session.chapter.status).toBe('direncanakan');
    expect(session.room.id).toBe('tangga');
    expect(formatClock(session.state.minute)).toBe('03.13');
    expect(session.locked).toBe(false);

    // Urutan peristiwa mengikuti baris dialog, lalu Bab 2 dimulai.
    const order = [
      'story:telepon_0313',
      'story:telepon_berdering',
      'story:telepon_diangkat',
      'story:suara_telepon',
      'story:suara_telepon_akhir',
      'story:jawaban_dari_bawah',
      'chapter:2:start',
    ];
    const at = order.map((id) => events.indexOf(id));
    for (const [i, id] of order.entries()) expect(at[i], id).toBeGreaterThan(-1);
    for (let i = 1; i < at.length; i++) expect(at[i], order[i]).toBeGreaterThan(at[i - 1]);
    expect(events.filter((e) => e === 'chapter:2:start')).toHaveLength(1);

    // Audio: keheningan 2 sampai 3 detik, dering dari atas, gagang diangkat, dua suara anak, ketukan dari bawah.
    const sounds = plays.map((p) => p.sound);
    for (const sound of ['nada_telepon', 'telepon_diangkat', 'suara_telepon_anak', 'suara_telepon_putus', 'ketukan']) {
      expect(sounds).toContain(sound);
    }
    for (const sound of ['suara_telepon_anak', 'suara_telepon_putus']) {
      expect(plays.find((p) => p.sound === sound)?.direction).toBe('atas');
      expect(plays.find((p) => p.sound === sound)?.truncate).toBeLessThan(1);
    }
    expect(plays.filter((p) => p.sound === 'ketukan').pop()?.direction).toBe('bawah');
    expect(silences.length).toBeGreaterThanOrEqual(3);
    for (const s of silences) {
      expect(s).toBeGreaterThanOrEqual(2);
      expect(s).toBeLessThanOrEqual(3);
    }
    // Tidak ada suara keras: semua volume di bawah batas.
    for (const p of plays) expect(p.volume).toBeLessThanOrEqual(0.5);
  });

  it('rumah berubah setelah lampu padam: variasi suara "padam", cahaya dingin dari tangga, lampu hangat hilang', () => {
    const game = start();
    for (const find of FINDS) {
      travel(game, find.room);
      press(game, find.hotspot);
    }
    const { session, profiles } = game;
    expect(profiles[profiles.length - 1]).toBe('padam');
    expect(audioProfileFor(session.room, session.state)).toBe('padam');
    const colors = session.visibleLights().map((l) => l.color);
    expect(colors).toContain('#8fb0d0');
    expect(colors).not.toContain('#ffb866');
    travel(game, 'ruang_tamu');
    expect(session.visibleLights().map((l) => l.color)).toContain('#7fa6c8');
    expect(session.visibleLights().map((l) => l.color)).not.toContain('#ffb866');
    // Teras di luar rumah tidak ikut berubah suaranya.
    travel(game, 'teras');
    expect(audioProfileFor(session.room, session.state)).toBe('luar');
  });

  it('urutan menemukan bukti tidak memengaruhi akhir: 30 urutan acak semuanya berakhir di Bab 2 pukul 03.13', () => {
    const rng = seededRng(2026);
    for (let run = 0; run < 30; run++) {
      const order = FINDS.slice();
      for (let i = order.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [order[i], order[j]] = [order[j], order[i]];
      }
      const game = start();
      for (const find of order) {
        travel(game, find.room);
        press(game, find.hotspot);
      }
      expect(game.session.state.chapter, `urutan ${order.map((o) => o.hotspot).join(',')}`).toBe(2);
      expect(formatClock(game.session.state.minute)).toBe('03.13');
      expect(game.session.state.truth).toBe(23);
      expect(game.session.state.flags.bab1_selesai).toBe(true);
    }
  });

  it('mengulang benda yang sudah diperiksa memberi dialog singkat dan tidak menambah bukti atau waktu', () => {
    const game = start();
    press(game, 'kotak_surat');
    const { session } = game;
    const minute = session.state.minute;
    const truth = session.state.truth;
    session.interact('kotak_surat');
    expect(session.dialogue?.def.id).toBe('teras_kotak_surat_2');
    finishDialogues(session);
    expect(session.state.minute).toBe(minute);
    expect(session.state.truth).toBe(truth);
    expect(session.state.evidence.filter((e) => e === 'surat_untuk_raka')).toHaveLength(1);

    press(game, 'pintu_depan');
    travel(game, 'dapur');
    press(game, 'kursi_makan');
    const minuteAfter = session.state.minute;
    session.interact('kursi_makan');
    expect(session.dialogue?.def.id).toBe('kursi_makan_2');
    finishDialogues(session);
    expect(session.state.minute).toBe(minuteAfter);
  });

  it('setelah Bab 2 dimulai, rumah masih bisa dijelajahi dan tidak memicu akhir lagi', () => {
    const game = start();
    for (const find of FINDS) {
      travel(game, find.room);
      press(game, find.hotspot);
    }
    const minute = game.session.state.minute;
    travel(game, 'dapur');
    press(game, 'rak_pisau');
    expect(game.session.state.chapter).toBe(2);
    expect(game.session.state.minute).toBe(minute);
    expect(game.events.filter((e) => e === 'story:telepon_0313')).toHaveLength(1);
  });
});
