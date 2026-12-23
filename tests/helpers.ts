import type { Content } from '../src/core/content';
import { buildContent } from '../src/core/content';
import type { KeyValueStore } from '../src/core/save';
import type { EndingDef, EvidenceDef, GameState } from '../src/core/types';
import { GameSession } from '../src/core/session';
import { newGameState } from '../src/core/state';

const ENDINGS: EndingDef[] = (['kebenaran_terbuka', 'keadilan_pahit', 'rumah_menang', 'rahasia'] as const).map((id) => ({
  id,
  title: id,
  scene: 'adegan',
  epilogue: ['x'],
  finalWhisper: 'Kamu sudah dengar?',
}));

export const MINI_EVIDENCE: EvidenceDef[] = [
  { id: 'foto', kind: 'foto', title: 'Foto', summary: 's', text: 't', chapter: 1, truth: 5 },
  { id: 'surat', kind: 'surat', title: 'Surat', summary: 's', text: 't', chapter: 1, truth: 10, leads: { bima: 4 } },
  { id: 'pisau', kind: 'bekas_darah', title: 'Pisau', summary: 's', text: 't', chapter: 1, truth: 0, leads: { raka: 6 } },
  { id: 'ingatan_a', kind: 'ingatan', title: 'A', summary: 's', text: 't', chapter: 1, truth: 10 },
  { id: 'ingatan_b', kind: 'ingatan', title: 'B', summary: 's', text: 't', chapter: 1, truth: 10 },
  { id: 'ingatan_c', kind: 'ingatan', title: 'C', summary: 's', text: 't', chapter: 1, truth: 10, leads: { bima: 5 } },
];

/** Isi cerita kecil untuk menguji logika tanpa bergantung pada isi game yang sebenarnya. */
export function miniContent(): Content {
  return buildContent({
    characters: [
      { id: 'narator', name: '', role: 'Narasi', color: '#fff' },
      { id: 'arka', name: 'Arka', role: 'Detektif', color: '#fff' },
    ],
    chapters: [
      { id: 1, title: 'Satu', summary: 's', status: 'tersedia', startRoom: 'a', startTime: '02:41', startDialogue: 'buka' },
      { id: 2, title: 'Dua', summary: 's', status: 'direncanakan' },
    ],
    rooms: [
      {
        id: 'a',
        name: 'Ruang A',
        art: 'teras',
        audioProfile: 'luar',
        visual: {
          lights: [
            { x: 10, y: 10, radius: 100, color: '#fff', intensity: 0.5, flicker: 0, when: { notFlags: ['gelap'] } },
          ],
        },
        hotspots: [
          {
            id: 'meja',
            label: 'Meja',
            x: 10,
            y: 10,
            w: 100,
            h: 100,
            interactions: [
              { when: { evidence: ['foto'] }, dialogue: 'ulang' },
              { dialogue: 'periksa_meja', effects: [{ type: 'flag', flag: 'meja_dilihat' }] },
            ],
          },
          { id: 'pintu_b', label: 'Pintu', kind: 'pintu', x: 200, y: 10, w: 100, h: 100, interactions: [{ effects: [{ type: 'room', id: 'b' }] }] },
          { id: 'rahasia', label: 'Rahasia', x: 400, y: 10, w: 100, h: 100, when: { flags: ['terbuka'] }, interactions: [{ dialogue: 'ulang' }] },
        ],
      },
      {
        id: 'b',
        name: 'Ruang B',
        art: 'ruang_tamu',
        audioProfile: 'dalam',
        hotspots: [
          { id: 'pintu_a', label: 'Kembali', kind: 'pintu', x: 10, y: 10, w: 100, h: 100, interactions: [{ effects: [{ type: 'room', id: 'a' }] }] },
        ],
      },
    ],
    evidence: MINI_EVIDENCE,
    dialogues: [
      { id: 'buka', lines: [{ speaker: 'narator', text: 'Pembuka.' }, { speaker: 'arka', text: 'Baik.' }] },
      {
        id: 'periksa_meja',
        lines: [
          { speaker: 'arka', text: 'Meja.' },
          { speaker: 'narator', text: 'Ada foto.', effects: [{ type: 'evidence', id: 'foto' }] },
        ],
        onEnd: [{ type: 'time', add: 5 }],
      },
      { id: 'ulang', lines: [{ speaker: 'arka', text: 'Sudah.' }] },
      { id: 'adegan', lines: [{ speaker: 'arka', text: 'Selesai.' }], onEnd: [{ type: 'flag', flag: 'ending_tiba' }] },
    ],
    endings: ENDINGS,
    decision: {
      intro: 'i',
      filed: { raka: 'r', bima: 'b', pak_hadi: 'p', none: 'n' },
      confirm: 'c',
      options: [
        { id: 'buka_kasus', title: 'Buka', summary: 's', notes: [] },
        { id: 'tutup_kasus', title: 'Tutup', summary: 's', notes: [] },
        { id: 'lindungi_raka', title: 'Lindungi', summary: 's', notes: [{ when: { flags: ['raka_hidup'] }, text: 'hidup' }] },
      ],
    },
    triggers: [],
    board: { phases: [] },
    suspects: {
      intro: 'i',
      evidenceHint: 'h',
      confirm: 'c',
      messages: { noEvidence: 'a', unknown: 'b', notEnough: 'c', already: 'd' },
      suspects: [
        { id: 'raka', name: 'Raka', summary: 's', notes: [] },
        { id: 'bima', name: 'Bima', summary: 's', notes: [] },
        { id: 'pak_hadi', name: 'Pak Hadi', summary: 's', notes: [] },
      ],
    },
    caseFile: {
      title: 't',
      prologue: ['p'],
      facts: [{ id: 'f', label: 'l', text: 't' }],
      task: 'tugas',
      guide: ['g'],
      objectives: [
        { id: 'o1', chapter: 1, until: { evidence: ['foto'] }, text: 'Cari foto.' },
        { id: 'o2', chapter: 1, text: 'Lanjut.' },
      ],
    },
  });
}

export function miniSession(state?: GameState): GameSession {
  const content = miniContent();
  return new GameSession(content, state ?? newGameState(content.chapters[0]));
}

/** Penyimpanan palsu di memori. */
export function fakeStore(): KeyValueStore & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
    removeItem: (key) => void data.delete(key),
  };
}

/** Menekan "lanjut" sampai dialog yang berjalan (dan antreannya) habis. */
export function finishDialogues(session: GameSession, limit = 200): void {
  let guard = 0;
  while (session.locked) {
    session.advance();
    if (++guard > limit) throw new Error('Dialog tidak kunjung selesai');
  }
}
