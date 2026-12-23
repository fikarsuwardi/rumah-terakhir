/**
 * Terjemahan Inggris isi game. Dimuat terpisah (import dinamis di `src/main.ts`) hanya bila bahasa
 * Inggris dipilih, supaya pemain Bahasa Indonesia tidak mengunduhnya. `story/triggers.json` tidak
 * punya teks, jadi tidak punya terjemahan.
 */
import type { TranslationFiles } from '../core/content';
import characters from '../../story/en/characters.json';
import chapters from '../../story/en/chapters.json';
import endings from '../../story/en/endings.json';
import board from '../../story/en/board.json';
import suspects from '../../story/en/suspects.json';
import caseFile from '../../story/en/case.json';
import bab1 from '../../story/en/dialog/bab1.json';
import bab1Rumah from '../../story/en/dialog/bab1_rumah.json';
import bab2 from '../../story/en/dialog/bab2.json';
import bab3 from '../../story/en/dialog/bab3.json';
import bab4 from '../../story/en/dialog/bab4.json';
import bab5 from '../../story/en/dialog/bab5.json';
import bab6 from '../../story/en/dialog/bab6.json';
import ending from '../../story/en/dialog/ending.json';
import rooms from '../../data/en/rooms.json';
import evidence from '../../data/en/evidence.json';

export const EN_FILES: TranslationFiles = {
  'story/characters.json': characters,
  'story/chapters.json': chapters,
  'story/endings.json': endings,
  'story/board.json': board,
  'story/suspects.json': suspects,
  'story/case.json': caseFile,
  'story/dialog/bab1.json': bab1,
  'story/dialog/bab1_rumah.json': bab1Rumah,
  'story/dialog/bab2.json': bab2,
  'story/dialog/bab3.json': bab3,
  'story/dialog/bab4.json': bab4,
  'story/dialog/bab5.json': bab5,
  'story/dialog/bab6.json': bab6,
  'story/dialog/ending.json': ending,
  'data/rooms.json': rooms,
  'data/evidence.json': evidence,
};
