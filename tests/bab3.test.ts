import { describe, expect, it } from 'vitest';
import dialogBab3 from '../story/dialog/bab3.json';
import { AUDIO_MAP } from '../src/audio/data';
import { artFor } from '../src/core/artVariant';
import { audioProfileFor } from '../src/core/audioProfile';
import { BALANCE } from '../src/core/balance';
import { CONTENT, RAW_CONTENT } from '../src/core/content';
import { seededRng } from '../src/core/rng';
import { parseSave, serialize } from '../src/core/save';
import { GameSession } from '../src/core/session';
import { formatClock } from '../src/core/state';
import { finishDialogues } from './helpers';
import {
  BAB3_STEPS,
  SAVE_V2_BAB3_CARD,
  newGame,
  press,
  solvePhase,
  start,
  startBab3,
  travel,
  type Bab3Step,
  type Game,
} from './playthrough';

/** Urutan acak langkah Bab 3 yang menghormati syarat tiap langkah. */
function randomValidOrder(rng: () => number): Bab3Step[] {
  const left = BAB3_STEPS.slice();
  const done = new Set<string>();
  const order: Bab3Step[] = [];
  while (left.length) {
    const ready = left.filter((s) => (s.needs ?? []).every((n) => done.has(n)));
    const pick = ready[Math.floor(rng() * ready.length)];
    order.push(pick);
    done.add(pick.name);
    left.splice(left.indexOf(pick), 1);
  }
  return order;
}

function runSteps(game: Game, steps: Bab3Step[]): void {
  for (const step of steps) step.run(game);
}

const bab3Dialogues = dialogBab3.dialogues as unknown as { id: string; lines: { speaker: string; text: string }[] }[];
const bab3Evidence = RAW_CONTENT.evidence.filter((e) => e.chapter === 3);

describe('Bab 3: awal bab dan papan', () => {
  it('papan baru tersedia setelah kartu Bab 3 ditutup, dan dialog pembuka berjalan sekali', () => {
    const game = start();
    expect(game.session.boardAvailable).toBe(false);
    // Bab 1 dan 2 dimainkan seperti biasa, lalu kartu Bab 3 muncul.
    const done = startBab3(game);
    expect(done.session.state.chapter).toBe(3);
    expect(done.session.state.flags.kartu_bab3_ditutup).toBe(true);
    expect(done.session.state.flags['trigger:bab3_mulai']).toBe(true);
    expect(done.session.boardAvailable).toBe(true);
    expect(done.session.locked).toBe(false);
    // Menutup kartu lagi tidak mengulang pembuka.
    done.session.dismissChapterCard(3);
    expect(done.session.dialogue).toBeNull();
  });

  it('sebelum kartu ditutup, papan tidak bisa dipakai', () => {
    const game = start();
    // Menyiapkan keadaan di kartu Bab 3 tanpa menutupnya.
    const parsed = parseSave(SAVE_V2_BAB3_CARD, CONTENT);
    if (!parsed.ok) throw new Error(parsed.error);
    const session = new GameSession(CONTENT, parsed.state);
    expect(session.boardAvailable).toBe(false);
    expect(session.placeCard('fase1', 'p1_kaset', 1)).toBe(false);
    expect(session.checkBoard('fase1').kind).toBe('tidak_bisa');
    expect(game.session.boardAvailable).toBe(false);
  });

  it('meja makan baru ada di Bab 3, dan bagian pertama menunggu ingatan dari meja itu', () => {
    const early = start();
    travel(early, 'dapur');
    expect(early.session.visibleHotspots().map((h) => h.id)).not.toContain('meja_makan');

    const game = startBab3();
    const view = game.session.boardView();
    expect(view.phases[0].ready).toBe(false);
    expect(view.phases[0].locked.map((c) => c.id)).toEqual(['p1_makan']);
    expect(view.attention).toBe(false);
    travel(game, 'dapur');
    expect(game.session.visibleHotspots().map((h) => h.id)).toContain('meja_makan');
    press(game, 'meja_makan');
    expect(game.session.state.evidence).toContain('ingatan_makan_malam');
    expect(game.session.boardView().phases[0].ready).toBe(true);
    expect(game.session.boardView().attention).toBe(true);
    // Memeriksa lagi hanya memberi dialog singkat dan tidak menambah apa pun.
    const { truth, minute } = game.session.state;
    press(game, 'meja_makan');
    expect(game.session.state.truth).toBe(truth);
    expect(game.session.state.minute).toBe(minute);
  });

  it('papan tidak bisa disentuh selama dialog berjalan', () => {
    const game = startBab3();
    BAB3_STEPS[0].run(game);
    game.session.startDialogue('meja_makan_2');
    expect(game.session.locked).toBe(true);
    expect(game.session.placeCard('fase1', 'p1_kaset', 0)).toBe(false);
    expect(game.session.checkBoard('fase1').kind).toBe('tidak_bisa');
    finishDialogues(game.session);
    expect(game.session.placeCard('fase1', 'p1_kaset', 0)).toBe(true);
  });
});

describe('Bab 3: susunan salah tidak menghukum, rumah hanya bereaksi', () => {
  it('susunan salah menambah percobaan, memicu reaksi rumah, dan tidak mengubah skor', () => {
    const game = startBab3();
    BAB3_STEPS[0].run(game);
    const { session, events, plays } = game;
    const before = { truth: session.state.truth, suspicion: { ...session.state.suspicion }, minute: session.state.minute };
    // Urutan terbalik: salah semua.
    for (const [slot, id] of ['p1_selot', 'p1_kaset', 'p1_makan'].entries()) expect(session.placeCard('fase1', id, slot)).toBe(true);
    const first = session.checkBoard('fase1');
    expect(first.kind).toBe('salah');
    expect(first.messages).toHaveLength(1);
    expect(events).toContain('board:wrong:fase1');
    expect(plays.some((p) => p.sound === 'kursi_geser' && p.direction === 'ruang_sebelah')).toBe(true);
    const second = session.checkBoard('fase1');
    expect(second.messages.join(' ')).toMatch(/kokoh/);
    const third = session.checkBoard('fase1');
    expect(third.messages.length).toBeGreaterThanOrEqual(3);
    expect(session.state.truth).toBe(before.truth);
    expect(session.state.suspicion).toEqual(before.suspicion);
    expect(session.state.minute).toBe(before.minute);
    expect(session.state.flags.papan_fase1_selesai).toBeUndefined();
    expect(session.locked).toBe(false);
    // Setelah salah berkali-kali, susunan benar tetap diterima.
    session.clearBoardPhase('fase1');
    solvePhase(game, 'fase1');
    expect(session.state.flags.papan_fase1_selesai).toBe(true);
    expect(session.state.board.fase1.tries).toBe(3);
  });

  it('kepingan dari berkas 2014 yang ditaruh di papan memicu reaksi "bohong" dengan kertas dan pintu', () => {
    const game = startBab3();
    runSteps(game, BAB3_STEPS.filter((s) => ['makan', 'fase1', 'ronda', 'sisi_b', 'putar_sisi_b'].includes(s.name)));
    const { session, events, plays } = game;
    expect(session.boardView().phases[1].tray.map((c) => c.id)).toContain('p2_berkas');
    expect(session.placeCard('fase2', 'p2_pintu', 0)).toBe(true);
    expect(session.placeCard('fase2', 'p2_berkas', 1)).toBe(true);
    expect(session.placeCard('fase2', 'p2_nadia', 2)).toBe(true);
    const outcome = session.checkBoard('fase2');
    expect(outcome.kind).toBe('bohong');
    expect(outcome.messages[0]).toBe(CONTENT.board.phases[1].lie);
    expect(events).toContain('board:lie:fase2');
    const sounds = plays.filter((p) => ['kertas', 'pintu_tutup'].includes(p.sound)).map((p) => p.sound);
    expect(sounds).toEqual(expect.arrayContaining(['kertas', 'pintu_tutup']));
    // Kepingan berkas adalah kebohongan: tidak pernah memberi bukti atau skor.
    expect(session.state.evidence.filter((id) => id.includes('berkas'))).toEqual([]);
  });

  it('kepingan yang buktinya belum ada tidak bisa ditaruh, sisi B menunggu didengar sampai habis', () => {
    const game = startBab3();
    runSteps(game, BAB3_STEPS.filter((s) => ['makan', 'fase1', 'sisi_b'].includes(s.name)));
    const { session } = game;
    expect(session.state.evidence).toContain('rekaman_sisi_b');
    expect(session.placeCard('fase2', 'p2_kerja', 1)).toBe(false);
    expect(session.boardView().phases[1].locked.map((c) => c.id).sort()).toEqual(['p2_kerja', 'p2_pintu']);
    BAB3_STEPS.find((s) => s.name === 'putar_sisi_b')?.run(game);
    expect(session.placeCard('fase2', 'p2_kerja', 1)).toBe(true);
  });
});

describe('Bab 3: rekaman sisi B', () => {
  it('suara kedua tidak terbaca, pita dihentikan jari, dan rumah menjawab hanya pada pemutaran pertama', () => {
    const game = startBab3();
    runSteps(game, BAB3_STEPS.filter((s) => ['makan', 'fase1', 'sisi_b'].includes(s.name)));
    const { session, events, plays, silences } = game;
    const status = session.recordingStatus('rekaman_sisi_b');
    expect(status).toMatchObject({ playable: true, heard: false });
    const minute = session.state.minute;
    expect(session.playRecording('rekaman_sisi_b')).toBe(true);
    expect(events).toContain('recording:start:rekaman_sisi_b');
    const seen: string[] = [];
    while (session.locked) {
      const line = session.dialogue?.current;
      if (line) seen.push(`${line.speaker}: ${line.text}`);
      session.advance();
    }
    expect(seen.some((l) => l.startsWith('rek_pak_santosa: Jam tiga kurang sepuluh'))).toBe(true);
    expect(seen.some((l) => l.includes('Dia tidak akan...'))).toBe(true);
    // Suara kedua hanya iramanya: tidak ada baris yang mengucapkan kata-katanya, dan tidak menyebut nama.
    expect(seen.some((l) => l.includes('tidak terbaca') || l.includes('terlalu pelan'))).toBe(true);
    expect(events).toEqual(expect.arrayContaining(['story:suara_asing', 'story:kaset_berhenti', 'story:selot_dari_dapur']));
    expect(session.state.flags.rekaman_sisi_b_didengar).toBe(true);
    expect(session.state.minute).toBe(minute + 10);
    // Suara kedua jauh, pelan, dan terpotong (suara tidak selesai).
    const asing = plays.find((p) => p.sound === 'kaset_pria' && p.direction === 'jauh');
    expect(asing).toBeTruthy();
    expect(asing?.truncate).toBeLessThan(1);
    // Keheningan 3 detik sebelum dua selot digeser dari dapur (ruang sebelah).
    expect(silences).toContain(3);
    expect(plays.filter((p) => p.sound === 'kunci_putar' && p.direction === 'ruang_sebelah')).toHaveLength(2);

    // Mendengar ulang: tanpa waktu tambahan dan tanpa jawaban dunia nyata.
    const afterFirst = { minute: session.state.minute, selot: events.filter((e) => e === 'story:selot_dari_dapur').length };
    expect(session.playRecording('rekaman_sisi_b')).toBe(true);
    finishDialogues(session);
    expect(session.state.minute).toBe(afterFirst.minute);
    expect(events.filter((e) => e === 'story:selot_dari_dapur')).toHaveLength(afterFirst.selot);
  });
});

describe('Bab 3: rumah berubah mengikuti progres', () => {
  it('ruang kerja menjadi seperti malam itu setelah bagian pertama, ingatan malam mengisi suara atas setelah bagian kedua', () => {
    const game = startBab3();
    const { session } = game;
    const room = (id: string) => CONTENT.rooms[id];
    expect(artFor(room('ruang_kerja'), session.state)).toBe('ruang_kerja');
    expect(audioProfileFor(room('lantai_atas'), session.state)).toBe('atas');
    runSteps(game, BAB3_STEPS.filter((s) => ['makan', 'fase1'].includes(s.name)));
    expect(artFor(room('ruang_kerja'), session.state)).toBe('ruang_kerja_malam');
    expect(audioProfileFor(room('lantai_atas'), session.state)).toBe('atas');
    // Lampu meja hangat hanya menyala setelah bagian pertama.
    travel(game, 'ruang_kerja');
    expect(session.visibleLights().some((l) => l.color === '#ffc27a')).toBe(true);
    runSteps(game, BAB3_STEPS.filter((s) => ['ronda', 'sisi_b', 'putar_sisi_b', 'fase2'].includes(s.name)));
    for (const id of ['lantai_atas', 'kamar_raka', 'ruang_kerja']) {
      expect(audioProfileFor(room(id), session.state), id).toBe('ingatan');
    }
    // Ruangan bawah tidak ikut berubah.
    expect(audioProfileFor(room('dapur'), session.state)).toBe('padam');
  });

  it('benda baru muncul tepat pada waktunya: karpet setelah bagian kedua, buku jaga dan sisi B setelah bagian pertama', () => {
    const game = startBab3();
    const { session } = game;
    runSteps(game, BAB3_STEPS.filter((s) => ['makan'].includes(s.name)));
    travel(game, 'lantai_atas');
    expect(session.visibleHotspots().map((h) => h.id)).not.toContain('karpet_atas');
    travel(game, 'dapur');
    session.interact('pintu_belakang');
    expect(session.dialogue?.def.id).toBe('pintu_belakang_1');
    finishDialogues(session);
    expect(session.state.evidence).not.toContain('catatan_ronda_hadi');
    travel(game, 'ruang_kerja');
    session.interact('meja_kerja');
    expect(session.dialogue?.def.id).toBe('meja_kerja_2');
    finishDialogues(session);
    expect(session.state.evidence).not.toContain('rekaman_sisi_b');

    runSteps(game, BAB3_STEPS.filter((s) => ['fase1', 'ronda', 'sisi_b', 'putar_sisi_b', 'fase2'].includes(s.name)));
    travel(game, 'lantai_atas');
    expect(session.visibleHotspots().map((h) => h.id)).toContain('karpet_atas');
    // Pernyataan Bab 1 tentang pintu belakang dikoreksi setelah buku jaga ditemukan.
    travel(game, 'dapur');
    session.interact('pintu_belakang');
    expect(session.dialogue?.def.id).toBe('pintu_belakang_3');
    finishDialogues(session);
  });
});

describe('Bab 3: alur penuh', () => {
  it('dari Mulai sampai kartu Bab 4: tujuh bukti baru, tiga bagian papan, kebenaran 70, lalu Bab 4', () => {
    const game = startBab3();
    const { session, events, plays, silences } = game;
    expect(session.state.truth).toBe(51);
    // Bab 3 dimulai sekitar 04.00 (di simpanan 0.3.0 pukul 04.03, tergantung berapa lama pemain mendengar rekaman).
    expect(session.state.minute).toBeGreaterThan(3 * 60 + 50);
    expect(session.state.minute).toBeLessThan(4 * 60 + 10);
    runSteps(game, BAB3_STEPS);

    expect(session.state.chapter).toBe(4);
    // Sejak 0.5.0 Bab 4 sudah bisa dimainkan: kartu Bab 4 tampil sebagai pembuka.
    expect(session.chapter.status).toBe('tersedia');
    expect(session.state.flags.bab3_selesai).toBe(true);
    expect(session.locked).toBe(false);
    for (const phase of ['fase1', 'fase2', 'fase3']) expect(session.state.flags[`papan_${phase}_selesai`], phase).toBe(true);
    expect(session.state.evidence).toHaveLength(16 + 7);
    for (const e of bab3Evidence) expect(session.state.evidence, e.id).toContain(e.id);
    expect(bab3Evidence).toHaveLength(7);
    expect(session.state.truth).toBe(70);
    // Raka tetap tampak paling mencurigakan, Bima belum bertambah, Pak Hadi mulai terlihat.
    expect(session.state.suspicion).toEqual({ raka: 11, bima: 4, pak_hadi: 2 });
    expect(session.state.suspicion.raka).toBeGreaterThan(session.state.suspicion.bima);
    // Waktu: Bab 3 dimulai 04.03 dan selesai sebelum fajar benar-benar terbit.
    expect(session.state.minute).toBeGreaterThan(4 * 60 + 30);
    expect(session.state.minute).toBeLessThan(5 * 60 + 30);
    expect(session.room.id).toBe('lantai_atas');

    const order = [
      'chapter:3:start',
      'board:solved:fase1',
      'story:ketuk_luar',
      'story:ketuk_dalam_dua',
      'story:nadia_ingatan',
      'story:langkah_ragu',
      'recording:start:rekaman_sisi_b',
      'story:selot_dari_dapur',
      'board:solved:fase2',
      'story:suara_dari_kerja',
      'story:selot_geser',
      'story:langkah_turun',
      'board:solved:fase3',
      'story:telepon_ingatan_angkat',
      'story:langkah_naik',
      'story:gagang_jatuh',
      'story:panggil_raka',
      'story:pintu_jauh',
      'chapter:4:start',
    ];
    let at = -1;
    for (const id of order) {
      const found = events.indexOf(id, at + 1);
      expect(found, `${id} harus muncul setelah peristiwa sebelumnya`).toBeGreaterThan(at);
      at = found;
    }
    expect(events.filter((e) => e === 'chapter:4:start')).toHaveLength(1);
    expect(events.filter((e) => e.startsWith('ending:'))).toEqual([]);

    // Audio: ingatan keluarga, gagang jatuh, ketukan satu-satu. Tidak ada suara keras, keheningan 2 sampai 3 detik.
    const sounds = plays.map((p) => p.sound);
    for (const sound of ['kertas', 'ketuk', 'benda_jatuh', 'suara_ingatan_pria', 'suara_ingatan_wanita', 'kaset_putar', 'langkah_jauh', 'bisikan']) {
      expect(sounds, sound).toContain(sound);
    }
    for (const p of plays) expect(p.volume, p.sound).toBeLessThanOrEqual(0.5);
    for (const s of silences) {
      expect(s).toBeGreaterThanOrEqual(2);
      expect(s).toBeLessThanOrEqual(3);
    }
    // Keheningan mendahului tiga momen penting (ingatan malam itu) sebelum suaranya.
    expect(silences.length).toBeGreaterThanOrEqual(3);
  });

  it('skor kebenaran dan ambang ending tercatat: setelah Bab 3 kebenaran 70, ambang akhir disetel di Bab 6 (75 dan 85)', () => {
    expect(BALANCE.truthOpenMin).toBe(75);
    expect(BALANCE.truthSecretMin).toBe(85);
    const chapters = [1, 2, 3].map((c) => RAW_CONTENT.evidence.filter((e) => e.chapter === c).reduce((n, e) => n + (e.truth ?? 0), 0));
    expect(chapters).toEqual([23, 28, 19]);
    expect(chapters.reduce((a, b) => a + b, 0)).toBe(70);
  });

  it('30 urutan acak yang sah, dengan percobaan salah di sela-selanya, semuanya berakhir di Bab 4 dengan kebenaran 70', () => {
    const rng = seededRng(7702);
    for (let run = 0; run < 30; run++) {
      const order = randomValidOrder(rng);
      const game = startBab3();
      const label = order.map((o) => o.name).join(',');
      for (const step of order) {
        expect(game.session.state.chapter, `${label} sebelum ${step.name}`).toBe(3);
        // Sebelum memeriksa sebuah bagian, coba beberapa susunan salah yang acak.
        if (step.name.startsWith('fase')) {
          const phase = CONTENT.board.phases.find((p) => p.id === step.name);
          if (!phase) throw new Error(step.name);
          const available = game.session.boardView().phases.find((p) => p.id === phase.id)?.tray.map((c) => c.id) ?? [];
          // Salah satu dari beberapa percobaan memakai kepingan menyesatkan bila tersedia.
          for (let t = 0; t < 1 + Math.floor(rng() * 3); t++) {
            game.session.clearBoardPhase(phase.id);
            const shuffled = available.slice().sort(() => rng() - 0.5).slice(0, phase.slots.length);
            shuffled.forEach((id, slot) => game.session.placeCard(phase.id, id, slot));
            const outcome = game.session.checkBoard(phase.id);
            if (outcome.kind === 'benar') {
              // Susunan acak kebetulan benar: bagian selesai dan dialognya berjalan, itu sah.
              finishDialogues(game.session);
              break;
            }
            expect(['salah', 'bohong', 'belum_penuh'], label).toContain(outcome.kind);
          }
          if (game.session.state.flags[`papan_${phase.id}_selesai`]) continue;
          game.session.clearBoardPhase(phase.id);
        }
        step.run(game);
      }
      expect(game.session.state.chapter, label).toBe(4);
      expect(game.session.state.truth, label).toBe(70);
      expect(game.session.state.suspicion, label).toEqual({ raka: 11, bima: 4, pak_hadi: 2 });
      expect(game.session.state.evidence, label).toHaveLength(23);
      expect(game.events.filter((e) => e === 'chapter:4:start'), label).toHaveLength(1);
    }
  });

  it('tidak membuka motif Bima atau keterlibatan Raka, dan "Kamu sudah dengar?" tidak diucapkan utuh', () => {
    const texts: string[] = [];
    for (const d of bab3Dialogues) for (const l of d.lines) texts.push(`${d.id}: ${l.text}`);
    for (const e of bab3Evidence) texts.push(`${e.id}: ${e.title} ${e.summary} ${e.text}`);
    for (const p of CONTENT.board.phases) {
      texts.push(p.intro, p.lie, ...p.wrong, ...p.hints);
      for (const c of p.cards) texts.push(`${c.id}: ${c.title} ${c.text} ${c.source} ${c.lockedHint ?? ''}`);
    }
    for (const t of texts) {
      const lower = t.toLowerCase();
      expect(lower, t).not.toContain('kamu sudah dengar');
      expect(lower, t).not.toContain('bima');
      expect(lower, t).not.toContain('saudara kandung');
      expect(lower, t).not.toContain('membunuh');
    }
    const game = startBab3();
    runSteps(game, BAB3_STEPS);
    expect(game.session.state.flags.raka_terlibat).toBeUndefined();
    expect(game.session.state.accusation).toBeNull();
  });

  it('semua peristiwa yang dipancarkan dialog Bab 3 punya suara, dan papan punya reaksi suara untuk tiap bagian', () => {
    const ids = new Set(bab3Dialogues.map((d) => d.id));
    let count = 0;
    for (const d of RAW_CONTENT.dialogues.filter((x) => ids.has(x.id))) {
      const effects = [...(d.onEnd ?? []), ...d.lines.flatMap((l) => l.effects ?? [])];
      for (const e of effects) {
        if (e.type !== 'event') continue;
        count += 1;
        expect(AUDIO_MAP.events[e.id], `${d.id}: ${e.id}`).toBeTruthy();
      }
    }
    expect(count).toBeGreaterThan(20);
    for (const phase of CONTENT.board.phases) {
      expect(AUDIO_MAP.events[`board:wrong:${phase.id}`], phase.id).toBeTruthy();
      // Keheningan 2 sampai 3 detik mendahului setiap ingatan malam itu.
      const solved = AUDIO_MAP.events[`board:solved:${phase.id}`];
      expect(solved?.steps[0].type, phase.id).toBe('silence');
      // Bagian yang punya kepingan menyesatkan punya reaksi bohong sendiri.
      if (phase.cards.some((c) => c.slot === undefined)) expect(AUDIO_MAP.events[`board:lie:${phase.id}`], phase.id).toBeTruthy();
    }
    expect(AUDIO_MAP.events['board:open']).toBeTruthy();
    expect(AUDIO_MAP.events['board:place']).toBeTruthy();
    for (const e of bab3Evidence.filter((x) => x.recording)) {
      expect(AUDIO_MAP.events[`recording:start:${e.id}`], e.id).toBeTruthy();
    }
  });

  it('akhir Bab 3 memicu kartu Bab 4, dan simpanan di kartu itu langsung Lanjutkan ke isi Bab 4', () => {
    const game = startBab3();
    runSteps(game, BAB3_STEPS);
    const serialized = serialize(game.session.state, 1);
    const parsed = parseSave(serialized, CONTENT);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.state.chapter).toBe(4);
    expect(parsed.state.truth).toBe(70);
    expect(Object.keys(parsed.state.board)).toEqual(['fase1', 'fase2', 'fase3']);
    const resumed = new GameSession(CONTENT, parsed.state);
    resumed.resume();
    expect(resumed.chapter.status).toBe('tersedia');
    expect(resumed.dialogue?.def.id).toBe('bab4_mulai');
    // Papan tetap bisa dibuka dan semuanya tersusun.
    expect(resumed.boardAvailable).toBe(true);
    expect(resumed.boardView().phases.map((p) => p.status)).toEqual(['selesai', 'selesai', 'selesai']);
  });
});

describe('Bab 3: lanjutan simpanan 0.3.0', () => {
  it('simpanan 0.3.0 di kartu Bab 3 dimuat lewat migrasi dan isinya utuh', () => {
    const parsed = parseSave(SAVE_V2_BAB3_CARD, CONTENT);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    const { state } = parsed;
    expect(state.chapter).toBe(3);
    expect(state.roomId).toBe('ruang_rahasia');
    expect(formatClock(state.minute)).toBe('04.03');
    expect(state.evidence).toHaveLength(16);
    expect(state.truth).toBe(51);
    expect(state.suspicion).toEqual({ raka: 9, bima: 4, pak_hadi: 1 });
    expect(state.board).toEqual({});
    expect(state.flags.bab2_selesai).toBe(true);
    expect(state.flags.kartu_bab3_ditutup).toBeUndefined();
  });

  it('Lanjutkan langsung masuk ke isi Bab 3 sampai kartu Bab 4', () => {
    const parsed = parseSave(SAVE_V2_BAB3_CARD, CONTENT);
    if (!parsed.ok) throw new Error(parsed.error);
    const game = newGame(parsed.state);
    const { session } = game;
    session.resume();
    // Bab 3 sudah bisa dimainkan, jadi dialog pembuka langsung berjalan tanpa kartu.
    expect(session.chapter.status).toBe('tersedia');
    expect(session.dialogue?.def.id).toBe('bab3_mulai');
    expect(session.boardAvailable).toBe(true);
    finishDialogues(session);
    expect(session.room.id).toBe('ruang_rahasia');
    expect(artFor(session.room, session.state)).toBe('ruang_rahasia');

    runSteps(game, BAB3_STEPS);
    expect(session.state.chapter).toBe(4);
    expect(session.state.truth).toBe(70);
    expect(session.state.suspicion).toEqual({ raka: 11, bima: 4, pak_hadi: 2 });
    expect(session.state.flags.bab3_selesai).toBe(true);
    expect(game.events).toContain('chapter:4:start');
    expect(game.events).toContain('board:solved:fase3');
  });

  it('simpanan di tengah Bab 3 mempertahankan susunan papan dan bisa dilanjutkan', () => {
    const game = startBab3();
    runSteps(game, BAB3_STEPS.filter((s) => s.name === 'makan'));
    const { session } = game;
    expect(session.placeCard('fase1', 'p1_makan', 0)).toBe(true);
    expect(session.placeCard('fase1', 'p1_selot', 1)).toBe(true);
    session.checkBoard('fase1');
    const parsed = parseSave(serialize(session.state, 5), CONTENT);
    if (!parsed.ok) throw new Error(parsed.error);
    expect(parsed.state.board.fase1.slots).toEqual(['p1_makan', 'p1_selot', null]);
    const resumed = newGame(parsed.state);
    resumed.session.resume();
    expect(resumed.session.dialogue).toBeNull();
    expect(resumed.session.placeCard('fase1', 'p1_kaset', 2)).toBe(true);
    resumed.session.clearBoardPhase('fase1');
    runSteps(resumed, BAB3_STEPS.filter((s) => s.name !== 'makan'));
    expect(resumed.session.state.chapter).toBe(4);
    expect(resumed.session.state.truth).toBe(70);
  });
});
