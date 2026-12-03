/**
 * Pelari dialog: maju baris demi baris, melewati baris yang syaratnya tidak terpenuhi, dan memberi
 * tahu pemanggil setiap kali sebuah baris mulai tampil (supaya efek baris itu bisa dijalankan).
 * Tidak tahu apa pun soal UI.
 */
import { checkCondition } from './condition';
import type { DialogueDef, DialogueLine, GameState } from './types';

export class DialogueRunner {
  private index = -1;
  private line: DialogueLine | null = null;
  private done = false;
  private started = false;

  constructor(
    readonly def: DialogueDef,
    private readonly getState: () => GameState,
    private readonly onLine: (line: DialogueLine) => void = () => undefined,
  ) {}

  /** Baris yang sedang tampil, atau null bila belum mulai atau sudah selesai. */
  get current(): DialogueLine | null {
    return this.line;
  }

  get finished(): boolean {
    return this.done;
  }

  /** Posisi untuk indikator (nomor baris saat ini, 1 sampai total baris dalam berkas). */
  get position(): { index: number; total: number } {
    return { index: Math.max(0, this.index) + 1, total: this.def.lines.length };
  }

  /** Menampilkan baris pertama yang memenuhi syarat. Memanggil lagi tidak melakukan apa-apa. */
  start(): DialogueLine | null {
    if (this.started) return this.line;
    this.started = true;
    return this.moveNext();
  }

  /** Maju ke baris berikutnya. Mengembalikan null bila dialog selesai. */
  advance(): DialogueLine | null {
    if (!this.started) return this.start();
    if (this.done) return null;
    return this.moveNext();
  }

  private moveNext(): DialogueLine | null {
    while (this.index + 1 < this.def.lines.length) {
      this.index += 1;
      const candidate = this.def.lines[this.index];
      if (!checkCondition(candidate.when, this.getState())) continue;
      this.line = candidate;
      this.onLine(candidate);
      return candidate;
    }
    this.line = null;
    this.done = true;
    return null;
  }
}
