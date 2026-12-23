/**
 * Validasi isi cerita. Mengembalikan daftar masalah (kosong berarti sehat). Dipakai tes agar data
 * yang salah ketik (id ganda, rujukan yang hilang) ketahuan sebelum pemain menemukannya.
 */
import { phaseSolvedFlag } from './board';
import { parseClock } from './state';
import type { RawContent } from './content';
import {
  DECISIONS,
  ENDING_IDS,
  EVIDENCE_KINDS,
  STAGE_HEIGHT,
  STAGE_WIDTH,
  SUSPECTS,
  type Condition,
  type Effect,
} from './types';

export interface ValidateOptions {
  /** Kunci pelukis latar yang tersedia (src/game/roomArt.ts). */
  artIds: readonly string[];
  /** Kunci profil ambience yang tersedia (audio/profiles.json). */
  audioProfileIds: readonly string[];
}

function duplicates(ids: readonly string[]): string[] {
  const seen = new Set<string>();
  const dup = new Set<string>();
  for (const id of ids) {
    if (seen.has(id)) dup.add(id);
    seen.add(id);
  }
  return [...dup];
}

export function validateContent(raw: RawContent, options: ValidateOptions): string[] {
  const problems: string[] = [];
  const say = (message: string): number => problems.push(message);

  const charIds = new Set(raw.characters.map((c) => c.id));
  const roomIds = new Set(raw.rooms.map((r) => r.id));
  const evidenceIds = new Set(raw.evidence.map((e) => e.id));
  const dialogueIds = new Set(raw.dialogues.map((d) => d.id));
  const chapterIds = new Set(raw.chapters.map((c) => c.id));

  // 1. Id unik
  const groups: [string, string[]][] = [
    ['karakter', raw.characters.map((c) => c.id)],
    ['bab', raw.chapters.map((c) => String(c.id))],
    ['ruangan', raw.rooms.map((r) => r.id)],
    ['bukti', raw.evidence.map((e) => e.id)],
    ['dialog', raw.dialogues.map((d) => d.id)],
    ['ending', raw.endings.map((e) => e.id)],
    ['pemicu', raw.triggers.map((t) => t.id)],
    ['hotspot (lintas ruangan)', raw.rooms.flatMap((r) => r.hotspots.map((h) => h.id))],
  ];
  for (const [label, ids] of groups) {
    for (const id of duplicates(ids)) say(`Id ganda di ${label}: ${id}`);
  }

  const phaseFlags = new Set(raw.board.phases.map((p) => phaseSolvedFlag(p.id)));
  const isPhaseFlag = (flag: string): boolean => /^papan_.+_selesai$/.test(flag);

  // 2. Rujukan dalam syarat dan efek
  const checkCondition = (cond: Condition | undefined, where: string): void => {
    if (!cond) return;
    for (const flag of [...(cond.flags ?? []), ...(cond.notFlags ?? []), ...(cond.anyFlags ?? [])]) {
      if (isPhaseFlag(flag) && !phaseFlags.has(flag)) say(`${where}: flag papan tidak dikenal: ${flag}`);
    }
    for (const id of [...(cond.evidence ?? []), ...(cond.notEvidence ?? [])]) {
      if (!evidenceIds.has(id)) say(`${where}: bukti tidak ada: ${id}`);
    }
  };
  const checkEffects = (effects: readonly Effect[] | undefined, where: string): void => {
    for (const effect of effects ?? []) {
      switch (effect.type) {
        case 'evidence':
          if (!evidenceIds.has(effect.id)) say(`${where}: bukti tidak ada: ${effect.id}`);
          break;
        case 'room':
          if (!roomIds.has(effect.id)) say(`${where}: ruangan tidak ada: ${effect.id}`);
          break;
        case 'dialogue':
          if (!dialogueIds.has(effect.id)) say(`${where}: dialog tidak ada: ${effect.id}`);
          break;
        case 'chapter':
          if (!chapterIds.has(effect.chapter)) say(`${where}: bab tidak ada: ${effect.chapter}`);
          break;
        case 'accuse':
          if (!SUSPECTS.includes(effect.suspect)) say(`${where}: tersangka tidak dikenal: ${effect.suspect}`);
          break;
        case 'decision':
          if (!DECISIONS.includes(effect.id)) say(`${where}: keputusan tidak dikenal: ${effect.id}`);
          break;
        case 'event':
          if (!/^[a-z0-9_]+(:[a-z0-9_]+)+$/.test(effect.id)) say(`${where}: format id peristiwa salah: ${effect.id}`);
          break;
        case 'clock':
          if (!/^\d{1,2}:\d{2}$/.test(effect.at)) say(`${where}: format jam salah: ${effect.at}`);
          break;
        case 'flag':
        case 'truth':
        case 'time':
          break;
      }
    }
  };

  /** Papan kronologi: tiap jam punya tepat satu kepingan benar, rujukan bukti dan dialog ada. */
  function validateBoard(): void {
    const phases = raw.board.phases;
    for (const id of duplicates(phases.map((p) => p.id))) say(`Id ganda di bagian papan: ${id}`);
    for (const id of duplicates(phases.flatMap((p) => p.cards.map((c) => c.id)))) say(`Id ganda di kepingan papan: ${id}`);
    for (const phase of phases) {
      const where = `Papan ${phase.id}`;
      if (!/^[a-z0-9_]+$/.test(phase.id)) say(`${where}: id harus huruf kecil, angka, garis bawah`);
      if (!phase.title.trim() || !phase.intro.trim()) say(`${where}: judul atau pengantar kosong`);
      if (phase.slots.length < 2) say(`${where}: butuh minimal dua jam`);
      for (const id of duplicates(phase.slots.map((sl) => sl.id))) say(`${where}: id jam ganda: ${id}`);
      let last = -1;
      for (const slot of phase.slots) {
        const parts = /^(\d{1,2}):(\d{2})$/.exec(slot.time);
        if (!parts || Number(parts[1]) > 23 || Number(parts[2]) > 59) say(`${where}: format jam salah: ${slot.time}`);
        const minute = parseClock(slot.time);
        if (minute < last) say(`${where}: jam harus berurutan naik (${slot.time})`);
        last = minute;
      }
      const slotIds = new Set(phase.slots.map((sl) => sl.id));
      const real = phase.cards.filter((c) => c.slot !== undefined);
      if (real.length !== phase.slots.length) say(`${where}: jumlah kepingan asli (${real.length}) harus sama dengan jumlah jam (${phase.slots.length})`);
      for (const id of duplicates(real.map((c) => c.slot as string))) say(`${where}: dua kepingan untuk jam yang sama: ${id}`);
      for (const card of phase.cards) {
        const cw = `${where} kepingan ${card.id}`;
        if (!/^[a-z0-9_]+$/.test(card.id)) say(`${cw}: id harus huruf kecil, angka, garis bawah`);
        if (!card.title.trim() || !card.text.trim() || !card.source.trim()) say(`${cw}: judul, teks, atau sumber kosong`);
        if (card.slot !== undefined && !slotIds.has(card.slot)) say(`${cw}: jam tidak ada: ${card.slot}`);
        if (card.requires && !card.lockedHint) say(`${cw}: syarat tanpa petunjuk (lockedHint)`);
        checkCondition(card.requires, cw);
      }
      if (phase.wrong.length === 0 || phase.wrong.some((m) => !m.trim())) say(`${where}: reaksi salah kosong`);
      if (!phase.lie.trim()) say(`${where}: reaksi kepingan menyesatkan kosong`);
      if (phase.hints.length === 0 || phase.hints.some((m) => !m.trim())) say(`${where}: petunjuk kosong`);
      if (!dialogueIds.has(phase.solvedDialogue)) say(`${where}: dialog selesai tidak ada: ${phase.solvedDialogue}`);
    }
  }

  for (const d of raw.dialogues) {
    if (d.lines.length === 0) say(`Dialog ${d.id}: tidak punya baris`);
    d.lines.forEach((line, i) => {
      const where = `Dialog ${d.id} baris ${i + 1}`;
      if (!charIds.has(line.speaker)) say(`${where}: pembicara tidak ada: ${line.speaker}`);
      if (!line.text.trim()) say(`${where}: teks kosong`);
      checkCondition(line.when, where);
      checkEffects(line.effects, where);
    });
    checkEffects(d.onEnd, `Dialog ${d.id} (akhir)`);
  }

  for (const room of raw.rooms) {
    if (!options.artIds.includes(room.art)) say(`Ruangan ${room.id}: pelukis latar tidak ada: ${room.art}`);
    if (!options.audioProfileIds.includes(room.audioProfile)) {
      say(`Ruangan ${room.id}: profil audio tidak ada: ${room.audioProfile}`);
    }
    for (const variant of room.audioVariants ?? []) {
      checkCondition(variant.when, `Variasi audio di ${room.id}`);
      if (!options.audioProfileIds.includes(variant.profile)) {
        say(`Ruangan ${room.id}: profil audio variasi tidak ada: ${variant.profile}`);
      }
    }
    for (const variant of room.artVariants ?? []) {
      checkCondition(variant.when, `Variasi latar di ${room.id}`);
      if (!options.artIds.includes(variant.art)) say(`Ruangan ${room.id}: pelukis latar variasi tidak ada: ${variant.art}`);
    }
    for (const light of room.visual?.lights ?? []) checkCondition(light.when, `Lampu di ${room.id}`);
    for (const h of room.hotspots) {
      const where = `Hotspot ${h.id}`;
      if (h.w <= 0 || h.h <= 0) say(`${where}: ukuran harus positif`);
      if (h.x < 0 || h.y < 0 || h.x + h.w > STAGE_WIDTH || h.y + h.h > STAGE_HEIGHT) {
        say(`${where}: keluar dari panggung ${STAGE_WIDTH}x${STAGE_HEIGHT}`);
      }
      if (h.interactions.length === 0) say(`${where}: tidak punya interaksi`);
      checkCondition(h.when, where);
      for (const it of h.interactions) {
        checkCondition(it.when, where);
        checkEffects(it.effects, where);
        if (it.dialogue && !dialogueIds.has(it.dialogue)) say(`${where}: dialog tidak ada: ${it.dialogue}`);
      }
    }
  }

  for (const e of raw.evidence) {
    if (!EVIDENCE_KINDS.includes(e.kind)) say(`Bukti ${e.id}: jenis tidak dikenal: ${e.kind}`);
    if (!e.title.trim() || !e.text.trim()) say(`Bukti ${e.id}: judul atau isi kosong`);
    for (const key of Object.keys(e.leads ?? {})) {
      if (!SUSPECTS.includes(key as (typeof SUSPECTS)[number])) say(`Bukti ${e.id}: tersangka tidak dikenal: ${key}`);
    }
    if (!chapterIds.has(e.chapter)) say(`Bukti ${e.id}: bab tidak ada: ${e.chapter}`);
    if (e.recording) {
      const where = `Bukti ${e.id} (rekaman)`;
      if (e.kind !== 'rekaman') say(`${where}: hanya bukti jenis rekaman yang bisa diputar`);
      if (!dialogueIds.has(e.recording.dialogue)) say(`${where}: dialog tidak ada: ${e.recording.dialogue}`);
      if (!/^[a-z0-9_]+$/.test(e.recording.heardFlag)) say(`${where}: nama flag didengar salah format`);
      if (e.recording.requires && !e.recording.lockedHint) say(`${where}: syarat tanpa petunjuk (lockedHint)`);
      checkCondition(e.recording.requires, where);
    }
  }

  validateBoard();

  /** Panel Tersangka: tiap tersangka tepat satu, teks terisi, rujukan bukti dan dialog ada. */
  function validateSuspects(): void {
    const spec = raw.suspects;
    const texts = [spec.intro, spec.evidenceHint, spec.confirm, ...Object.values(spec.messages)];
    if (texts.some((t) => !t || !t.trim())) say('Tersangka: teks pengantar, petunjuk, konfirmasi, atau pesan kosong');
    for (const id of duplicates(spec.suspects.map((x) => x.id))) say(`Id ganda di tersangka: ${id}`);
    for (const id of SUSPECTS) {
      if (!spec.suspects.some((x) => x.id === id)) say(`Tersangka belum ada: ${id}`);
    }
    for (const sus of spec.suspects) {
      const where = `Tersangka ${sus.id}`;
      if (!SUSPECTS.includes(sus.id)) say(`${where}: id tidak dikenal`);
      if (!sus.name.trim() || !sus.summary.trim()) say(`${where}: nama atau ringkasan kosong`);
      if (sus.known && (!sus.hiddenName?.trim() || !sus.hiddenSummary?.trim())) {
        say(`${where}: syarat dikenal butuh nama dan ringkasan samaran`);
      }
      checkCondition(sus.known, where);
      for (const note of sus.notes) {
        if (!note.text.trim()) say(`${where}: catatan kosong`);
        checkCondition(note.when, `${where} catatan`);
      }
      for (const key of ['wrongDialogue', 'rightDialogue'] as const) {
        const ref = sus[key];
        if (ref !== undefined && !dialogueIds.has(ref)) say(`${where}: dialog tidak ada: ${ref}`);
      }
    }
  }
  validateSuspects();

  /** Berkas kasus: teks terisi, dan tiap bab yang tersedia punya tujuan yang tidak pernah habis. */
  function validateCase(): void {
    const spec = raw.caseFile;
    const texts = [spec.title, spec.task, ...spec.prologue, ...spec.guide, ...spec.facts.flatMap((f) => [f.label, f.text])];
    if (texts.some((t) => !t.trim())) say('Berkas kasus: ada teks kosong');
    for (const id of duplicates(spec.objectives.map((o) => o.id))) say(`Id ganda di tujuan: ${id}`);
    for (const o of spec.objectives) {
      if (!o.text.trim()) say(`Tujuan ${o.id}: teks kosong`);
      if (!chapterIds.has(o.chapter)) say(`Tujuan ${o.id}: bab tidak ada: ${o.chapter}`);
      checkCondition(o.until, `Tujuan ${o.id}`);
    }
    for (const c of raw.chapters.filter((x) => x.status === 'tersedia')) {
      const own = spec.objectives.filter((o) => o.chapter === c.id);
      if (own.length === 0 || own.findIndex((o) => !o.until) !== own.length - 1) say(`Bab ${c.id}: tujuan terakhir (dan hanya itu) harus tanpa until`);
    }
  }
  validateCase();

  for (const t of raw.triggers) {
    checkCondition(t.when, `Pemicu ${t.id}`);
    checkEffects(t.effects, `Pemicu ${t.id}`);
  }

  for (const c of raw.chapters) {
    if (c.status === 'tersedia') {
      if (!c.startRoom || !roomIds.has(c.startRoom)) say(`Bab ${c.id}: ruangan awal tidak ada`);
      if (c.startDialogue && !dialogueIds.has(c.startDialogue)) say(`Bab ${c.id}: dialog awal tidak ada`);
      if (!/^\d{1,2}:\d{2}$/.test(c.startTime ?? '')) say(`Bab ${c.id}: jam awal salah format`);
    }
  }

  for (const id of ENDING_IDS) {
    const ending = raw.endings.find((e) => e.id === id);
    if (!ending) say(`Ending belum ada: ${id}`);
    else {
      if (ending.epilogue.length === 0 || ending.epilogue.some((t) => !t.trim())) say(`Ending ${id}: epilog kosong`);
      if (!ending.finalWhisper.trim()) say(`Ending ${id}: kalimat penutup kosong`);
      if (!dialogueIds.has(ending.scene)) say(`Ending ${id}: dialog adegan tidak ada: ${ending.scene}`);
    }
  }

  /** Panel Keputusan: tiap keputusan tepat satu, semua teks terisi, syarat catatan merujuk bukti yang ada. */
  function validateDecision(): void {
    const spec = raw.decision;
    if (!spec.intro.trim() || !spec.confirm.trim()) say('Keputusan: pengantar atau konfirmasi kosong');
    for (const key of [...SUSPECTS, 'none'] as const) {
      if (!spec.filed[key]?.trim()) say(`Keputusan: teks nama di berkas kosong untuk ${key}`);
    }
    for (const id of duplicates(spec.options.map((o) => o.id))) say(`Id ganda di keputusan: ${id}`);
    for (const id of DECISIONS) {
      if (!spec.options.some((o) => o.id === id)) say(`Keputusan belum ada: ${id}`);
    }
    for (const option of spec.options) {
      const where = `Keputusan ${option.id}`;
      if (!DECISIONS.includes(option.id)) say(`${where}: id tidak dikenal`);
      if (!option.title.trim() || !option.summary.trim()) say(`${where}: judul atau ringkasan kosong`);
      for (const note of option.notes) {
        if (!note.text.trim()) say(`${where}: catatan kosong`);
        checkCondition(note.when, `${where} catatan`);
      }
    }
  }
  validateDecision();

  // 3. Semua ruangan bisa dicapai dari ruangan awal bab yang tersedia
  const start = raw.chapters.find((c) => c.status === 'tersedia')?.startRoom;
  if (start && roomIds.has(start)) {
    const links = new Map<string, Set<string>>();
    for (const room of raw.rooms) {
      const next = new Set<string>();
      for (const h of room.hotspots) {
        for (const it of h.interactions) for (const ef of it.effects ?? []) if (ef.type === 'room') next.add(ef.id);
      }
      links.set(room.id, next);
    }
    // Pintu yang berpindah ruangan lewat dialog (onEnd) juga dihitung.
    const dialogueRooms = new Map<string, string[]>();
    for (const d of raw.dialogues) {
      const targets: string[] = [];
      for (const ef of d.onEnd ?? []) if (ef.type === 'room') targets.push(ef.id);
      for (const line of d.lines) for (const ef of line.effects ?? []) if (ef.type === 'room') targets.push(ef.id);
      dialogueRooms.set(d.id, targets);
    }
    for (const room of raw.rooms) {
      for (const h of room.hotspots) {
        for (const it of h.interactions) {
          for (const target of it.dialogue ? (dialogueRooms.get(it.dialogue) ?? []) : []) links.get(room.id)?.add(target);
        }
      }
    }
    const reached = new Set<string>([start]);
    const stack = [start];
    while (stack.length) {
      const here = stack.pop() as string;
      for (const next of links.get(here) ?? []) {
        if (!reached.has(next)) {
          reached.add(next);
          stack.push(next);
        }
      }
    }
    for (const id of roomIds) if (!reached.has(id)) say(`Ruangan tidak bisa dicapai dari awal: ${id}`);
  }

  return problems;
}
