/**
 * Catatan kunjungan (permintaan pemilik 4 Des 2026, pola sama dengan TANAH SUNYI). Sekali setiap
 * halaman dibuka, game di situs live mengirim satu catatan kecil ke laporan pribadi pemilik
 * (https://laporan-game.pages.dev, proyek `../laporan-game`): id acak perangkat ini (sama dengan
 * review, `rt:perangkat`), versi game, browser, layar, dan bahasa. Laporan menambahkan perkiraan
 * kota dan negara dari Cloudflare; alamat IP tidak pernah disimpan.
 *
 * Kirim lalu lupakan: game tidak pernah menunggunya dan kegagalan diabaikan. Tidak dikirim dari
 * server pengembangan, pratinjau lokal, alamat pratinjau Pages, dengan `?debug`, atau saat offline.
 */
import pkg from '../package.json';
import { ID_GAME, idPerangkat } from './review';

export const ALAMAT_KUNJUNGAN = 'https://laporan-game.pages.dev/api/visit';
export const HOST_LIVE = 'rumah-terakhir-47r.pages.dev';
/**
 * itch.io (permintaan pemilik 4 Des 2026): build yang sama juga jalan di
 * https://fikarsuwardi.itch.io/rumah-terakhir, di dalam iframe host ini. Laporan menerimanya dan
 * menandai kunjungannya " itch".
 */
export const HOST_ITCH = 'html-classic.itch.zone';

/** Client Hints berentropi tinggi (hanya browser Chromium). */
export interface Petunjuk {
  model?: string;
  platformVersion?: string;
}

/** Bagian browser yang dibaca (objek biasa, supaya tes bisa memberi isinya sendiri). */
export interface Lingkungan {
  navigator: {
    userAgent?: string;
    platform?: string;
    language?: string;
    hardwareConcurrency?: number;
    deviceMemory?: number;
    maxTouchPoints?: number;
  };
  screen: { width?: number; height?: number };
  window: { innerWidth?: number; innerHeight?: number };
  timeZone?: string;
}

/** Isi yang dikirim, sesuai bentuk yang diterima `POST /api/visit` laporan-game. */
export function isiKunjungan(env: Lingkungan, perangkat: string, petunjuk: Petunjuk | null): Record<string, unknown> {
  const nav = env.navigator;
  return {
    game: ID_GAME,
    device: perangkat,
    version: pkg.version,
    ua: nav.userAgent || null,
    model: petunjuk?.model || null,
    osVersion: petunjuk?.platformVersion || null,
    platform: nav.platform || null,
    lang: nav.language || null,
    tz: env.timeZone || null,
    screenW: env.screen.width ?? null,
    screenH: env.screen.height ?? null,
    windowW: env.window.innerWidth ?? null,
    windowH: env.window.innerHeight ?? null,
    touch: nav.maxTouchPoints ?? null,
    cores: nav.hardwareConcurrency ?? null,
    memoryGb: nav.deviceMemory ?? null,
  };
}

/** Hanya situs live yang mengirim, dan hanya bila bisa. */
export function bolehKirim(host: string, online: boolean, debug: boolean, dev: boolean): boolean {
  return (host === HOST_LIVE || host === HOST_ITCH) && online && !debug && !dev;
}

function penyimpanan(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

async function ambilPetunjuk(): Promise<Petunjuk | null> {
  const data = (navigator as Navigator & { userAgentData?: { getHighEntropyValues(h: string[]): Promise<Petunjuk> } }).userAgentData;
  if (!data?.getHighEntropyValues) return null;
  try {
    return await Promise.race([
      data.getHighEntropyValues(['model', 'platformVersion']),
      new Promise<null>((resolve) => window.setTimeout(() => resolve(null), 1000)),
    ]);
  } catch {
    return null;
  }
}

let terkirim = false;

/** Mencatat pembukaan game ini, sekali per halaman. Tidak pernah melempar galat. */
export function catatKunjungan(): void {
  if (terkirim) return;
  terkirim = true;
  try {
    const debug = new URLSearchParams(location.search).has('debug');
    if (!bolehKirim(location.hostname, navigator.onLine !== false, debug, import.meta.env.DEV)) return;
  } catch {
    return;
  }
  void (async () => {
    try {
      const petunjuk = await ambilPetunjuk();
      const env = { navigator, screen, window, timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone };
      const isi = JSON.stringify(isiKunjungan(env as Lingkungan, idPerangkat(penyimpanan()), petunjuk));
      // text/plain menjaganya sebagai permintaan sederhana: tanpa preflight, tanpa menunggu.
      const blob = new Blob([isi], { type: 'text/plain' });
      if (!navigator.sendBeacon?.(ALAMAT_KUNJUNGAN, blob)) {
        await fetch(ALAMAT_KUNJUNGAN, { method: 'POST', body: blob, mode: 'no-cors', keepalive: true });
      }
    } catch {
      // Catatan ini opsional.
    }
  })();
}
