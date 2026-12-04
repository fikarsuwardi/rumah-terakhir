/**
 * Jumlah pemain di layar judul (permintaan pemilik 4 Des 2026, pola sama dengan TANAH SUNYI):
 * "Sudah dimainkan 400+ orang". Angkanya bulat (100+, 200+ ... 900+, 1.000+, 2.000+ ...) dan dibaca
 * dari laporan pribadi pemilik (`GET https://laporan-game.pages.dev/api/pemain`, proyek
 * `../laporan-game`), yang menghitung perangkat unik. Di bawah 100 pemain barisnya tersembunyi.
 * Angka terakhir disimpan di perangkat (`rt:pemain`) supaya langsung tampil, juga saat offline, dan
 * tidak pernah turun. Permintaan ini hanya membaca: tidak ada data perangkat yang dikirim.
 */
import { L, lang } from './i18n/lang';
import { ID_GAME } from './review';

export const ALAMAT_PEMAIN = `https://laporan-game.pages.dev/api/pemain?game=${ID_GAME}`;
export const KUNCI_PEMAIN = 'rt:pemain';
/** Angka pertama yang ditampilkan. */
export const MULAI = 100;
/** Kelas baris di layar judul yang diperbarui saat angka baru tiba. */
export const KELAS_PEMAIN = 'title__players';

/** Angka bulat dari jawaban server atau simpanan, atau 0 bila tidak sah atau belum `MULAI`. */
export function bacaTonggak(v: unknown): number {
  const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() ? Number(v) : NaN;
  return Number.isSafeInteger(n) && n >= MULAI ? n : 0;
}

/** Kalimat di layar judul, atau kosong bila belum `MULAI`. */
export function teksPemain(tonggak: number): string {
  if (tonggak < MULAI) return '';
  const angka = tonggak.toLocaleString(lang() === 'en' ? 'en-US' : 'id-ID');
  return L(`Sudah dimainkan ${angka}+ orang`, `Played by ${angka}+ people`);
}

export function tonggakTersimpan(): number {
  try {
    return bacaTonggak(window.localStorage.getItem(KUNCI_PEMAIN));
  } catch {
    return 0;
  }
}

let diminta = false;

/**
 * Sekali per halaman: ambil angka terbaru. Bila lebih besar dari yang tersimpan, simpan dan
 * perbarui baris di layar judul. Tidak pernah melempar galat.
 */
export function ambilJumlahPemain(): void {
  if (diminta || navigator.onLine === false) return;
  diminta = true;
  void (async () => {
    try {
      const res = await fetch(ALAMAT_PEMAIN);
      if (!res.ok) return;
      const n = bacaTonggak(((await res.json()) as { tonggak?: unknown } | null)?.tonggak);
      if (n <= tonggakTersimpan()) return;
      try {
        window.localStorage.setItem(KUNCI_PEMAIN, String(n));
      } catch {
        // Tanpa penyimpanan, angka tetap tampil sampai halaman ditutup.
      }
      for (const el of document.querySelectorAll<HTMLElement>(`.${KELAS_PEMAIN}`)) {
        el.textContent = teksPemain(n);
        el.hidden = false;
      }
    } catch {
      // Angka ini hiasan: gagal berarti barisnya tetap seperti semula.
    }
  })();
}
