/**
 * Nama panggilan pemain (permintaan pemilik 23 Des 2026: "pastikan semua game wajib isi nama", pola
 * sama dengan The Last Shift dan TANAH SUNYI). Sebelum masuk permainan dari layar judul (Mulai,
 * Lanjutkan, juga Main lagi dari layar ending) game meminta nama panggilan 2 sampai 20 karakter,
 * sekali per perangkat (kartunya `src/ui/NamePanel.ts`); bisa diubah di Pengaturan dan Menu. Ini
 * bukan akun: tanpa kata sandi, tanpa login. Nama dikirim ke laporan pribadi pemilik
 * (https://laporan-game.pages.dev, proyek `../laporan-game`) dengan id perangkat yang sama dengan
 * review dan catatan kunjungan (`rt:perangkat`), dan hanya pemilik yang membacanya.
 *
 * Nama disimpan di kuncinya sendiri (`rt:nama`). `GameState`, `SAVE_VERSION`, dan simpanan
 * (`rt:save`) tidak disentuh sama sekali, jadi simpanan dari sebelum ada nama tetap jalan persis
 * seperti sebelumnya: pemain lama mengisi nama sekali lalu Lanjutkan seperti biasa.
 *
 * Tanpa DOM: kiriman lewat `ambil` yang diberikan dan penyimpanan lewat `Penyimpanan`, jadi tes
 * bisa memakai miliknya sendiri.
 */
import { ID_GAME } from './review';

export const ALAMAT_NAMA = 'https://laporan-game.pages.dev/api/nama';
/** `{ v, name, sent }`: nama panggilan dan apakah laporan sudah menerimanya. */
export const KUNCI_NAMA = 'rt:nama';
export const VERSI_NAMA = 1;
/** Panjang dalam karakter (emoji dihitung satu), sama dengan batas di laporan (`lib/nama.ts`). */
export const NAMA_MIN = 2;
export const NAMA_MAKS = 20;
/** Kiriman yang belum dijawab sampai sini dianggap gagal. */
export const BATAS_WAKTU_MS = 15000;
/** Kiriman yang gagal dicoba lagi setelah jeda ini, paling banyak `ULANG_MAKS` kali per halaman. */
export const ULANG_MS = 60000;
export const ULANG_MAKS = 3;

export interface NamaTersimpan {
  name: string;
  /** True setelah laporan menjawab 204 untuk nama ini. */
  sent: boolean;
}

/** Isi yang diharapkan `POST /api/nama` di laporan-game. */
export interface IsiNama {
  game: string;
  device: string;
  name: string;
}

/** ok: tersimpan (204). sibuk: terlalu banyak kiriman (429). offline: tidak dikirim. gagal: sisanya. */
export type HasilNama = 'ok' | 'sibuk' | 'gagal' | 'offline';

type Penyimpanan = Pick<Storage, 'getItem' | 'setItem'>;
type Ambil = (url: string, init: RequestInit) => Promise<Pick<Response, 'status'>>;

/**
 * Ketikan pemain dirapikan seperti laporan merapikannya: karakter kendali dibuang, spasi beruntun
 * jadi satu, dipangkas, lalu dipotong `NAMA_MAKS` karakter.
 */
export function rapikanNamaPanggilan(s: string): string {
  const rapi = s.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim();
  return [...rapi].slice(0, NAMA_MAKS).join('').trim();
}

/** True untuk nama yang sudah dirapikan dan diterima laporan. */
export function namaSah(nama: string): boolean {
  const panjang = [...nama].length;
  return panjang >= NAMA_MIN && panjang <= NAMA_MAKS && rapikanNamaPanggilan(nama) === nama;
}

export function isiNama(perangkat: string, nama: string): IsiNama {
  return { game: ID_GAME, device: perangkat, name: nama };
}

/** Nama di perangkat ini, atau null (belum ada, rusak, atau penyimpanan ditolak). */
export function bacaNama(store: Penyimpanan | null): NamaTersimpan | null {
  try {
    const raw = store?.getItem(KUNCI_NAMA);
    if (!raw) return null;
    const d = JSON.parse(raw) as Partial<Record<keyof NamaTersimpan | 'v', unknown>> | null;
    if (!d || typeof d !== 'object' || d.v !== VERSI_NAMA) return null;
    if (typeof d.name !== 'string' || !namaSah(d.name)) return null;
    return { name: d.name, sent: d.sent === true };
  } catch {
    return null;
  }
}

function tulis(n: NamaTersimpan, store: Penyimpanan | null): boolean {
  try {
    if (!store) return false;
    store.setItem(KUNCI_NAMA, JSON.stringify({ v: VERSI_NAMA, ...n }));
    return true;
  } catch {
    return false;
  }
}

/**
 * Menyimpan nama baru atau yang diganti, belum terkirim. Nama yang sama lagi tidak dikirim ulang.
 * False bila perangkat menolak (permainan tetap jalan; halaman berikutnya bertanya lagi).
 */
export function simpanNama(nama: string, store: Penyimpanan | null): boolean {
  if (!namaSah(nama)) return false;
  const lama = bacaNama(store);
  return tulis({ name: nama, sent: lama?.name === nama && lama.sent }, store);
}

/** Menandai `nama` terkirim, kecuali pemain sudah menggantinya selagi dikirim. */
export function tandaiTerkirim(nama: string, store: Penyimpanan | null): boolean {
  const kini = bacaNama(store);
  if (!kini || kini.name !== nama) return false;
  return kini.sent || tulis({ name: nama, sent: true }, store);
}

export function hasilNamaDariStatus(status: number): HasilNama {
  if (status === 204) return 'ok';
  if (status === 429) return 'sibuk';
  return 'gagal';
}

/**
 * Mengirim nama. Teks JSON dengan Content-Type text/plain adalah permintaan sederhana: tanpa
 * preflight. Tidak pernah melempar galat; offline tidak mencoba sama sekali.
 */
export async function kirimNama(isi: IsiNama, online: boolean, ambil: Ambil = (url, init) => fetch(url, init), batas = BATAS_WAKTU_MS): Promise<HasilNama> {
  if (!online) return 'offline';
  const henti = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = setTimeout(() => henti?.abort(), batas);
  try {
    const res = await ambil(ALAMAT_NAMA, {
      method: 'POST',
      mode: 'cors',
      headers: { 'Content-Type': 'text/plain' },
      body: JSON.stringify(isi),
      signal: henti?.signal,
    });
    return hasilNamaDariStatus(res.status);
  } catch {
    return 'gagal';
  } finally {
    clearTimeout(timer);
  }
}

export interface SinkronNamaDeps {
  store: Penyimpanan | null;
  /** Boleh mengirim dari sini sekarang (situs live atau itch.io, online, bukan debug atau dev). */
  boleh: () => boolean;
  perangkat: () => string;
  ambil?: Ambil;
  /** Penjadwal coba ulang (bawaan `setTimeout`). */
  tunda?: (fn: () => void, ms: number) => void;
}

/**
 * Pengirim nama yang belum diterima laporan. Dipanggil saat halaman dibuka, setelah nama diisi
 * atau diganti, dan saat browser kembali online. Kiriman yang gagal (429, 500, jaringan) dicoba
 * lagi setelah `ULANG_MS`, paling banyak `ULANG_MAKS` kali per halaman, lalu lagi saat halaman
 * dibuka berikutnya. Satu kiriman sekali jalan, jadi nama baru tidak pernah tiba sebelum nama yang
 * digantinya. Gagal kirim tidak pernah menahan pemain.
 */
export function buatSinkronNama(d: SinkronNamaDeps): () => Promise<void> {
  const tunda = d.tunda ?? ((fn, ms) => void setTimeout(fn, ms));
  let antrean: Promise<void> = Promise.resolve();
  let ulang = 0;
  const sekali = async (): Promise<void> => {
    const n = bacaNama(d.store);
    if (!n || n.sent || !d.boleh()) return;
    const hasil = await kirimNama(isiNama(d.perangkat(), n.name), true, d.ambil);
    if (hasil === 'ok') {
      tandaiTerkirim(n.name, d.store);
      ulang = 0;
      return;
    }
    if (ulang < ULANG_MAKS) {
      ulang += 1;
      tunda(() => void sinkron(), ULANG_MS);
    }
  };
  const sinkron = (): Promise<void> => (antrean = antrean.then(sekali).catch(() => undefined));
  return sinkron;
}
