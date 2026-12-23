import { describe, expect, it } from 'vitest';
import { RAW_CONTENT, buildContent } from '../src/core/content';
import { loadGame, saveGame } from '../src/core/save';
import { GameSession } from '../src/core/session';
import {
  ALAMAT_NAMA,
  KUNCI_NAMA,
  ULANG_MAKS,
  ULANG_MS,
  bacaNama,
  buatSinkronNama,
  hasilNamaDariStatus,
  isiNama,
  kirimNama,
  namaSah,
  rapikanNamaPanggilan,
  simpanNama,
  tandaiTerkirim,
} from '../src/nama';
import { KUNCI_PERANGKAT } from '../src/review';

/** Id perangkat uji: data uji hanya memakai zztest. */
const UJI = 'zztest';

function memory(): Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return { data, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v), removeItem: (k) => void data.delete(k) };
}

describe('nama panggilan', () => {
  it('dirapikan seperti laporan: spasi, karakter kendali, dan paling banyak 20 karakter', () => {
    expect(rapikanNamaPanggilan('  Ra\t\nka   Putra ')).toBe('Ra ka Putra');
    expect(rapikanNamaPanggilan('a'.repeat(30))).toBe('a'.repeat(20));
    expect([...rapikanNamaPanggilan('😀'.repeat(25))].length).toBe(20);
  });

  it('sah mulai 2 sampai 20 karakter, emoji dihitung satu', () => {
    expect(namaSah('A')).toBe(false);
    expect(namaSah('Al')).toBe(true);
    expect(namaSah('😀😀')).toBe(true);
    expect(namaSah('a'.repeat(21))).toBe(false);
    expect(namaSah(' Al')).toBe(false);
    expect(namaSah('')).toBe(false);
  });

  it('isi kiriman memakai id game dan id perangkat yang sama dengan review', () => {
    expect(isiNama(UJI, 'Uji Coba')).toEqual({ game: 'rumah-terakhir', device: UJI, name: 'Uji Coba' });
    expect(KUNCI_PERANGKAT).toBe('rt:perangkat');
    expect(KUNCI_NAMA).toBe('rt:nama');
  });

  it('disimpan di kuncinya sendiri, nama sama tidak dikirim ulang, nama baru dikirim lagi', () => {
    const store = memory();
    expect(bacaNama(store)).toBeNull();
    expect(simpanNama('A', store)).toBe(false);
    expect(simpanNama('Uji Coba', store)).toBe(true);
    expect(bacaNama(store)).toEqual({ name: 'Uji Coba', sent: false });
    expect(tandaiTerkirim('Uji Coba', store)).toBe(true);
    simpanNama('Uji Coba', store);
    expect(bacaNama(store)?.sent).toBe(true);
    simpanNama('Uji Dua', store);
    expect(bacaNama(store)).toEqual({ name: 'Uji Dua', sent: false });
    // Nama sudah diganti selagi dikirim: yang lama tidak boleh menandai yang baru.
    expect(tandaiTerkirim('Uji Coba', store)).toBe(false);
    expect([...store.data.keys()]).toEqual([KUNCI_NAMA]);
  });

  it('isi rusak atau versi lain dibaca sebagai belum ada nama', () => {
    const store = memory();
    store.setItem(KUNCI_NAMA, '{rusak');
    expect(bacaNama(store)).toBeNull();
    store.setItem(KUNCI_NAMA, JSON.stringify({ v: 2, name: 'Uji Coba', sent: true }));
    expect(bacaNama(store)).toBeNull();
    store.setItem(KUNCI_NAMA, JSON.stringify({ v: 1, name: 'x', sent: true }));
    expect(bacaNama(store)).toBeNull();
    expect(bacaNama(null)).toBeNull();
  });

  it('simpanan permainan dan GameState tidak disentuh nama', () => {
    const content = buildContent(RAW_CONTENT);
    const store = memory();
    const session = new GameSession(content);
    session.begin();
    saveGame(store, session.state);
    const before = store.data.get('rt:save');
    expect(before).toBeTruthy();
    simpanNama('Uji Coba', store);
    expect(store.data.get('rt:save')).toBe(before);
    const loaded = loadGame(store, content);
    expect(loaded?.ok).toBe(true);
    expect(JSON.stringify(loaded && loaded.ok ? loaded.state : null)).not.toContain('Uji Coba');
  });
});

describe('kiriman nama', () => {
  it('kode jawaban server', () => {
    expect(hasilNamaDariStatus(204)).toBe('ok');
    expect(hasilNamaDariStatus(429)).toBe('sibuk');
    expect(hasilNamaDariStatus(400)).toBe('gagal');
    expect(hasilNamaDariStatus(500)).toBe('gagal');
  });

  it('teks JSON tanpa preflight ke /api/nama, offline tidak dikirim', async () => {
    const calls: { url: string; init: RequestInit }[] = [];
    const ok = await kirimNama(isiNama(UJI, 'Uji Coba'), true, async (url, init) => {
      calls.push({ url, init });
      return { status: 204 };
    });
    expect(ok).toBe('ok');
    expect(calls[0]?.url).toBe(ALAMAT_NAMA);
    expect(ALAMAT_NAMA).toBe('https://laporan-game.pages.dev/api/nama');
    expect(calls[0]?.init.headers).toEqual({ 'Content-Type': 'text/plain' });
    expect(JSON.parse(String(calls[0]?.init.body))).toEqual({ game: 'rumah-terakhir', device: UJI, name: 'Uji Coba' });
    expect(await kirimNama(isiNama(UJI, 'Uji Coba'), false, async () => ({ status: 204 }))).toBe('offline');
    expect(await kirimNama(isiNama(UJI, 'Uji Coba'), true, async () => Promise.reject(new Error('jaringan')))).toBe('gagal');
  });

  it('hanya mengirim bila boleh, menandai terkirim, dan tidak mengirim ulang', async () => {
    const store = memory();
    let boleh = false;
    let kirim = 0;
    const sinkron = buatSinkronNama({ store, boleh: () => boleh, perangkat: () => UJI, ambil: async () => (kirim++, { status: 204 }), tunda: () => {} });
    await sinkron();
    expect(kirim).toBe(0);
    simpanNama('Uji Coba', store);
    await sinkron();
    expect(kirim).toBe(0);
    boleh = true;
    await sinkron();
    expect(kirim).toBe(1);
    expect(bacaNama(store)?.sent).toBe(true);
    await sinkron();
    expect(kirim).toBe(1);
  });

  it('gagal dicoba lagi setelah jeda, paling banyak beberapa kali per halaman', async () => {
    const store = memory();
    simpanNama('Uji Coba', store);
    const jadwal: { fn: () => void; ms: number }[] = [];
    let status = 500;
    let kirim = 0;
    const sinkron = buatSinkronNama({
      store,
      boleh: () => true,
      perangkat: () => UJI,
      ambil: async () => (kirim++, { status }),
      tunda: (fn, ms) => void jadwal.push({ fn, ms }),
    });
    await sinkron();
    expect(kirim).toBe(1);
    expect(jadwal).toHaveLength(1);
    expect(jadwal[0]?.ms).toBe(ULANG_MS);
    for (let i = 0; i < ULANG_MAKS + 2; i++) {
      const next = jadwal.shift();
      if (!next) break;
      next.fn();
      await sinkron();
    }
    expect(bacaNama(store)?.sent).toBe(false);
    expect(jadwal).toHaveLength(0);
    // Halaman berikutnya (atau kembali online) mencoba lagi dan berhasil.
    status = 204;
    await buatSinkronNama({ store, boleh: () => true, perangkat: () => UJI, ambil: async () => ({ status }), tunda: () => {} })();
    expect(bacaNama(store)?.sent).toBe(true);
  });
});
