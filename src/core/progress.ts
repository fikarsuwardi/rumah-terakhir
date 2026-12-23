/**
 * Kemajuan pemain: hitungan bukti per bab, tempat yang masih menyimpan bukti, dan tujuan sekarang.
 * Murni, tanpa DOM. Hanya membaca state, jadi tidak menambah apa pun di simpanan.
 */
import { checkCondition } from './condition';
import type { Content } from './content';
import type { Effect, GameState, ObjectiveDef } from './types';

export interface ChapterProgress {
  chapter: number;
  found: number;
  total: number;
  /** Nama ruangan yang sudah pernah dimasuki dan masih punya bukti yang bisa diambil sekarang. */
  rooms: string[];
  /** Jumlah bukti di ruangan yang belum pernah dimasuki (namanya sengaja tidak dibocorkan). */
  unvisited: number;
  /** Jumlah bukti yang baru terbuka setelah langkah lain (papan kronologi, bukti lain). */
  later: number;
}

/** Semua bukti yang diberikan sebuah dialog, termasuk dialog yang dipicunya. */
function evidenceFromDialogue(content: Content, id: string, seen = new Set<string>()): string[] {
  const def = content.dialogues[id];
  if (!def || seen.has(id)) return [];
  seen.add(id);
  return evidenceFromEffects(content, [...def.lines.flatMap((l) => l.effects ?? []), ...(def.onEnd ?? [])], seen);
}

function evidenceFromEffects(content: Content, effects: readonly Effect[], seen: Set<string>): string[] {
  return effects.flatMap((e) => {
    if (e.type === 'evidence') return [e.id];
    return e.type === 'dialogue' ? evidenceFromDialogue(content, e.id, seen) : [];
  });
}

export function chapterProgress(state: GameState, content: Content): ChapterProgress {
  const all = Object.values(content.evidence).filter((e) => e.chapter === state.chapter);
  const missing = new Set(all.filter((e) => !state.evidence.includes(e.id)).map((e) => e.id));
  const out: ChapterProgress = { chapter: state.chapter, found: all.length - missing.size, total: all.length, rooms: [], unvisited: 0, later: 0 };

  for (const room of Object.values(content.rooms)) {
    const visited = state.visited.includes(room.id);
    for (const hotspot of room.hotspots) {
      const now = checkCondition(hotspot.when, state) ? hotspot.interactions.find((i) => checkCondition(i.when, state)) : undefined;
      // Ruangan yang sudah dikenal: hanya yang bisa diambil sekarang. Yang belum: apa pun isinya.
      for (const it of visited ? (now ? [now] : []) : hotspot.interactions) {
        const ids = [...evidenceFromEffects(content, it.effects ?? [], new Set()), ...(it.dialogue ? evidenceFromDialogue(content, it.dialogue) : [])];
        for (const id of ids) {
          if (!missing.delete(id)) continue;
          if (!visited) out.unvisited += 1;
          else if (!out.rooms.includes(room.name)) out.rooms.push(room.name);
        }
      }
    }
  }
  out.later = missing.size;
  return out;
}

/** Tujuan sekarang: yang pertama di bab ini yang belum tercapai. Null setelah keputusan akhir diambil. */
export function currentObjective(state: GameState, objectives: readonly ObjectiveDef[]): ObjectiveDef | null {
  if (state.decision) return null;
  return objectives.find((o) => o.chapter === state.chapter && !(o.until && checkCondition(o.until, state))) ?? null;
}
