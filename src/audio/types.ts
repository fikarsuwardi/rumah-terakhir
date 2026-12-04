/**
 * Tipe audio. Berkas di src/audio yang tidak menyentuh Web Audio (types, spatial, director,
 * scheduler, validate) murni dan dites di Node. Hanya engine.ts dan synth.ts yang memakai
 * AudioContext.
 */

/** Semua suara sekali-bunyi yang dibuat oleh synth.ts. */
export const SOUND_IDS = [
  'langkah_jauh',
  'kursi_geser',
  'ketukan',
  'bisikan',
  'tangis_anak',
  'tawa_anak',
  'napas_anak',
  'derit_kayu',
  'pintu_tutup',
  'pintu_terbuka',
  'telepon_diangkat',
  'nada_telepon',
  'telepon_sekali',
  'tetes_air',
  'suara_telepon_anak',
  'suara_telepon_putus',
  'kaset_pria',
  'kaset_wanita',
  'kaset_anak',
  'kaset_putar',
  'kaset_berhenti',
  'kunci_putar',
  'jam_tik',
  'kertas',
  'ketuk',
  'benda_jatuh',
  'suara_ingatan_pria',
  'suara_ingatan_wanita',
  'dentang_piring',
  'hembus_rumah',
] as const;
export type SoundId = (typeof SOUND_IDS)[number];

/** Lapisan ambience yang terus berbunyi. */
export const LAYER_IDS = ['hujan', 'angin', 'dengung', 'jam'] as const;
export type LayerId = (typeof LAYER_IDS)[number];

/** Arah sumber suara terhadap pendengar. "acak" dipilih saat bunyi (supaya tidak monoton). */
export const DIRECTIONS = [
  'depan',
  'belakang',
  'atas',
  'bawah',
  'kiri',
  'kanan',
  'ruang_sebelah',
  'jauh',
  'dekat',
  'acak',
] as const;
export type Direction = (typeof DIRECTIONS)[number];
export type ConcreteDirection = Exclude<Direction, 'acak'>;

/** Batas keras volume tiap suara sekali-bunyi: tidak ada ledakan suara. */
export const MAX_CUE_VOLUME = 0.5;
/** Keheningan mendadak harus 2 sampai 3 detik. */
export const SILENCE_MIN_SEC = 2;
export const SILENCE_MAX_SEC = 3;

export interface PlayStep {
  type: 'play';
  sound: SoundId;
  direction?: Direction;
  /** 0 sampai MAX_CUE_VOLUME. */
  volume: number;
  /** Detik sejak peristiwa terjadi. */
  delay?: number;
  /**
   * Bagian suara yang diputar, 0 sampai 1. Kurang dari 1 berarti suara dipotong sebelum selesai
   * ("suara tidak selesai"), dengan pelemahan halus agar tidak berbunyi klik.
   */
  truncate?: number;
  /** Faktor nada dan kecepatan (1 = normal). */
  rate?: number;
}

export interface SilenceStep {
  type: 'silence';
  /** SILENCE_MIN_SEC sampai SILENCE_MAX_SEC. */
  duration: number;
  delay?: number;
}

export type CueStep = PlayStep | SilenceStep;

export interface AudioEventDef {
  steps: CueStep[];
  /** Peluang event ini berbunyi, 0 sampai 1 (default 1). */
  chance?: number;
  /** Jeda minimal (detik) sebelum event yang sama boleh berbunyi lagi. */
  cooldown?: number;
}

export interface AudioMap {
  events: Record<string, AudioEventDef>;
}

export interface PoolEntry {
  sound: SoundId;
  weight: number;
  direction?: Direction;
  /** Rentang volume [min, maks], dipilih acak tiap bunyi. */
  volume: [number, number];
  truncate?: number;
}

export interface AudioProfile {
  /** Level tiap lapisan ambience 0 sampai 1. Lapisan yang tidak disebut berarti 0. */
  layers: Partial<Record<LayerId, number>>;
  /** Kunci kolam suara acak, atau tanpa kolam. */
  pool?: string;
  /** Jeda antar suara acak [min, maks] detik. */
  interval?: [number, number];
}

export interface AudioProfiles {
  profiles: Record<string, AudioProfile>;
  pools: Record<string, PoolEntry[]>;
}

/** Suara yang sudah "dipastikan": arah konkret, variasi sudah diterapkan. Siap diputar sink. */
export interface ResolvedPlay {
  sound: SoundId;
  direction: ConcreteDirection;
  volume: number;
  delay: number;
  truncate: number;
  rate: number;
}

/** Penerima instruksi audio. Engine Web Audio mengimplementasikannya; tes memakai sink palsu. */
export interface AudioSink {
  play(step: ResolvedPlay): void;
  silence(durationSec: number, delaySec: number): void;
  setProfile(name: string): void;
}
