import { readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * Aturan pemilik proyek: tidak boleh ada em dash atau en dash di mana pun (cerita, UI, dokumen,
 * komentar, pesan). Tes ini memindai semua berkas teks proyek. Karakternya ditulis lewat kode
 * Unicode supaya berkas ini sendiri tidak melanggar aturan.
 */
const EM_DASH = String.fromCharCode(0x2014);
const EN_DASH = String.fromCharCode(0x2013);

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const SKIP_DIRS = new Set(['node_modules', 'dist', '.git', '.vite', 'coverage']);
const TEXT_EXT = new Set(['.ts', '.js', '.mjs', '.cjs', '.json', '.md', '.css', '.html', '.svg', '.txt', '.yml', '.yaml', '']);

function walk(dir: string, out: string[]): void {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    const info = statSync(full);
    if (info.isDirectory()) {
      if (!SKIP_DIRS.has(name)) walk(full, out);
    } else if (TEXT_EXT.has(extname(name)) && name !== '.DS_Store') {
      out.push(full);
    }
  }
}

describe('aturan tanpa em dash dan en dash', () => {
  const files: string[] = [];
  walk(ROOT, files);

  it('memindai berkas proyek (bukan folder kosong)', () => {
    expect(files.length).toBeGreaterThan(20);
    const rel = files.map((f) => relative(ROOT, f));
    expect(rel).toContain('package.json');
    expect(rel.some((f) => f.startsWith('story'))).toBe(true);
    expect(rel.some((f) => f.startsWith('docs'))).toBe(true);
  });

  it('tidak ada karakter terlarang di berkas teks mana pun', () => {
    const offenders: string[] = [];
    for (const file of files) {
      const lines = readFileSync(file, 'utf8').split('\n');
      lines.forEach((line, i) => {
        if (line.includes(EM_DASH) || line.includes(EN_DASH)) offenders.push(`${relative(ROOT, file)}:${i + 1}`);
      });
    }
    expect(offenders).toEqual([]);
  });

  it('pemindai sungguh mendeteksi karakter terlarang (bukan lolos karena salah cari)', () => {
    const sample = `kata ${EM_DASH} kata dan ${EN_DASH} lagi`;
    expect(sample.includes(EM_DASH)).toBe(true);
    expect(sample.includes(EN_DASH)).toBe(true);
    expect('kata - biasa'.includes(EM_DASH) || 'kata - biasa'.includes(EN_DASH)).toBe(false);
  });
});
