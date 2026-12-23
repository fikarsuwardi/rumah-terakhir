/**
 * Lapisan terjemahan untuk isi JSON. Berkas di `story/en/` dan `data/en/` punya bentuk yang sama
 * dengan sumbernya, tetapi hanya berisi teks untuk pemain. Larik objek ber-`id` ditulis sebagai
 * objek dengan kunci id supaya urutan tidak penting; larik lain (baris dialog, epilog) menurut
 * urutan. `extractText` membuat kerangka itu dari sumber (dipakai tes), `applyText` menimpa teks
 * sumber dengan terjemahan. Modul ini murni: tanpa DOM.
 */

/** Kunci yang nilainya (atau semua isinya) teks untuk pemain. */
const TEXT_KEYS = new Set([
  'name',
  'role',
  'title',
  'summary',
  'text',
  'label',
  'lockedHint',
  'epilogue',
  'finalWhisper',
  'intro',
  'confirm',
  'evidenceHint',
  'hiddenName',
  'hiddenSummary',
  'source',
  'lie',
  'wrong',
  'hints',
  'filed',
  'messages',
  'prologue',
  'task',
  'guide',
]);

export type Json = string | number | boolean | null | Json[] | { [k: string]: Json };

function isObj(v: unknown): v is Record<string, Json> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function hasIds(arr: Json[]): boolean {
  return arr.length > 0 && arr.every((x) => isObj(x) && typeof x.id === 'string');
}

/** Semua teks pemain dari data sumber, dengan bentuk yang sama. Teks kosong dilewati. */
export function extractText(src: Json, isText = false): Json | undefined {
  if (typeof src === 'string') return isText && src.trim() ? src : undefined;
  if (Array.isArray(src)) {
    if (hasIds(src)) {
      const out: Record<string, Json> = {};
      for (const el of src as Record<string, Json>[]) {
        const t = extractText(el, false);
        if (t !== undefined) out[el.id as string] = t;
      }
      return Object.keys(out).length ? out : undefined;
    }
    const out = src.map((el) => extractText(el, isText) ?? null);
    return out.some((x) => x !== null) ? out : undefined;
  }
  if (isObj(src)) {
    const out: Record<string, Json> = {};
    for (const [k, v] of Object.entries(src)) {
      if (k === 'id') continue;
      const t = extractText(v, isText || TEXT_KEYS.has(k));
      if (t !== undefined) out[k] = t;
    }
    return Object.keys(out).length ? out : undefined;
  }
  return undefined;
}

/** Salinan sumber dengan teks diganti terjemahan bila ada. Data non-teks tidak pernah diubah. */
export function applyText<T>(src: T, tr: unknown): T {
  if (tr === undefined || tr === null) return src;
  if (typeof src === 'string') return (typeof tr === 'string' && tr.trim() ? tr : src) as T;
  if (Array.isArray(src)) {
    if (hasIds(src as Json[]) && isObj(tr)) return src.map((el) => applyText(el, (tr as Record<string, unknown>)[(el as { id: string }).id])) as T;
    if (Array.isArray(tr)) return src.map((el, i) => applyText(el, tr[i])) as T;
    return src;
  }
  if (isObj(src) && isObj(tr)) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(src)) out[k] = k === 'id' ? v : applyText(v, tr[k]);
    return out as T;
  }
  return src;
}

/** Jalur teks yang belum diterjemahkan (untuk tes kelengkapan). */
export function missingText(skeleton: Json | undefined, tr: unknown, path = ''): string[] {
  if (skeleton === undefined || skeleton === null) return [];
  if (typeof skeleton === 'string') return typeof tr === 'string' && tr.trim() ? [] : [path];
  if (Array.isArray(skeleton)) return skeleton.flatMap((el, i) => missingText(el, Array.isArray(tr) ? tr[i] : undefined, `${path}[${i}]`));
  if (isObj(skeleton)) return Object.entries(skeleton).flatMap(([k, v]) => missingText(v, isObj(tr) ? tr[k] : undefined, path ? `${path}.${k}` : k));
  return [];
}

/** Jalur di terjemahan yang tidak ada di kerangka (salah ketik kunci, id, atau baris berlebih). */
export function extraText(skeleton: Json | undefined, tr: unknown, path = ''): string[] {
  if (tr === undefined || tr === null) return [];
  if (skeleton === undefined || skeleton === null) return [path || '(akar)'];
  if (typeof skeleton === 'string') return typeof tr === 'string' ? [] : [path];
  if (Array.isArray(skeleton)) {
    if (!Array.isArray(tr)) return [path];
    return tr.flatMap((el, i) => extraText(skeleton[i], el, `${path}[${i}]`));
  }
  if (isObj(skeleton)) {
    if (!isObj(tr)) return [path];
    return Object.entries(tr).flatMap(([k, v]) => extraText(skeleton[k], v, path ? `${path}.${k}` : k));
  }
  return [path];
}
