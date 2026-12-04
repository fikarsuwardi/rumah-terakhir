import { describe, expect, it } from 'vitest';
import { AUDIO_MAP } from '../src/audio/data';
import { ACCUSATION_RIGHT_FLAG, accuseView, resolveAccusation } from '../src/core/accusation';
import { BALANCE, suspicionLabel } from '../src/core/balance';
import { CONTENT, RAW_CONTENT } from '../src/core/content';
import { evaluateEnding } from '../src/core/ending';
import { parseSave, serialize } from '../src/core/save';
import { BONUS_FLAG } from '../src/core/truth';
import { finishDialogues } from './helpers';
import { BAB4_STEPS, newGame, startBab4, type Game } from './playthrough';

function afterBab4(): Game {
  const game = startBab4();
  for (const step of BAB4_STEPS) step.run(game);
  return game;
}

/** Bukti terkuat ke Bima yang bisa dipilih pemain: 3 + 2 = 5, di atas ambang dukungan 4. */
const STRONG = ['permohonan_bima', 'buku_jaga_tahunan'];

describe('panel Tersangka: tampilan kualitatif', () => {
  it('nama Bima tersembunyi sampai Arka tahu siapa B, dan angka kecurigaan tidak pernah tampil', () => {
    const game = startBab4();
    const view = game.session.accuseView();
    expect(view.suspects.map((s) => s.id)).toEqual(['raka', 'bima', 'pak_hadi']);
    const bima = view.suspects.find((s) => s.id === 'bima');
    expect(bima).toMatchObject({ known: false, name: 'Penulis surat B', suspicion: '', notes: [] });
    expect(JSON.stringify(view)).not.toMatch(/\b(11|14)\b/);
    for (const s of view.suspects.filter((x) => x.known)) expect(s.suspicion).toBe(suspicionLabel(game.session.state.suspicion[s.id]));
  });

  it('setelah dokumen adopsi, Bima punya nama dan catatan yang tumbuh seiring bukti', () => {
    const game = startBab4();
    BAB4_STEPS[0].run(game);
    BAB4_STEPS[1].run(game);
    BAB4_STEPS[2].run(game);
    const bima = game.session.accuseView().suspects.find((s) => s.id === 'bima');
    expect(bima).toMatchObject({ known: true, name: 'Bima' });
    expect(bima?.notes.length).toBeGreaterThanOrEqual(3);
    BAB4_STEPS[3].run(game);
    BAB4_STEPS[4].run(game);
    const final = game.session.accuseView().suspects.find((s) => s.id === 'bima');
    expect(final?.notes.length).toBe(4);
    expect(final?.suspicion).toBe(suspicionLabel(14));
  });

  it('Raka punya catatan yang tidak menyimpulkan apa pun tentang keterlibatannya', () => {
    const game = afterBab4();
    const raka = game.session.accuseView().suspects.find((s) => s.id === 'raka');
    expect(raka?.notes.length).toBeGreaterThanOrEqual(3);
    const text = (raka?.notes ?? []).join(' ').toLowerCase();
    expect(text).not.toContain('bersalah');
    expect(text).not.toContain('tidak bersalah');
    expect(text).toContain('apa yang ia tulis tidak ada di tangan arka');
  });

  it('titik perhatian di HUD menyala hanya bila Bima sudah diketahui, melewati ambang, dan belum disebut', () => {
    const early = startBab4();
    expect(early.session.accuseView().attention).toBe(false);
    const game = afterBab4();
    expect(game.session.accuseView().attention).toBe(true);
    game.session.accuseWith('bima', STRONG);
    finishDialogues(game.session);
    expect(game.session.accuseView().attention).toBe(false);
  });
});

describe('aksi tuduhan', () => {
  it('menuduh Raka dengan bukti rekayasa salah: kebenaran turun 20, tercatat, rumah menjawab dengan dialog', () => {
    const game = afterBab4();
    const { session, events } = game;
    const truth = session.state.truth;
    const outcome = session.accuseWith('raka', ['catatan_rak_pisau', 'laci_kamar_raka']);
    expect(outcome).toEqual({ kind: 'salah', suspect: 'raka', truthDelta: -BALANCE.wrongAccusePenalty });
    expect(session.state.truth).toBe(truth - BALANCE.wrongAccusePenalty);
    expect(session.state.accusation).toBe('raka');
    expect(session.state.accusations).toEqual(['raka']);
    expect(session.state.flags['accused:raka']).toBe(true);
    expect(events).toContain('accuse:raka');
    expect(session.dialogue?.def.id).toBe('tuduh_raka_salah');
    finishDialogues(session);
    // Tidak mengunci apa pun: bukti, kecurigaan, dan akses tuduhan lain tetap utuh.
    expect(session.locked).toBe(false);
    expect(session.state.suspicion.raka).toBe(11);
    expect(session.state.flags[ACCUSATION_RIGHT_FLAG]).toBeUndefined();
  });

  it('tuduhan salah pada orang yang sama tidak bisa diulang untuk menghukum lagi', () => {
    const game = afterBab4();
    const { session } = game;
    session.accuseWith('raka', ['catatan_rak_pisau']);
    finishDialogues(session);
    const truth = session.state.truth;
    expect(session.accuseWith('raka', ['laci_kamar_raka']).kind).toBe('sudah');
    expect(session.state.truth).toBe(truth);
    expect(session.state.accusations).toEqual(['raka']);
  });

  it('menuduh Pak Hadi juga salah, dengan tanggapan rumah sendiri', () => {
    const game = afterBab4();
    const { session } = game;
    const outcome = session.accuseWith('pak_hadi', ['catatan_ronda_hadi']);
    expect(outcome.kind).toBe('salah');
    expect(session.dialogue?.def.id).toBe('tuduh_pak_hadi_salah');
    finishDialogues(session);
    expect(session.state.accusation).toBe('pak_hadi');
  });

  it('tanpa bukti, bukti yang tidak dimiliki, atau nama yang belum diketahui tidak mengubah apa pun', () => {
    const game = startBab4();
    const { session } = game;
    const snapshot = JSON.stringify(session.state);
    expect(session.accuseWith('raka', []).kind).toBe('tanpa_bukti');
    expect(session.accuseWith('raka', ['bukti_hantu', 'kesaksian_pak_hadi']).kind).toBe('tanpa_bukti');
    expect(session.accuseWith('bima', ['catatan_ronda_hadi']).kind).toBe('tidak_dikenal');
    expect(JSON.stringify(session.state)).toBe(snapshot);
    expect(session.dialogue).toBeNull();
  });

  it('tuduhan ke Bima sebelum cukup bukti tidak dihukum dan tidak tercatat, pemain boleh mencoba lagi', () => {
    const game = startBab4();
    BAB4_STEPS[0].run(game);
    BAB4_STEPS[2].run(game);
    const { session } = game;
    // Baru kesaksian Pak Hadi, dokumen adopsi, dan permohonan: kecurigaan Bima 4 + 2 + 1 + 3 = 10.
    expect(session.state.suspicion.bima).toBeGreaterThanOrEqual(BALANCE.bimaProofThreshold);
    // Bukti yang dipilih terlalu lemah (hanya 1 poin ke Bima): belum cukup.
    const before = JSON.stringify(session.state);
    expect(session.accuseWith('bima', ['dokumen_adopsi']).kind).toBe('belum_cukup');
    expect(JSON.stringify(session.state)).toBe(before);
    expect(session.state.accusation).toBeNull();
    expect(session.dialogue).toBeNull();
    // Bukti yang belum dimiliki diabaikan (buku jaga belum ditemukan): permohonan saja bernilai 3.
    expect(session.accuseWith('bima', STRONG).kind).toBe('belum_cukup');
    // Dengan kesaksian Pak Hadi di samping permohonan (3 + 2), tuduhan itu diterima.
    expect(session.accuseWith('bima', ['permohonan_bima', 'kesaksian_pak_hadi']).kind).toBe('benar');
  });

  it('kecurigaan di bawah ambang menolak tuduhan ke Bima meskipun bukti yang dipilih kuat', () => {
    const game = startBab4();
    const { session } = game;
    // Nama Bima dibuka tanpa bukti: kecurigaan awal 4, masih di bawah 8.
    session.state.flags.bima_diketahui = true;
    session.state.evidence.push(...STRONG);
    expect(session.state.suspicion.bima).toBeLessThan(BALANCE.bimaProofThreshold);
    expect(session.accuseWith('bima', STRONG).kind).toBe('belum_cukup');
    expect(session.state.accusations).toEqual([]);
  });

  it('tuduhan benar ke Bima: kebenaran naik 5 sekali, tercatat, dan rumah menanggapi dengan suara jauh', () => {
    const game = afterBab4();
    const { session, events, silences, plays } = game;
    const truth = session.state.truth;
    const outcome = session.accuseWith('bima', STRONG);
    expect(outcome).toEqual({ kind: 'benar', suspect: 'bima', truthDelta: BALANCE.rightAccuseBonus });
    expect(session.state.truth).toBe(truth + BALANCE.rightAccuseBonus);
    expect(session.state.accusation).toBe('bima');
    expect(session.state.flags[ACCUSATION_RIGHT_FLAG]).toBe(true);
    expect(session.state.flags[BONUS_FLAG]).toBe(true);
    expect(events).toContain('accuse:bima');
    expect(session.dialogue?.def.id).toBe('tuduh_bima_benar');
    finishDialogues(session);
    expect(session.locked).toBe(false);
    // Keheningan 3 detik, lalu kunci diputar jauh: tanpa sosok atau serangan.
    expect(silences).toContain(3);
    expect(plays.some((p) => p.sound === 'kunci_putar' && p.direction === 'jauh')).toBe(true);
    // Ending memang masih menunggu keputusan akhir (Bab 6).
    expect(evaluateEnding(session.state, CONTENT.evidence).id).toBe('rumah_menang');
    // Mengulang tidak menggandakan hadiah.
    expect(session.accuseWith('bima', STRONG).kind).toBe('sudah');
    expect(session.state.truth).toBe(truth + BALANCE.rightAccuseBonus);
  });

  it('Bima boleh ditegaskan ulang bila nama terakhir di berkas sudah berpindah, tanpa hadiah kedua', () => {
    const game = afterBab4();
    const { session } = game;
    expect(session.accuseWith('bima', STRONG).kind).toBe('benar');
    finishDialogues(session);
    expect(session.accuseWith('pak_hadi', ['catatan_ronda_hadi']).kind).toBe('salah');
    finishDialogues(session);
    expect(session.state.accusation).toBe('pak_hadi');
    expect(accuseView(session.state, CONTENT).suspects.find((s) => s.id === 'bima')?.accused).toBe(false);
    const truth = session.state.truth;
    const outcome = session.accuseWith('bima', STRONG);
    expect(outcome).toEqual({ kind: 'benar', suspect: 'bima', truthDelta: 0 });
    finishDialogues(session);
    expect(session.state.accusation).toBe('bima');
    expect(session.state.truth).toBe(truth);
    expect(accuseView(session.state, CONTENT).suspects.find((s) => s.id === 'bima')?.accused).toBe(true);
    expect(session.accuseWith('bima', STRONG).kind).toBe('sudah');
  });

  it('salah tuduh dulu lalu benar: kebenaran akhirnya tetap lebih rendah dari yang langsung benar', () => {
    const lucky = afterBab4();
    lucky.session.accuseWith('bima', STRONG);
    finishDialogues(lucky.session);
    const wrongFirst = afterBab4();
    wrongFirst.session.accuseWith('raka', ['catatan_rak_pisau']);
    finishDialogues(wrongFirst.session);
    wrongFirst.session.accuseWith('bima', STRONG);
    finishDialogues(wrongFirst.session);
    expect(wrongFirst.session.state.truth).toBe(lucky.session.state.truth - BALANCE.wrongAccusePenalty);
    expect(wrongFirst.session.state.accusations).toEqual(['raka', 'bima']);
    // Kedua jalur sampai pada tuduhan terakhir ke Bima, yang dibaca oleh ending.
    expect(wrongFirst.session.state.accusation).toBe('bima');
  });

  it('tidak bisa menuduh selama dialog berjalan', () => {
    const game = afterBab4();
    game.session.startDialogue('tuduh_raka_salah');
    expect(game.session.locked).toBe(true);
    expect(game.session.accuseWith('bima', STRONG).kind).toBe('tidak_bisa');
    finishDialogues(game.session);
    expect(game.session.accuseWith('bima', STRONG).kind).toBe('benar');
  });

  it('bukti yang dipilih dibatasi empat dan bukti ganda dihitung sekali', () => {
    const game = afterBab4();
    const state = game.session.state;
    const probe = resolveAccusation(JSON.parse(JSON.stringify(state)), CONTENT, 'bima', [
      'permohonan_bima',
      'permohonan_bima',
      'permohonan_bima',
      'permohonan_bima',
      'permohonan_bima',
    ]);
    // Satu bukti bernilai 3 saja tidak cukup (minimal 4).
    expect(probe.kind).toBe('belum_cukup');
  });

  it('tuduhan tersimpan dalam simpanan dan dilanjutkan dengan benar', () => {
    const game = afterBab4();
    game.session.accuseWith('raka', ['catatan_rak_pisau']);
    finishDialogues(game.session);
    game.session.accuseWith('bima', STRONG);
    finishDialogues(game.session);
    const parsed = parseSave(serialize(game.session.state, 3), CONTENT);
    if (!parsed.ok) throw new Error(parsed.error);
    expect(parsed.state.accusation).toBe('bima');
    expect(parsed.state.accusations).toEqual(['raka', 'bima']);
    const resumed = newGame(parsed.state);
    resumed.session.resume();
    // Setelah Bab 4 simpanan ada di Bab 5, jadi pembuka bab berjalan lebih dulu dan mengunci tuduhan.
    finishDialogues(resumed.session);
    expect(resumed.session.accuseView().suspects.filter((s) => s.accused).map((s) => s.id)).toEqual(['raka', 'bima']);
    expect(resumed.session.accuseWith('bima', STRONG).kind).toBe('sudah');
  });
});

describe('data panel Tersangka', () => {
  it('tiga tersangka, dialog tanggapan ada, dan pesan lengkap', () => {
    const spec = CONTENT.suspects;
    expect(spec.suspects.map((s) => s.id)).toEqual(['raka', 'bima', 'pak_hadi']);
    for (const s of spec.suspects) {
      if (s.id === 'bima') expect(s.rightDialogue).toBe('tuduh_bima_benar');
      else expect(s.wrongDialogue, s.id).toBeTruthy();
    }
    for (const text of Object.values(spec.messages)) expect(text.length).toBeGreaterThan(20);
    expect(RAW_CONTENT.suspects.suspects).toHaveLength(3);
  });

  it('tanggapan rumah mematuhi aturan suara: peristiwa accuse ada di peta dan pelan', () => {
    for (const id of ['accuse:raka', 'accuse:bima', 'accuse:pak_hadi']) {
      const entry = AUDIO_MAP.events[id];
      expect(entry, id).toBeTruthy();
      for (const step of entry.steps) {
        if (step.type === 'play') expect(step.volume, id).toBeLessThanOrEqual(0.5);
        else {
          expect(step.duration, id).toBeGreaterThanOrEqual(2);
          expect(step.duration, id).toBeLessThanOrEqual(3);
        }
      }
    }
  });

  it('tampilan tidak membocorkan bukti mana yang menunjuk siapa', () => {
    const game = afterBab4();
    const text = JSON.stringify(accuseView(game.session.state, CONTENT));
    expect(text).not.toContain('leads');
    expect(text).not.toContain('"truth"');
  });
});
