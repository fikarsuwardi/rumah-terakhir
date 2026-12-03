import { describe, expect, it } from 'vitest';
import { AUDIO_MAP } from '../src/audio/data';
import { AudioDirector } from '../src/audio/director';
import type { AudioSink, ResolvedPlay } from '../src/audio/types';
import { CONTENT } from '../src/core/content';
import { seededRng } from '../src/core/rng';
import { GameSession } from '../src/core/session';
import { formatClock } from '../src/core/state';
import { finishDialogues } from './helpers';

/** Irisan Bab 1 yang bisa dimainkan: membuktikan dialog, bukti, progres, dan audio tersambung. */
function newSlice() {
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
    if (id.startsWith('room:enter:')) director.setProfile(CONTENT.rooms[id.slice('room:enter:'.length)].audioProfile);
  });
  return { session, events, plays, silences, profiles };
}

describe('irisan Bab 1: Panggilan Terakhir', () => {
  it('dimulai di teras pukul 02.41 dengan dialog pembuka dan satu bukti dari Pak Hadi', () => {
    const { session, profiles } = newSlice();
    session.begin();
    expect(session.room.id).toBe('teras');
    expect(formatClock(session.state.minute)).toBe('02.41');
    expect(session.dialogue?.def.id).toBe('bab1_tiba');
    expect(profiles).toEqual(['luar']);
    finishDialogues(session);
    expect(session.state.evidence).toEqual(['catatan_laporan']);
    expect(formatClock(session.state.minute)).toBe('02.45');
  });

  it('memperlihatkan hotspot teras, lalu masuk rumah lewat pintu depan', () => {
    const { session, profiles } = newSlice();
    session.begin();
    finishDialogues(session);
    expect(session.visibleHotspots().map((h) => h.id).sort()).toEqual(['kotak_surat', 'pintu_depan']);
    session.interact('pintu_depan');
    finishDialogues(session);
    expect(session.room.id).toBe('ruang_tamu');
    expect(profiles).toEqual(['luar', 'dalam']);
    expect(session.state.flags.pintu_depan_dibuka).toBe(true);
    // Setelah itu pintu langsung membawa pindah, tanpa dialog.
    session.interact('pintu_teras');
    expect(session.room.id).toBe('teras');
    session.interact('pintu_depan');
    expect(session.room.id).toBe('ruang_tamu');
    expect(session.locked).toBe(false);
  });

  it('memainkan seluruh irisan: empat bukti, audio terpicu, jam mencapai 03.12, lampu padam', () => {
    const { session, events, plays, silences } = newSlice();
    session.begin();
    finishDialogues(session);

    session.interact('kotak_surat');
    finishDialogues(session);
    expect(session.state.evidence).toContain('surat_untuk_raka');
    expect(events).toContain('story:kursi_bergeser');

    session.interact('pintu_depan');
    finishDialogues(session);

    session.interact('foto_keluarga');
    finishDialogues(session);
    expect(session.state.evidence).toContain('foto_keluarga');

    expect(session.state.flags.irisan_bab1_selesai).toBeUndefined();
    expect(session.visibleLights().length).toBe(2);

    session.interact('jam_besar');
    finishDialogues(session);

    expect(session.state.evidence.sort()).toEqual(['catatan_laporan', 'foto_keluarga', 'ingatan_jam', 'surat_untuk_raka']);
    expect(session.state.flags['trigger:bab1_menit_terakhir']).toBe(true);
    expect(session.state.flags.irisan_bab1_selesai).toBe(true);
    expect(session.state.flags.lampu_mati).toBe(true);
    expect(formatClock(session.state.minute)).toBe('03.12');
    expect(session.state.truth).toBe(12);
    expect(session.visibleLights().length).toBe(1);

    // Peristiwa cerita sampai ke audio lewat peta event.
    expect(events).toContain('evidence:foto_keluarga');
    expect(events).toContain('story:menit_terakhir');
    expect(events.indexOf('story:irisan_selesai')).toBeGreaterThan(events.indexOf('story:menit_terakhir'));
    const sounds = plays.map((p) => p.sound);
    expect(sounds).toContain('kursi_geser');
    expect(sounds).toContain('tawa_anak');
    expect(sounds).toContain('derit_kayu');
    expect(sounds).toContain('telepon_diangkat');
    expect(silences.length).toBeGreaterThanOrEqual(3);
    for (const s of silences) {
      expect(s).toBeGreaterThanOrEqual(2);
      expect(s).toBeLessThanOrEqual(3);
    }
    // Tawa anak datang dari lantai atas, bukan dari depan pemain.
    expect(plays.find((p) => p.sound === 'tawa_anak')?.direction).toBe('atas');
  });

  it('urutan mengambil bukti tidak memengaruhi hasil akhir', () => {
    const { session } = newSlice();
    session.begin();
    finishDialogues(session);
    session.interact('pintu_depan');
    finishDialogues(session);
    session.interact('jam_besar');
    finishDialogues(session);
    session.interact('foto_keluarga');
    finishDialogues(session);
    session.interact('pintu_teras');
    session.interact('kotak_surat');
    finishDialogues(session);
    expect(session.state.flags.irisan_bab1_selesai).toBe(true);
    expect(formatClock(session.state.minute)).toBe('03.12');
  });

  it('mengulang hotspot memberi dialog singkat dan tidak menambah bukti atau waktu', () => {
    const { session } = newSlice();
    session.begin();
    finishDialogues(session);
    session.interact('kotak_surat');
    finishDialogues(session);
    const minute = session.state.minute;
    const truth = session.state.truth;
    session.interact('kotak_surat');
    expect(session.dialogue?.def.id).toBe('teras_kotak_surat_2');
    finishDialogues(session);
    expect(session.state.minute).toBe(minute);
    expect(session.state.truth).toBe(truth);
    expect(session.state.evidence.filter((e) => e === 'surat_untuk_raka')).toHaveLength(1);
  });
});
