import { describe, expect, it } from 'vitest';
import { DialogueRunner } from '../src/core/dialogue';
import { newGameState } from '../src/core/state';
import type { DialogueDef, DialogueLine, GameState } from '../src/core/types';
import { miniContent } from './helpers';

function state(): GameState {
  const content = miniContent();
  return newGameState(content.chapters[0]);
}

const DEF: DialogueDef = {
  id: 'uji',
  lines: [
    { speaker: 'narator', text: 'satu' },
    { speaker: 'arka', text: 'dua', effects: [{ type: 'flag', flag: 'dua_tampil' }] },
    { speaker: 'arka', text: 'tiga', when: { flags: ['rahasia'] } },
    { speaker: 'narator', text: 'empat' },
  ],
};

describe('pelari dialog', () => {
  it('belum menampilkan apa pun sebelum dimulai', () => {
    const runner = new DialogueRunner(DEF, state);
    expect(runner.current).toBeNull();
    expect(runner.finished).toBe(false);
  });

  it('start menampilkan baris pertama dan memberi tahu pemanggil', () => {
    const seen: string[] = [];
    const runner = new DialogueRunner(DEF, state, (l) => seen.push(l.text));
    expect(runner.start()?.text).toBe('satu');
    expect(seen).toEqual(['satu']);
  });

  it('memanggil start dua kali tidak mengulang baris atau efeknya', () => {
    const seen: string[] = [];
    const runner = new DialogueRunner(DEF, state, (l) => seen.push(l.text));
    runner.start();
    runner.start();
    expect(seen).toEqual(['satu']);
  });

  it('maju baris demi baris lalu selesai dengan null', () => {
    const runner = new DialogueRunner(DEF, state);
    const texts: string[] = [];
    let line: DialogueLine | null = runner.start();
    while (line) {
      texts.push(line.text);
      line = runner.advance();
    }
    expect(texts).toEqual(['satu', 'dua', 'empat']);
    expect(runner.finished).toBe(true);
    expect(runner.current).toBeNull();
  });

  it('melewati baris yang syaratnya tidak terpenuhi', () => {
    const runner = new DialogueRunner(DEF, state);
    runner.start();
    expect(runner.advance()?.text).toBe('dua');
    expect(runner.advance()?.text).toBe('empat');
  });

  it('memasukkan baris bersyarat bila syaratnya terpenuhi', () => {
    const s = state();
    s.flags.rahasia = true;
    const runner = new DialogueRunner(DEF, () => s);
    runner.start();
    runner.advance();
    expect(runner.advance()?.text).toBe('tiga');
  });

  it('menilai syarat saat baris tiba, sehingga efek baris sebelumnya ikut dihitung', () => {
    const s = state();
    const def: DialogueDef = {
      id: 'berantai',
      lines: [
        { speaker: 'arka', text: 'a', effects: [{ type: 'flag', flag: 'buka' }] },
        { speaker: 'arka', text: 'b', when: { flags: ['buka'] } },
      ],
    };
    const runner = new DialogueRunner(def, () => s, (l) => {
      for (const e of l.effects ?? []) if (e.type === 'flag') s.flags[e.flag] = true;
    });
    runner.start();
    expect(runner.advance()?.text).toBe('b');
  });

  it('advance setelah selesai tidak memanggil pemberitahuan lagi', () => {
    let count = 0;
    const runner = new DialogueRunner({ id: 'x', lines: [{ speaker: 'arka', text: 'a' }] }, state, () => count++);
    runner.start();
    expect(runner.advance()).toBeNull();
    expect(runner.advance()).toBeNull();
    expect(count).toBe(1);
  });

  it('dialog tanpa baris yang memenuhi syarat langsung selesai', () => {
    const def: DialogueDef = { id: 'kosong', lines: [{ speaker: 'arka', text: 'x', when: { flags: ['tidak_ada'] } }] };
    const runner = new DialogueRunner(def, state);
    expect(runner.start()).toBeNull();
    expect(runner.finished).toBe(true);
  });

  it('advance sebelum start sama dengan start', () => {
    const runner = new DialogueRunner(DEF, state);
    expect(runner.advance()?.text).toBe('satu');
  });

  it('melaporkan posisi baris', () => {
    const runner = new DialogueRunner(DEF, state);
    runner.start();
    expect(runner.position).toEqual({ index: 1, total: 4 });
    runner.advance();
    expect(runner.position.index).toBe(2);
  });
});
