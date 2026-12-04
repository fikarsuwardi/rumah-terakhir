import { describe, expect, it } from 'vitest';
import { AUDIO_PROFILES } from '../src/audio/data';
import { RAW_CONTENT, SOURCE_FILES, buildContent, translatedRaw, type ContentPath } from '../src/core/content';
import { validateContent } from '../src/core/validate';
import { ROOM_ART_IDS } from '../src/game/roomArt';
import { EN_FILES } from '../src/i18n/en';
import { L, detectLang, lang } from '../src/i18n/lang';
import { applyText, extraText, extractText, missingText, type Json } from '../src/i18n/overlay';

/**
 * Dua bahasa (permintaan pemilik 4 Des 2026): Bahasa Indonesia sumber, Inggris lapisan terjemahan
 * di story/en dan data/en. Tes ini menjaga terjemahan tetap lengkap, sebentuk dengan sumbernya,
 * tidak tertinggal berbahasa Indonesia, dan tidak melanggar aturan cerita.
 */
const options = { artIds: ROOM_ART_IDS, audioProfileIds: Object.keys(AUDIO_PROFILES.profiles) };
const PATHS = (Object.keys(SOURCE_FILES) as ContentPath[]).filter((p) => extractText(SOURCE_FILES[p] as Json) !== undefined);
const EN = buildContent(translatedRaw(EN_FILES));

/** Semua string di sebuah nilai, dengan jalurnya. */
function strings(v: unknown, path = ''): [string, string][] {
  if (typeof v === 'string') return [[path, v]];
  if (Array.isArray(v)) return v.flatMap((x, i) => strings(x, `${path}[${i}]`));
  if (v && typeof v === 'object') return Object.entries(v).flatMap(([k, x]) => strings(x, path ? `${path}.${k}` : k));
  return [];
}

describe('lapisan terjemahan', () => {
  it('applyText hanya mengganti teks, bukan id, syarat, atau angka', () => {
    const src = { rooms: [{ id: 'a', name: 'Ruang', x: 3, when: { flags: ['f'] }, hotspots: [{ id: 'h', label: 'Pintu' }] }] };
    const tr = { rooms: { a: { name: 'Room', hotspots: { h: { label: 'Door' } } } } };
    expect(applyText(src, tr)).toEqual({ rooms: [{ id: 'a', name: 'Room', x: 3, when: { flags: ['f'] }, hotspots: [{ id: 'h', label: 'Door' }] }] });
    expect(applyText(src, undefined)).toBe(src);
  });

  it('kerangka melewati teks kosong dan kunci yang bukan teks', () => {
    expect(extractText({ characters: [{ id: 'narator', name: '', role: 'Narasi', color: '#fff' }] })).toEqual({ characters: { narator: { role: 'Narasi' } } });
  });
});

describe('terjemahan Inggris', () => {
  it('ada untuk setiap berkas sumber yang punya teks', () => {
    expect(PATHS.length).toBe(15);
    for (const path of PATHS) expect(EN_FILES[path], path).toBeDefined();
  });

  it('lengkap dan sebentuk dengan sumbernya (tidak ada teks hilang atau kunci berlebih)', () => {
    for (const path of PATHS) {
      const skeleton = extractText(SOURCE_FILES[path] as Json);
      expect(missingText(skeleton, EN_FILES[path]), `${path}: belum diterjemahkan`).toEqual([]);
      expect(extraText(skeleton, EN_FILES[path]), `${path}: kunci berlebih`).toEqual([]);
    }
  });

  it('tidak ada teks yang tertinggal berbahasa Indonesia', () => {
    const words = /\b(yang|tidak|dengan|untuk|sudah|belum|kamu|aku|saya|itu|ini|ada|dari|dan|tapi|juga|lagi|karena|sekarang|rumah)\b/i;
    const left: string[] = [];
    for (const path of PATHS) for (const [p, s] of strings(EN_FILES[path])) if (words.test(s)) left.push(`${path} ${p}: ${s.slice(0, 80)}`);
    expect(left).toEqual([]);
  });

  it('isi Inggris tetap valid: id, rujukan, dan bentuk sama dengan sumber', () => {
    const raw = translatedRaw(EN_FILES);
    expect(validateContent(raw, options)).toEqual([]);
    expect(raw.dialogues.map((d) => [d.id, d.lines.length])).toEqual(RAW_CONTENT.dialogues.map((d) => [d.id, d.lines.length]));
    expect(raw.rooms.flatMap((r) => r.hotspots.map((h) => h.id))).toEqual(RAW_CONTENT.rooms.flatMap((r) => r.hotspots.map((h) => h.id)));
    expect(JSON.stringify(raw.triggers)).toBe(JSON.stringify(RAW_CONTENT.triggers));
  });

  it('bisikan penutup ("Did you hear it?") hanya ada di finalWhisper', () => {
    for (const ending of Object.values(EN.endings)) expect(ending.finalWhisper).toBe('Did you hear it?');
    const outside: string[] = [];
    for (const path of PATHS) {
      for (const [p, s] of strings(EN_FILES[path])) {
        if (/did you hear it/i.test(s) && !(path === 'story/endings.json' && p.endsWith('finalWhisper'))) outside.push(`${path} ${p}`);
      }
    }
    expect(outside).toEqual([]);
  });

  it('"sixty" hanya di baris yang sumbernya memuat "enam puluh"', () => {
    const bad: string[] = [];
    for (const d of Object.values(EN.dialogues)) {
      d.lines.forEach((line, i) => {
        const source = RAW_CONTENT.dialogues.find((x) => x.id === d.id)?.lines[i]?.text ?? '';
        if (/\bsixty\b/i.test(line.text) && !/enam puluh/i.test(source)) bad.push(`${d.id}[${i}]`);
      });
    }
    expect(bad).toEqual([]);
  });
});

describe('bahasa', () => {
  it('di Node (tes) selalu Bahasa Indonesia', () => {
    expect(lang()).toBe('id');
    expect(L('Bukti', 'Evidence')).toBe('Bukti');
  });

  it('kunjungan pertama mengikuti bahasa browser', () => {
    expect(detectLang('id-ID')).toBe('id');
    expect(detectLang('in')).toBe('id');
    expect(detectLang('en-US')).toBe('en');
    expect(detectLang('ja')).toBe('en');
    expect(detectLang(undefined)).toBe('en');
  });
});
