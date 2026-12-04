import { L } from '../i18n/lang';
import type { ChapterDef, GameState, SuspectId } from './types';
import { SUSPECTS } from './types';

export function emptySuspicion(): Record<SuspectId, number> {
  const out = {} as Record<SuspectId, number>;
  for (const s of SUSPECTS) out[s] = 0;
  return out;
}

/** "02:41" menjadi 161 (menit sejak tengah malam). Format salah mengembalikan 0. */
export function parseClock(text: string | undefined): number {
  const m = /^(\d{1,2}):(\d{2})$/.exec(text ?? '');
  if (!m) return 0;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 23 || min > 59) return 0;
  return h * 60 + min;
}

/** 161 menjadi "02.41" (penulisan jam Indonesia memakai titik). Lewat tengah malam berputar. */
export function formatClock(minute: number): string {
  const total = ((Math.floor(minute) % 1440) + 1440) % 1440;
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h).padStart(2, '0')}${L('.', ':')}${String(m).padStart(2, '0')}`;
}

/** State awal untuk memulai sebuah bab dari nol. */
export function newGameState(chapter: ChapterDef): GameState {
  if (chapter.status !== 'tersedia' || !chapter.startRoom) {
    throw new Error(`Bab ${chapter.id} belum bisa dimainkan`);
  }
  return {
    chapter: chapter.id,
    roomId: chapter.startRoom,
    minute: parseClock(chapter.startTime),
    visited: [],
    flags: {},
    evidence: [],
    truth: 0,
    suspicion: emptySuspicion(),
    accusation: null,
    accusations: [],
    decision: null,
    board: {},
  };
}

/** Salinan dalam state, aman diubah tanpa memengaruhi aslinya. */
export function cloneState(state: GameState): GameState {
  return JSON.parse(JSON.stringify(state)) as GameState;
}
