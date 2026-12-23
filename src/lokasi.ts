/**
 * Lokasi kasar pemain, opsional (permintaan pemilik 23 Des 2026, pola sama dengan TANAH SUNYI dan
 * The Last Shift). Setelah pemain mulai atau melanjutkan permainan, kartu kecil bertanya apakah game
 * boleh tahu kira-kira lokasinya, hanya untuk statistik pemain di laporan pribadi pemilik
 * (https://laporan-game.pages.dev, proyek `../laporan-game`). Izin lokasi browser baru diminta
 * setelah pemain menekan Boleh. Posisi dibulatkan ke 2 desimal (sekitar 1 km) sebelum keluar dari
 * perangkat dan dikirim sekali, dengan id perangkat yang sama dengan catatan kunjungan
 * (`rt:perangkat`). Jawaban apa pun disimpan di kuncinya sendiri (`rt:lokasi`), jadi kartu tidak
 * muncul lagi; `GameState`, `SAVE_VERSION`, dan simpanan (`rt:save`) tidak disentuh. Tidak pernah
 * di itch.io. Game tidak menunggu dan semua kegagalan diabaikan.
 *
 * Tanpa DOM: isi kiriman, jawaban tersimpan, dan jadwal kartu. Kartunya `src/ui/LocationCard.ts`.
 */
import { HOST_ITCH, HOST_LIVE } from './kunjungan';
import { ID_GAME } from './review';

export const ALAMAT_LOKASI = 'https://laporan-game.pages.dev/api/lokasi';
/** Jawaban pemain atas kartu: `boleh` atau `tidak`. */
export const KUNCI_LOKASI = 'rt:lokasi';
/** Jeda setelah permainan dimulai atau dilanjutkan, supaya awalnya tidak terganggu. */
export const JEDA_KARTU_MS = 15000;
/**
 * Kartu menunggu dialog dan panel tertutup selama ini. Kotak dialog ada di tempat yang sama, jadi
 * ketukan cepat untuk melanjutkan dialog tidak boleh jatuh di tombol kartu.
 */
export const JEDA_TENANG_MS = 1000;
/** Posisi kasar cukup; posisi sampai sehari yang lalu pun boleh. */
export const OPSI_GEO: PositionOptions = { enableHighAccuracy: false, timeout: 15000, maximumAge: 24 * 60 * 60 * 1000 };

export type JawabanLokasi = 'boleh' | 'tidak';

/** Bentuk yang diterima `POST /api/lokasi` laporan-game. */
export interface IsiLokasi {
  game: string;
  device: string;
  lat: number;
  lon: number;
  akurasi: number;
}

type Penyimpanan = Pick<Storage, 'getItem' | 'setItem'>;
type Ambil = (url: string, init: RequestInit) => Promise<unknown>;

/** 2 desimal, sekitar 1 km. */
export function bulatkanKoordinat(v: number): number {
  return Math.round(v * 100) / 100;
}

/** Isi kiriman untuk satu posisi, atau null bila browser memberi angka yang tidak masuk akal. */
export function isiLokasi(perangkat: string, c: Pick<GeolocationCoordinates, 'latitude' | 'longitude' | 'accuracy'>): IsiLokasi | null {
  const { latitude, longitude, accuracy } = c;
  if (![latitude, longitude, accuracy].every(Number.isFinite)) return null;
  if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180 || accuracy < 0) return null;
  return { game: ID_GAME, device: perangkat, lat: bulatkanKoordinat(latitude), lon: bulatkanKoordinat(longitude), akurasi: Math.round(accuracy) };
}

/** Kartu hanya tampil bila browser bisa mencari lokasi, tidak di itch.io, dan selama belum dijawab. */
export function bolehTanya(host: string, adaGeolokasi: boolean, jawaban: JawabanLokasi | null): boolean {
  return host !== HOST_ITCH && adaGeolokasi && jawaban === null;
}

/** Hanya situs live yang mengirim; di tempat lain kartunya bisa dicoba tetapi tidak ada yang keluar. */
export function bolehKirimLokasi(host: string, debug: boolean, dev: boolean): boolean {
  return host === HOST_LIVE && !debug && !dev;
}

/** Jawaban perangkat ini, atau null (belum ada, rusak, atau penyimpanan ditolak). */
export function bacaJawaban(store: Penyimpanan | null): JawabanLokasi | null {
  try {
    const v = store?.getItem(KUNCI_LOKASI);
    return v === 'boleh' || v === 'tidak' ? v : null;
  } catch {
    return null;
  }
}

/** Menyimpan jawaban. False bila perangkat menolak (kartu tetap hilang selama halaman ini). */
export function simpanJawaban(j: JawabanLokasi, store: Penyimpanan | null): boolean {
  try {
    if (!store) return false;
    store.setItem(KUNCI_LOKASI, j);
    return true;
  } catch {
    return false;
  }
}

/** Mengirim posisi sekali. Tidak pernah melempar galat; jawaban server tidak dibaca. */
export async function kirimLokasi(isi: IsiLokasi, ambil: Ambil = (url, init) => fetch(url, init)): Promise<void> {
  try {
    // Teks JSON sebagai text/plain menjaganya sebagai permintaan sederhana: tanpa preflight.
    await ambil(ALAMAT_LOKASI, {
      method: 'POST',
      mode: 'cors',
      headers: { 'Content-Type': 'text/plain' },
      body: JSON.stringify(isi),
      keepalive: true,
    });
  } catch {
    // Lokasi ini opsional.
  }
}

/**
 * Kapan kartu tampil: `JEDA_KARTU_MS` setelah permainan dimulai, dan hanya selama pemain bebas
 * menjelajah (`setTenang`: tanpa dialog, panel, atau kartu nama). Kartu yang tertutup dialog muncul
 * lagi setelahnya, sampai dijawab.
 */
export class JadwalKartu {
  private timerMulai: ReturnType<typeof setTimeout> | null = null;
  private timerTenang: ReturnType<typeof setTimeout> | null = null;
  private waktunya = false;
  private tenang = false;
  private reda = false;
  private dijawab = false;
  private tampak = false;

  constructor(
    private readonly boleh: () => boolean,
    private readonly tampil: (tampak: boolean) => void,
  ) {}

  /** Permainan dimulai atau dilanjutkan: hitungan 15 detik dari awal. */
  mulai(): void {
    this.berhenti();
    this.timerMulai = setTimeout(() => {
      this.waktunya = true;
      this.segarkan();
    }, JEDA_KARTU_MS);
  }

  /** Kembali ke layar judul. */
  berhenti(): void {
    if (this.timerMulai !== null) clearTimeout(this.timerMulai);
    this.timerMulai = null;
    this.waktunya = false;
    this.setTenang(false);
  }

  setTenang(tenang: boolean): void {
    if (tenang === this.tenang) return;
    this.tenang = tenang;
    this.reda = false;
    if (this.timerTenang !== null) clearTimeout(this.timerTenang);
    this.timerTenang = null;
    if (tenang) {
      this.timerTenang = setTimeout(() => {
        this.reda = true;
        this.segarkan();
      }, JEDA_TENANG_MS);
    }
    this.segarkan();
  }

  /** Pemain sudah menjawab: kartu tidak muncul lagi di halaman ini, walau jawaban gagal disimpan. */
  selesai(): void {
    this.dijawab = true;
    this.segarkan();
  }

  private segarkan(): void {
    const tampak = this.waktunya && this.reda && !this.dijawab && this.boleh();
    if (tampak === this.tampak) return;
    this.tampak = tampak;
    this.tampil(tampak);
  }
}
