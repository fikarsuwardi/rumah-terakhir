/** Inventory bukti: tambah tanpa duplikat, kelompokkan per jenis. Murni, tanpa DOM. */
import { BALANCE } from './balance';
import type { EvidenceDef, EvidenceKind, GameState } from './types';
import { EVIDENCE_KINDS, SUSPECTS } from './types';

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function hasEvidence(state: GameState, id: string): boolean {
  return state.evidence.includes(id);
}

/**
 * Menambah bukti ke inventory. Mengembalikan false bila sudah dimiliki (tidak ada efek apa pun
 * kedua kalinya, jadi skor kebenaran dan kecurigaan tidak bisa ditambah dengan mengulang).
 */
export function addEvidence(state: GameState, def: EvidenceDef): boolean {
  if (hasEvidence(state, def.id)) return false;
  state.evidence.push(def.id);
  state.truth = clamp(state.truth + (def.truth ?? 0), 0, BALANCE.truthMax);
  for (const suspect of SUSPECTS) {
    const lead = def.leads?.[suspect];
    if (lead) state.suspicion[suspect] = clamp(state.suspicion[suspect] + lead, 0, BALANCE.suspicionMax);
  }
  return true;
}

/** Bukti yang dimiliki menurut urutan ditemukan. Id yang tidak dikenal dilewati. */
export function listEvidence(
  state: GameState,
  catalog: Readonly<Record<string, EvidenceDef>>,
  kind?: EvidenceKind,
): EvidenceDef[] {
  const out: EvidenceDef[] = [];
  for (const id of state.evidence) {
    const def = catalog[id];
    if (def && (!kind || def.kind === kind)) out.push(def);
  }
  return out;
}

export function countByKind(
  state: GameState,
  catalog: Readonly<Record<string, EvidenceDef>>,
): Record<EvidenceKind, number> {
  const counts = {} as Record<EvidenceKind, number>;
  for (const kind of EVIDENCE_KINDS) counts[kind] = 0;
  for (const def of listEvidence(state, catalog)) counts[def.kind] += 1;
  return counts;
}
