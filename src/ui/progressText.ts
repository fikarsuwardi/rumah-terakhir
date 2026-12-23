/** Kalimat hitungan bukti bab ini, dipakai panel Bukti dan Berkas kasus. */
import { L } from '../i18n/lang';
import type { ChapterProgress } from '../core/progress';

export function progressLines(p: ChapterProgress): string[] {
  const left = p.total - p.found;
  if (left === 0) return [L(`Bab ${p.chapter}: semua ${p.total} bukti sudah ditemukan.`, `Chapter ${p.chapter}: all ${p.total} pieces of evidence found.`)];
  const lines = [L(`Bab ${p.chapter}: ${p.found} dari ${p.total} bukti ditemukan. Masih ada ${left} lagi.`, `Chapter ${p.chapter}: ${p.found} of ${p.total} pieces of evidence found. ${left} still missing.`)];
  if (p.rooms.length > 0) lines.push(`${L('Masih ada yang bisa ditemukan di', 'There is still something to find in')}: ${p.rooms.join(', ')}.`);
  if (p.unvisited > 0) lines.push(L(`${p.unvisited} ada di ruangan yang belum kamu masuki.`, `${p.unvisited} in rooms you have not entered yet.`));
  if (p.later > 0) lines.push(L(`${p.later} baru terbuka setelah langkah lain.`, `${p.later} will only appear after another step.`));
  return lines;
}
