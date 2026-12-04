import { describe, expect, it } from 'vitest';
import pkg from '../package.json';
import { ALAMAT_PEMAIN, KUNCI_PEMAIN, MULAI, bacaTonggak, teksPemain } from '../src/jumlahPemain';
import { ALAMAT_KUNJUNGAN, HOST_ITCH, HOST_LIVE, bolehKirim, isiKunjungan, type Lingkungan } from '../src/kunjungan';

const env: Lingkungan = {
  navigator: { userAgent: 'UA', platform: 'MacIntel', language: 'id-ID', hardwareConcurrency: 8, deviceMemory: 8, maxTouchPoints: 0 },
  screen: { width: 1440, height: 900 },
  window: { innerWidth: 1280, innerHeight: 720 },
  timeZone: 'Asia/Jakarta',
};

describe('catatan kunjungan', () => {
  it('isi sesuai bentuk POST /api/visit laporan-game', () => {
    expect(ALAMAT_KUNJUNGAN).toBe('https://laporan-game.pages.dev/api/visit');
    const isi = isiKunjungan(env, 'abc', { model: 'Pixel 8', platformVersion: '14.0.0' });
    expect(isi).toEqual({
      game: 'rumah-terakhir',
      device: 'abc',
      version: pkg.version,
      ua: 'UA',
      model: 'Pixel 8',
      osVersion: '14.0.0',
      platform: 'MacIntel',
      lang: 'id-ID',
      tz: 'Asia/Jakarta',
      screenW: 1440,
      screenH: 900,
      windowW: 1280,
      windowH: 720,
      touch: 0,
      cores: 8,
      memoryGb: 8,
    });
  });

  it('data yang tidak ada dikirim sebagai null, tanpa alamat IP atau lokasi', () => {
    const isi = isiKunjungan({ navigator: {}, screen: {}, window: {} }, 'abc', null);
    expect(isi).toMatchObject({ ua: null, model: null, osVersion: null, tz: null, screenW: null, memoryGb: null });
    for (const k of ['ip', 'latitude', 'longitude', 'city', 'country']) expect(isi).not.toHaveProperty(k);
  });

  it('hanya situs live yang mengirim, tidak dari pratinjau, debug, pengembangan, atau offline', () => {
    expect(bolehKirim(HOST_LIVE, true, false, false)).toBe(true);
    expect(bolehKirim('localhost', true, false, false)).toBe(false);
    expect(bolehKirim('abc123.rumah-terakhir-47r.pages.dev', true, false, false)).toBe(false);
    expect(bolehKirim('rumah-terakhir.pages.dev', true, false, false)).toBe(false);
    expect(bolehKirim(HOST_LIVE, false, false, false)).toBe(false);
    expect(bolehKirim(HOST_LIVE, true, true, false)).toBe(false);
    expect(bolehKirim(HOST_LIVE, true, false, true)).toBe(false);
  });

  it('juga mengirim dari salinan itch.io, tidak dari host itch lain', () => {
    expect(HOST_ITCH).toBe('html-classic.itch.zone');
    expect(bolehKirim(HOST_ITCH, true, false, false)).toBe(true);
    expect(bolehKirim(HOST_ITCH, true, true, false)).toBe(false);
    expect(bolehKirim('img.itch.zone', true, false, false)).toBe(false);
  });
});

describe('jumlah pemain di layar judul', () => {
  it('dibaca dari laporan-game untuk game ini', () => {
    expect(ALAMAT_PEMAIN).toBe('https://laporan-game.pages.dev/api/pemain?game=rumah-terakhir');
    expect(KUNCI_PEMAIN).toBe('rt:pemain');
  });

  it('hanya angka bulat mulai 100 yang sah', () => {
    expect(bacaTonggak(400)).toBe(400);
    expect(bacaTonggak('1000')).toBe(1000);
    expect(bacaTonggak(MULAI - 1)).toBe(0);
    expect(bacaTonggak(0)).toBe(0);
    expect(bacaTonggak('')).toBe(0);
    expect(bacaTonggak('abc')).toBe(0);
    expect(bacaTonggak(150.5)).toBe(0);
    expect(bacaTonggak(null)).toBe(0);
  });

  it('kalimatnya kosong di bawah 100 dan memakai pemisah ribuan', () => {
    expect(teksPemain(0)).toBe('');
    expect(teksPemain(400)).toBe('Sudah dimainkan 400+ orang');
    expect(teksPemain(2000)).toBe('Sudah dimainkan 2.000+ orang');
  });
});
