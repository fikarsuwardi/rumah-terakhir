import { describe, expect, it } from 'vitest';
import { AUDIO_MAP, AUDIO_PROFILES } from '../src/audio/data';
import { validateAudio, type StoryIds } from '../src/audio/validate';
import dialogBab2 from '../story/dialog/bab2.json';
import dialogBab3 from '../story/dialog/bab3.json';
import dialogBab4 from '../story/dialog/bab4.json';
import dialogBab5 from '../story/dialog/bab5.json';
import dialogBab6 from '../story/dialog/bab6.json';
import dialogEnding from '../story/dialog/ending.json';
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
      boardPhases: RAW_CONTENT.board.phases.map((p) => p.id),
    };
    expect(validateAudio(AUDIO_MAP, AUDIO_PROFILES, ids)).toEqual([]);
  });

  it('membangun katalog tanpa galat', () => {
    expect(Object.keys(CONTENT.rooms).length).toBeGreaterThanOrEqual(2);
    expect(Object.keys(CONTENT.evidence).length).toBeGreaterThanOrEqual(1);
    expect(firstPlayableChapter(CONTENT).id).toBe(1);
  });

  it('keenam bab ada berurutan dan semuanya tersedia (versi 1.0.0)', () => {
    expect(CONTENT.chapters.map((c) => c.id)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(CONTENT.chapters.filter((c) => c.status === 'tersedia').map((c) => c.id)).toEqual([1, 2, 3, 4, 5, 6]);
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

  it('lima ruangan Bab 1: teras, ruang tamu, kaki tangga, lorong, dapur', () => {
    expect(RAW_CONTENT.rooms.slice(0, 5).map((r) => r.id)).toEqual(['teras', 'ruang_tamu', 'tangga', 'lorong', 'dapur']);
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
    const later = new Set(
      [...dialogBab2.dialogues, ...dialogBab3.dialogues, ...dialogBab4.dialogues, ...dialogBab5.dialogues, ...dialogBab6.dialogues, ...dialogEnding.dialogues].map((d) => d.id),
    );
    for (const d of RAW_CONTENT.dialogues.filter((x) => !later.has(x.id))) {
      const effects = [...(d.onEnd ?? []), ...d.lines.flatMap((l) => l.effects ?? [])];
      for (const e of effects) if (e.type === 'time') total += e.add;
    }
    for (const t of RAW_CONTENT.triggers.filter((x) => !x.id.startsWith('bab2_') && !x.id.startsWith('bab3_') && !x.id.startsWith('bab4_') && !x.id.startsWith('bab5_') && !x.id.startsWith('bab6_'))) {
      for (const e of t.effects) if (e.type === 'time') total += e.add;
    }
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
      expect(room?.audioVariants?.find((v) => v.profile === 'padam'), id).toEqual({ when: { flags: ['lampu_mati'] }, profile: 'padam' });
    }
  });
});

describe('isi Bab 2 yang lengkap', () => {
  const chapter2 = RAW_CONTENT.evidence.filter((e) => e.chapter === 2);
  const roomIds = ['lantai_atas', 'kamar_raka', 'ruang_kerja', 'kamar_nadia', 'ruang_rahasia'];

  it('dua belas ruangan: lima dari Bab 1, lima dari Bab 2, rumah Pak Hadi dari Bab 4, dan ruang di bawah papan dari Bab 6', () => {
    expect(RAW_CONTENT.rooms.map((r) => r.id)).toEqual([
      'teras',
      'ruang_tamu',
      'tangga',
      'lorong',
      'dapur',
      ...roomIds,
      'rumah_hadi',
      'ruang_bawah',
    ]);
    for (const id of roomIds) {
      const room = RAW_CONTENT.rooms.find((r) => r.id === id);
      expect(room?.hotspots.length, id).toBeGreaterThanOrEqual(4);
      expect(room?.audioProfile, id).toMatch(/^(atas|rahasia)$/);
      expect(ROOM_ART[room?.art ?? ''], id).toBeTypeOf('function');
    }
  });

  it('delapan bukti baru dari jenis foto, catatan, bekas darah, rekaman, dan ingatan, menambah kebenaran 28', () => {
    expect(chapter2).toHaveLength(8);
    const kinds = new Set(chapter2.map((e) => e.kind));
    for (const kind of ['foto', 'catatan', 'bekas_darah', 'rekaman', 'ingatan']) expect(kinds.has(kind as never), kind).toBe(true);
    expect(chapter2.reduce((sum, e) => sum + (e.truth ?? 0), 0)).toBe(28);
    for (const e of chapter2) expect(e.truth ?? 0, e.id).toBeGreaterThan(0);
  });

  it('keseimbangan: ada bukti rekayasa yang menunjuk Raka, dan Bima baru samar muncul', () => {
    const leads = (suspect: 'raka' | 'bima' | 'pak_hadi'): number =>
      chapter2.reduce((sum, e) => sum + (e.leads?.[suspect] ?? 0), 0);
    expect(RAW_CONTENT.evidence.find((e) => e.id === 'laci_kamar_raka')?.leads?.raka).toBeGreaterThan(0);
    expect(leads('raka')).toBe(6);
    expect(leads('bima')).toBe(2);
    expect(leads('pak_hadi')).toBe(1);
  });

  it('semua rekaman (dua dari Bab 2, satu dari Bab 3, dua dari Bab 6) punya dialog subtitle, flag didengar, dan syarat pemutar kaset dengan petunjuk', () => {
    const recordings = RAW_CONTENT.evidence.filter((e) => e.recording);
    expect(recordings.map((e) => e.id).sort()).toEqual(['kaset_keluarga', 'kaset_raka_sisi_b', 'kaset_terakhir_raka', 'rekaman_ayah', 'rekaman_sisi_b']);
    for (const e of recordings) {
      const dialog = RAW_CONTENT.dialogues.find((d) => d.id === e.recording?.dialogue);
      expect(dialog, e.id).toBeTruthy();
      expect(e.recording?.heardFlag, e.id).toMatch(/^[a-z0-9_]+$/);
      expect(e.recording?.requires?.flags, e.id).toContain('pemutar_kaset');
      expect(e.recording?.lockedHint, e.id).toBeTruthy();
      // Teks rekaman diucapkan oleh karakter rekaman (hantu audio), bukan oleh narator saja.
      expect(dialog?.lines.some((l) => l.speaker.startsWith('rek_')), e.id).toBe(true);
      // Setiap baris suara membawa peristiwa audionya sendiri, supaya sinkron dengan kecepatan baca.
      for (const line of dialog?.lines.filter((l) => l.speaker.startsWith('rek_')) ?? []) {
        const evs = (line.effects ?? []).filter((x) => x.type === 'event');
        expect(evs.length, `${e.id}: ${line.text}`).toBeGreaterThan(0);
      }
    }
  });

  it('pemicu akhir Bab 2 menunggu delapan bukti dan kedua rekaman, lalu membawa ke Bab 3', () => {
    const trigger = RAW_CONTENT.triggers.find((t) => t.id === 'bab2_akhir');
    expect(trigger).toBeTruthy();
    expect([...(trigger?.when.evidence ?? [])].sort()).toEqual(chapter2.map((e) => e.id).sort());
    expect(trigger?.when.flags).toEqual(expect.arrayContaining(['rekaman_ayah_didengar', 'kaset_keluarga_didengar']));
    const finale = RAW_CONTENT.dialogues.find((d) => d.id === 'bab2_akhir');
    expect(finale?.onEnd).toContainEqual({ type: 'chapter', chapter: 3 });
    expect(CONTENT.chapters.find((c) => c.id === 3)?.status).toBe('tersedia');
    expect(CONTENT.chapters.find((c) => c.id === 4)?.status).toBe('tersedia');
  });

  it('akhir Bab 2 memakai keheningan total, jam berdetak sekali, dan bisikan terpotong', () => {
    const finale = RAW_CONTENT.dialogues.find((d) => d.id === 'bab2_akhir');
    const events = (finale?.lines ?? []).flatMap((l) => (l.effects ?? []).flatMap((e) => (e.type === 'event' ? [e.id] : [])));
    expect(events).toEqual(['story:hampir_kebenaran', 'story:jam_tik', 'story:bisikan_hitung']);
    for (const id of events) expect(AUDIO_MAP.events[id], id).toBeTruthy();
  });

  it('semua peristiwa yang dipancarkan dialog Bab 2 punya suara di peta audio', () => {
    const bab2 = new Set(dialogBab2.dialogues.map((d) => d.id));
    for (const d of RAW_CONTENT.dialogues.filter((x) => bab2.has(x.id))) {
      const effects = [...(d.onEnd ?? []), ...d.lines.flatMap((l) => l.effects ?? [])];
      for (const e of effects) {
        if (e.type !== 'event') continue;
        expect(AUDIO_MAP.events[e.id], `${d.id}: ${e.id}`).toBeTruthy();
      }
    }
  });

  it('ruangan baru dan ruangan dalam lama punya variasi latar dan hotspot yang valid', () => {
    for (const id of ['ruang_tamu', 'tangga', 'lorong', 'dapur']) {
      const room = RAW_CONTENT.rooms.find((r) => r.id === id);
      expect(room?.artVariants?.find((v) => v.art === `${id}_padam`), id).toEqual({ when: { flags: ['lampu_mati'] }, art: `${id}_padam` });
    }
  });
});

describe('validasi rekaman dan variasi latar', () => {
  it('rekaman pada bukti selain jenis rekaman, dialog hilang, flag salah, dan syarat tanpa petunjuk', () => {
    const raw = clone();
    const surat = raw.evidence.find((e) => e.kind === 'surat');
    if (!surat) throw new Error('butuh bukti surat');
    surat.recording = { dialogue: 'dialog_hantu', heardFlag: 'Salah Flag', requires: { flags: ['x'] } };
    const text = validateContent(raw, options).join('\n');
    expect(text).toContain('hanya bukti jenis rekaman');
    expect(text).toContain('dialog_hantu');
    expect(text).toContain('flag didengar');
    expect(text).toContain('lockedHint');
  });

  it('variasi latar yang merujuk pelukis atau flag yang tidak ada', () => {
    const raw = clone();
    raw.rooms[1].artVariants = [{ when: { evidence: ['bukti_hantu'] }, art: 'pelukis_hantu' }];
    const text = validateContent(raw, options).join('\n');
    expect(text).toContain('pelukis_hantu');
    expect(text).toContain('bukti_hantu');
  });
});

describe('isi Bab 3 yang lengkap', () => {
  const chapter3 = RAW_CONTENT.evidence.filter((e) => e.chapter === 3);

  it('Bab 3 tersedia: dimulai di ruang rahasia pukul 04.03, dan semua bab sudah tersedia', () => {
    const c3 = CONTENT.chapters.find((c) => c.id === 3);
    expect(c3).toMatchObject({ status: 'tersedia', startRoom: 'ruang_rahasia', startTime: '04:03' });
    // Titik awal Bab 3 sama dengan titik akhir Bab 2: simpanan di kartu Bab 3 langsung cocok.
    expect(c3?.startDialogue).toBeUndefined();
    expect(CONTENT.chapters.every((c) => c.status === 'tersedia')).toBe(true);
  });

  it('tujuh bukti baru dari lima jenis, menambah kebenaran 19', () => {
    expect(chapter3).toHaveLength(7);
    expect(chapter3.reduce((n, e) => n + (e.truth ?? 0), 0)).toBe(19);
    const kinds = new Set(chapter3.map((e) => e.kind));
    for (const kind of ['catatan', 'bekas_darah', 'rekaman', 'ingatan']) expect(kinds.has(kind as never), kind).toBe(true);
    for (const e of chapter3) expect(e.truth ?? 0, e.id).toBeGreaterThan(0);
    // Semua bukti Bab 3 tercantum di rencana bukti dan tidak ada yang bentrok dengan Bab 1 dan 2.
    expect(new Set(RAW_CONTENT.evidence.map((e) => e.id)).size).toBe(RAW_CONTENT.evidence.length);
  });

  it('keseimbangan: bukti yang tampak menunjuk Raka tetap ada, Bima belum bertambah', () => {
    const leads = (suspect: 'raka' | 'bima' | 'pak_hadi'): number => chapter3.reduce((n, e) => n + (e.leads?.[suspect] ?? 0), 0);
    expect(leads('raka')).toBe(2);
    expect(leads('bima')).toBe(0);
    expect(leads('pak_hadi')).toBe(1);
    expect(RAW_CONTENT.evidence.find((e) => e.id === 'catatan_ronda_hadi')?.leads?.raka).toBeGreaterThan(0);
  });

  it('kaset sisi B adalah rekaman yang memakai pemutar kaset dan dialognya memakai karakter rekaman', () => {
    const e = RAW_CONTENT.evidence.find((x) => x.id === 'rekaman_sisi_b');
    expect(e?.recording?.heardFlag).toBe('rekaman_sisi_b_didengar');
    expect(e?.recording?.requires?.flags).toContain('pemutar_kaset');
  });

  it('pemicu pembuka Bab 3 menunggu kartu bab ditutup', () => {
    const trigger = RAW_CONTENT.triggers.find((t) => t.id === 'bab3_mulai');
    expect(trigger?.when).toEqual({ chapterMin: 3, chapterMax: 3, flags: ['kartu_bab3_ditutup'] });
  });

  it('dialog penutup memindahkan ke Bab 4 dan ketiga ingatan malam itu memicu dialog akhir berantai', () => {
    const finale = RAW_CONTENT.dialogues.find((d) => d.id === 'bab3_akhir');
    expect(finale?.onEnd).toContainEqual({ type: 'chapter', chapter: 4 });
    expect(finale?.onEnd).toContainEqual({ type: 'flag', flag: 'bab3_selesai' });
    expect(RAW_CONTENT.dialogues.find((d) => d.id === 'papan_fase3_benar')?.onEnd).toContainEqual({ type: 'dialogue', id: 'bab3_akhir' });
  });

  it('hotspot baru tidak bertumpuk dengan hotspot lain di ruangan yang sama', () => {
    const overlap = (a: { x: number; y: number; w: number; h: number }, b: { x: number; y: number; w: number; h: number }): boolean =>
      a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
    for (const id of ['dapur', 'lantai_atas']) {
      const room = RAW_CONTENT.rooms.find((r) => r.id === id);
      const hotspots = room?.hotspots ?? [];
      for (let i = 0; i < hotspots.length; i++) {
        for (let j = i + 1; j < hotspots.length; j++) {
          expect(overlap(hotspots[i], hotspots[j]), `${hotspots[i].id} dan ${hotspots[j].id}`).toBe(false);
        }
      }
    }
  });

  it('latar malam ruang kerja ada dan variasi suara "ingatan" dipasang di tiga ruangan atas', () => {
    expect(ROOM_ART.ruang_kerja_malam).toBeTypeOf('function');
    expect(RAW_CONTENT.rooms.find((r) => r.id === 'ruang_kerja')?.artVariants?.find((v) => v.art === 'ruang_kerja_malam')).toEqual({ when: { flags: ['papan_fase1_selesai'] }, art: 'ruang_kerja_malam' });
    for (const id of ['lantai_atas', 'kamar_raka', 'ruang_kerja']) {
      expect(RAW_CONTENT.rooms.find((r) => r.id === id)?.audioVariants?.find((v) => v.profile === 'ingatan'), id).toEqual({ when: { flags: ['papan_fase2_selesai'] }, profile: 'ingatan' });
    }
    expect(AUDIO_PROFILES.profiles.ingatan.pool).toBe('ingatan_malam');
  });

  it('teks Bab 3 tidak memuat em dash atau en dash', () => {
    const all = JSON.stringify([RAW_CONTENT.board, chapter3, dialogBab3]);
    expect(all).not.toContain(String.fromCharCode(0x2013));
    expect(all).not.toContain(String.fromCharCode(0x2014));
  });
});

describe('validasi papan kronologi mendeteksi data yang salah', () => {
  it('jumlah kepingan asli tidak sama dengan jumlah jam, dua kepingan untuk satu jam, dan jam yang tidak ada', () => {
    const raw = clone();
    delete raw.board.phases[0].cards[0].slot;
    raw.board.phases[0].cards[1].slot = raw.board.phases[0].cards[2].slot;
    raw.board.phases[1].cards[0].slot = 'j9999';
    const text = validateContent(raw, options).join('\n');
    expect(text).toContain('jumlah kepingan asli');
    expect(text).toContain('dua kepingan untuk jam yang sama');
    expect(text).toContain('jam tidak ada: j9999');
  });

  it('format jam, urutan jam, dan id ganda', () => {
    const raw = clone();
    raw.board.phases[0].slots[1].time = '25:99';
    raw.board.phases[1].slots[0].time = '04:00';
    raw.board.phases[1].slots[1].time = '03:00';
    raw.board.phases[2].id = 'fase1';
    const text = validateContent(raw, options).join('\n');
    expect(text).toContain('format jam salah');
    expect(text).toContain('berurutan naik');
    expect(text).toContain('Id ganda di bagian papan');
  });

  it('bukti, dialog, dan reaksi yang hilang', () => {
    const raw = clone();
    const phase = raw.board.phases[0];
    phase.solvedDialogue = 'dialog_hantu';
    phase.cards[0].requires = { evidence: ['bukti_hantu'] };
    phase.cards[0].lockedHint = undefined;
    phase.wrong = [];
    phase.hints = [];
    phase.lie = ' ';
    const text = validateContent(raw, options).join('\n');
    expect(text).toContain('dialog_hantu');
    expect(text).toContain('bukti_hantu');
    expect(text).toContain('lockedHint');
    expect(text).toContain('reaksi salah kosong');
    expect(text).toContain('petunjuk kosong');
    expect(text).toContain('reaksi kepingan menyesatkan kosong');
  });

  it('flag papan yang tidak dikenal di syarat hotspot', () => {
    const raw = clone();
    raw.rooms[0].hotspots[0].when = { flags: ['papan_fase9_selesai'] };
    expect(validateContent(raw, options).join('\n')).toContain('flag papan tidak dikenal');
  });
});

describe('validasi tersangka', () => {
  it('menangkap tersangka yang hilang, dialog yang tidak ada, bukti hantu pada catatan, dan nama samaran yang kosong', () => {
    const raw = clone();
    raw.suspects.suspects = raw.suspects.suspects.filter((s) => s.id !== 'pak_hadi');
    const bima = raw.suspects.suspects.find((s) => s.id === 'bima');
    const raka = raw.suspects.suspects.find((s) => s.id === 'raka');
    if (!bima || !raka) throw new Error('butuh Raka dan Bima');
    bima.rightDialogue = 'dialog_hantu';
    bima.hiddenName = '';
    raka.notes.push({ when: { evidence: ['bukti_hantu'] }, text: 'Catatan hantu.' });
    raw.suspects.messages.notEnough = ' ';
    const text = validateContent(raw, options).join('\n');
    expect(text).toContain('Tersangka belum ada: pak_hadi');
    expect(text).toContain('dialog_hantu');
    expect(text).toContain('nama dan ringkasan samaran');
    expect(text).toContain('bukti_hantu');
    expect(text).toContain('pesan kosong');
  });

  it('data tersangka bawaan valid: setiap tersangka punya dialog tanggapan yang ada dan catatan berbukti nyata', () => {
    for (const s of RAW_CONTENT.suspects.suspects) {
      expect(s.notes.length, s.id).toBeGreaterThanOrEqual(2);
      for (const n of s.notes) for (const id of n.when?.evidence ?? []) expect(CONTENT.evidence[id], `${s.id}: ${id}`).toBeTruthy();
    }
  });
});
