/**
 * Penjadwal suara acak: memutuskan kapan dan suara apa yang berbunyi di antara peristiwa cerita
 * (langkah jauh, kursi, ketukan, bisikan, tangis). Aturannya dibuat agar terasa hidup tanpa
 * terasa mekanis:
 * - jeda acak dalam rentang profil;
 * - sebagian slot sengaja kosong (rumah tidak selalu berbunyi, pemain tetap waspada);
 * - suara yang baru saja berbunyi kehilangan bobot, dan tidak pernah berulang dua kali berturut-turut;
 * - arah, volume, dan nada diacak di dalam rentang.
 */
import { between, pickWeighted, type Rng } from '../core/rng';
import { resolveDirection } from './spatial';
import type { AudioProfile, PoolEntry, ResolvedPlay, SoundId } from './types';

export interface Plan {
  /** Berapa detik menunggu sebelum slot ini tiba. */
  waitSec: number;
  /** Suara yang diputar, atau null bila slot ini sengaja dibiarkan sunyi. */
  play: ResolvedPlay | null;
}

export const DEFAULT_INTERVAL: [number, number] = [14, 34];
/** Peluang sebuah slot dilewati begitu saja. */
export const SKIP_CHANCE = 0.25;
/** Pengali bobot untuk tiap kemunculan suara yang sama dalam riwayat terakhir. */
const REPEAT_PENALTY = 0.25;
const HISTORY_SIZE = 3;

export class RandomScheduler {
  private history: SoundId[] = [];

  constructor(
    private readonly pools: Readonly<Record<string, readonly PoolEntry[]>>,
    private readonly rng: Rng,
  ) {}

  /** Merencanakan slot berikutnya untuk profil. Null bila profil tidak punya kolam suara. */
  next(profile: AudioProfile): Plan | null {
    const pool = profile.pool ? this.pools[profile.pool] : undefined;
    if (!pool || pool.length === 0) return null;

    const [minWait, maxWait] = profile.interval ?? DEFAULT_INTERVAL;
    const waitSec = between(this.rng, minWait, maxWait);
    if (this.rng() < SKIP_CHANCE) return { waitSec, play: null };

    const last = this.history[this.history.length - 1];
    // Tidak pernah mengulang suara yang sama berturut-turut, kecuali kolamnya cuma satu jenis.
    const candidates = pool.some((e) => e.sound !== last) ? pool.filter((e) => e.sound !== last) : pool;
    const entry = pickWeighted(this.rng, candidates, (e) => {
      const recent = this.history.filter((s) => s === e.sound).length;
      return e.weight * Math.pow(REPEAT_PENALTY, recent);
    });
    if (!entry) return { waitSec, play: null };

    this.history.push(entry.sound);
    if (this.history.length > HISTORY_SIZE) this.history.shift();

    return {
      waitSec,
      play: {
        sound: entry.sound,
        direction: resolveDirection(entry.direction, this.rng),
        volume: between(this.rng, entry.volume[0], entry.volume[1]),
        delay: 0,
        truncate: entry.truncate ?? 1,
        rate: between(this.rng, 0.93, 1.07),
      },
    };
  }

  /** Melupakan riwayat (dipanggil saat pindah suasana). */
  reset(): void {
    this.history = [];
  }
}
