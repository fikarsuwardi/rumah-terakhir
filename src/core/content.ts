/**
 * Katalog isi game: dibangun dari berkas JSON di story/ dan data/. Teks cerita tidak pernah
 * ditulis di komponen UI, semuanya lewat katalog ini.
 */
import type {
  BoardDef,
  CharacterDef,
  ChapterDef,
  DecisionDef,
  DialogueDef,
  EndingDef,
  EndingId,
  EvidenceDef,
  RoomDef,
  SuspectsDef,
  TriggerDef,
} from './types';

import charactersJson from '../../story/characters.json';
import chaptersJson from '../../story/chapters.json';
import endingsJson from '../../story/endings.json';
import triggersJson from '../../story/triggers.json';
import boardJson from '../../story/board.json';
import suspectsJson from '../../story/suspects.json';
import dialogBab1Json from '../../story/dialog/bab1.json';
import dialogBab1RumahJson from '../../story/dialog/bab1_rumah.json';
import dialogBab2Json from '../../story/dialog/bab2.json';
import dialogBab3Json from '../../story/dialog/bab3.json';
import dialogBab4Json from '../../story/dialog/bab4.json';
import dialogBab5Json from '../../story/dialog/bab5.json';
import dialogBab6Json from '../../story/dialog/bab6.json';
import dialogEndingJson from '../../story/dialog/ending.json';
import roomsJson from '../../data/rooms.json';
import evidenceJson from '../../data/evidence.json';

/** Bentuk mentah (daftar) sebelum diindeks per id. Tes memakainya untuk mendeteksi id ganda. */
export interface RawContent {
  characters: CharacterDef[];
  chapters: ChapterDef[];
  rooms: RoomDef[];
  evidence: EvidenceDef[];
  dialogues: DialogueDef[];
  endings: EndingDef[];
  decision: DecisionDef;
  triggers: TriggerDef[];
  board: BoardDef;
  suspects: SuspectsDef;
}

export interface Content {
  characters: Record<string, CharacterDef>;
  chapters: ChapterDef[];
  rooms: Record<string, RoomDef>;
  evidence: Record<string, EvidenceDef>;
  dialogues: Record<string, DialogueDef>;
  endings: Record<EndingId, EndingDef>;
  decision: DecisionDef;
  triggers: TriggerDef[];
  board: BoardDef;
  suspects: SuspectsDef;
}

function index<T extends { id: string }>(label: string, items: readonly T[]): Record<string, T> {
  const out: Record<string, T> = {};
  for (const item of items) {
    if (Object.prototype.hasOwnProperty.call(out, item.id)) {
      throw new Error(`Id ganda di ${label}: ${item.id}`);
    }
    out[item.id] = item;
  }
  return out;
}

/** Mengindeks data mentah. Melempar galat bila ada id ganda. */
export function buildContent(raw: RawContent): Content {
  return {
    characters: index('karakter', raw.characters),
    chapters: [...raw.chapters].sort((a, b) => a.id - b.id),
    rooms: index('ruangan', raw.rooms),
    evidence: index('bukti', raw.evidence),
    dialogues: index('dialog', raw.dialogues),
    endings: index('ending', raw.endings) as Record<EndingId, EndingDef>,
    decision: raw.decision,
    triggers: raw.triggers,
    board: raw.board,
    suspects: raw.suspects,
  };
}

export const RAW_CONTENT: RawContent = {
  characters: charactersJson.characters as unknown as CharacterDef[],
  chapters: chaptersJson.chapters as unknown as ChapterDef[],
  rooms: roomsJson.rooms as unknown as RoomDef[],
  evidence: evidenceJson.evidence as unknown as EvidenceDef[],
  dialogues: [
    ...(dialogBab1Json.dialogues as unknown as DialogueDef[]),
    ...(dialogBab1RumahJson.dialogues as unknown as DialogueDef[]),
    ...(dialogBab2Json.dialogues as unknown as DialogueDef[]),
    ...(dialogBab3Json.dialogues as unknown as DialogueDef[]),
    ...(dialogBab4Json.dialogues as unknown as DialogueDef[]),
    ...(dialogBab5Json.dialogues as unknown as DialogueDef[]),
    ...(dialogBab6Json.dialogues as unknown as DialogueDef[]),
    ...(dialogEndingJson.dialogues as unknown as DialogueDef[]),
  ],
  endings: endingsJson.endings as unknown as EndingDef[],
  decision: endingsJson.decision as unknown as DecisionDef,
  triggers: triggersJson.triggers as unknown as TriggerDef[],
  board: boardJson as unknown as BoardDef,
  suspects: suspectsJson as unknown as SuspectsDef,
};

export const CONTENT: Content = buildContent(RAW_CONTENT);

/** Bab pertama yang bisa dimainkan. */
export function firstPlayableChapter(content: Content): ChapterDef {
  const chapter = content.chapters.find((c) => c.status === 'tersedia');
  if (!chapter) throw new Error('Tidak ada bab yang tersedia');
  return chapter;
}
