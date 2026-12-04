/**
 * Bahasa permainan. Bahasa Indonesia adalah sumber; bahasa Inggris adalah lapisan terjemahan
 * (`story/en/`, `data/en/` untuk isi game, `L()` untuk teks di kode).
 *
 * Bahasa dibaca sekali saat pertama dipakai: pilihan tersimpan (`rt:lang`), atau bahasa browser
 * pada kunjungan pertama. Di Node (tes) selalu Bahasa Indonesia. Mengganti bahasa menyimpan
 * pilihan lalu memuat ulang halaman, jadi bahasa tidak pernah berubah di tengah sesi.
 */
export type Lang = 'id' | 'en';

export const LANGS: readonly Lang[] = ['id', 'en'];
export const LANG_NAMES: Record<Lang, string> = { id: 'Bahasa Indonesia', en: 'English' };
export const LANG_KEY = 'rt:lang';

let current: Lang | null = null;

export function isLang(v: unknown): v is Lang {
  return v === 'id' || v === 'en';
}

/** Bahasa browser Indonesia ("id", "id-ID", atau kode lama "in") main dalam Bahasa Indonesia, selain itu Inggris. */
export function detectLang(language: string | undefined | null): Lang {
  const code = (language ?? '').toLowerCase().split(/[-_]/)[0];
  return code === 'id' || code === 'in' ? 'id' : 'en';
}

function initialLang(): Lang {
  if (typeof window === 'undefined') return 'id';
  try {
    const saved = window.localStorage.getItem(LANG_KEY);
    if (isLang(saved)) return saved;
  } catch {
    /* penyimpanan diblokir: ikuti bahasa browser */
  }
  return detectLang(window.navigator?.language);
}

export function lang(): Lang {
  current ??= initialLang();
  return current;
}

/** Untuk tes. Di game, bahasa diganti lewat `saveLang` lalu muat ulang. */
export function setCurrentLang(l: Lang): void {
  current = l;
}

/** Menyimpan pilihan bahasa untuk kunjungan berikutnya. */
export function saveLang(l: Lang): void {
  try {
    window.localStorage.setItem(LANG_KEY, l);
  } catch {
    /* penyimpanan diblokir: pilihan hanya berlaku sampai halaman ditutup */
  }
}

/** Teks di kode dalam dua bahasa: L('Bukti', 'Evidence'). */
export function L(id: string, en: string): string {
  return lang() === 'en' ? en : id;
}
