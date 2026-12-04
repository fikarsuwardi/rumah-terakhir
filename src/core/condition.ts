import type { Condition, GameState } from './types';

/** Memeriksa syarat terhadap state. Syarat kosong atau tidak ada selalu terpenuhi. */
export function checkCondition(cond: Condition | undefined, state: GameState): boolean {
  if (!cond) return true;
  if (cond.flags?.some((f) => state.flags[f] !== true)) return false;
  if (cond.notFlags?.some((f) => state.flags[f] === true)) return false;
  if (cond.anyFlags && !cond.anyFlags.some((f) => state.flags[f] === true)) return false;
  if (cond.evidence?.some((id) => !state.evidence.includes(id))) return false;
  if (cond.notEvidence?.some((id) => state.evidence.includes(id))) return false;
  if (cond.chapterMin !== undefined && state.chapter < cond.chapterMin) return false;
  if (cond.chapterMax !== undefined && state.chapter > cond.chapterMax) return false;
  if (cond.truthMin !== undefined && state.truth < cond.truthMin) return false;
  if (cond.truthMax !== undefined && state.truth > cond.truthMax) return false;
  return true;
}
