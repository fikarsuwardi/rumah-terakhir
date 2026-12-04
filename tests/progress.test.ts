import { describe, expect, it, vi } from 'vitest';
import { checkCondition } from '../src/core/condition';
import { BALANCE } from '../src/core/balance';
import { GameSession } from '../src/core/session';
import { formatClock, newGameState, parseClock } from '../src/core/state';
import { accuse } from '../src/core/truth';
import type { TriggerDef } from '../src/core/types';
import { finishDialogues, miniContent, miniSession } from './helpers';

describe('jam dalam game', () => {
  it('mengubah teks jam ke menit dan sebaliknya', () => {
    expect(parseClock('02:41')).toBe(161);
    expect(formatClock(161)).toBe('02.41');
    expect(formatClock(1440 + 5)).toBe('00.05');
    expect(parseClock('salah')).toBe(0);
    expect(parseClock('25:00')).toBe(0);
  });
});

describe('efek jam', () => {
  it('clock memajukan jam ke waktu tertentu dan tidak pernah memundurkannya', () => {
    const s = miniSession();
    expect(formatClock(s.state.minute)).toBe('02.41');
    s.applyEffects([{ type: 'clock', at: '03:12' }]);
    expect(formatClock(s.state.minute)).toBe('03.12');
    s.applyEffects([{ type: 'clock', at: '02:50' }]);
    expect(formatClock(s.state.minute)).toBe('03.12');
    s.applyEffects([{ type: 'time', add: 1 }, { type: 'clock', at: '03:13' }]);
    expect(formatClock(s.state.minute)).toBe('03.13');
  });
});

describe('state awal', () => {
  it('dimulai dari ruangan dan jam bab, tanpa bukti', () => {
    const content = miniContent();
    const s = newGameState(content.chapters[0]);
    expect(s.roomId).toBe('a');
    expect(s.minute).toBe(161);
    expect(s.evidence).toEqual([]);
    expect(s.truth).toBe(0);
    expect(s.accusation).toBeNull();
  });

  it('menolak memulai bab yang belum tersedia', () => {
    const content = miniContent();
    expect(() => newGameState(content.chapters[1])).toThrow();
  });
});

describe('syarat', () => {
  it('memeriksa flag, bukti, bab, dan kebenaran', () => {
    const s = newGameState(miniContent().chapters[0]);
    s.flags.a = true;
    s.evidence.push('foto');
    s.truth = 30;
    expect(checkCondition(undefined, s)).toBe(true);
    expect(checkCondition({ flags: ['a'] }, s)).toBe(true);
    expect(checkCondition({ flags: ['a', 'b'] }, s)).toBe(false);
    expect(checkCondition({ notFlags: ['a'] }, s)).toBe(false);
    expect(checkCondition({ evidence: ['foto'], notEvidence: ['surat'] }, s)).toBe(true);
    expect(checkCondition({ chapterMin: 2 }, s)).toBe(false);
    expect(checkCondition({ chapterMax: 1, truthMin: 30, truthMax: 30 }, s)).toBe(true);
    expect(checkCondition({ truthMin: 31 }, s)).toBe(false);
  });

  it('flag yang bernilai false dianggap tidak ada', () => {
    const s = newGameState(miniContent().chapters[0]);
    s.flags.a = false;
    expect(checkCondition({ flags: ['a'] }, s)).toBe(false);
    expect(checkCondition({ notFlags: ['a'] }, s)).toBe(true);
  });
});

describe('sesi: alur dan peristiwa', () => {
  it('begin memancarkan peristiwa awal berurutan lalu memulai dialog pembuka', () => {
    const session = miniSession();
    const events: string[] = [];
    session.onEvent((e) => events.push(e));
    session.begin();
    expect(events).toEqual(['chapter:1:start', 'room:enter:a', 'room:first:a']);
    expect(session.dialogue?.current?.text).toBe('Pembuka.');
    expect(session.locked).toBe(true);
  });

  it('mengunci hotspot selama dialog berjalan', () => {
    const session = miniSession();
    session.begin();
    expect(session.interact('meja')).toBe(false);
    finishDialogues(session);
    expect(session.locked).toBe(false);
    expect(session.interact('meja')).toBe(true);
  });

  it('interaksi memilih aturan pertama yang syaratnya terpenuhi', () => {
    const session = miniSession();
    session.begin();
    finishDialogues(session);
    session.interact('meja');
    expect(session.dialogue?.def.id).toBe('periksa_meja');
    finishDialogues(session);
    session.interact('meja');
    expect(session.dialogue?.def.id).toBe('ulang');
  });

  it('menandai hotspot yang sudah dipakai dan memancarkan peristiwanya', () => {
    const session = miniSession();
    const events: string[] = [];
    session.begin();
    finishDialogues(session);
    session.onEvent((e) => events.push(e));
    expect(session.hasSeenHotspot('meja')).toBe(false);
    session.interact('meja');
    expect(session.hasSeenHotspot('meja')).toBe(true);
    expect(events[0]).toBe('hotspot:meja');
    expect(session.state.flags.meja_dilihat).toBe(true);
  });

  it('efek baris dialog berjalan saat baris tampil dan efek akhir saat dialog selesai', () => {
    const session = miniSession();
    const events: string[] = [];
    session.begin();
    finishDialogues(session);
    session.onEvent((e) => events.push(e));
    const before = session.state.minute;
    session.interact('meja');
    expect(session.state.evidence).toEqual([]);
    session.advance();
    expect(session.state.evidence).toEqual(['foto']);
    expect(events).toContain('evidence:foto');
    session.advance();
    expect(session.state.minute).toBe(before + 5);
    expect(events).toContain('dialogue:end:periksa_meja');
  });

  it('bukti yang sama tidak memancarkan peristiwa dua kali', () => {
    const session = miniSession();
    const events: string[] = [];
    session.onEvent((e) => events.push(e));
    session.applyEffects([{ type: 'evidence', id: 'foto' }, { type: 'evidence', id: 'foto' }]);
    expect(events.filter((e) => e === 'evidence:foto')).toHaveLength(1);
  });

  it('efek dengan id yang tidak dikenal diabaikan tanpa merusak sesi', () => {
    const session = miniSession();
    session.applyEffects([{ type: 'evidence', id: 'hantu' }, { type: 'room', id: 'hantu' }]);
    expect(session.state.evidence).toEqual([]);
    expect(session.state.roomId).toBe('a');
  });

  it('pindah ruangan: peristiwa "pertama kali" hanya sekali', () => {
    const session = miniSession();
    const events: string[] = [];
    session.begin();
    finishDialogues(session);
    session.onEvent((e) => events.push(e));
    session.interact('pintu_b');
    session.interact('pintu_a');
    session.enterRoom('b');
    expect(events.filter((e) => e === 'room:first:b')).toHaveLength(1);
    expect(events.filter((e) => e === 'room:enter:b')).toHaveLength(2);
    expect(session.room.id).toBe('b');
  });

  it('hotspot bersyarat tersembunyi sampai syaratnya terpenuhi', () => {
    const session = miniSession();
    expect(session.visibleHotspots().map((h) => h.id)).toEqual(['meja', 'pintu_b']);
    session.state.flags.terbuka = true;
    expect(session.visibleHotspots().map((h) => h.id)).toContain('rahasia');
    expect(session.interact('rahasia')).toBe(true);
  });

  it('tidak bisa memakai hotspot yang tersembunyi', () => {
    const session = miniSession();
    expect(session.interact('rahasia')).toBe(false);
    expect(session.interact('tidak_ada')).toBe(false);
  });

  it('lampu bersyarat mengikuti flag cerita', () => {
    const session = miniSession();
    expect(session.visibleLights()).toHaveLength(1);
    session.state.flags.gelap = true;
    expect(session.visibleLights()).toHaveLength(0);
  });

  it('resume hanya memulihkan suasana ruangan tanpa peristiwa pertama kali', () => {
    const session = miniSession();
    const events: string[] = [];
    session.onEvent((e) => events.push(e));
    session.resume();
    expect(events).toEqual(['room:enter:a']);
  });

  it('pendengar yang melempar galat tidak menghentikan cerita', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const session = miniSession();
    const seen: string[] = [];
    session.onEvent(() => {
      throw new Error('audio rusak');
    });
    session.onEvent((e) => seen.push(e));
    session.begin();
    expect(seen).toContain('chapter:1:start');
    expect(session.locked).toBe(true);
    spy.mockRestore();
  });

  it('berhenti mendengarkan lewat fungsi yang dikembalikan', () => {
    const session = miniSession();
    const seen: string[] = [];
    const stop = session.onEvent((e) => seen.push(e));
    stop();
    session.enterRoom('b');
    expect(seen).toEqual([]);
  });

  it('memberi tahu pendengar perubahan setelah setiap perintah', () => {
    const session = miniSession();
    let count = 0;
    session.onChange(() => count++);
    session.begin();
    session.advance();
    expect(count).toBe(2);
  });
});

describe('sesi: antrean dialog dan pemicu', () => {
  it('efek dialog mengantre dialog yang jalan setelah dialog sekarang selesai', () => {
    const content = miniContent();
    content.dialogues.buka.onEnd = [{ type: 'dialogue', id: 'ulang' }];
    const session = new GameSession(content);
    session.begin();
    session.advance();
    session.advance();
    expect(session.dialogue?.def.id).toBe('ulang');
    session.advance();
    expect(session.locked).toBe(false);
  });

  it('pemicu berjalan satu kali ketika syaratnya terpenuhi dan dialog sedang tidak berjalan', () => {
    const content = miniContent();
    const trigger: TriggerDef = {
      id: 'semua_bukti',
      when: { evidence: ['foto'] },
      effects: [{ type: 'flag', flag: 'dipicu' }, { type: 'dialogue', id: 'ulang' }],
    };
    content.triggers.push(trigger);
    const session = new GameSession(content);
    session.begin();
    finishDialogues(session);
    session.interact('meja');
    session.advance();
    expect(session.state.flags.dipicu).toBeUndefined();
    session.advance();
    expect(session.state.flags.dipicu).toBe(true);
    expect(session.dialogue?.def.id).toBe('ulang');
    finishDialogues(session);
    expect(session.state.flags['trigger:semua_bukti']).toBe(true);

    session.state.flags.dipicu = false;
    session.interact('meja');
    finishDialogues(session);
    expect(session.state.flags.dipicu).toBe(false);
  });

  it('pemicu berantai berjalan sampai stabil', () => {
    const content = miniContent();
    content.triggers.push(
      { id: 'a', when: { notFlags: ['x'] }, effects: [{ type: 'flag', flag: 'x' }] },
      { id: 'b', when: { flags: ['x'] }, effects: [{ type: 'flag', flag: 'y' }] },
    );
    const session = new GameSession(content);
    session.resume();
    expect(session.state.flags.x).toBe(true);
    expect(session.state.flags.y).toBe(true);
  });
});

describe('kebenaran dan tuduhan', () => {
  it('menuduh Raka (salah) mengurangi kebenaran dan mencatat tuduhan', () => {
    const s = newGameState(miniContent().chapters[0]);
    s.truth = 50;
    const result = accuse(s, 'raka');
    expect(result.correct).toBe(false);
    expect(result.truthDelta).toBe(-BALANCE.wrongAccusePenalty);
    expect(s.truth).toBe(50 - BALANCE.wrongAccusePenalty);
    expect(s.accusation).toBe('raka');
    expect(s.flags['accused:raka']).toBe(true);
  });

  it('kebenaran tidak turun di bawah 0', () => {
    const s = newGameState(miniContent().chapters[0]);
    s.truth = 5;
    const result = accuse(s, 'pak_hadi');
    expect(s.truth).toBe(0);
    expect(result.truthDelta).toBe(-5);
  });

  it('menuduh Bima dengan bukti cukup menambah kebenaran', () => {
    const s = newGameState(miniContent().chapters[0]);
    s.suspicion.bima = BALANCE.bimaProofThreshold;
    s.truth = 40;
    const result = accuse(s, 'bima');
    expect(result.correct).toBe(true);
    expect(result.supported).toBe(true);
    expect(s.truth).toBe(40 + BALANCE.rightAccuseBonus);
  });

  it('menuduh Bima tanpa bukti cukup tidak mengubah kebenaran', () => {
    const s = newGameState(miniContent().chapters[0]);
    s.suspicion.bima = BALANCE.bimaProofThreshold - 1;
    s.truth = 40;
    const result = accuse(s, 'bima');
    expect(result.correct).toBe(true);
    expect(result.supported).toBe(false);
    expect(s.truth).toBe(40);
  });

  it('tuduhan boleh diganti tetapi riwayat dan hukuman tetap', () => {
    const s = newGameState(miniContent().chapters[0]);
    s.truth = 60;
    accuse(s, 'raka');
    accuse(s, 'bima');
    expect(s.accusation).toBe('bima');
    expect(s.accusations).toEqual(['raka', 'bima']);
    expect(s.flags['accused:raka']).toBe(true);
    expect(s.truth).toBe(60 - BALANCE.wrongAccusePenalty);
  });

  it('sesi memancarkan peristiwa tuduhan dan menerapkan efek accuse', () => {
    const session = miniSession();
    const events: string[] = [];
    session.onEvent((e) => events.push(e));
    session.state.truth = 30;
    session.accuse('raka');
    session.applyEffects([{ type: 'accuse', suspect: 'pak_hadi' }]);
    expect(events).toEqual(['accuse:raka', 'accuse:pak_hadi']);
    expect(session.state.truth).toBe(0);
  });

  it('efek truth dan decision bekerja lewat sesi', () => {
    const session = miniSession();
    session.applyEffects([{ type: 'truth', delta: 500 }]);
    expect(session.state.truth).toBe(100);
    session.applyEffects([{ type: 'truth', delta: -500 }]);
    expect(session.state.truth).toBe(0);
    session.applyEffects([{ type: 'decision', id: 'buka_kasus' }]);
    expect(session.state.decision).toBe('buka_kasus');
  });
});
