/**
 * Menerjemahkan arah ("belakang", "atas", "ruang_sebelah") menjadi parameter spasial:
 * posisi 3D untuk PannerNode HRTF, ditambah penyaring dan gaung supaya suara di ruangan lain
 * terdengar teredam. Pendengar menghadap sumbu -z, atas adalah +y, kanan adalah +x.
 */
import type { Rng } from '../core/rng';
import type { ConcreteDirection, Direction } from './types';

export interface SpatialParams {
  x: number;
  y: number;
  z: number;
  /** Frekuensi potong low-pass (Hz): makin rendah makin teredam. */
  lowpassHz: number;
  /** Pengali volume (jarak dan penghalang). */
  gain: number;
  /** Seberapa banyak suara dikirim ke gaung, 0 sampai 1. */
  reverb: number;
}

const TABLE: Record<ConcreteDirection, SpatialParams> = {
  depan: { x: 0, y: 0, z: -2, lowpassHz: 20000, gain: 1, reverb: 0.1 },
  belakang: { x: 0, y: 0.1, z: 2.2, lowpassHz: 5000, gain: 0.9, reverb: 0.15 },
  atas: { x: 0, y: 3, z: -0.8, lowpassHz: 2200, gain: 0.75, reverb: 0.35 },
  bawah: { x: 0, y: -3, z: -0.8, lowpassHz: 1400, gain: 0.7, reverb: 0.3 },
  kiri: { x: -3, y: 0, z: -0.4, lowpassHz: 9000, gain: 0.9, reverb: 0.15 },
  kanan: { x: 3, y: 0, z: -0.4, lowpassHz: 9000, gain: 0.9, reverb: 0.15 },
  ruang_sebelah: { x: 3.5, y: 0, z: -3, lowpassHz: 1100, gain: 0.6, reverb: 0.45 },
  jauh: { x: 0, y: 0, z: -14, lowpassHz: 1800, gain: 0.5, reverb: 0.5 },
  dekat: { x: 0.35, y: 0, z: -0.3, lowpassHz: 18000, gain: 1, reverb: 0.05 },
};

export function spatialParams(direction: ConcreteDirection): SpatialParams {
  return TABLE[direction];
}

/** Arah yang dipilih bila event meminta "acak". Tidak termasuk depan dan dekat (terlalu langsung). */
export const RANDOM_DIRECTIONS: readonly ConcreteDirection[] = [
  'kiri',
  'kanan',
  'belakang',
  'atas',
  'ruang_sebelah',
  'jauh',
];

export function resolveDirection(direction: Direction | undefined, rng: Rng): ConcreteDirection {
  if (direction === undefined) return 'depan';
  if (direction === 'acak') return RANDOM_DIRECTIONS[Math.floor(rng() * RANDOM_DIRECTIONS.length)];
  return direction;
}
