import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SAVE_VERSION } from '../src/core/save';
import { HOST_ITCH, HOST_LIVE } from '../src/kunjungan';
import {
  ALAMAT_LOKASI,
  JEDA_KARTU_MS,
  JEDA_TENANG_MS,
  JadwalKartu,
  KUNCI_LOKASI,
  OPSI_GEO,
  bacaJawaban,
  bolehKirimLokasi,
  bolehTanya,
  bulatkanKoordinat,
  isiLokasi,
  kirimLokasi,
  simpanJawaban,
} from '../src/lokasi';
import { ID_GAME } from '../src/review';

const PERANGKAT = 'zztestlokasi0123456789';

function gudang(): { data: Map<string, string>; getItem(k: string): string | null; setItem(k: string, v: string): void } {
  const data = new Map<string, string>();
  return { data, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v) };
}

const ditolak = {
  getItem: (): string | null => {
    throw new Error('ditolak');
  },
  setItem: (): void => {
    throw new Error('ditolak');
  },
};

describe('isi kiriman lokasi', () => {
  it('membulatkan posisi ke 2 desimal dan akurasi ke meter bulat', () => {
    expect(isiLokasi(PERANGKAT, { latitude: -7.98123, longitude: 112.63049, accuracy: 35.6 })).toEqual({
      game: ID_GAME,
      device: PERANGKAT,
      lat: -7.98,
      lon: 112.63,
      akurasi: 36,
    });
    expect(bulatkanKoordinat(106.8456)).toBe(106.85);
  });

  it('menolak posisi yang tidak mungkin', () => {
    expect(isiLokasi(PERANGKAT, { latitude: Number.NaN, longitude: 1, accuracy: 1 })).toBeNull();
    expect(isiLokasi(PERANGKAT, { latitude: 91, longitude: 1, accuracy: 1 })).toBeNull();
    expect(isiLokasi(PERANGKAT, { latitude: 1, longitude: -181, accuracy: 1 })).toBeNull();
    expect(isiLokasi(PERANGKAT, { latitude: 1, longitude: 1, accuracy: Number.POSITIVE_INFINITY })).toBeNull();
    expect(isiLokasi(PERANGKAT, { latitude: 1, longitude: 1, accuracy: -1 })).toBeNull();
  });

  it('meminta posisi kasar, paling lama sehari', () => {
    expect(OPSI_GEO).toEqual({ enableHighAccuracy: false, timeout: 15000, maximumAge: 86400000 });
  });
});

describe('siapa yang ditanya dan dari mana dikirim', () => {
  it('ditanya sampai dijawab, tidak di itch.io atau tanpa geolokasi', () => {
    expect(bolehTanya(HOST_LIVE, true, null)).toBe(true);
    expect(bolehTanya('localhost', true, null)).toBe(true);
    expect(bolehTanya(HOST_ITCH, true, null)).toBe(false);
    expect(bolehTanya(HOST_LIVE, false, null)).toBe(false);
    expect(bolehTanya(HOST_LIVE, true, 'boleh')).toBe(false);
    expect(bolehTanya(HOST_LIVE, true, 'tidak')).toBe(false);
  });

  it('hanya situs live yang mengirim', () => {
    expect(bolehKirimLokasi(HOST_LIVE, false, false)).toBe(true);
    expect(bolehKirimLokasi(HOST_LIVE, true, false)).toBe(false);
    expect(bolehKirimLokasi(HOST_LIVE, false, true)).toBe(false);
    expect(bolehKirimLokasi('localhost', false, false)).toBe(false);
    expect(bolehKirimLokasi(`abc123.${HOST_LIVE}`, false, false)).toBe(false);
    expect(bolehKirimLokasi(HOST_ITCH, false, false)).toBe(false);
  });
});

describe('jawaban', () => {
  it('disimpan di kuncinya sendiri dan dibaca lagi, tanpa menyentuh simpanan', () => {
    const g = gudang();
    expect(bacaJawaban(g)).toBeNull();
    expect(simpanJawaban('tidak', g)).toBe(true);
    expect([...g.data.keys()]).toEqual([KUNCI_LOKASI]);
    expect(bacaJawaban(g)).toBe('tidak');
    simpanJawaban('boleh', g);
    expect(bacaJawaban(g)).toBe('boleh');
    expect(SAVE_VERSION).toBe(3);
  });

  it('mengabaikan isi lain dan tahan penyimpanan yang ditolak', () => {
    const g = gudang();
    g.data.set(KUNCI_LOKASI, 'mungkin');
    expect(bacaJawaban(g)).toBeNull();
    expect(bacaJawaban(ditolak)).toBeNull();
    expect(bacaJawaban(null)).toBeNull();
    expect(simpanJawaban('boleh', ditolak)).toBe(false);
    expect(simpanJawaban('boleh', null)).toBe(false);
  });
});

describe('mengirim', () => {
  const isi = { game: ID_GAME, device: PERANGKAT, lat: -7.98, lon: 112.63, akurasi: 36 };

  it('sekali, JSON sebagai teks tanpa preflight', async () => {
    const ambil = vi.fn(async () => ({ status: 204 }));
    await kirimLokasi(isi, ambil);
    expect(ambil).toHaveBeenCalledTimes(1);
    const [url, init] = ambil.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(ALAMAT_LOKASI);
    expect(init.method).toBe('POST');
    expect(init.headers).toEqual({ 'Content-Type': 'text/plain' });
    expect(JSON.parse(init.body as string)).toEqual(isi);
  });

  it('tidak pernah melempar galat', async () => {
    const ambil = vi.fn(async () => {
      throw new Error('offline');
    });
    await expect(kirimLokasi(isi, ambil)).resolves.toBeUndefined();
  });
});

describe('jadwal kartu', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  function kartu(boleh = true): { jadwal: JadwalKartu; tampak: () => boolean; tampil: ReturnType<typeof vi.fn> } {
    let kini = false;
    const tampil = vi.fn((v: boolean) => void (kini = v));
    return { jadwal: new JadwalKartu(() => boleh, tampil), tampak: () => kini, tampil };
  }

  it('muncul 15 detik setelah permainan dimulai bila pemain bebas menjelajah', () => {
    const { jadwal, tampak } = kartu();
    jadwal.mulai();
    jadwal.setTenang(true);
    vi.advanceTimersByTime(JEDA_KARTU_MS - 1);
    expect(tampak()).toBe(false);
    vi.advanceTimersByTime(1);
    expect(tampak()).toBe(true);
  });

  it('menunggu dialog atau panel selesai, dan jeda tenang setelahnya', () => {
    const { jadwal, tampak } = kartu();
    jadwal.mulai();
    vi.advanceTimersByTime(JEDA_KARTU_MS * 3);
    expect(tampak()).toBe(false);
    jadwal.setTenang(true);
    vi.advanceTimersByTime(JEDA_TENANG_MS - 1);
    jadwal.setTenang(false);
    vi.advanceTimersByTime(JEDA_TENANG_MS);
    expect(tampak()).toBe(false);
    jadwal.setTenang(true);
    vi.advanceTimersByTime(JEDA_TENANG_MS);
    expect(tampak()).toBe(true);
  });

  it('tersembunyi selama dialog atau panel terbuka, lalu muncul lagi', () => {
    const { jadwal, tampak } = kartu();
    jadwal.mulai();
    jadwal.setTenang(true);
    vi.advanceTimersByTime(JEDA_KARTU_MS);
    jadwal.setTenang(false);
    expect(tampak()).toBe(false);
    jadwal.setTenang(true);
    vi.advanceTimersByTime(JEDA_TENANG_MS);
    expect(tampak()).toBe(true);
  });

  it('tidak muncul lagi setelah dijawab, juga saat permainan dimulai ulang', () => {
    const { jadwal, tampak } = kartu();
    jadwal.mulai();
    jadwal.setTenang(true);
    vi.advanceTimersByTime(JEDA_KARTU_MS);
    jadwal.selesai();
    expect(tampak()).toBe(false);
    jadwal.mulai();
    jadwal.setTenang(true);
    vi.advanceTimersByTime(JEDA_KARTU_MS * 2);
    expect(tampak()).toBe(false);
  });

  it('kembali ke layar judul menghentikan hitungan; permainan berikutnya menghitung dari awal', () => {
    const { jadwal, tampak } = kartu();
    jadwal.mulai();
    jadwal.setTenang(true);
    vi.advanceTimersByTime(JEDA_KARTU_MS - 1000);
    jadwal.berhenti();
    vi.advanceTimersByTime(JEDA_KARTU_MS);
    expect(tampak()).toBe(false);
    jadwal.mulai();
    jadwal.setTenang(true);
    vi.advanceTimersByTime(JEDA_KARTU_MS - 1);
    expect(tampak()).toBe(false);
    vi.advanceTimersByTime(1);
    expect(tampak()).toBe(true);
  });

  it('tidak pernah tampil bila tidak boleh bertanya (sudah dijawab, itch.io, tanpa geolokasi)', () => {
    const { jadwal, tampil } = kartu(false);
    jadwal.mulai();
    jadwal.setTenang(true);
    vi.advanceTimersByTime(JEDA_KARTU_MS * 2);
    expect(tampil).not.toHaveBeenCalled();
  });
});
