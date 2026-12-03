import { describe, expect, it } from 'vitest';
import { AUDIO_MAP, AUDIO_PROFILES } from '../src/audio/data';
import { validateAudio, type StoryIds } from '../src/audio/validate';
import { CONTENT, RAW_CONTENT, buildContent, firstPlayableChapter, type RawContent } from '../src/core/content';
import { validateContent } from '../src/core/validate';
import { ENDING_IDS, EVIDENCE_KINDS, STAGE_HEIGHT, STAGE_WIDTH } from '../src/core/types';
import { ROOM_ART, ROOM_ART_IDS } from '../src/game/roomArt';

const options = { artIds: ROOM_ART_IDS, audioProfileIds: Object.keys(AUDIO_PROFILES.profiles) };

function clone(): RawContent {
  return JSON.parse(JSON.stringify(RAW_CONTENT)) as RawContent;
}

describe('validasi data cerita (isi game yang sebenarnya)', () => {
  it('tidak punya masalah: id unik dan semua rujukan valid', () => {
    expect(validateContent(RAW_CONTENT, options)).toEqual([]);
  });

  it('data audio game valid terhadap isi cerita', () => {
    const ids: StoryIds = {
      chapters: RAW_CONTENT.chapters.map((c) => c.id),
      rooms: RAW_CONTENT.rooms.map((r) => r.id),
      hotspots: RAW_CONTENT.rooms.flatMap((r) => r.hotspots.map((h) => h.id)),
      evidence: RAW_CONTENT.evidence.map((e) => e.id),
      dialogues: RAW_CONTENT.dialogues.map((d) => d.id),
    };
    expect(validateAudio(AUDIO_MAP, AUDIO_PROFILES, ids)).toEqual([]);
  });

  it('membangun katalog tanpa galat', () => {
    expect(Object.keys(CONTENT.rooms).length).toBeGreaterThanOrEqual(2);
    expect(Object.keys(CONTENT.evidence).length).toBeGreaterThanOrEqual(1);
    expect(firstPlayableChapter(CONTENT).id).toBe(1);
  });

  it('keenam bab ada berurutan dan hanya Bab 1 yang tersedia untuk saat ini', () => {
    expect(CONTENT.chapters.map((c) => c.id)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(CONTENT.chapters.filter((c) => c.status === 'tersedia').map((c) => c.id)).toEqual([1]);
    expect(CONTENT.chapters[0].title).toBe('Panggilan Terakhir');
  });

  it('keempat ending ada dan punya kalimat bisikan terakhir', () => {
    for (const id of ENDING_IDS) {
      expect(CONTENT.endings[id]).toBeTruthy();
      expect(CONTENT.endings[id].finalWhisper).toBe('Kamu sudah dengar?');
    }
  });

  it('ketujuh karakter utama dan suara tanpa sumber ada', () => {
    for (const id of ['arka', 'raka', 'pak_santosa', 'bu_santosa', 'nadia', 'bima', 'pak_hadi', 'suara', 'narator']) {
      expect(CONTENT.characters[id], id).toBeTruthy();
    }
  });

  it('tiap ruangan punya pelukis latar dan semua hotspot ada di dalam panggung', () => {
    for (const room of RAW_CONTENT.rooms) {
      expect(ROOM_ART[room.art], room.id).toBeTypeOf('function');
      for (const h of room.hotspots) {
        expect(h.x + h.w).toBeLessThanOrEqual(STAGE_WIDTH);
        expect(h.y + h.h).toBeLessThanOrEqual(STAGE_HEIGHT);
      }
    }
  });

  it('irisan Bab 1 memuat bukti dari beberapa jenis berbeda', () => {
    const kinds = new Set(RAW_CONTENT.evidence.map((e) => e.kind));
    expect(kinds.size).toBeGreaterThanOrEqual(3);
    for (const k of kinds) expect(EVIDENCE_KINDS).toContain(k);
  });
});

describe('validasi mendeteksi data yang salah', () => {
  it('id ganda: buildContent melempar galat dan validateContent melapor', () => {
    const raw = clone();
    raw.evidence.push({ ...raw.evidence[0] });
    expect(() => buildContent(raw)).toThrow(/ganda/);
    expect(validateContent(raw, options).join('\n')).toContain('Id ganda di bukti');
  });

  it('id hotspot ganda lintas ruangan', () => {
    const raw = clone();
    raw.rooms[1].hotspots.push({ ...raw.rooms[0].hotspots[0] });
    expect(validateContent(raw, options).join('\n')).toContain('hotspot');
  });

  it('rujukan bukti, dialog, ruangan, dan pembicara yang hilang', () => {
    const raw = clone();
    raw.rooms[0].hotspots[0].interactions[0].dialogue = 'dialog_hantu';
    raw.dialogues[0].lines[0].speaker = 'orang_asing';
    raw.dialogues[0].lines[1].effects = [{ type: 'evidence', id: 'bukti_hantu' }, { type: 'room', id: 'kamar_hantu' }];
    const text = validateContent(raw, options).join('\n');
    expect(text).toContain('dialog_hantu');
    expect(text).toContain('orang_asing');
    expect(text).toContain('bukti_hantu');
    expect(text).toContain('kamar_hantu');
  });

  it('syarat yang merujuk bukti tidak ada', () => {
    const raw = clone();
    raw.rooms[0].hotspots[0].when = { evidence: ['tidak_ada'] };
    expect(validateContent(raw, options).join('\n')).toContain('tidak_ada');
  });

  it('hotspot di luar panggung, ukuran nol, atau tanpa interaksi', () => {
    const raw = clone();
    raw.rooms[0].hotspots[0].x = STAGE_WIDTH;
    raw.rooms[0].hotspots[1].w = 0;
    raw.rooms[1].hotspots[0].interactions = [];
    const text = validateContent(raw, options).join('\n');
    expect(text).toContain('keluar dari panggung');
    expect(text).toContain('ukuran harus positif');
    expect(text).toContain('tidak punya interaksi');
  });

  it('pelukis latar atau profil audio yang tidak ada', () => {
    const raw = clone();
    raw.rooms[0].art = 'gudang';
    raw.rooms[1].audioProfile = 'gema';
    const text = validateContent(raw, options).join('\n');
    expect(text).toContain('gudang');
    expect(text).toContain('gema');
  });

  it('ruangan yang tidak bisa dicapai dari awal', () => {
    const raw = clone();
    raw.rooms.push({ id: 'gudang', name: 'Gudang', art: 'teras', audioProfile: 'dalam', hotspots: [] });
    expect(validateContent(raw, options).join('\n')).toContain('tidak bisa dicapai');
  });

  it('bab tersedia tanpa ruangan awal, dan ending yang hilang', () => {
    const raw = clone();
    raw.chapters[0].startRoom = 'hilang';
    raw.endings = raw.endings.filter((e) => e.id !== 'rahasia');
    const text = validateContent(raw, options).join('\n');
    expect(text).toContain('ruangan awal tidak ada');
    expect(text).toContain('Ending belum ada: rahasia');
  });

  it('format id peristiwa yang salah', () => {
    const raw = clone();
    raw.dialogues[0].onEnd = [{ type: 'event', id: 'Salah Format' }];
    expect(validateContent(raw, options).join('\n')).toContain('format id peristiwa');
  });
});
