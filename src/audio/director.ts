/**
 * Direktur audio: menerjemahkan peristiwa cerita menjadi instruksi suara lewat peta event
 * (audio/event-map.json). Scene dan UI tidak pernah memanggil suara langsung; mereka hanya
 * memicu peristiwa cerita, dan peta ini yang memutuskan bunyinya.
 *
 * Variasi: tiap bunyi mendapat sedikit perubahan nada, volume, dan waktu supaya pemutaran
 * berulang tidak terdengar sama persis. Tidak menyentuh Web Audio, jadi bisa dites di Node.
 */
import { between, type Rng } from '../core/rng';
import { resolveDirection } from './spatial';
import {
  MAX_CUE_VOLUME,
  type AudioMap,
  type AudioSink,
  type PlayStep,
  type ResolvedPlay,
} from './types';

/** Menerapkan variasi kecil pada satu langkah. Hasil selalu di bawah batas volume. */
export function resolvePlay(step: PlayStep, rng: Rng): ResolvedPlay {
  const baseRate = step.rate ?? 1;
  return {
    sound: step.sound,
    direction: resolveDirection(step.direction, rng),
    volume: Math.min(MAX_CUE_VOLUME, step.volume * between(rng, 0.88, 1)),
    delay: (step.delay ?? 0) + between(rng, 0, 0.15),
    truncate: step.truncate ?? 1,
    rate: baseRate * between(rng, 0.95, 1.05),
  };
}

export class AudioDirector {
  private readonly lastFired = new Map<string, number>();

  constructor(
    private readonly map: AudioMap,
    private readonly sink: AudioSink,
    private readonly rng: Rng,
    /** Jam dalam detik (disuntikkan supaya cooldown bisa dites). */
    private readonly nowSec: () => number = () => Date.now() / 1000,
  ) {}

  /** Apakah peristiwa ini punya pemetaan suara. */
  has(eventId: string): boolean {
    return Object.prototype.hasOwnProperty.call(this.map.events, eventId);
  }

  /**
   * Memproses satu peristiwa cerita. Mengembalikan true bila ada suara yang dikirim ke sink.
   * Peristiwa tanpa pemetaan diabaikan begitu saja (tidak semua peristiwa perlu bunyi).
   */
  handle(eventId: string): boolean {
    if (!this.has(eventId)) return false;
    const def = this.map.events[eventId];

    const now = this.nowSec();
    const last = this.lastFired.get(eventId);
    if (def.cooldown !== undefined && last !== undefined && now - last < def.cooldown) return false;
    if (def.chance !== undefined && this.rng() >= def.chance) return false;
    this.lastFired.set(eventId, now);

    for (const step of def.steps) {
      if (step.type === 'silence') this.sink.silence(step.duration, step.delay ?? 0);
      else this.sink.play(resolvePlay(step, this.rng));
    }
    return def.steps.length > 0;
  }

  /** Mengganti suasana dasar (profil ambience), biasanya saat pindah ruangan. */
  setProfile(name: string): void {
    this.sink.setProfile(name);
  }
}
