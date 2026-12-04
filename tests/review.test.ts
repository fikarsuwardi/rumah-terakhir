import { describe, expect, it } from 'vitest';
import {
  ALAMAT_REVIEW,
  ID_GAME,
  KUNCI_PERANGKAT,
  bacaReview,
  bolehReview,
  draftDari,
  hasilDariStatus,
  idPerangkat,
  isiReview,
  kirimReview,
  simpanReview,
} from '../src/review';

function memory(): Pick<Storage, 'getItem' | 'setItem'> & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return { data, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v) };
}

describe('review pemain', () => {
  it('skor wajib 1 sampai 10, nama kosong atau anonim dikirim sebagai anonim', () => {
    expect(isiReview({ score: null, text: '', name: '', anonymous: false }, 'abc', '')).toBeNull();
    expect(isiReview({ score: 11, text: '', name: '', anonymous: false }, 'abc', '')).toBeNull();
    const named = isiReview({ score: 8, text: '  bagus  ', name: '  Fikar  ', anonymous: false }, 'abc', '');
    expect(named).toMatchObject({ game: ID_GAME, device: 'abc', score: 8, text: 'bagus', name: 'Fikar', anonymous: false, lang: 'id' });
    expect(isiReview({ score: 5, text: '', name: 'Fikar', anonymous: true }, 'abc', '')).toMatchObject({ name: '', anonymous: true });
    expect(isiReview({ score: 5, text: '', name: '   ', anonymous: false }, 'abc', '')).toMatchObject({ name: '', anonymous: true });
  });

  it('kode jawaban server', () => {
    expect(hasilDariStatus(204)).toBe('ok');
    expect(hasilDariStatus(429)).toBe('sibuk');
    expect(hasilDariStatus(403)).toBe('gagal');
  });

  it('dikirim ke laporan pribadi pemilik sebagai teks JSON, offline tidak dikirim', async () => {
    const isi = isiReview({ score: 9, text: '', name: '', anonymous: true }, 'abc', '')!;
    const calls: { url: string; init: RequestInit }[] = [];
    const ok = await kirimReview(isi, true, async (url, init) => {
      calls.push({ url, init });
      return { status: 204 };
    });
    expect(ok).toBe('ok');
    expect(calls[0]?.url).toBe(ALAMAT_REVIEW);
    expect(calls[0]?.init.headers).toEqual({ 'Content-Type': 'text/plain' });
    expect(JSON.parse(String(calls[0]?.init.body)).game).toBe('rumah-terakhir');
    expect(await kirimReview(isi, false, async () => ({ status: 204 }))).toBe('offline');
    expect(await kirimReview(isi, true, async () => Promise.reject(new Error('jaringan')))).toBe('gagal');
  });

  it('bagian Review hanya muncul setelah pernah bermain', () => {
    const none = { adaSave: false, adaEnding: false, adaReview: false, diGame: false };
    expect(bolehReview(none)).toBe(false);
    expect(bolehReview({ ...none, adaSave: true })).toBe(true);
    expect(bolehReview({ ...none, adaEnding: true })).toBe(true);
    expect(bolehReview({ ...none, diGame: true })).toBe(true);
  });

  it('id perangkat dibuat sekali dan dipakai ulang', () => {
    const store = memory();
    const id = idPerangkat(store);
    expect(id).toMatch(/^[a-z0-9]{20}$/);
    expect(store.data.get(KUNCI_PERANGKAT)).toBe(id);
    expect(idPerangkat(store)).toBe(id);
  });

  it('review terkirim disimpan untuk mengisi ulang formulir', () => {
    const store = memory();
    expect(draftDari(bacaReview(store))).toEqual({ score: null, text: '', name: '', anonymous: false });
    const isi = isiReview({ score: 7, text: 'seram', name: 'A', anonymous: false }, 'abc', '')!;
    simpanReview(isi, '2026-12-04T00:00:00.000Z', store);
    expect(draftDari(bacaReview(store))).toEqual({ score: 7, text: 'seram', name: 'A', anonymous: false });
    store.setItem('rt:review', '{rusak');
    expect(bacaReview(store)).toBeNull();
  });
});
