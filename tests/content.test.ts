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

describe('isi Bab 1 yang lengkap', () => {
  const chapter1 = RAW_CONTENT.evidence.filter((e) => e.chapter === 1);

  it('lima ruangan: teras, ruang tamu, kaki tangga, lorong, dapur', () => {
    expect(RAW_CONTENT.rooms.map((r) => r.id)).toEqual(['teras', 'ruang_tamu', 'tangga', 'lorong', 'dapur']);
  });

  it('setiap pintu punya jalan pulang: jaringan ruangan terhubung dua arah', () => {
    const edges = new Map<string, Set<string>>();
    for (const room of RAW_CONTENT.rooms) {
      const out = new Set<string>();
      const dialogueRoom = (id: string | undefined): string[] => {
        const d = RAW_CONTENT.dialogues.find((x) => x.id === id);
        if (!d) return [];
        const effects = [...(d.onEnd ?? []), ...d.lines.flatMap((l) => l.effects ?? [])];
        return effects.flatMap((e) => (e.type === 'room' ? [e.id] : []));
      };
      for (const h of room.hotspots) {
        for (const it of h.interactions) {
          for (const e of it.effects ?? []) if (e.type === 'room') out.add(e.id);
          for (const target of dialogueRoom(it.dialogue)) out.add(target);
        }
      }
      edges.set(room.id, out);
    }
    for (const [from, targets] of edges) {
      for (const to of targets) expect(edges.get(to)?.has(from), `${to} tidak punya jalan kembali ke ${from}`).toBe(true);
    }
  });

  it('bukti Bab 1 mencakup foto, catatan, bekas darah, dan ingatan, semuanya menambah kebenaran', () => {
    const kinds = new Set(chapter1.map((e) => e.kind));
    for (const kind of ['foto', 'catatan', 'bekas_darah', 'ingatan', 'surat']) expect(kinds.has(kind as never), kind).toBe(true);
    expect(chapter1).toHaveLength(8);
    for (const e of chapter1) expect(e.truth ?? 0, e.id).toBeGreaterThan(0);
  });

  it('ada bukti yang tampak menunjuk Raka dan ada yang menunjuk Bima, supaya salah tuduh masuk akal', () => {
    expect(chapter1.some((e) => (e.leads?.raka ?? 0) > 0)).toBe(true);
    expect(chapter1.some((e) => (e.leads?.bima ?? 0) > 0)).toBe(true);
  });

  it('pemicu akhir Bab 1 menunggu semua bukti Bab 1 dan membawa ke Bab 2', () => {
    const trigger = RAW_CONTENT.triggers.find((t) => t.id === 'bab1_0313');
    expect(trigger).toBeTruthy();
    expect([...(trigger?.when.evidence ?? [])].sort()).toEqual(chapter1.map((e) => e.id).sort());
    const finale = RAW_CONTENT.dialogues.find((d) => d.id === 'bab1_0313');
    expect(finale?.onEnd).toContainEqual({ type: 'chapter', chapter: 2 });
  });

  it('jam tambahan dari efek time di seluruh Bab 1 tidak melewati 03.11, sebelum jam diatur ke 03.12', () => {
    let total = 0;
    for (const d of RAW_CONTENT.dialogues) {
      const effects = [...(d.onEnd ?? []), ...d.lines.flatMap((l) => l.effects ?? [])];
      for (const e of effects) if (e.type === 'time') total += e.add;
    }
    for (const t of RAW_CONTENT.triggers) for (const e of t.effects) if (e.type === 'time') total += e.add;
    // 02.41 + total harus tetap di bawah 03.12.
    expect(161 + total).toBeLessThan(3 * 60 + 12);
    expect(total).toBeGreaterThan(20);
  });

  it('kalimat penutup "Kamu sudah dengar?" tidak diucapkan utuh di Bab 1', () => {
    for (const d of RAW_CONTENT.dialogues) {
      for (const line of d.lines) expect(line.text.toLowerCase(), d.id).not.toContain('kamu sudah dengar');
    }
    for (const e of chapter1) expect(`${e.summary} ${e.text}`.toLowerCase()).not.toContain('kamu sudah dengar');
  });

  it('peristiwa 03.13 dipecah per baris dialog: keheningan, dering, gagang, suara anak, kalimat terputus', () => {
    const dialog = RAW_CONTENT.dialogues.find((d) => d.id === 'bab1_0313');
    expect(dialog).toBeDefined();
    const lines = dialog?.lines ?? [];
    const lineOf = (id: string): number =>
      lines.findIndex((l) => (l.effects ?? []).some((e) => e.type === 'event' && e.id === id));
    const order = [
      'story:telepon_0313',
      'story:telepon_berdering',
      'story:telepon_diangkat',
      'story:suara_telepon',
      'story:suara_telepon_akhir',
      'story:jawaban_dari_bawah',
    ];
    const at = order.map(lineOf);
    for (const [i, id] of order.entries()) expect(at[i], id).toBeGreaterThan(-1);
    for (let i = 1; i < at.length; i++) expect(at[i], order[i]).toBeGreaterThan(at[i - 1]);

    const stepsOf = (id: string) => AUDIO_MAP.events[id].steps;
    const playsOf = (id: string) => stepsOf(id).flatMap((s) => (s.type === 'play' ? [s] : []));

    // Keheningan total dulu, tanpa suara lain di peristiwa itu.
    expect(stepsOf('story:telepon_0313').map((s) => s.type)).toEqual(['silence']);
    // Setiap suara menyusul barisnya sendiri, bukan jam tetap: sinkron dengan kecepatan baca pemain.
    expect(playsOf('story:telepon_berdering').map((p) => p.sound)).toEqual(['nada_telepon', 'nada_telepon']);
    expect(playsOf('story:telepon_diangkat').map((p) => p.sound)).toEqual(['nada_telepon', 'telepon_diangkat']);
    expect(playsOf('story:telepon_diangkat')[0].truncate ?? 1).toBeLessThan(1);
    expect(playsOf('story:suara_telepon').map((p) => p.sound)).toEqual(['suara_telepon_anak']);
    expect(playsOf('story:suara_telepon_akhir').map((p) => p.sound)).toEqual(['suara_telepon_putus']);
    // Kedua suara anak berakhir menggantung: terpotong, tidak diputar sampai habis.
    for (const id of ['story:suara_telepon', 'story:suara_telepon_akhir']) {
      expect(playsOf(id)[0].truncate ?? 1, id).toBeLessThan(1);
      expect(playsOf(id)[0].direction, id).toBe('atas');
    }
    // Teks dan suara cocok: suara anak diucapkan oleh "suara" dan kalimat kedua berhenti di tengah kata.
    expect(lines[lineOf('story:telepon_berdering')].text).toContain('berdering');
    expect(lines[lineOf('story:suara_telepon')]).toMatchObject({ speaker: 'suara' });
    expect(lines[lineOf('story:suara_telepon')].text).toMatch(/^Halo/);
    expect(lines[lineOf('story:suara_telepon_akhir')]).toMatchObject({ speaker: 'suara', text: 'Kamu su...' });
  });

  it('ruangan dalam rumah punya variasi suara "padam" setelah lampu mati', () => {
    for (const id of ['ruang_tamu', 'tangga', 'lorong', 'dapur']) {
      const room = RAW_CONTENT.rooms.find((r) => r.id === id);
      expect(room?.audioVariants?.[0], id).toEqual({ when: { flags: ['lampu_mati'] }, profile: 'padam' });
    }
  });
});
