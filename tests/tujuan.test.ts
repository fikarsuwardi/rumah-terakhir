import { describe, expect, it } from 'vitest';
import { CONTENT, RAW_CONTENT } from '../src/core/content';
import { chapterProgress, currentObjective } from '../src/core/progress';
import { loadGame, SAVE_KEY } from '../src/core/save';
import { validateContent } from '../src/core/validate';
import { AUDIO_PROFILES } from '../src/audio/data';
import { ROOM_ART_IDS } from '../src/game/roomArt';
import { progressLines } from '../src/ui/progressText';
import { fakeStore, finishDialogues } from './helpers';
import { BAB2_STEPS, decideAndFinish, doBab2Step, FINDS, newGame, playBab1, press, SAVE_V3_BAB6_CARD, solvePhase, start, startBab6, STRONG_BIMA, travel, type Game } from './playthrough';

/** Masukan pemain 23 Des 2026: jumlah bukti, langkah berikutnya, dan perkaranya harus jelas. */
const options = { artIds: ROOM_ART_IDS, audioProfileIds: Object.keys(AUDIO_PROFILES.profiles) };
const goal = (g: Game): string | undefined => currentObjective(g.session.state, CONTENT.caseFile.objectives)?.id;
const progress = (g: Game) => chapterProgress(g.session.state, CONTENT);

const examine = (room: string, ...hotspots: string[]) => (g: Game): void => {
  travel(g, room);
  for (const h of hotspots) press(g, h);
};
const listen = (...ids: string[]) => (g: Game): void => {
  for (const id of ids) {
    expect(g.session.playRecording(id), `rekaman ${id}`).toBe(true);
    finishDialogues(g.session);
  }
};
const board = (phase: string) => (g: Game): void => solvePhase(g, phase);

/** Yang dikerjakan pemain bila hanya menuruti baris Tujuan. */
const FOLLOW: Record<string, (g: Game) => void> = {
  b1_masuk: (g) => {
    press(g, 'kotak_surat');
    press(g, 'pintu_depan');
  },
  b1_jelajah: (g) => {
    for (const f of FINDS.slice(1)) examine(f.room, f.hotspot)(g);
  },
  b2_naik: (g) => travel(g, 'lantai_atas'),
  b2_kamar_raka: examine('kamar_raka', 'pintu_dalam_raka', 'laci_raka'),
  b2_ruang_kerja: examine('ruang_kerja', 'meja_kerja'),
  b2_bingkai: examine('ruang_tamu', 'foto_keluarga'),
  b2_kunci: examine('ruang_tamu', 'jam_besar'),
  b2_kamar_nadia: examine('kamar_nadia', 'rak_buku_nadia', 'kotak_kaset_nadia'),
  b2_bawah_tangga: examine('ruang_rahasia', 'kotak_dokumen', 'selimut_lantai'),
  b2_kaset: listen('rekaman_ayah', 'kaset_keluarga'),
  b3_makan: examine('dapur', 'meja_makan'),
  b3_papan1: board('fase1'),
  b3_pintu: examine('dapur', 'pintu_belakang'),
  b3_sisi_b: examine('ruang_kerja', 'meja_kerja'),
  b3_dengar: listen('rekaman_sisi_b'),
  b3_papan2: board('fase2'),
  b3_karpet: examine('lantai_atas', 'karpet_atas'),
  b3_papan3: board('fase3'),
  b4_hadi: examine('rumah_hadi', 'pak_hadi'),
  b4_buku: examine('rumah_hadi', 'rak_buku_jaga'),
  b4_kotak: examine('ruang_kerja', 'piagam_dinding'),
  b4_lemari: examine('kamar_raka', 'laci_raka'),
  b4_pintu: examine('dapur', 'pintu_belakang'),
  b5_dapur: examine('dapur', 'meja_makan', 'kursi_tamu'),
  b5_telepon: examine('lorong', 'telepon_lorong'),
  b5_nadia: examine('kamar_nadia', 'meja_rias_nadia', 'rak_buku_nadia'),
  b5_hitungan: examine('ruang_rahasia', 'coretan_dinding'),
  b6_ketuk: examine('ruang_rahasia', 'ketuk_satu', 'ketuk_satu'),
  b6_kaset: examine('ruang_bawah', 'pemutar_raka'),
  b6_dengar: listen('kaset_terakhir_raka'),
};

describe('baris Tujuan', () => {
  it('menuruti tujuan saja cukup untuk menamatkan game, dan setiap tujuan pernah tampil', () => {
    const g = start();
    const shown: string[] = [];
    for (let guard = 0; goal(g) !== 'b6_putusan'; guard++) {
      expect(guard, `macet di ${goal(g)}`).toBeLessThan(60);
      const id = goal(g) as string;
      shown.push(id);
      expect(FOLLOW[id], `tujuan ${id} belum diuji`).toBeDefined();
      const chapter = g.session.state.chapter;
      FOLLOW[id](g);
      if (g.session.state.chapter !== chapter) {
        g.session.dismissChapterCard(g.session.state.chapter);
        finishDialogues(g.session);
      }
      expect(goal(g), `tujuan ${id} tidak berganti setelah dikerjakan`).not.toBe(id);
    }
    expect(shown).toEqual(CONTENT.caseFile.objectives.map((o) => o.id).filter((id) => id !== 'b6_putusan'));
    expect(g.session.accuseAvailable && g.session.decisionAvailable).toBe(true);
    g.session.accuseWith('bima', STRONG_BIMA);
    finishDialogues(g.session);
    decideAndFinish(g, 'buka_kasus');
    expect(goal(g)).toBeUndefined();
  });

  it('validator menolak bab yang tujuannya bisa habis', () => {
    expect(validateContent(RAW_CONTENT, options)).toEqual([]);
    const caseFile = { ...RAW_CONTENT.caseFile, objectives: RAW_CONTENT.caseFile.objectives.filter((o) => o.id !== 'b2_kaset') };
    expect(validateContent({ ...RAW_CONTENT, caseFile }, options).join()).toContain('Bab 2: tujuan terakhir');
  });
});

describe('hitungan bukti per bab', () => {
  it('pemain dengan 11 bukti melihat 3 dari 8 di Bab 2 dan ruangan yang masih menyimpan bukti', () => {
    const g = start();
    expect(progress(g)).toMatchObject({ chapter: 1, found: 1, total: 8 });
    playBab1(g);
    g.session.dismissChapterCard(2);
    finishDialogues(g.session);
    expect(progress(g)).toMatchObject({ chapter: 2, found: 0, total: 8 });
    for (const name of ['selot', 'laci', 'meja_kerja']) doBab2Step(g, BAB2_STEPS.find((s) => s.name === name) as (typeof BAB2_STEPS)[number]);
    expect(g.session.state.evidence).toHaveLength(11);
    const p = progress(g);
    expect(p).toEqual({ chapter: 2, found: 3, total: 8, rooms: ['Ruang Tamu'], unvisited: 4, later: 0 });
    expect(progressLines(p)[0]).toBe('Bab 2: 3 dari 8 bukti ditemukan. Masih ada 5 lagi.');
    // Nama ruangan rahasia tidak dibocorkan sebelum ditemukan.
    expect(progressLines(p).join(' ')).not.toMatch(/Bawah Tangga|Kamar Nadia/i);
  });

  it('jumlahnya selalu cocok dengan sisa bukti, dan bukti pilihan Bab 6 ikut terhitung', () => {
    const g = startBab6();
    for (const id of ['b6_ketuk', 'b6_kaset', 'b6_dengar']) FOLLOW[id](g);
    const p = progress(g);
    expect(p).toMatchObject({ chapter: 6, found: 2, total: 4, rooms: ['Ruang di Bawah Papan'], unvisited: 0, later: 0 });
  });

  it('simpanan lama langsung punya tujuan dan hitungan tanpa mengubah simpanannya', () => {
    const store = fakeStore();
    store.setItem(SAVE_KEY, SAVE_V3_BAB6_CARD);
    const loaded = loadGame(store, CONTENT);
    if (!loaded?.ok) throw new Error('simpanan harus terbaca');
    const g = newGame(loaded.state);
    g.session.resume();
    finishDialogues(g.session);
    expect(goal(g)).toBe('b6_ketuk');
    expect(progress(g)).toMatchObject({ found: 0, total: 4 });
  });
});

describe('prolog dan berkas kasus', () => {
  it('menyebut perkara, korban, tersangka, dan tugas, tanpa membocorkan pelakunya', () => {
    const { prologue, task, facts, guide } = CONTENT.caseFile;
    expect(prologue.join(' ')).toMatch(/dibunuh/);
    for (const name of ['Pak Santosa', 'Nadia', 'Raka', 'Arka']) expect(prologue.join(' ')).toContain(name);
    expect(task).toMatch(/siapa yang membunuh/);
    const all = [...prologue, task, ...guide, ...facts.map((f) => f.text), ...CONTENT.caseFile.objectives.map((o) => o.text)].join(' ');
    expect(all).not.toMatch(/Bima/);
  });
});
