import { expect } from 'vitest';
import { AUDIO_MAP } from '../src/audio/data';
import { AudioDirector } from '../src/audio/director';
import type { AudioSink, ResolvedPlay } from '../src/audio/types';
import { audioProfileFor } from '../src/core/audioProfile';
import { CONTENT } from '../src/core/content';
import { seededRng } from '../src/core/rng';
import { GameSession } from '../src/core/session';
import { finishDialogues } from './helpers';

/** Permainan lengkap dengan perekam peristiwa dan audio, dipakai tes alur Bab 1 dan Bab 2. */
export function newGame() {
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

export type Game = ReturnType<typeof newGame>;

/** Pintu yang membawa dari satu ruangan ke ruangan di sebelahnya. */
export const DOORS: Record<string, Record<string, string>> = {
  teras: { ruang_tamu: 'pintu_depan' },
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
  for (const door of path) press(game, door);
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
