/**
 * Katalog isi game: dibangun dari berkas JSON di story/ dan data/. Teks cerita tidak pernah
 * ditulis di komponen UI, semuanya lewat katalog ini.
 */
import type {
  BoardDef,
  CaseDef,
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
import caseJson from '../../story/case.json';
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
import { applyText } from '../i18n/overlay';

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
  caseFile: CaseDef;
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
  caseFile: CaseDef;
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
    caseFile: raw.caseFile,
  };
}

/**
 * Berkas sumber (Bahasa Indonesia) menurut jalurnya. Terjemahan di `story/en/` dan `data/en/`
 * memakai kunci jalur yang sama (lihat `src/i18n/en.ts` dan `src/i18n/overlay.ts`).
 */
export const SOURCE_FILES = {
  'story/characters.json': charactersJson,
  'story/chapters.json': chaptersJson,
  'story/endings.json': endingsJson,
  'story/triggers.json': triggersJson,
  'story/board.json': boardJson,
  'story/suspects.json': suspectsJson,
  'story/case.json': caseJson,
  'story/dialog/bab1.json': dialogBab1Json,
  'story/dialog/bab1_rumah.json': dialogBab1RumahJson,
  'story/dialog/bab2.json': dialogBab2Json,
  'story/dialog/bab3.json': dialogBab3Json,
  'story/dialog/bab4.json': dialogBab4Json,
  'story/dialog/bab5.json': dialogBab5Json,
  'story/dialog/bab6.json': dialogBab6Json,
  'story/dialog/ending.json': dialogEndingJson,
  'data/rooms.json': roomsJson,
  'data/evidence.json': evidenceJson,
};

export type SourceFiles = typeof SOURCE_FILES;
export type ContentPath = keyof SourceFiles;
/** Terjemahan per berkas: bentuk sama dengan sumbernya, hanya teks (lihat `extractText`). */
export type TranslationFiles = Partial<Record<ContentPath, unknown>>;

function rawFrom(f: SourceFiles): RawContent {
  return {
    characters: f['story/characters.json'].characters as unknown as CharacterDef[],
    chapters: f['story/chapters.json'].chapters as unknown as ChapterDef[],
    rooms: f['data/rooms.json'].rooms as unknown as RoomDef[],
    evidence: f['data/evidence.json'].evidence as unknown as EvidenceDef[],
    dialogues: [
      ...(f['story/dialog/bab1.json'].dialogues as unknown as DialogueDef[]),
      ...(f['story/dialog/bab1_rumah.json'].dialogues as unknown as DialogueDef[]),
      ...(f['story/dialog/bab2.json'].dialogues as unknown as DialogueDef[]),
      ...(f['story/dialog/bab3.json'].dialogues as unknown as DialogueDef[]),
      ...(f['story/dialog/bab4.json'].dialogues as unknown as DialogueDef[]),
      ...(f['story/dialog/bab5.json'].dialogues as unknown as DialogueDef[]),
      ...(f['story/dialog/bab6.json'].dialogues as unknown as DialogueDef[]),
      ...(f['story/dialog/ending.json'].dialogues as unknown as DialogueDef[]),
    ],
    endings: f['story/endings.json'].endings as unknown as EndingDef[],
    decision: f['story/endings.json'].decision as unknown as DecisionDef,
    triggers: f['story/triggers.json'].triggers as unknown as TriggerDef[],
    board: f['story/board.json'] as unknown as BoardDef,
    suspects: f['story/suspects.json'] as unknown as SuspectsDef,
    caseFile: f['story/case.json'] as unknown as CaseDef,
  };
}

export const RAW_CONTENT: RawContent = rawFrom(SOURCE_FILES);

/** Isi mentah dengan teks diganti terjemahan. Id, syarat, efek, dan angka tidak pernah berubah. */
export function translatedRaw(tr: TranslationFiles): RawContent {
  const files = { ...SOURCE_FILES } as Record<ContentPath, unknown>;
  for (const path of Object.keys(SOURCE_FILES) as ContentPath[]) files[path] = applyText(SOURCE_FILES[path], tr[path]);
  return rawFrom(files as SourceFiles);
}

export const CONTENT: Content = buildContent(RAW_CONTENT);

/** Bab pertama yang bisa dimainkan. */
export function firstPlayableChapter(content: Content): ChapterDef {
  const chapter = content.chapters.find((c) => c.status === 'tersedia');
  if (!chapter) throw new Error('Tidak ada bab yang tersedia');
  return chapter;
}
