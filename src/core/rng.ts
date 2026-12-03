/** Pengacak kecil yang bisa diberi benih, supaya perilaku acak bisa dites dengan hasil tetap. */
export type Rng = () => number;

/** mulberry32: cepat, cukup merata untuk suara acak dan lukisan latar. */
export function seededRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Angka acak di rentang [min, max). */
export function between(rng: Rng, min: number, max: number): number {
  return min + rng() * (max - min);
}

/** Memilih satu unsur menurut bobot. Mengembalikan null bila semua bobot nol atau daftar kosong. */
export function pickWeighted<T>(rng: Rng, items: readonly T[], weight: (item: T) => number): T | null {
  let total = 0;
  for (const item of items) total += Math.max(0, weight(item));
  if (total <= 0) return null;
  let roll = rng() * total;
  for (const item of items) {
    roll -= Math.max(0, weight(item));
    if (roll < 0) return item;
  }
  return items[items.length - 1] ?? null;
}
