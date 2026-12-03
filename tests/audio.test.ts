import { describe, expect, it } from 'vitest';
import { seededRng } from '../src/core/rng';
import { AUDIO_MAP, AUDIO_PROFILES } from '../src/audio/data';
import { AudioDirector, resolvePlay } from '../src/audio/director';
import { DEFAULT_INTERVAL, RandomScheduler, SKIP_CHANCE } from '../src/audio/scheduler';
import { RANDOM_DIRECTIONS, resolveDirection, spatialParams } from '../src/audio/spatial';
import {
  DIRECTIONS,
  MAX_CUE_VOLUME,
  type AudioMap,
  type AudioProfile,
  type AudioProfiles,
  type AudioSink,
  type ConcreteDirection,
  type PoolEntry,
  type ResolvedPlay,
} from '../src/audio/types';
import { checkEventId, validateAudio } from '../src/audio/validate';

class FakeSink implements AudioSink {
  plays: ResolvedPlay[] = [];
  silences: { duration: number; delay: number }[] = [];
  profiles: string[] = [];
  play(step: ResolvedPlay): void {
    this.plays.push(step);
  }
  silence(durationSec: number, delaySec: number): void {
    this.silences.push({ duration: durationSec, delay: delaySec });
  }
  setProfile(name: string): void {
    this.profiles.push(name);
  }
}

const MAP: AudioMap = {
  events: {
    'story:uji': {
      steps: [
        { type: 'silence', duration: 2.5, delay: 0.5 },
        { type: 'play', sound: 'tawa_anak', direction: 'atas', volume: 0.2, delay: 3, truncate: 0.6 },
      ],
    },
    'story:kosong': { steps: [] },
    'story:jarang': { chance: 0.5, steps: [{ type: 'play', sound: 'ketukan', volume: 0.2 }] },
    'story:dingin': { cooldown: 10, steps: [{ type: 'play', sound: 'ketukan', volume: 0.2 }] },
  },
};

describe('audio spasial', () => {
  it('menempatkan suara belakang di belakang pendengar dan suara atas di atasnya', () => {
    expect(spatialParams('belakang').z).toBeGreaterThan(0);
    expect(spatialParams('depan').z).toBeLessThan(0);
    expect(spatialParams('atas').y).toBeGreaterThan(0);
    expect(spatialParams('bawah').y).toBeLessThan(0);
    expect(spatialParams('kiri').x).toBeLessThan(0);
    expect(spatialParams('kanan').x).toBeGreaterThan(0);
  });

  it('suara ruangan sebelah dan lantai atas lebih teredam dan lebih pelan daripada suara di depan', () => {
    for (const dir of ['ruang_sebelah', 'atas', 'jauh'] as ConcreteDirection[]) {
      expect(spatialParams(dir).lowpassHz).toBeLessThan(spatialParams('depan').lowpassHz);
      expect(spatialParams(dir).gain).toBeLessThan(spatialParams('depan').gain);
    }
    expect(spatialParams('ruang_sebelah').lowpassHz).toBeLessThan(2000);
  });

  it('semua arah konkret punya parameter yang sah', () => {
    for (const dir of DIRECTIONS.filter((d) => d !== 'acak')) {
      const p = spatialParams(dir);
      expect(p.lowpassHz).toBeGreaterThan(200);
      expect(p.gain).toBeGreaterThan(0);
      expect(p.gain).toBeLessThanOrEqual(1);
      expect(p.reverb).toBeGreaterThanOrEqual(0);
      expect(p.reverb).toBeLessThanOrEqual(1);
    }
  });

  it('arah acak memilih dari daftar yang diizinkan dan bervariasi', () => {
    const rng = seededRng(5);
    const seen = new Set<string>();
    for (let i = 0; i < 200; i++) {
      const d = resolveDirection('acak', rng);
      expect(RANDOM_DIRECTIONS).toContain(d);
      seen.add(d);
    }
    expect(seen.size).toBeGreaterThanOrEqual(4);
    expect(resolveDirection(undefined, rng)).toBe('depan');
    expect(resolveDirection('belakang', rng)).toBe('belakang');
  });
});

describe('direktur audio (peta event ke suara)', () => {
  it('mengirim keheningan dan suara sesuai peta, tanpa AudioContext', () => {
    const sink = new FakeSink();
    const director = new AudioDirector(MAP, sink, seededRng(1));
    expect(director.handle('story:uji')).toBe(true);
    expect(sink.silences).toEqual([{ duration: 2.5, delay: 0.5 }]);
    expect(sink.plays).toHaveLength(1);
    expect(sink.plays[0].sound).toBe('tawa_anak');
    expect(sink.plays[0].direction).toBe('atas');
    expect(sink.plays[0].truncate).toBe(0.6);
    expect(sink.plays[0].delay).toBeGreaterThanOrEqual(3);
  });

  it('mengabaikan peristiwa yang tidak dipetakan', () => {
    const sink = new FakeSink();
    const director = new AudioDirector(MAP, sink, seededRng(1));
    expect(director.has('story:tidak_ada')).toBe(false);
    expect(director.handle('story:tidak_ada')).toBe(false);
    expect(director.handle('toString')).toBe(false);
    expect(sink.plays).toHaveLength(0);
    expect(sink.silences).toHaveLength(0);
  });

  it('peristiwa tanpa langkah tidak menghasilkan suara', () => {
    const sink = new FakeSink();
    expect(new AudioDirector(MAP, sink, seededRng(1)).handle('story:kosong')).toBe(false);
  });

  it('chance menentukan apakah event berbunyi', () => {
    const quiet = new FakeSink();
    new AudioDirector(MAP, quiet, () => 0.99).handle('story:jarang');
    expect(quiet.plays).toHaveLength(0);
    const loud = new FakeSink();
    new AudioDirector(MAP, loud, () => 0.1).handle('story:jarang');
    expect(loud.plays).toHaveLength(1);
  });

  it('cooldown mencegah event yang sama berbunyi terlalu cepat', () => {
    let now = 100;
    const sink = new FakeSink();
    const director = new AudioDirector(MAP, sink, seededRng(1), () => now);
    expect(director.handle('story:dingin')).toBe(true);
    now = 105;
    expect(director.handle('story:dingin')).toBe(false);
    now = 111;
    expect(director.handle('story:dingin')).toBe(true);
    expect(sink.plays).toHaveLength(2);
  });

  it('memberi variasi nada, volume, dan waktu antar pemutaran', () => {
    const rng = seededRng(42);
    const step = { type: 'play', sound: 'ketukan', volume: 0.3, delay: 1 } as const;
    const rates = new Set<number>();
    for (let i = 0; i < 20; i++) {
      const r = resolvePlay(step, rng);
      rates.add(r.rate);
      expect(r.rate).toBeGreaterThanOrEqual(0.95);
      expect(r.rate).toBeLessThanOrEqual(1.05);
      expect(r.volume).toBeLessThanOrEqual(0.3);
      expect(r.volume).toBeGreaterThanOrEqual(0.3 * 0.88);
      expect(r.delay).toBeGreaterThanOrEqual(1);
      expect(r.delay).toBeLessThanOrEqual(1.15);
    }
    expect(rates.size).toBeGreaterThan(10);
  });

  it('tidak pernah melewati batas volume suara sekali-bunyi', () => {
    const r = resolvePlay({ type: 'play', sound: 'ketukan', volume: 5 }, seededRng(1));
    expect(r.volume).toBeLessThanOrEqual(MAX_CUE_VOLUME);
  });

  it('meneruskan pergantian profil ambience ke sink', () => {
    const sink = new FakeSink();
    new AudioDirector(MAP, sink, seededRng(1)).setProfile('dalam');
    expect(sink.profiles).toEqual(['dalam']);
  });
});

describe('peta event bawaan game', () => {
  function run(eventId: string): FakeSink {
    const sink = new FakeSink();
    new AudioDirector(AUDIO_MAP, sink, seededRng(3)).handle(eventId);
    return sink;
  }

  it('foto keluarga: hening dulu, lalu tawa anak pelan dari lantai atas, tidak selesai', () => {
    const sink = run('evidence:foto_keluarga');
    expect(sink.silences).toHaveLength(1);
    expect(sink.silences[0].duration).toBeGreaterThanOrEqual(2);
    expect(sink.silences[0].duration).toBeLessThanOrEqual(3);
    const laugh = sink.plays.find((p) => p.sound === 'tawa_anak');
    expect(laugh?.direction).toBe('atas');
    expect(laugh?.volume).toBeLessThan(0.2);
    expect(laugh?.truncate).toBeLessThan(1);
  });

  it('surat: kursi bergeser di ruangan sebelah', () => {
    const sink = run('story:kursi_bergeser');
    expect(sink.plays[0].sound).toBe('kursi_geser');
    expect(sink.plays[0].direction).toBe('ruang_sebelah');
  });

  it('kamar Raka: pintu tertutup perlahan di belakang pemain', () => {
    const sink = run('story:buka_kamar_raka');
    expect(sink.plays[0].sound).toBe('pintu_tutup');
    expect(sink.plays[0].direction).toBe('belakang');
  });

  it('rekaman lama: pemutar berbunyi, suara keluarga dari pita pelan dan tipis, lalu pintu terbuka di dunia nyata', () => {
    for (const id of ['rekaman_ayah', 'kaset_keluarga']) {
      const start = run(`recording:start:${id}`);
      expect(start.plays.map((p) => p.sound)).toEqual(['kaset_putar']);
    }
    const voice = run('story:kaset_pria');
    expect(voice.plays[0].sound).toBe('kaset_pria');
    expect(voice.plays[0].volume).toBeLessThanOrEqual(0.4);
    const cut = run('story:kaset_pria_pendek');
    expect(cut.plays[0].truncate).toBeLessThan(1);
    expect(run('story:kaset_berhenti').plays[0].sound).toBe('kaset_berhenti');
    const door = run('story:pintu_atas_terbuka');
    expect(door.plays.map((p) => p.sound)).toEqual(['pintu_terbuka', 'langkah_jauh']);
    expect(door.plays[0].direction).toBe('atas');
    expect(door.plays[1].delay).toBeGreaterThan(door.plays[0].delay);
  });

  it('ketukan dari bawah lantai didahului keheningan 3 detik, dan suaranya tidak ditampilkan sumbernya', () => {
    const sink = run('story:ketukan_dari_bawah');
    expect(sink.silences).toHaveLength(1);
    expect(sink.silences[0].duration).toBe(3);
    expect(sink.plays).toHaveLength(1);
    expect(sink.plays[0].direction).toBe('bawah');
    expect(sink.plays[0].delay).toBeGreaterThan(sink.silences[0].duration);
  });

  it('akhir Bab 2: semua suara berhenti, jam besar berdetak sekali, lalu bisikan terpotong dari dekat', () => {
    expect(run('story:hampir_kebenaran').plays).toHaveLength(0);
    expect(run('story:jam_tik').plays.map((p) => p.sound)).toEqual(['jam_tik']);
    const whisper = run('story:bisikan_hitung');
    expect(whisper.plays[0].direction).toBe('dekat');
    expect(whisper.plays[0].truncate).toBeLessThan(1);
  });

  it('ruang rahasia: napas anak makin dekat', () => {
    const order: ConcreteDirection[] = ['jauh', 'ruang_sebelah', 'dekat'];
    const sink = run('story:dekat_ruang_rahasia');
    expect(sink.plays.map((p) => p.direction)).toEqual(order);
    const delays = sink.plays.map((p) => p.delay);
    expect([...delays].sort((a, b) => a - b)).toEqual(delays);
  });

  it('bukti Bima: telepon rumah berdering satu kali', () => {
    const sink = run('story:bukti_bima');
    expect(sink.plays).toHaveLength(1);
    expect(sink.plays[0].sound).toBe('telepon_sekali');
  });

  it('hampir menemukan kebenaran: semua suara rumah berhenti', () => {
    const sink = run('story:hampir_kebenaran');
    expect(sink.silences).toHaveLength(1);
    expect(sink.plays).toHaveLength(0);
  });

  it('setiap ending memicu keheningan lalu bisikan dekat', () => {
    for (const id of ['kebenaran_terbuka', 'keadilan_pahit', 'rumah_menang', 'rahasia']) {
      const sink = run(`ending:${id}`);
      expect(sink.silences.length).toBeGreaterThan(0);
      expect(sink.plays.some((p) => p.sound === 'bisikan' && p.direction === 'dekat')).toBe(true);
    }
  });

  it('semua suara di peta pelan dan tidak ada yang mengandung ledakan', () => {
    for (const def of Object.values(AUDIO_MAP.events)) {
      for (const step of def.steps) {
        if (step.type === 'play') expect(step.volume).toBeLessThanOrEqual(MAX_CUE_VOLUME);
      }
    }
  });
});

describe('penjadwal suara acak', () => {
  const pool: PoolEntry[] = [
    { sound: 'langkah_jauh', weight: 3, direction: 'atas', volume: [0.1, 0.2] },
    { sound: 'derit_kayu', weight: 3, direction: 'acak', volume: [0.1, 0.2] },
    { sound: 'bisikan', weight: 1, direction: 'acak', volume: [0.05, 0.1], truncate: 0.7 },
    { sound: 'ketukan', weight: 0.2, direction: 'ruang_sebelah', volume: [0.08, 0.12] },
  ];
  const profile: AudioProfile = { layers: {}, pool: 'p', interval: [10, 20] };

  it('tanpa kolam suara tidak merencanakan apa pun', () => {
    const s = new RandomScheduler({ p: pool }, seededRng(1));
    expect(s.next({ layers: {} })).toBeNull();
    expect(s.next({ layers: {}, pool: 'tidak_ada' })).toBeNull();
    expect(new RandomScheduler({ p: [] }, seededRng(1)).next(profile)).toBeNull();
  });

  it('jeda ada di dalam rentang profil, dan memakai bawaan bila tidak ditentukan', () => {
    const s = new RandomScheduler({ p: pool }, seededRng(7));
    for (let i = 0; i < 100; i++) {
      const plan = s.next(profile);
      expect(plan?.waitSec).toBeGreaterThanOrEqual(10);
      expect(plan?.waitSec).toBeLessThan(20);
    }
    const plan = s.next({ layers: {}, pool: 'p' });
    expect(plan?.waitSec).toBeGreaterThanOrEqual(DEFAULT_INTERVAL[0]);
    expect(plan?.waitSec).toBeLessThan(DEFAULT_INTERVAL[1]);
  });

  it('tidak pernah memutar suara yang sama dua kali berturut-turut', () => {
    const s = new RandomScheduler({ p: pool }, seededRng(11));
    let prev = '';
    let played = 0;
    for (let i = 0; i < 1000; i++) {
      const plan = s.next(profile);
      if (!plan?.play) continue;
      expect(plan.play.sound).not.toBe(prev);
      prev = plan.play.sound;
      played++;
    }
    expect(played).toBeGreaterThan(500);
  });

  it('sebagian slot sengaja sunyi (rumah tidak selalu berbunyi)', () => {
    const s = new RandomScheduler({ p: pool }, seededRng(21));
    let silent = 0;
    const total = 2000;
    for (let i = 0; i < total; i++) if (s.next(profile)?.play === null) silent++;
    const ratio = silent / total;
    expect(ratio).toBeGreaterThan(SKIP_CHANCE - 0.05);
    expect(ratio).toBeLessThan(SKIP_CHANCE + 0.05);
  });

  it('menghormati bobot dan rentang volume, serta memakai variasi arah', () => {
    const s = new RandomScheduler({ p: pool }, seededRng(33));
    const counts: Record<string, number> = {};
    const dirs = new Set<string>();
    for (let i = 0; i < 3000; i++) {
      const play = s.next(profile)?.play;
      if (!play) continue;
      counts[play.sound] = (counts[play.sound] ?? 0) + 1;
      const entry = pool.find((e) => e.sound === play.sound) as PoolEntry;
      expect(play.volume).toBeGreaterThanOrEqual(entry.volume[0]);
      expect(play.volume).toBeLessThanOrEqual(entry.volume[1]);
      expect(play.volume).toBeLessThanOrEqual(MAX_CUE_VOLUME);
      if (entry.truncate) expect(play.truncate).toBe(entry.truncate);
      if (play.sound === 'derit_kayu') dirs.add(play.direction);
    }
    expect(counts.langkah_jauh).toBeGreaterThan(counts.ketukan * 3);
    expect(dirs.size).toBeGreaterThanOrEqual(3);
  });

  it('kolam satu jenis tetap berjalan (aturan tanpa-ulang tidak membuatnya macet)', () => {
    const one: PoolEntry[] = [{ sound: 'derit_kayu', weight: 1, volume: [0.1, 0.1] }];
    const s = new RandomScheduler({ p: one }, seededRng(2));
    let played = 0;
    for (let i = 0; i < 50; i++) if (s.next(profile)?.play) played++;
    expect(played).toBeGreaterThan(20);
  });

  it('perilaku sama persis untuk benih yang sama (bisa dites ulang)', () => {
    const a = new RandomScheduler({ p: pool }, seededRng(99));
    const b = new RandomScheduler({ p: pool }, seededRng(99));
    for (let i = 0; i < 20; i++) expect(a.next(profile)).toEqual(b.next(profile));
  });

  it('reset melupakan riwayat', () => {
    const s = new RandomScheduler({ p: pool }, seededRng(4));
    s.next(profile);
    s.reset();
    expect(() => s.next(profile)).not.toThrow();
  });

  it('kolam dan profil bawaan game valid dan dipakai oleh ruangan', () => {
    const s = new RandomScheduler(AUDIO_PROFILES.pools, seededRng(8));
    for (const [name, p] of Object.entries(AUDIO_PROFILES.profiles)) {
      let planned = 0;
      for (let i = 0; i < 50; i++) if (s.next(p)) planned++;
      if (p.pool) expect(planned, `profil ${name}`).toBeGreaterThan(0);
    }
  });
});

describe('validasi data audio', () => {
  const ids = {
    chapters: [1],
    rooms: ['teras'],
    hotspots: ['pintu'],
    evidence: ['foto'],
    dialogues: ['d'],
    boardPhases: ['fase1'],
  };
  const profiles: AudioProfiles = { profiles: { a: { layers: { hujan: 0.5 }, pool: 'p' } }, pools: { p: [{ sound: 'ketukan', weight: 1, volume: [0.1, 0.2] }] } };

  it('mengenali pola id peristiwa dan rujukannya', () => {
    expect(checkEventId('chapter:1:start', ids)).toBeNull();
    expect(checkEventId('chapter:9:start', ids)).not.toBeNull();
    expect(checkEventId('room:first:teras', ids)).toBeNull();
    expect(checkEventId('room:enter:dapur', ids)).not.toBeNull();
    expect(checkEventId('evidence:foto', ids)).toBeNull();
    expect(checkEventId('evidence:hantu', ids)).not.toBeNull();
    expect(checkEventId('story:apa_saja', ids)).toBeNull();
    expect(checkEventId('ending:rahasia', ids)).toBeNull();
    expect(checkEventId('ending:salah', ids)).not.toBeNull();
    expect(checkEventId('accuse:raka', ids)).toBeNull();
    expect(checkEventId('board:open', ids)).toBeNull();
    expect(checkEventId('board:place', ids)).toBeNull();
    expect(checkEventId('board:wrong:fase1', ids)).toBeNull();
    expect(checkEventId('board:lie:fase1', ids)).toBeNull();
    expect(checkEventId('board:solved:fase1', ids)).toBeNull();
    expect(checkEventId('board:solved:fase9', ids)).not.toBeNull();
    expect(checkEventId('board:menyerah:fase1', ids)).not.toBeNull();
    expect(checkEventId('Sembarang', ids)).not.toBeNull();
  });

  it('data sah lolos validasi tanpa masalah', () => {
    expect(validateAudio({ events: {} }, profiles, ids)).toEqual([]);
  });

  it('menangkap pelanggaran aturan horor tanpa jumpscare', () => {
    const bad: AudioMap = {
      events: {
        'story:a': { steps: [{ type: 'silence', duration: 6 }] },
        'story:b': { steps: [{ type: 'silence', duration: 1 }] },
        'story:c': { steps: [{ type: 'play', sound: 'ketukan', volume: 0.9 }] },
        'story:d': { steps: [{ type: 'play', sound: 'ledakan' as never, volume: 0.2 }] },
        'story:e': { steps: [{ type: 'play', sound: 'ketukan', volume: 0.2, direction: 'melayang' as never }] },
        'evidence:hantu': { steps: [] },
      },
    };
    const problems = validateAudio(bad, profiles, ids).join('\n');
    expect(problems).toContain('story:a');
    expect(problems).toContain('story:b');
    expect(problems).toContain('story:c');
    expect(problems).toContain('ledakan');
    expect(problems).toContain('melayang');
    expect(problems).toContain('evidence:hantu');
  });

  it('menangkap profil dan kolam yang salah', () => {
    const bad: AudioProfiles = {
      profiles: { x: { layers: { badai: 1 } as never, pool: 'hilang' }, y: { layers: { hujan: 2 } } },
      pools: { q: [], r: [{ sound: 'ketukan', weight: 0, volume: [0.4, 0.1] }] },
    };
    const problems = validateAudio({ events: {} }, bad, ids).join('\n');
    expect(problems).toContain('badai');
    expect(problems).toContain('hilang');
    expect(problems).toContain('level hujan');
    expect(problems).toContain('Kolam q');
    expect(problems).toContain('bobot');
    expect(problems).toContain('rentang volume');
  });
});
