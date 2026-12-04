import { expect } from 'vitest';
import { AUDIO_MAP } from '../src/audio/data';
import { AudioDirector } from '../src/audio/director';
import type { AudioSink, ResolvedPlay } from '../src/audio/types';
import { audioProfileFor } from '../src/core/audioProfile';
import { solutionOf } from '../src/core/board';
import { CONTENT } from '../src/core/content';
import { seededRng } from '../src/core/rng';
import { GameSession } from '../src/core/session';
import type { GameState } from '../src/core/types';
import { finishDialogues } from './helpers';

/** Permainan lengkap dengan perekam peristiwa dan audio, dipakai tes alur Bab 1 sampai 5. `state` bila melanjutkan simpanan. */
export function newGame(state?: GameState) {
  const session = new GameSession(CONTENT, state);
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

export type Game = ReturnType<typeof newGame>;

/** Pintu yang membawa dari satu ruangan ke ruangan di sebelahnya. */
export const DOORS: Record<string, Record<string, string>> = {
  teras: { ruang_tamu: 'pintu_depan', rumah_hadi: 'ke_rumah_hadi' },
  ruang_tamu: { teras: 'pintu_teras', tangga: 'ke_tangga' },
  tangga: { ruang_tamu: 'tangga_ke_ruang_tamu', lorong: 'tangga_ke_lorong' },
  lorong: { tangga: 'lorong_ke_tangga', dapur: 'ke_dapur' },
  dapur: { lorong: 'dapur_ke_lorong' },
};
// Bab 2: lantai atas, kamar-kamar, dan ruang di bawah tangga. Pintu-pintu ini baru bisa dipakai
// setelah syaratnya terpenuhi (naik tangga sejak Bab 2, kunci kamar Nadia, buku harian untuk panel).
Object.assign(DOORS.tangga, { lantai_atas: 'tangga_naik', ruang_rahasia: 'panel_bawah_tangga' });
Object.assign(DOORS.lorong, { kamar_nadia: 'pintu_kamar_nadia' });
Object.assign(DOORS, {
  lantai_atas: { tangga: 'atas_ke_tangga', kamar_raka: 'pintu_kamar_raka', ruang_kerja: 'pintu_ruang_kerja' },
  kamar_raka: { lantai_atas: 'kamar_raka_ke_lorong' },
  ruang_kerja: { lantai_atas: 'ruang_kerja_ke_lorong' },
  kamar_nadia: { lorong: 'kamar_nadia_ke_lorong' },
  ruang_rahasia: { tangga: 'rahasia_ke_tangga' },
});
// Bab 4: rumah Pak Hadi di seberang jalan. Pintunya baru ada sejak Bab 4.
Object.assign(DOORS, { rumah_hadi: { teras: 'hadi_ke_teras' } });
// Bab 6: papan lantai di bawah selimut terbuka setelah kode ketukan, dan di bawahnya ada satu ruangan kecil.
Object.assign(DOORS.ruang_rahasia, { ruang_bawah: 'papan_terbuka_pintu' });
Object.assign(DOORS, { ruang_bawah: { ruang_rahasia: 'bawah_ke_atas' } });

/** Benda yang memberi bukti wajib, dan ruangan tempatnya. */
export const FINDS: { room: string; hotspot: string; evidence: string }[] = [
  { room: 'teras', hotspot: 'kotak_surat', evidence: 'surat_untuk_raka' },
  { room: 'ruang_tamu', hotspot: 'foto_keluarga', evidence: 'foto_keluarga' },
  { room: 'ruang_tamu', hotspot: 'jam_besar', evidence: 'ingatan_jam' },
  { room: 'tangga', hotspot: 'noda_tangga', evidence: 'noda_kaki_tangga' },
  { room: 'lorong', hotspot: 'telepon_lorong', evidence: 'ingatan_telepon' },
  { room: 'dapur', hotspot: 'kursi_makan', evidence: 'foto_goresan_kursi' },
  { room: 'dapur', hotspot: 'rak_pisau', evidence: 'catatan_rak_pisau' },
];

export function press(game: Game, hotspot: string): void {
  expect(game.session.interact(hotspot), `hotspot ${hotspot} harus bisa dipakai di ${game.session.room.id}`).toBe(true);
  finishDialogues(game.session);
}

/** Berjalan ke ruangan tujuan lewat pintu-pintu yang ada (pencarian jalur terpendek). */
export function travel(game: Game, target: string): void {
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
  for (const door of path) {
    // Sejak Bab 5 lorong menuju dapur memanjang: pintu yang sama harus ditempuh beberapa kali.
    const here = game.session.room.id;
    for (let tries = 0; tries < 4 && game.session.room.id === here; tries++) press(game, door);
  }
  expect(game.session.room.id).toBe(target);
}

export function start(): Game {
  const game = newGame();
  game.session.begin();
  finishDialogues(game.session);
  return game;
}

/** Memainkan Bab 1 sampai selesai: semua bukti wajib, lalu 03.13 dan masuk Bab 2. */
export function playBab1(game: Game): void {
  for (const find of FINDS) {
    travel(game, find.room);
    press(game, find.hotspot);
  }
}

/**
 * Simpanan asli dari game 0.2.0 yang berhenti di kartu Bab 2 (Bab 1 selesai, Bab 2 saat itu belum
 * bisa dimainkan). Dibekukan di sini supaya 0.3.0 dan seterusnya tetap bisa melanjutkannya.
 */
export const SAVE_V2_BAB2_CARD =
  '{"version":2,"savedAt":1796400000000,"state":{"chapter":2,"roomId":"tangga","minute":193,"visited":["teras","ruang_tamu","tangga","lorong","dapur"],"flags":{"bab1_tiba_selesai":true,"hotspot:kotak_surat":true,"hotspot:pintu_depan":true,"pintu_depan_dibuka":true,"hotspot:foto_keluarga":true,"hotspot:jam_besar":true,"hotspot:ke_tangga":true,"tangga_dikunjungi":true,"hotspot:noda_tangga":true,"hotspot:tangga_ke_lorong":true,"lorong_dikunjungi":true,"hotspot:telepon_lorong":true,"hotspot:ke_dapur":true,"dapur_dikunjungi":true,"hotspot:kursi_makan":true,"hotspot:rak_pisau":true,"trigger:bab1_0313":true,"lampu_mati":true,"bab1_selesai":true},"evidence":["catatan_laporan","surat_untuk_raka","foto_keluarga","ingatan_jam","noda_kaki_tangga","ingatan_telepon","foto_goresan_kursi","catatan_rak_pisau"],"truth":23,"suspicion":{"raka":3,"bima":2,"pak_hadi":0},"accusation":null,"accusations":[],"decision":null}}';

/** Satu langkah penyelidikan Bab 2: ruangan, benda yang diperiksa, bukti yang didapat, dan syaratnya. */
export interface Bab2Step {
  name: string;
  room: string;
  hotspot: string;
  /** Bukti yang harus bertambah (kosong bila langkah hanya memberi petunjuk atau membuka sesuatu). */
  evidence?: string;
  /** Nama langkah yang harus sudah dikerjakan lebih dulu. */
  needs?: string[];
  /** Memutar rekaman dari panel bukti, bukan memeriksa benda. */
  play?: string;
}

export const BAB2_STEPS: Bab2Step[] = [
  { name: 'foto', room: 'ruang_tamu', hotspot: 'foto_keluarga', evidence: 'foto_asli_keluarga' },
  { name: 'kunci', room: 'ruang_tamu', hotspot: 'jam_besar', needs: ['foto'] },
  { name: 'selot', room: 'kamar_raka', hotspot: 'pintu_dalam_raka', evidence: 'ingatan_selot_kamar' },
  { name: 'laci', room: 'kamar_raka', hotspot: 'laci_raka', evidence: 'laci_kamar_raka' },
  { name: 'meja_kerja', room: 'ruang_kerja', hotspot: 'meja_kerja', evidence: 'rekaman_ayah' },
  { name: 'kaset', room: 'kamar_nadia', hotspot: 'kotak_kaset_nadia', evidence: 'kaset_keluarga', needs: ['kunci'] },
  { name: 'buku', room: 'kamar_nadia', hotspot: 'rak_buku_nadia', evidence: 'buku_harian_nadia', needs: ['kunci'] },
  { name: 'dokumen', room: 'ruang_rahasia', hotspot: 'kotak_dokumen', evidence: 'salinan_dokumen_yayasan', needs: ['buku'] },
  { name: 'selimut', room: 'ruang_rahasia', hotspot: 'selimut_lantai', evidence: 'ingatan_ruang_rahasia', needs: ['buku'] },
  { name: 'putar_ayah', room: '', hotspot: '', play: 'rekaman_ayah', needs: ['meja_kerja'] },
  { name: 'putar_kaset', room: '', hotspot: '', play: 'kaset_keluarga', needs: ['kaset', 'meja_kerja'] },
];

/** Mengerjakan satu langkah Bab 2 dan menyelesaikan semua dialog yang muncul. */
export function doBab2Step(game: Game, step: Bab2Step): void {
  if (step.play) {
    expect(game.session.playRecording(step.play), `rekaman ${step.play} harus bisa diputar`).toBe(true);
    finishDialogues(game.session);
    return;
  }
  travel(game, step.room);
  press(game, step.hotspot);
  if (step.evidence) expect(game.session.state.evidence).toContain(step.evidence);
}

/**
 * Simpanan asli dari game 0.3.0 yang berhenti di kartu Bab 3 (Bab 2 selesai, Bab 3 saat itu belum
 * bisa dimainkan), skema versi 2. Dibekukan di sini supaya 0.4.0 dan seterusnya tetap bisa
 * melanjutkannya langsung ke isi Bab 3. Ditangkap dari 0.3.0 yang berjalan di browser.
 */
export const SAVE_V2_BAB3_CARD =
  '{"version":2,"savedAt":1796327563300,"state":{"chapter":3,"roomId":"ruang_rahasia","minute":243,"visited":["teras","ruang_tamu","tangga","lorong","dapur","lantai_atas","kamar_raka","ruang_kerja","kamar_nadia","ruang_rahasia"],"flags":{"bab1_tiba_selesai":true,"hotspot:kotak_surat":true,"hotspot:pintu_depan":true,"pintu_depan_dibuka":true,"hotspot:foto_keluarga":true,"hotspot:jam_besar":true,"hotspot:ke_tangga":true,"tangga_dikunjungi":true,"hotspot:noda_tangga":true,"hotspot:jejak_lembap":true,"hotspot:tangga_ke_lorong":true,"lorong_dikunjungi":true,"hotspot:telepon_lorong":true,"hotspot:ke_dapur":true,"dapur_dikunjungi":true,"hotspot:kursi_makan":true,"hotspot:rak_pisau":true,"trigger:bab1_0313":true,"lampu_mati":true,"bab1_selesai":true,"hotspot:pintu_kamar_nadia":true,"hotspot:lorong_ke_tangga":true,"hotspot:tangga_naik":true,"atas_dikunjungi":true,"hotspot:telepon_atas":true,"telepon_atas_dilihat":true,"hotspot:pintu_kamar_raka":true,"kamar_raka_dikunjungi":true,"hotspot:pintu_dalam_raka":true,"hotspot:laci_raka":true,"hotspot:meja_belajar":true,"buku_hitung_raka":true,"hotspot:kamar_raka_ke_lorong":true,"hotspot:pintu_ruang_kerja":true,"kerja_dikunjungi":true,"hotspot:piagam_dinding":true,"hotspot:lemari_arsip":true,"hotspot:meja_kerja":true,"pemutar_kaset":true,"rekaman_ayah_didengar":true,"hotspot:ruang_kerja_ke_lorong":true,"hotspot:atas_ke_tangga":true,"hotspot:tangga_ke_ruang_tamu":true,"kunci_nadia_ditemukan":true,"kamar_nadia_dibuka":true,"hotspot:meja_rias_nadia":true,"hotspot:kotak_kaset_nadia":true,"hotspot:rak_buku_nadia":true,"pintu_atas_terbuka":true,"kaset_keluarga_didengar":true,"hotspot:kamar_nadia_ke_lorong":true,"hotspot:panel_bawah_tangga":true,"ruang_rahasia_dibuka":true,"hotspot:coretan_dinding":true,"hotspot:kotak_dokumen":true,"hotspot:selimut_lantai":true,"trigger:bab2_akhir":true,"bab2_selesai":true},"evidence":["catatan_laporan","surat_untuk_raka","foto_keluarga","ingatan_jam","noda_kaki_tangga","ingatan_telepon","foto_goresan_kursi","catatan_rak_pisau","ingatan_selot_kamar","laci_kamar_raka","rekaman_ayah","foto_asli_keluarga","kaset_keluarga","buku_harian_nadia","salinan_dokumen_yayasan","ingatan_ruang_rahasia"],"truth":51,"suspicion":{"raka":9,"bima":4,"pak_hadi":1},"accusation":null,"accusations":[],"decision":null}}';

/** Memasang susunan yang benar di satu bagian papan dengan menaruh kepingan satu per satu. */
export function placeSolution(game: Game, phaseId: string): void {
  const phase = CONTENT.board.phases.find((p) => p.id === phaseId);
  if (!phase) throw new Error(`Bagian papan tidak ada: ${phaseId}`);
  solutionOf(phase).forEach((cardId, slot) => {
    expect(cardId, `${phaseId} slot ${slot}`).not.toBeNull();
    expect(game.session.placeCard(phaseId, cardId as string, slot), `${cardId} harus bisa ditaruh`).toBe(true);
  });
}

/** Menyusun satu bagian papan dengan benar, memeriksanya, dan menyelesaikan ingatan yang diputar rumah. */
export function solvePhase(game: Game, phaseId: string): void {
  placeSolution(game, phaseId);
  const outcome = game.session.checkBoard(phaseId);
  expect(outcome.kind, `${phaseId} harus benar`).toBe('benar');
  finishDialogues(game.session);
}

/** Satu langkah penyelidikan Bab 3. */
export interface Bab3Step {
  name: string;
  /** Nama langkah yang harus sudah dikerjakan lebih dulu. */
  needs?: string[];
  run: (game: Game) => void;
}

export const BAB3_STEPS: Bab3Step[] = [
  {
    name: 'makan',
    run: (g) => {
      travel(g, 'dapur');
      press(g, 'meja_makan');
      expect(g.session.state.evidence).toContain('ingatan_makan_malam');
    },
  },
  { name: 'fase1', needs: ['makan'], run: (g) => solvePhase(g, 'fase1') },
  {
    name: 'ronda',
    needs: ['fase1'],
    run: (g) => {
      travel(g, 'dapur');
      press(g, 'pintu_belakang');
      expect(g.session.state.evidence).toContain('catatan_ronda_hadi');
    },
  },
  {
    name: 'sisi_b',
    needs: ['fase1'],
    run: (g) => {
      travel(g, 'ruang_kerja');
      press(g, 'meja_kerja');
      expect(g.session.state.evidence).toContain('rekaman_sisi_b');
    },
  },
  {
    name: 'putar_sisi_b',
    needs: ['sisi_b'],
    run: (g) => {
      expect(g.session.playRecording('rekaman_sisi_b'), 'sisi B harus bisa diputar').toBe(true);
      finishDialogues(g.session);
    },
  },
  { name: 'fase2', needs: ['ronda', 'putar_sisi_b'], run: (g) => solvePhase(g, 'fase2') },
  {
    name: 'karpet',
    needs: ['fase2'],
    run: (g) => {
      travel(g, 'lantai_atas');
      press(g, 'karpet_atas');
      expect(g.session.state.evidence).toContain('noda_karpet_atas');
    },
  },
  { name: 'fase3', needs: ['karpet'], run: (g) => solvePhase(g, 'fase3') },
];

/** Memainkan Bab 1 dan Bab 2 sampai kartu Bab 3, menutup kartu itu, dan menyelesaikan dialog pembuka Bab 3. */
export function startBab3(game: Game = start()): Game {
  playBab1(game);
  for (const step of BAB2_STEPS) doBab2Step(game, step);
  expect(game.session.state.chapter).toBe(3);
  game.session.dismissChapterCard(3);
  finishDialogues(game.session);
  return game;
}

/**
 * Simpanan asli dari game 0.4.0 yang berhenti di kartu Bab 4 (Bab 3 selesai, Bab 4 saat itu belum
 * bisa dimainkan), skema versi 3. Dibekukan di sini supaya 0.5.0 dan seterusnya tetap bisa
 * melanjutkannya langsung ke isi Bab 4. Ditangkap dari 0.4.0 yang berjalan di browser.
 */
export const SAVE_V3_BAB4_CARD =
  '{"version":3,"savedAt":1796333786134,"state":{"chapter":4,"roomId":"lantai_atas","minute":299,"visited":["teras","ruang_tamu","tangga","lorong","dapur","lantai_atas","kamar_raka","ruang_kerja","kamar_nadia","ruang_rahasia"],"flags":{"bab1_tiba_selesai":true,"hotspot:kotak_surat":true,"hotspot:pintu_depan":true,"pintu_depan_dibuka":true,"hotspot:foto_keluarga":true,"hotspot:jam_besar":true,"hotspot:ke_tangga":true,"tangga_dikunjungi":true,"hotspot:noda_tangga":true,"hotspot:jejak_lembap":true,"hotspot:tangga_ke_lorong":true,"lorong_dikunjungi":true,"hotspot:telepon_lorong":true,"hotspot:ke_dapur":true,"dapur_dikunjungi":true,"hotspot:kursi_makan":true,"hotspot:rak_pisau":true,"trigger:bab1_0313":true,"lampu_mati":true,"bab1_selesai":true,"kartu_bab2_ditutup":true,"hotspot:pintu_kamar_nadia":true,"hotspot:lorong_ke_tangga":true,"hotspot:tangga_naik":true,"atas_dikunjungi":true,"hotspot:telepon_atas":true,"telepon_atas_dilihat":true,"hotspot:pintu_kamar_raka":true,"kamar_raka_dikunjungi":true,"hotspot:pintu_dalam_raka":true,"hotspot:laci_raka":true,"hotspot:meja_belajar":true,"buku_hitung_raka":true,"hotspot:kamar_raka_ke_lorong":true,"hotspot:pintu_ruang_kerja":true,"kerja_dikunjungi":true,"hotspot:piagam_dinding":true,"hotspot:lemari_arsip":true,"hotspot:meja_kerja":true,"pemutar_kaset":true,"rekaman_ayah_didengar":true,"hotspot:ruang_kerja_ke_lorong":true,"hotspot:atas_ke_tangga":true,"hotspot:tangga_ke_ruang_tamu":true,"kunci_nadia_ditemukan":true,"kamar_nadia_dibuka":true,"hotspot:meja_rias_nadia":true,"hotspot:kotak_kaset_nadia":true,"hotspot:rak_buku_nadia":true,"pintu_atas_terbuka":true,"kaset_keluarga_didengar":true,"hotspot:kamar_nadia_ke_lorong":true,"hotspot:panel_bawah_tangga":true,"ruang_rahasia_dibuka":true,"hotspot:coretan_dinding":true,"hotspot:kotak_dokumen":true,"hotspot:selimut_lantai":true,"trigger:bab2_akhir":true,"bab2_selesai":true,"kartu_bab3_ditutup":true,"trigger:bab3_mulai":true,"hotspot:rahasia_ke_tangga":true,"hotspot:meja_makan":true,"papan_fase1_selesai":true,"hotspot:pintu_belakang":true,"hotspot:dapur_ke_lorong":true,"rekaman_sisi_b_didengar":true,"papan_fase2_selesai":true,"hotspot:karpet_atas":true,"papan_fase3_selesai":true,"bab3_selesai":true},"evidence":["catatan_laporan","surat_untuk_raka","foto_keluarga","ingatan_jam","noda_kaki_tangga","ingatan_telepon","foto_goresan_kursi","catatan_rak_pisau","ingatan_selot_kamar","laci_kamar_raka","rekaman_ayah","foto_asli_keluarga","kaset_keluarga","buku_harian_nadia","salinan_dokumen_yayasan","ingatan_ruang_rahasia","ingatan_makan_malam","ingatan_janji_nadia","catatan_ronda_hadi","rekaman_sisi_b","ingatan_nadia_berani","noda_karpet_atas","ingatan_telepon_atas"],"truth":70,"suspicion":{"raka":11,"bima":4,"pak_hadi":2},"accusation":null,"accusations":[],"decision":null,"board":{"fase1":{"slots":["p1_makan","p1_kaset","p1_selot"],"tries":1},"fase2":{"slots":["p2_pintu","p2_kerja","p2_nadia"],"tries":1},"fase3":{"slots":["p3_telepon","p3_pisau","p3_fajar"],"tries":1}}}}';

/** Satu langkah penyelidikan Bab 4. */
export interface Bab4Step {
  name: string;
  /** Nama langkah yang harus sudah dikerjakan lebih dulu. */
  needs?: string[];
  run: (game: Game) => void;
}

export const BAB4_STEPS: Bab4Step[] = [
  {
    name: 'hadi',
    run: (g) => {
      travel(g, 'rumah_hadi');
      press(g, 'pak_hadi');
      expect(g.session.state.evidence).toContain('kesaksian_pak_hadi');
    },
  },
  {
    name: 'buku_jaga',
    needs: ['hadi'],
    run: (g) => {
      travel(g, 'rumah_hadi');
      press(g, 'rak_buku_jaga');
      expect(g.session.state.evidence).toContain('buku_jaga_tahunan');
    },
  },
  {
    name: 'brankas',
    needs: ['hadi'],
    run: (g) => {
      travel(g, 'ruang_kerja');
      press(g, 'piagam_dinding');
      expect(g.session.state.evidence).toContain('dokumen_adopsi');
      expect(g.session.state.evidence).toContain('permohonan_bima');
    },
  },
  {
    name: 'laci',
    needs: ['brankas'],
    run: (g) => {
      travel(g, 'kamar_raka');
      press(g, 'laci_raka');
      expect(g.session.state.evidence).toContain('surat_b_lama');
      expect(g.session.state.evidence).toContain('foto_dua_anak');
    },
  },
  {
    name: 'pintu',
    needs: ['brankas'],
    run: (g) => {
      travel(g, 'dapur');
      press(g, 'pintu_belakang');
      expect(g.session.state.evidence).toContain('ingatan_pintu_belakang');
    },
  },
];

/** Mengerjakan langkah-langkah Bab 3 sampai kartu Bab 4. */
export function finishBab3(game: Game): Game {
  for (const step of BAB3_STEPS) step.run(game);
  return game;
}

/** Memainkan Bab 1 sampai 3, menutup kartu Bab 4, dan menyelesaikan dialog pembuka Bab 4. */
export function startBab4(game: Game = start()): Game {
  startBab3(game);
  finishBab3(game);
  expect(game.session.state.chapter).toBe(4);
  game.session.dismissChapterCard(4);
  finishDialogues(game.session);
  return game;
}

/** Mengerjakan langkah-langkah Bab 4 sampai kartu Bab 5 (tanpa menutup kartu). */
export function finishBab4(game: Game): Game {
  for (const step of BAB4_STEPS) step.run(game);
  return game;
}

/**
 * Simpanan asli dari game 0.5.0 yang berhenti di kartu Bab 5 tanpa tuduhan apa pun (Bab 4 selesai,
 * Bab 5 saat itu belum bisa dimainkan), skema versi 3: 30 bukti, kebenaran 84, jam 05.48.
 * Dibekukan di sini supaya 0.6.0 dan seterusnya tetap bisa melanjutkannya langsung ke isi Bab 5.
 * Ditangkap dari 0.5.0 yang berjalan di browser.
 */
export const SAVE_V3_BAB5_CARD =
  '{"version":3,"savedAt":1796339903434,"state":{"chapter":5,"roomId":"ruang_tamu","minute":348,"visited":["teras","ruang_tamu","tangga","lorong","dapur","lantai_atas","kamar_raka","ruang_kerja","kamar_nadia","ruang_rahasia","rumah_hadi"],"flags":{"bab1_tiba_selesai":true,"hotspot:kotak_surat":true,"hotspot:pintu_depan":true,"pintu_depan_dibuka":true,"hotspot:foto_keluarga":true,"hotspot:jam_besar":true,"hotspot:ke_tangga":true,"tangga_dikunjungi":true,"hotspot:noda_tangga":true,"hotspot:jejak_lembap":true,"hotspot:tangga_ke_lorong":true,"lorong_dikunjungi":true,"hotspot:telepon_lorong":true,"hotspot:ke_dapur":true,"dapur_dikunjungi":true,"hotspot:kursi_makan":true,"hotspot:rak_pisau":true,"trigger:bab1_0313":true,"lampu_mati":true,"bab1_selesai":true,"kartu_bab2_ditutup":true,"hotspot:pintu_kamar_nadia":true,"hotspot:lorong_ke_tangga":true,"hotspot:tangga_naik":true,"atas_dikunjungi":true,"hotspot:telepon_atas":true,"telepon_atas_dilihat":true,"hotspot:pintu_kamar_raka":true,"kamar_raka_dikunjungi":true,"hotspot:pintu_dalam_raka":true,"hotspot:laci_raka":true,"hotspot:meja_belajar":true,"buku_hitung_raka":true,"hotspot:kamar_raka_ke_lorong":true,"hotspot:pintu_ruang_kerja":true,"kerja_dikunjungi":true,"hotspot:piagam_dinding":true,"hotspot:lemari_arsip":true,"hotspot:meja_kerja":true,"pemutar_kaset":true,"rekaman_ayah_didengar":true,"hotspot:ruang_kerja_ke_lorong":true,"hotspot:atas_ke_tangga":true,"hotspot:tangga_ke_ruang_tamu":true,"kunci_nadia_ditemukan":true,"kamar_nadia_dibuka":true,"hotspot:meja_rias_nadia":true,"hotspot:kotak_kaset_nadia":true,"hotspot:rak_buku_nadia":true,"pintu_atas_terbuka":true,"kaset_keluarga_didengar":true,"hotspot:kamar_nadia_ke_lorong":true,"hotspot:panel_bawah_tangga":true,"ruang_rahasia_dibuka":true,"hotspot:coretan_dinding":true,"hotspot:kotak_dokumen":true,"hotspot:selimut_lantai":true,"trigger:bab2_akhir":true,"bab2_selesai":true,"kartu_bab3_ditutup":true,"trigger:bab3_mulai":true,"hotspot:rahasia_ke_tangga":true,"hotspot:meja_makan":true,"papan_fase1_selesai":true,"hotspot:pintu_belakang":true,"hotspot:dapur_ke_lorong":true,"rekaman_sisi_b_didengar":true,"papan_fase2_selesai":true,"hotspot:karpet_atas":true,"papan_fase3_selesai":true,"bab3_selesai":true,"kartu_bab4_ditutup":true,"trigger:bab4_mulai":true,"tuduhan_dibuka":true,"hotspot:ke_rumah_hadi":true,"hadi_dikunjungi":true,"hotspot:rak_buku_jaga":true,"hotspot:pak_hadi":true,"kunci_brankas":true,"hadi_bicara":true,"hotspot:kalender_hadi":true,"hotspot:jendela_hadi":true,"hotspot:hadi_ke_teras":true,"bima_diketahui":true,"trigger:bab4_akhir":true,"bab4_selesai":true},"evidence":["catatan_laporan","surat_untuk_raka","foto_keluarga","ingatan_jam","noda_kaki_tangga","ingatan_telepon","foto_goresan_kursi","catatan_rak_pisau","ingatan_selot_kamar","laci_kamar_raka","rekaman_ayah","foto_asli_keluarga","kaset_keluarga","buku_harian_nadia","salinan_dokumen_yayasan","ingatan_ruang_rahasia","ingatan_makan_malam","ingatan_janji_nadia","catatan_ronda_hadi","rekaman_sisi_b","ingatan_nadia_berani","noda_karpet_atas","ingatan_telepon_atas","kesaksian_pak_hadi","buku_jaga_tahunan","dokumen_adopsi","permohonan_bima","surat_b_lama","foto_dua_anak","ingatan_pintu_belakang"],"truth":84,"suspicion":{"raka":11,"bima":14,"pak_hadi":3},"accusation":null,"accusations":[],"decision":null,"board":{"fase1":{"slots":["p1_makan","p1_kaset","p1_selot"],"tries":1},"fase2":{"slots":["p2_pintu","p2_kerja","p2_nadia"],"tries":1},"fase3":{"slots":["p3_telepon","p3_pisau","p3_fajar"],"tries":1}}}}';

/**
 * Simpanan asli dari game 0.5.0 yang berhenti di kartu Bab 5 setelah satu tuduhan salah ke Raka
 * (Bab 4 selesai, Bab 5 saat itu belum bisa dimainkan), skema versi 3: 30 bukti, kebenaran 64,
 * jam 05.49. Dibekukan di sini supaya 0.6.0 dan seterusnya tetap bisa melanjutkannya langsung ke
 * isi Bab 5 dengan rumah yang dingin. Ditangkap dari 0.5.0 yang berjalan di browser.
 */
export const SAVE_V3_BAB5_CARD_RAKA =
  '{"version":3,"savedAt":1796339162230,"state":{"chapter":5,"roomId":"ruang_tamu","minute":349,"visited":["teras","ruang_tamu","tangga","lorong","dapur","lantai_atas","kamar_raka","ruang_kerja","kamar_nadia","ruang_rahasia","rumah_hadi"],"flags":{"bab1_tiba_selesai":true,"hotspot:kotak_surat":true,"hotspot:pintu_depan":true,"pintu_depan_dibuka":true,"hotspot:foto_keluarga":true,"hotspot:jam_besar":true,"hotspot:ke_tangga":true,"tangga_dikunjungi":true,"hotspot:noda_tangga":true,"hotspot:jejak_lembap":true,"hotspot:tangga_ke_lorong":true,"lorong_dikunjungi":true,"hotspot:telepon_lorong":true,"hotspot:ke_dapur":true,"dapur_dikunjungi":true,"hotspot:kursi_makan":true,"hotspot:rak_pisau":true,"trigger:bab1_0313":true,"lampu_mati":true,"bab1_selesai":true,"kartu_bab2_ditutup":true,"hotspot:pintu_kamar_nadia":true,"hotspot:lorong_ke_tangga":true,"hotspot:tangga_naik":true,"atas_dikunjungi":true,"hotspot:telepon_atas":true,"telepon_atas_dilihat":true,"hotspot:pintu_kamar_raka":true,"kamar_raka_dikunjungi":true,"hotspot:pintu_dalam_raka":true,"hotspot:laci_raka":true,"hotspot:meja_belajar":true,"buku_hitung_raka":true,"hotspot:kamar_raka_ke_lorong":true,"hotspot:pintu_ruang_kerja":true,"kerja_dikunjungi":true,"hotspot:piagam_dinding":true,"hotspot:lemari_arsip":true,"hotspot:meja_kerja":true,"pemutar_kaset":true,"rekaman_ayah_didengar":true,"hotspot:ruang_kerja_ke_lorong":true,"hotspot:atas_ke_tangga":true,"hotspot:tangga_ke_ruang_tamu":true,"kunci_nadia_ditemukan":true,"kamar_nadia_dibuka":true,"hotspot:meja_rias_nadia":true,"hotspot:kotak_kaset_nadia":true,"hotspot:rak_buku_nadia":true,"pintu_atas_terbuka":true,"kaset_keluarga_didengar":true,"hotspot:kamar_nadia_ke_lorong":true,"hotspot:panel_bawah_tangga":true,"ruang_rahasia_dibuka":true,"hotspot:coretan_dinding":true,"hotspot:kotak_dokumen":true,"hotspot:selimut_lantai":true,"trigger:bab2_akhir":true,"bab2_selesai":true,"kartu_bab3_ditutup":true,"trigger:bab3_mulai":true,"hotspot:rahasia_ke_tangga":true,"hotspot:meja_makan":true,"papan_fase1_selesai":true,"hotspot:pintu_belakang":true,"hotspot:dapur_ke_lorong":true,"rekaman_sisi_b_didengar":true,"papan_fase2_selesai":true,"hotspot:karpet_atas":true,"papan_fase3_selesai":true,"bab3_selesai":true,"kartu_bab4_ditutup":true,"trigger:bab4_mulai":true,"tuduhan_dibuka":true,"hotspot:ke_rumah_hadi":true,"hadi_dikunjungi":true,"hotspot:rak_buku_jaga":true,"hotspot:pak_hadi":true,"kunci_brankas":true,"hadi_bicara":true,"hotspot:kalender_hadi":true,"hotspot:jendela_hadi":true,"hotspot:hadi_ke_teras":true,"bima_diketahui":true,"accused:raka":true,"trigger:bab4_akhir":true,"bab4_selesai":true},"evidence":["catatan_laporan","surat_untuk_raka","foto_keluarga","ingatan_jam","noda_kaki_tangga","ingatan_telepon","foto_goresan_kursi","catatan_rak_pisau","ingatan_selot_kamar","laci_kamar_raka","rekaman_ayah","foto_asli_keluarga","kaset_keluarga","buku_harian_nadia","salinan_dokumen_yayasan","ingatan_ruang_rahasia","ingatan_makan_malam","ingatan_janji_nadia","catatan_ronda_hadi","rekaman_sisi_b","ingatan_nadia_berani","noda_karpet_atas","ingatan_telepon_atas","kesaksian_pak_hadi","buku_jaga_tahunan","dokumen_adopsi","permohonan_bima","surat_b_lama","foto_dua_anak","ingatan_pintu_belakang"],"truth":64,"suspicion":{"raka":11,"bima":14,"pak_hadi":3},"accusation":"raka","accusations":["raka"],"decision":null,"board":{"fase1":{"slots":["p1_makan","p1_kaset","p1_selot"],"tries":1},"fase2":{"slots":["p2_pintu","p2_kerja","p2_nadia"],"tries":1},"fase3":{"slots":["p3_telepon","p3_pisau","p3_fajar"],"tries":1}}}}';

/**
 * Simpanan asli dari game 0.6.0 yang berhenti di kartu Bab 6 tanpa tuduhan apa pun (Bab 5 selesai,
 * Bab 6 saat itu belum bisa dimainkan), skema versi 3: 35 bukti, kebenaran 91, jam 06.17.
 * Dibekukan di sini supaya 1.0.0 dan seterusnya tetap bisa melanjutkannya langsung ke isi Bab 6
 * (papan ketuk di ruang di bawah tangga). Ditangkap dari 0.6.0 yang berjalan di browser.
 */
export const SAVE_V3_BAB6_CARD =
  '{"version":3,"savedAt":1796347325511,"state":{"chapter":6,"roomId":"ruang_rahasia","minute":377,"visited":["teras","ruang_tamu","tangga","lorong","dapur","lantai_atas","kamar_raka","ruang_kerja","kamar_nadia","ruang_rahasia","rumah_hadi"],"flags":{"bab1_tiba_selesai":true,"hotspot:kotak_surat":true,"hotspot:pintu_depan":true,"pintu_depan_dibuka":true,"hotspot:foto_keluarga":true,"hotspot:jam_besar":true,"hotspot:ke_tangga":true,"tangga_dikunjungi":true,"hotspot:noda_tangga":true,"hotspot:jejak_lembap":true,"hotspot:tangga_ke_lorong":true,"lorong_dikunjungi":true,"hotspot:telepon_lorong":true,"hotspot:ke_dapur":true,"dapur_dikunjungi":true,"hotspot:kursi_makan":true,"hotspot:rak_pisau":true,"trigger:bab1_0313":true,"lampu_mati":true,"bab1_selesai":true,"kartu_bab2_ditutup":true,"hotspot:pintu_kamar_nadia":true,"hotspot:lorong_ke_tangga":true,"hotspot:tangga_naik":true,"atas_dikunjungi":true,"hotspot:telepon_atas":true,"telepon_atas_dilihat":true,"hotspot:pintu_kamar_raka":true,"kamar_raka_dikunjungi":true,"hotspot:pintu_dalam_raka":true,"hotspot:laci_raka":true,"hotspot:meja_belajar":true,"buku_hitung_raka":true,"hotspot:kamar_raka_ke_lorong":true,"hotspot:pintu_ruang_kerja":true,"kerja_dikunjungi":true,"hotspot:piagam_dinding":true,"hotspot:lemari_arsip":true,"hotspot:meja_kerja":true,"pemutar_kaset":true,"rekaman_ayah_didengar":true,"hotspot:ruang_kerja_ke_lorong":true,"hotspot:atas_ke_tangga":true,"hotspot:tangga_ke_ruang_tamu":true,"kunci_nadia_ditemukan":true,"kamar_nadia_dibuka":true,"hotspot:meja_rias_nadia":true,"hotspot:kotak_kaset_nadia":true,"hotspot:rak_buku_nadia":true,"pintu_atas_terbuka":true,"kaset_keluarga_didengar":true,"hotspot:kamar_nadia_ke_lorong":true,"hotspot:panel_bawah_tangga":true,"ruang_rahasia_dibuka":true,"hotspot:coretan_dinding":true,"hotspot:kotak_dokumen":true,"hotspot:selimut_lantai":true,"trigger:bab2_akhir":true,"bab2_selesai":true,"kartu_bab3_ditutup":true,"trigger:bab3_mulai":true,"hotspot:rahasia_ke_tangga":true,"hotspot:meja_makan":true,"papan_fase1_selesai":true,"hotspot:pintu_belakang":true,"hotspot:dapur_ke_lorong":true,"rekaman_sisi_b_didengar":true,"papan_fase2_selesai":true,"hotspot:karpet_atas":true,"papan_fase3_selesai":true,"bab3_selesai":true,"kartu_bab4_ditutup":true,"trigger:bab4_mulai":true,"tuduhan_dibuka":true,"hotspot:ke_rumah_hadi":true,"hadi_dikunjungi":true,"hotspot:rak_buku_jaga":true,"hotspot:pak_hadi":true,"kunci_brankas":true,"hadi_bicara":true,"hotspot:kalender_hadi":true,"hotspot:jendela_hadi":true,"hotspot:hadi_ke_teras":true,"bima_diketahui":true,"trigger:bab4_akhir":true,"bab4_selesai":true,"kartu_bab5_ditutup":true,"trigger:bab5_mulai":true,"hotspot:pintu_teras":true,"lorong_langkah_1":true,"lorong_langkah_2":true,"lorong_ditempuh":true,"meja_lima_dilihat":true,"hotspot:kursi_tamu":true,"trigger:bab5_akhir":true,"bab5_selesai":true},"evidence":["catatan_laporan","surat_untuk_raka","foto_keluarga","ingatan_jam","noda_kaki_tangga","ingatan_telepon","foto_goresan_kursi","catatan_rak_pisau","ingatan_selot_kamar","laci_kamar_raka","rekaman_ayah","foto_asli_keluarga","kaset_keluarga","buku_harian_nadia","salinan_dokumen_yayasan","ingatan_ruang_rahasia","ingatan_makan_malam","ingatan_janji_nadia","catatan_ronda_hadi","rekaman_sisi_b","ingatan_nadia_berani","noda_karpet_atas","ingatan_telepon_atas","kesaksian_pak_hadi","buku_jaga_tahunan","dokumen_adopsi","permohonan_bima","surat_b_lama","foto_dua_anak","ingatan_pintu_belakang","ingatan_kursi_tamu","ingatan_ibu_menelepon","ingatan_bedak_nadia","catatan_halaman_robek","ingatan_hitungan"],"truth":91,"suspicion":{"raka":11,"bima":16,"pak_hadi":3},"accusation":null,"accusations":[],"decision":null,"board":{"fase1":{"slots":["p1_makan","p1_kaset","p1_selot"],"tries":1},"fase2":{"slots":["p2_pintu","p2_kerja","p2_nadia"],"tries":1},"fase3":{"slots":["p3_telepon","p3_pisau","p3_fajar"],"tries":1}}}}';

/** Satu langkah penyelidikan Bab 5. */
export interface Bab5Step {
  name: string;
  /** Nama langkah yang harus sudah dikerjakan lebih dulu. */
  needs?: string[];
  run: (game: Game) => void;
}

export const BAB5_STEPS: Bab5Step[] = [
  {
    name: 'kursi',
    run: (g) => {
      travel(g, 'dapur');
      press(g, 'meja_makan');
      press(g, 'kursi_tamu');
      expect(g.session.state.evidence).toContain('ingatan_kursi_tamu');
    },
  },
  {
    name: 'telepon',
    needs: ['kursi'],
    run: (g) => {
      travel(g, 'lorong');
      press(g, 'telepon_lorong');
      expect(g.session.state.evidence).toContain('ingatan_ibu_menelepon');
    },
  },
  {
    name: 'bedak',
    needs: ['telepon'],
    run: (g) => {
      travel(g, 'kamar_nadia');
      press(g, 'meja_rias_nadia');
      expect(g.session.state.evidence).toContain('ingatan_bedak_nadia');
    },
  },
  {
    name: 'halaman',
    needs: ['telepon'],
    run: (g) => {
      travel(g, 'kamar_nadia');
      press(g, 'rak_buku_nadia');
      expect(g.session.state.evidence).toContain('catatan_halaman_robek');
    },
  },
  {
    name: 'hitungan',
    needs: ['bedak', 'halaman'],
    run: (g) => {
      travel(g, 'ruang_rahasia');
      press(g, 'coretan_dinding');
      expect(g.session.state.evidence).toContain('ingatan_hitungan');
    },
  },
];

/** Memainkan Bab 1 sampai 4, menutup kartu Bab 5, dan menyelesaikan dialog pembuka Bab 5. */
export function startBab5(game: Game = start()): Game {
  startBab4(game);
  finishBab4(game);
  expect(game.session.state.chapter).toBe(5);
  game.session.dismissChapterCard(5);
  finishDialogues(game.session);
  return game;
}

/** Mengerjakan langkah-langkah Bab 5 sampai kartu Bab 6 (tanpa menutup kartu). */
export function finishBab5(game: Game): Game {
  for (const step of BAB5_STEPS) step.run(game);
  return game;
}

/** Memainkan Bab 1 sampai 5, menutup kartu Bab 6, dan menyelesaikan dialog pembuka Bab 6 (papan siap diketuk). */
export function startBab6(game: Game = start()): Game {
  startBab5(game);
  finishBab5(game);
  expect(game.session.state.chapter).toBe(6);
  game.session.dismissChapterCard(6);
  finishDialogues(game.session);
  return game;
}

/** Satu langkah penyelidikan Bab 6. */
export interface Bab6Step {
  name: string;
  /** Nama langkah yang harus sudah dikerjakan lebih dulu. */
  needs?: string[];
  /** Langkah opsional: tidak diperlukan untuk menamatkan game, tetapi membuka jalur ending tertentu. */
  optional?: boolean;
  run: (game: Game) => void;
}

/** Mengetuk papan: satu kali, lalu satu kali lagi, sehingga papan melonggar. */
export function openPlank(game: Game): void {
  travel(game, 'ruang_rahasia');
  press(game, 'ketuk_satu');
  press(game, 'ketuk_satu');
  expect(game.session.state.flags.papan_terbuka).toBe(true);
}

export const BAB6_STEPS: Bab6Step[] = [
  { name: 'ketuk', run: openPlank },
  {
    name: 'kaset',
    needs: ['ketuk'],
    run: (g) => {
      travel(g, 'ruang_bawah');
      press(g, 'pemutar_raka');
      expect(g.session.state.evidence).toContain('kaset_terakhir_raka');
    },
  },
  {
    name: 'gelas',
    needs: ['ketuk'],
    optional: true,
    run: (g) => {
      travel(g, 'ruang_bawah');
      press(g, 'gelas_seng');
      expect(g.session.state.evidence).toContain('tanda_penghuni');
    },
  },
  {
    name: 'putar_a',
    needs: ['kaset'],
    run: (g) => {
      expect(g.session.playRecording('kaset_terakhir_raka'), 'sisi A harus bisa diputar').toBe(true);
      finishDialogues(g.session);
      expect(g.session.state.flags.kaset_raka_a_didengar).toBe(true);
    },
  },
  {
    name: 'balik',
    needs: ['putar_a'],
    optional: true,
    run: (g) => {
      travel(g, 'ruang_bawah');
      press(g, 'pemutar_raka');
      expect(g.session.state.evidence).toContain('kaset_raka_sisi_b');
    },
  },
  {
    name: 'putar_b',
    needs: ['balik'],
    optional: true,
    run: (g) => {
      expect(g.session.playRecording('kaset_raka_sisi_b'), 'sisi B harus bisa diputar').toBe(true);
      finishDialogues(g.session);
      expect(g.session.state.flags.kaset_raka_b_didengar).toBe(true);
    },
  },
];

/** Nama langkah Bab 6 yang dikerjakan (urutan tetap menurut BAB6_STEPS). Langkah opsional hanya bila dipilih. */
export function playBab6(game: Game, optional: readonly string[] = []): Game {
  for (const step of BAB6_STEPS) {
    if (step.optional && !optional.includes(step.name)) continue;
    step.run(game);
  }
  return game;
}

/** Bukti yang cukup kuat untuk menyebut Bima (jumlah leads 5, batas 4). */
export const STRONG_BIMA = ['permohonan_bima', 'buku_jaga_tahunan'];

/** Mengambil keputusan akhir lewat sesi, menyelesaikan adegan penutup, dan mengembalikan ending yang tiba. */
export function decideAndFinish(game: Game, decision: 'buka_kasus' | 'tutup_kasus' | 'lindungi_raka'): string {
  const result = game.session.decide(decision);
  expect(result, 'keputusan harus bisa diambil').not.toBeNull();
  expect(game.session.arrivedEnding, 'ending belum boleh tiba sebelum adegan selesai').toBeNull();
  finishDialogues(game.session);
  const arrived = game.session.arrivedEnding;
  expect(arrived).not.toBeNull();
  expect(arrived?.id).toBe(result?.id);
  return arrived?.id as string;
}
