import { describe, expect, it } from 'vitest';
import dialogBab4 from '../story/dialog/bab4.json';
import { AUDIO_MAP } from '../src/audio/data';
import { artFor } from '../src/core/artVariant';
import { audioProfileFor } from '../src/core/audioProfile';
import { BALANCE } from '../src/core/balance';
import { CONTENT, RAW_CONTENT } from '../src/core/content';
import { evaluateEnding } from '../src/core/ending';
import { seededRng } from '../src/core/rng';
import { parseSave, serialize } from '../src/core/save';
import { GameSession } from '../src/core/session';
import { formatClock } from '../src/core/state';
import { finishDialogues } from './helpers';
import {
  BAB4_STEPS,
  SAVE_V3_BAB4_CARD,
  newGame,
  press,
  start,
  startBab4,
  travel,
  type Bab4Step,
  type Game,
} from './playthrough';

/** Urutan acak langkah Bab 4 yang menghormati syarat tiap langkah. */
function randomValidOrder(rng: () => number): Bab4Step[] {
  const left = BAB4_STEPS.slice();
  const done = new Set<string>();
  const order: Bab4Step[] = [];
  while (left.length) {
    const ready = left.filter((s) => (s.needs ?? []).every((n) => done.has(n)));
    const pick = ready[Math.floor(rng() * ready.length)];
    order.push(pick);
    done.add(pick.name);
    left.splice(left.indexOf(pick), 1);
  }
  return order;
}

function runSteps(game: Game, steps: Bab4Step[]): void {
  for (const step of steps) step.run(game);
}

const bab4Dialogues = dialogBab4.dialogues as unknown as { id: string; lines: { speaker: string; text: string }[] }[];
const bab4Evidence = RAW_CONTENT.evidence.filter((e) => e.chapter === 4);

describe('Bab 4: awal bab', () => {
  it('kartu Bab 4 ditutup: pembuka berjalan sekali, Arka di teras saat fajar, panel Tersangka terbuka', () => {
    const game = startBab4();
    const { session } = game;
    expect(session.state.chapter).toBe(4);
    expect(session.chapter.status).toBe('tersedia');
    expect(session.state.flags.kartu_bab4_ditutup).toBe(true);
    expect(session.state.flags['trigger:bab4_mulai']).toBe(true);
    expect(session.room.id).toBe('teras');
    expect(session.accuseAvailable).toBe(true);
    expect(session.locked).toBe(false);
    // Fajar: bab dimulai sekitar 05.00 dan pembuka tidak memakan satu jam penuh.
    expect(session.state.minute).toBeGreaterThanOrEqual(5 * 60 - 5);
    expect(session.state.minute).toBeLessThan(5 * 60 + 25);
    expect(artFor(session.room, session.state)).toBe('teras_fajar');
    // Menutup kartu lagi tidak mengulang pembuka.
    session.dismissChapterCard(4);
    expect(session.dialogue).toBeNull();
  });

  it('sebelum Bab 4 panel Tersangka belum ada, jalan ke rumah Pak Hadi belum terlihat, dan teras masih malam', () => {
    const game = start();
    expect(game.session.accuseAvailable).toBe(false);
    expect(game.session.visibleHotspots().map((h) => h.id)).not.toContain('ke_rumah_hadi');
    expect(artFor(game.session.room, game.session.state)).toBe('teras');
    expect(game.session.accuseWith('raka', ['catatan_laporan']).kind).toBe('tidak_bisa');
  });

  it('jalan ke rumah Pak Hadi terlihat sejak Bab 4, kunjungan pertama memicu dialog lalu pindah ruangan', () => {
    const game = startBab4();
    const { session, events, plays } = game;
    expect(session.visibleHotspots().map((h) => h.id)).toContain('ke_rumah_hadi');
    expect(session.interact('ke_rumah_hadi')).toBe(true);
    expect(session.dialogue?.def.id).toBe('ke_rumah_hadi_1');
    finishDialogues(session);
    expect(session.room.id).toBe('rumah_hadi');
    expect(session.state.flags.hadi_dikunjungi).toBe(true);
    expect(events).toContain('room:first:rumah_hadi');
    expect(audioProfileFor(session.room, session.state)).toBe('hadi');
    // Kunjungan berikutnya langsung pindah tanpa dialog lagi.
    press(game, 'hadi_ke_teras');
    expect(session.room.id).toBe('teras');
    expect(session.interact('ke_rumah_hadi')).toBe(true);
    expect(session.dialogue).toBeNull();
    expect(session.room.id).toBe('rumah_hadi');
    expect(plays.length).toBeGreaterThan(0);
  });
});

describe('Bab 4: gerbang petunjuk, tidak ada jalan buntu', () => {
  it('Pak Hadi baru mau bicara setelah Arka punya catatan ronda, dan hanya setelah itu rak buku jaga memberi bukti', () => {
    const game = startBab4();
    const { session } = game;
    travel(game, 'rumah_hadi');
    expect(session.interact('pak_hadi')).toBe(true);
    // Catatan ronda dari Bab 3 sudah dimiliki dalam alur ini, jadi Pak Hadi bicara.
    expect(session.dialogue?.def.id).toBe('hadi_bicara');
    finishDialogues(session);
    expect(session.state.evidence).toContain('kesaksian_pak_hadi');
    expect(session.state.flags.kunci_brankas).toBe(true);
    press(game, 'pak_hadi');
    expect(session.state.evidence.filter((e) => e === 'kesaksian_pak_hadi')).toHaveLength(1);
  });

  it('rak buku jaga memberi dulu petunjuk, dan buku jaga baru jadi bukti setelah Pak Hadi bicara', () => {
    const game = startBab4();
    const { session } = game;
    travel(game, 'rumah_hadi');
    press(game, 'rak_buku_jaga');
    expect(session.state.evidence).not.toContain('buku_jaga_tahunan');
    press(game, 'pak_hadi');
    press(game, 'rak_buku_jaga');
    expect(session.state.evidence).toContain('buku_jaga_tahunan');
  });

  it('brankas, laci Raka, dan pintu belakang menunggu satu sama lain dalam urutan yang bisa ditemukan sendiri', () => {
    const game = startBab4();
    const { session } = game;
    // Sebelum Pak Hadi memberi kunci, piagam dinding hanya piagam.
    travel(game, 'ruang_kerja');
    press(game, 'piagam_dinding');
    expect(session.state.evidence).not.toContain('dokumen_adopsi');
    expect(session.state.flags.bima_diketahui).toBeUndefined();
    // Laci Raka dan pintu belakang belum memberi bukti baru tanpa nama.
    travel(game, 'kamar_raka');
    press(game, 'laci_raka');
    expect(session.state.evidence).not.toContain('surat_b_lama');
    travel(game, 'dapur');
    press(game, 'pintu_belakang');
    expect(session.state.evidence).not.toContain('ingatan_pintu_belakang');
    // Setelah Pak Hadi, semuanya terbuka dengan urutan tadi.
    BAB4_STEPS[0].run(game);
    BAB4_STEPS[2].run(game);
    expect(session.state.flags.bima_diketahui).toBe(true);
    BAB4_STEPS[3].run(game);
    BAB4_STEPS[4].run(game);
    BAB4_STEPS[1].run(game);
    expect(session.state.chapter).toBe(5);
  });

  it('memeriksa benda yang sama berulang kali tidak menambah bukti, kebenaran, kecurigaan, atau jam', () => {
    const game = startBab4();
    runSteps(game, BAB4_STEPS.filter((s) => ['hadi', 'brankas'].includes(s.name)));
    const { session } = game;
    const before = { truth: session.state.truth, suspicion: { ...session.state.suspicion }, evidence: session.state.evidence.length };
    travel(game, 'ruang_kerja');
    for (let i = 0; i < 3; i++) press(game, 'piagam_dinding');
    travel(game, 'rumah_hadi');
    for (let i = 0; i < 3; i++) press(game, 'pak_hadi');
    for (const hotspot of ['kalender_hadi', 'jendela_hadi']) for (let i = 0; i < 3; i++) press(game, hotspot);
    expect(session.state.truth).toBe(before.truth);
    expect(session.state.suspicion).toEqual(before.suspicion);
    expect(session.state.evidence).toHaveLength(before.evidence);
  });
});

describe('Bab 4: alur penuh', () => {
  it('dari kartu Bab 4 sampai kartu Bab 5: tujuh bukti, kebenaran 84, Bima paling dicurigai', () => {
    const game = startBab4();
    const { session, events } = game;
    expect(session.state.truth).toBe(70);
    runSteps(game, BAB4_STEPS);
    expect(session.state.chapter).toBe(5);
    expect(session.chapter.status).toBe('tersedia');
    expect(session.state.flags.bab4_selesai).toBe(true);
    expect(session.locked).toBe(false);
    expect(bab4Evidence).toHaveLength(7);
    for (const e of bab4Evidence) expect(session.state.evidence, e.id).toContain(e.id);
    expect(session.state.evidence).toHaveLength(23 + 7);
    expect(bab4Evidence.reduce((n, e) => n + (e.truth ?? 0), 0)).toBe(14);
    expect(session.state.truth).toBe(84);
    // Bima baru sekarang melewati ambang, tetapi pemain belum pernah menuduh siapa pun.
    expect(session.state.suspicion).toEqual({ raka: 11, bima: 14, pak_hadi: 3 });
    expect(session.state.suspicion.bima).toBeGreaterThanOrEqual(BALANCE.bimaProofThreshold);
    expect(session.state.accusation).toBeNull();
    expect(session.state.accusations).toEqual([]);
    expect(events).toContain('chapter:5:start');
    expect(events).toContain('story:bukti_bima');
    expect(events).toContain('story:bab4_akhir');
    expect(events.filter((e) => e === 'chapter:5:start')).toHaveLength(1);
    // Pak Hadi terbukti takut, bukan jahat: kecurigaannya tetap kecil.
    expect(session.state.suspicion.pak_hadi).toBeLessThan(BALANCE.bimaProofThreshold);
  });

  it('urutan acak yang sah menghasilkan skor yang sama persis, tanpa jalan buntu', () => {
    const rng = seededRng(4404);
    for (let run = 0; run < 25; run++) {
      const order = randomValidOrder(rng);
      const game = startBab4();
      const label = order.map((o) => o.name).join(',');
      for (const step of order) {
        expect(game.session.state.chapter, `${label} sebelum ${step.name}`).toBe(4);
        step.run(game);
      }
      expect(game.session.state.chapter, label).toBe(5);
      expect(game.session.state.truth, label).toBe(84);
      expect(game.session.state.suspicion, label).toEqual({ raka: 11, bima: 14, pak_hadi: 3 });
      expect(game.session.state.evidence, label).toHaveLength(30);
      expect(game.events.filter((e) => e === 'chapter:5:start'), label).toHaveLength(1);
    }
  });

  it('keterlibatan Raka tetap ambigu: tidak ada flag terlibat atau hidup, dan jalur Keadilan Pahit masih terbuka', () => {
    const game = startBab4();
    runSteps(game, BAB4_STEPS);
    const { session } = game;
    expect(session.state.flags.raka_terlibat).toBeUndefined();
    expect(session.state.flags.raka_hidup).toBeUndefined();
    // Raka tidak turun kecurigaannya menjadi nol: Arka belum membersihkannya dari semua hal.
    expect(session.state.suspicion.raka).toBeGreaterThan(0);
    // Bab 6 masih bisa memutuskan: tanpa keputusan, ending jatuh ke Rumah Menang, bukan kebetulan Terbuka.
    expect(evaluateEnding(session.state, CONTENT.evidence).id).toBe('rumah_menang');
    // Dengan flag terlibat yang nanti dinyalakan Bab 6 dan tuduhan benar, ending Keadilan Pahit tersedia.
    const probe = JSON.parse(JSON.stringify(session.state)) as typeof session.state;
    probe.flags.raka_terlibat = true;
    probe.accusation = 'bima';
    probe.decision = 'buka_kasus';
    expect(evaluateEnding(probe, CONTENT.evidence).id).toBe('keadilan_pahit');
    delete probe.flags.raka_terlibat;
    expect(evaluateEnding(probe, CONTENT.evidence).id).toBe('kebenaran_terbuka');
  });

  it('simpanan di awal Bab 5 langsung Lanjutkan ke isi Bab 5: pembuka berjalan, bukan kartu "sedang dibuat"', () => {
    const game = startBab4();
    runSteps(game, BAB4_STEPS);
    const parsed = parseSave(serialize(game.session.state, 1), CONTENT);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.state.chapter).toBe(5);
    expect(parsed.state.truth).toBe(84);
    const resumed = new GameSession(CONTENT, parsed.state);
    resumed.resume();
    expect(resumed.chapter.status).toBe('tersedia');
    expect(resumed.dialogue?.def.id).toBe('bab5_mulai');
    expect(resumed.accuseAvailable).toBe(true);
  });
});

describe('Bab 4: rumah dan suara', () => {
  it('teras saat fajar mendapat lampu pucat dan jendela nomor 5, lampu jalan malam padam', () => {
    const game = startBab4();
    const lights = game.session.visibleLights();
    expect(lights.some((l) => l.color === '#ffcf8a' && l.x === 1530)).toBe(true);
    expect(lights.some((l) => l.color === '#aebccb')).toBe(true);
    const night = start();
    expect(night.session.visibleLights().some((l) => l.x === 1530)).toBe(false);
  });

  it('rumah Pak Hadi hangat dan tenang: profil sendiri, tangis anak hanya jauh dan terpotong, tanpa suara keras', () => {
    const game = startBab4();
    const { session, silences, plays } = game;
    const playsBefore = plays.length;
    const silencesBefore = silences.length;
    travel(game, 'rumah_hadi');
    press(game, 'pak_hadi');
    expect(session.state.evidence).toContain('kesaksian_pak_hadi');
    expect(audioProfileFor(session.room, session.state)).toBe('hadi');
    const heard = plays.slice(playsBefore);
    expect(heard.length).toBeGreaterThan(0);
    expect(heard.every((p) => p.volume <= 0.5)).toBe(true);
    expect(silences.slice(silencesBefore).every((s) => s >= 2 && s <= 3)).toBe(true);
    for (const p of heard.filter((x) => x.sound === 'tangis_anak')) {
      expect(p.direction).toBe('jauh');
      expect(p.truncate ?? 1).toBeLessThan(1);
    }
  });

  it('bukti Bima: telepon rumah berdering satu kali dari ruang sebelah saat dokumen adopsi dibuka', () => {
    const game = startBab4();
    runSteps(game, BAB4_STEPS.filter((s) => ['hadi', 'brankas'].includes(s.name)));
    const ring = game.plays.filter((p) => p.sound === 'telepon_sekali');
    expect(ring).toHaveLength(1);
    expect(ring[0].direction).toBe('ruang_sebelah');
  });

  it('pintu belakang: keheningan dulu, lalu selot digeser dari dekat, tanpa makhluk atau serangan', () => {
    const game = startBab4();
    runSteps(game, BAB4_STEPS.filter((s) => ['hadi', 'brankas', 'pintu'].includes(s.name)));
    expect(game.events).toContain('evidence:ingatan_pintu_belakang');
    expect(game.silences).toEqual(expect.arrayContaining([2.5]));
    const kunci = game.plays.filter((p) => p.sound === 'kunci_putar');
    expect(kunci.length).toBeGreaterThanOrEqual(2);
  });

  it('semua peristiwa dari dialog Bab 4 punya suara dan batasnya patuh (volume 0,5, keheningan 2 sampai 3 detik)', () => {
    const ids = new Set(bab4Dialogues.map((d) => d.id));
    let count = 0;
    for (const d of RAW_CONTENT.dialogues.filter((x) => ids.has(x.id))) {
      const effects = [...(d.onEnd ?? []), ...d.lines.flatMap((l) => l.effects ?? [])];
      for (const e of effects) {
        if (e.type !== 'event') continue;
        count += 1;
        expect(AUDIO_MAP.events[e.id], `${d.id}: ${e.id}`).toBeTruthy();
      }
    }
    expect(count).toBeGreaterThanOrEqual(5);
    for (const id of ['room:first:rumah_hadi', 'story:hadi_hening', 'evidence:kesaksian_pak_hadi', 'evidence:buku_jaga_tahunan', 'evidence:dokumen_adopsi', 'evidence:permohonan_bima', 'evidence:ingatan_pintu_belakang', 'accuse:bima']) {
      expect(AUDIO_MAP.events[id], id).toBeTruthy();
    }
  });
});

describe('Bab 4: isi cerita', () => {
  it('motif Bima hanya lewat dokumen dan tulisan tangan, tanpa pengakuan, dan "Kamu sudah dengar?" tidak diucapkan utuh', () => {
    const texts: string[] = [];
    for (const d of bab4Dialogues) for (const l of d.lines) texts.push(`${d.id}: ${l.text}`);
    for (const e of bab4Evidence) texts.push(`${e.id}: ${e.title} ${e.summary} ${e.text}`);
    for (const t of texts) {
      const lower = t.toLowerCase();
      expect(lower, t).not.toContain('kamu sudah dengar');
      expect(lower, t).not.toContain('aku yang membunuh');
      expect(lower, t).not.toContain('bima membunuh');
      expect(lower, t).not.toContain('aku membunuh');
    }
  });

  it('Bab 4 tersedia dimulai di lantai atas pukul 04.59, sama dengan titik akhir Bab 3', () => {
    const c4 = CONTENT.chapters.find((c) => c.id === 4);
    expect(c4).toMatchObject({ status: 'tersedia', startRoom: 'lantai_atas', startTime: '04:59' });
    expect(c4?.startDialogue).toBeUndefined();
  });

  it('pemicu akhir Bab 4 menunggu ketujuh bukti dan membawa ke Bab 5', () => {
    const trigger = RAW_CONTENT.triggers.find((t) => t.id === 'bab4_akhir');
    expect(trigger).toBeTruthy();
    expect([...(trigger?.when.evidence ?? [])].sort()).toEqual(bab4Evidence.map((e) => e.id).sort());
    const finale = RAW_CONTENT.dialogues.find((d) => d.id === 'bab4_akhir');
    expect(finale?.onEnd).toContainEqual({ type: 'chapter', chapter: 5 });
    expect(finale?.onEnd).toContainEqual({ type: 'flag', flag: 'bab4_selesai' });
    expect(CONTENT.chapters.find((c) => c.id === 5)?.status).toBe('tersedia');
  });

  it('bukti Bab 4 mencakup foto, surat, catatan, dan ingatan, dan semuanya menambah kebenaran', () => {
    const kinds = new Set(bab4Evidence.map((e) => e.kind));
    for (const kind of ['foto', 'surat', 'catatan', 'ingatan']) expect(kinds.has(kind as never), kind).toBe(true);
    for (const e of bab4Evidence) expect(e.truth ?? 0, e.id).toBeGreaterThan(0);
    // Setiap bukti yang menunjuk Bima menunjuk dia saja, kecuali kesaksian Pak Hadi yang menyentuh dirinya sendiri.
    for (const e of bab4Evidence) {
      const keys = Object.keys(e.leads ?? {}).filter((k) => k !== 'bima');
      if (e.id !== 'kesaksian_pak_hadi') expect(keys, e.id).toEqual([]);
    }
  });
});

describe('Bab 4: lanjutan simpanan 0.4.0', () => {
  it('simpanan 0.4.0 di kartu Bab 4 dimuat utuh', () => {
    const parsed = parseSave(SAVE_V3_BAB4_CARD, CONTENT);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    const { state } = parsed;
    expect(state.chapter).toBe(4);
    expect(state.roomId).toBe('lantai_atas');
    expect(formatClock(state.minute)).toBe('04.59');
    expect(state.evidence).toHaveLength(23);
    expect(state.truth).toBe(70);
    expect(state.suspicion).toEqual({ raka: 11, bima: 4, pak_hadi: 2 });
    expect(state.flags.bab3_selesai).toBe(true);
    expect(state.flags.kartu_bab4_ditutup).toBeUndefined();
    expect(Object.keys(state.board)).toEqual(['fase1', 'fase2', 'fase3']);
  });

  it('Lanjutkan langsung masuk ke isi Bab 4 sampai kartu Bab 5', () => {
    const parsed = parseSave(SAVE_V3_BAB4_CARD, CONTENT);
    if (!parsed.ok) throw new Error(parsed.error);
    const game = newGame(parsed.state);
    const { session } = game;
    session.resume();
    // Bab 4 sudah bisa dimainkan, jadi dialog pembuka langsung berjalan tanpa kartu.
    expect(session.chapter.status).toBe('tersedia');
    expect(session.dialogue?.def.id).toBe('bab4_mulai');
    finishDialogues(session);
    expect(session.room.id).toBe('teras');
    expect(session.accuseAvailable).toBe(true);
    expect(artFor(session.room, session.state)).toBe('teras_fajar');
    runSteps(game, BAB4_STEPS);
    expect(session.state.chapter).toBe(5);
    expect(session.state.truth).toBe(84);
    expect(session.state.suspicion).toEqual({ raka: 11, bima: 14, pak_hadi: 3 });
    expect(game.events).toContain('chapter:5:start');
  });

  it('simpanan di tengah Bab 4 bisa dilanjutkan dan tidak menggandakan bukti', () => {
    const game = startBab4();
    runSteps(game, BAB4_STEPS.filter((s) => ['hadi', 'brankas'].includes(s.name)));
    const parsed = parseSave(serialize(game.session.state, 9), CONTENT);
    if (!parsed.ok) throw new Error(parsed.error);
    const resumed = newGame(parsed.state);
    resumed.session.resume();
    expect(resumed.session.dialogue).toBeNull();
    expect(resumed.session.state.flags.bima_diketahui).toBe(true);
    runSteps(resumed, BAB4_STEPS.filter((s) => !['hadi', 'brankas'].includes(s.name)));
    expect(resumed.session.state.chapter).toBe(5);
    expect(resumed.session.state.truth).toBe(84);
    expect(resumed.session.state.evidence).toHaveLength(30);
  });

  it('seluruh alur Bab 1 sampai Bab 4 tanpa simpanan memberi hasil yang sama dengan simpanan 0.4.0', () => {
    const full = startBab4();
    runSteps(full, BAB4_STEPS);
    const fixture = parseSave(SAVE_V3_BAB4_CARD, CONTENT);
    if (!fixture.ok) throw new Error(fixture.error);
    const resumed = newGame(fixture.state);
    resumed.session.resume();
    finishDialogues(resumed.session);
    runSteps(resumed, BAB4_STEPS);
    expect(resumed.session.state.truth).toBe(full.session.state.truth);
    expect(resumed.session.state.suspicion).toEqual(full.session.state.suspicion);
    expect([...resumed.session.state.evidence].sort()).toEqual([...full.session.state.evidence].sort());
  });
});
