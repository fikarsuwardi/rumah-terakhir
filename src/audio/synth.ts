/**
 * Sintesis semua suara sekali-bunyi dengan Web Audio, tanpa berkas audio dan tanpa aset berlisensi.
 * Tiap pembangun menjadwalkan simpul pada waktu mulai `t`, menyambungkannya ke `out`, dan
 * mengembalikan durasi alaminya (detik). `rate` menggeser nada dan mempercepat atau memperlambat
 * suara. Memakai BaseAudioContext supaya bisa dirender ke OfflineAudioContext untuk diperiksa.
 *
 * Semua suara sengaja lembut: serangan tidak tajam, tidak ada ledakan, dan puncak amplitudo
 * dibatasi lagi oleh volume langkah di peta event dan pembatas di engine.
 */
import type { SoundId } from './types';

export interface SynthEnv {
  ctx: BaseAudioContext;
  noise: AudioBuffer;
}

type Builder = (env: SynthEnv, out: AudioNode, t: number, rate: number) => number;

const EPS = 0.0001;

/** Buffer derau putih yang dipakai bersama oleh semua suara dan ambience. */
export function createNoiseBuffer(ctx: BaseAudioContext, seconds = 3): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

/** Selubung amplitudo: naik, tahan, turun (eksponensial, tanpa klik). */
function envelope(param: AudioParam, t: number, peak: number, attack: number, hold: number, release: number): void {
  const top = Math.max(peak, EPS);
  param.setValueAtTime(EPS, t);
  param.exponentialRampToValueAtTime(top, t + attack);
  param.setValueAtTime(top, t + attack + hold);
  param.exponentialRampToValueAtTime(EPS, t + attack + hold + release);
}

function noiseSource(env: SynthEnv, t: number, dur: number): AudioBufferSourceNode {
  const src = env.ctx.createBufferSource();
  src.buffer = env.noise;
  src.loop = true;
  src.start(t, Math.random() * Math.max(0.1, env.noise.duration - 0.2));
  src.stop(t + dur);
  return src;
}

interface BurstOptions {
  dur: number;
  type: BiquadFilterType;
  freq: number;
  freqEnd?: number;
  q?: number;
  peak: number;
  attack?: number;
}

/** Hembusan derau yang disaring (gesekan, klik, napas, bisikan). */
function burst(env: SynthEnv, out: AudioNode, t: number, o: BurstOptions): void {
  const { ctx } = env;
  const src = noiseSource(env, t, o.dur + 0.05);
  const filter = ctx.createBiquadFilter();
  filter.type = o.type;
  filter.Q.value = o.q ?? 1;
  filter.frequency.setValueAtTime(o.freq, t);
  if (o.freqEnd) filter.frequency.exponentialRampToValueAtTime(o.freqEnd, t + o.dur);
  const gain = ctx.createGain();
  const attack = Math.min(o.attack ?? 0.01, o.dur * 0.6);
  envelope(gain.gain, t, o.peak, attack, 0, o.dur - attack);
  src.connect(filter).connect(gain).connect(out);
}

interface ToneOptions {
  type: OscillatorType;
  f0: number;
  f1?: number;
  dur: number;
  peak: number;
  attack?: number;
  filterHz?: number;
}

/** Nada tunggal dengan luncuran frekuensi (dentum, derit, dengung). */
function tone(env: SynthEnv, out: AudioNode, t: number, o: ToneOptions): OscillatorNode {
  const { ctx } = env;
  const osc = ctx.createOscillator();
  osc.type = o.type;
  osc.frequency.setValueAtTime(o.f0, t);
  if (o.f1) osc.frequency.exponentialRampToValueAtTime(o.f1, t + o.dur);
  const gain = ctx.createGain();
  const attack = Math.min(o.attack ?? 0.005, o.dur * 0.6);
  envelope(gain.gain, t, o.peak, attack, 0, o.dur - attack);
  let tail: AudioNode = osc;
  if (o.filterHz) {
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = o.filterHz;
    osc.connect(lp);
    tail = lp;
  }
  tail.connect(gain).connect(out);
  osc.start(t);
  osc.stop(t + o.dur + 0.05);
  return osc;
}

/** Dentum rendah (langkah, ketukan, pintu menutup). */
function thump(env: SynthEnv, out: AudioNode, t: number, f0: number, f1: number, dur: number, peak: number): void {
  tone(env, out, t, { type: 'sine', f0, f1, dur, peak, attack: 0.006 });
  burst(env, out, t, { dur: dur * 0.55, type: 'lowpass', freq: f0 * 5, q: 0.7, peak: peak * 0.55, attack: 0.004 });
}

/** Derit kayu atau engsel: gigi gergaji lambat melewati penyaring beresonansi. */
function creak(env: SynthEnv, out: AudioNode, t: number, rate: number, dur: number, pitch: number, peak: number): void {
  const { ctx } = env;
  const osc = ctx.createOscillator();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(pitch * rate, t);
  osc.frequency.exponentialRampToValueAtTime(pitch * 0.62 * rate, t + dur);
  const wobble = ctx.createOscillator();
  wobble.frequency.value = 6.5;
  const wobbleDepth = ctx.createGain();
  wobbleDepth.gain.value = pitch * 0.04 * rate;
  wobble.connect(wobbleDepth).connect(osc.frequency);
  const band = ctx.createBiquadFilter();
  band.type = 'bandpass';
  band.Q.value = 9;
  band.frequency.setValueAtTime(520 * rate, t);
  band.frequency.exponentialRampToValueAtTime(330 * rate, t + dur);
  const gain = ctx.createGain();
  envelope(gain.gain, t, peak, dur * 0.12, dur * 0.45, dur * 0.4);
  osc.connect(band).connect(gain).connect(out);
  osc.start(t);
  wobble.start(t);
  osc.stop(t + dur + 0.05);
  wobble.stop(t + dur + 0.05);
  burst(env, out, t + dur * 0.1, { dur: dur * 0.4, type: 'bandpass', freq: 1800 * rate, q: 3, peak: peak * 0.18, attack: 0.1 });
}

interface VoiceOptions {
  f0: number;
  f0End: number;
  dur: number;
  peak: number;
  f1: number;
  f2: number;
  vibrato?: number;
  attack?: number;
  hold?: number;
}

/** Suara anak: sumber bergigi gergaji melewati dua forman, ditambah napas. Sengaja tidak jelas. */
function voice(env: SynthEnv, out: AudioNode, t: number, o: VoiceOptions): void {
  const { ctx } = env;
  const osc = ctx.createOscillator();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(o.f0, t);
  osc.frequency.linearRampToValueAtTime(o.f0End, t + o.dur);
  if (o.vibrato) {
    const lfo = ctx.createOscillator();
    lfo.frequency.value = o.vibrato;
    const depth = ctx.createGain();
    depth.gain.value = o.f0 * 0.035;
    lfo.connect(depth).connect(osc.frequency);
    lfo.start(t);
    lfo.stop(t + o.dur + 0.05);
  }
  const mix = ctx.createGain();
  const attack = o.attack ?? Math.min(0.03, o.dur * 0.3);
  envelope(mix.gain, t, o.peak, attack, o.hold ?? o.dur * 0.3, Math.max(0.02, o.dur - attack - (o.hold ?? o.dur * 0.3)));
  for (const [freq, q, level] of [[o.f1, 6, 1], [o.f2, 8, 0.55]] as const) {
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    filter.Q.value = q;
    const lv = ctx.createGain();
    lv.gain.value = level;
    osc.connect(filter).connect(lv).connect(mix);
  }
  mix.connect(out);
  osc.start(t);
  osc.stop(t + o.dur + 0.05);
  burst(env, out, t, { dur: o.dur, type: 'bandpass', freq: o.f2, q: 1.2, peak: o.peak * 0.18, attack: attack });
}

/** Satu suku kata dalam suara telepon: pitch awal dan akhir (Hz), forman, durasi, jeda sesudahnya. */
type Syllable = readonly [f0: number, f0End: number, f1: number, f2: number, dur: number, gap: number];

/**
 * Suara anak yang bicara lewat telepon: rangkaian suku kata (vokal berforman) yang melewati
 * penyaring jalur telepon dan desis halus. Sengaja tidak membentuk kata yang bisa dipahami; kalimatnya
 * ada di teks dialog. Berakhir menggantung (nada naik) seperti kalimat yang belum selesai.
 */
const TELEPON_ANAK: readonly Syllable[] = [
  [330, 360, 760, 1300, 0.16, 0.05],
  [350, 330, 520, 2000, 0.2, 0.22],
  [340, 365, 760, 1250, 0.16, 0.05],
  [360, 335, 520, 1950, 0.2, 0.3],
  [345, 330, 430, 900, 0.17, 0.04],
  [335, 345, 520, 1700, 0.2, 0.04],
  [350, 335, 480, 800, 0.2, 0.26],
  [340, 350, 700, 1250, 0.15, 0.04],
  [355, 345, 330, 2400, 0.16, 0.04],
  [345, 365, 700, 1300, 0.14, 0.12],
  [350, 335, 330, 800, 0.17, 0.04],
  [335, 345, 760, 1200, 0.16, 0.04],
  [345, 330, 480, 1800, 0.2, 0.25],
  [345, 372, 350, 800, 0.2, 0.04],
  [370, 395, 760, 1250, 0.22, 0.1],
];

/** Kalimat kedua yang lebih pendek (dua suku kata dan satu yang terpotong): kalimat yang tidak selesai. */
const TELEPON_ANAK_PUTUS: readonly Syllable[] = [
  [345, 360, 700, 1250, 0.17, 0.05],
  [350, 335, 480, 1900, 0.2, 0.26],
  [340, 372, 350, 800, 0.22, 0.0],
];

/** Memutar rangkaian suku kata lewat penyaring jalur telepon (320 sampai 3200 Hz) dengan desis halus. */
function phoneVoice(env: SynthEnv, out: AudioNode, t: number, rate: number, syllables: readonly Syllable[]): number {
  const { ctx } = env;
  const line = ctx.createGain();
  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 320;
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 3200;
  line.connect(hp).connect(lp).connect(out);

  let at = 0;
  for (const [f0, f0End, f1, f2, dur, gap] of syllables) {
    voice(env, line, t + at, {
      f0: f0 * rate,
      f0End: f0End * rate,
      dur: dur / rate,
      peak: 0.42,
      f1,
      f2,
      vibrato: 5,
      attack: 0.025,
      hold: (dur * 0.35) / rate,
    });
    at += (dur + gap) / rate;
  }
  // Desis jalur di bawah suara.
  burst(env, line, t, { dur: at + 0.2, type: 'bandpass', freq: 1800, q: 0.7, peak: 0.07, attack: 0.1 });
  return at + 0.2;
}

/** Vokal untuk suara bicara dari kaset: forman pertama dan kedua (Hz) untuk a, i, u, e, o. */
const VOWELS: readonly (readonly [f1: number, f2: number])[] = [
  [700, 1220],
  [300, 2300],
  [320, 800],
  [530, 1840],
  [570, 840],
];

interface TapeVoiceOptions {
  /** Nada dasar suara (Hz). */
  f0: number;
  /** Pengali forman: kurang dari 1 untuk suara berat, lebih dari 1 untuk suara anak. */
  formant: number;
  /** Rentang jumlah suku kata (kalimat pendek sampai panjang). */
  syllables: readonly [min: number, max: number];
  peak: number;
  /** Batas bawah penyaring (Hz). Default 200. */
  hp?: number;
  /** Batas atas penyaring (Hz). Default 3600. Lebih rendah berarti lebih teredam, seperti terdengar lewat dinding. */
  lp?: number;
  /** Desis pita. Default ada. Suara ingatan rumah tidak berpita, jadi tanpa desis. */
  hiss?: boolean;
}

/**
 * Suara orang bicara di kaset tua: rangkaian suku kata berforman yang sengaja tidak membentuk
 * kata (kalimatnya ada di teks subtitle), melewati penyaring pita (200 sampai 3600 Hz) dengan desis.
 * Suku kata dan jeda diacak tiap kali supaya pemutaran ulang tidak identik.
 */
function tapeVoice(env: SynthEnv, out: AudioNode, t: number, rate: number, o: TapeVoiceOptions): number {
  const { ctx } = env;
  const tape = ctx.createGain();
  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = o.hp ?? 200;
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = o.lp ?? 3600;
  tape.connect(hp).connect(lp).connect(out);

  const count = o.syllables[0] + Math.floor(Math.random() * (o.syllables[1] - o.syllables[0] + 1));
  let at = 0;
  for (let i = 0; i < count; i++) {
    const [f1, f2] = VOWELS[Math.floor(Math.random() * VOWELS.length)];
    const dur = (0.09 + Math.random() * 0.11) / rate;
    // Nada turun pelan sepanjang kalimat, seperti orang yang bicara dengan tenang.
    const f0 = o.f0 * rate * (1 - 0.12 * (i / count)) * (1 + (Math.random() - 0.5) * 0.1);
    voice(env, tape, t + at, {
      f0,
      f0End: f0 * (0.94 + Math.random() * 0.1),
      dur,
      peak: o.peak,
      f1: f1 * o.formant,
      f2: f2 * o.formant,
      vibrato: 4.5,
      attack: 0.02,
      hold: dur * 0.4,
    });
    at += dur + (i % 3 === 2 ? 0.16 + Math.random() * 0.14 : 0.025 + Math.random() * 0.05) / rate;
  }
  if (o.hiss !== false) burst(env, tape, t, { dur: at + 0.15, type: 'highpass', freq: 3200, q: 0.5, peak: 0.05, attack: 0.05 });
  return at + 0.15;
}

const SOUNDS: Record<SoundId, Builder> = {
  langkah_jauh(env, out, t, rate) {
    let at = 0;
    for (let i = 0; i < 4; i++) {
      if (i > 0) at += (0.58 + Math.random() * 0.14) / rate;
      thump(env, out, t + at, 85 * rate, 45 * rate, 0.14 / rate, 0.8 * (1 - i * 0.1));
    }
    return at + 0.25 / rate;
  },

  kursi_geser(env, out, t, rate) {
    burst(env, out, t, { dur: 0.6 / rate, type: 'bandpass', freq: 900 * rate, freqEnd: 380 * rate, q: 2.5, peak: 0.7, attack: 0.08 });
    tone(env, out, t, { type: 'sawtooth', f0: 62 * rate, f1: 48 * rate, dur: 0.6 / rate, peak: 0.25, attack: 0.1, filterHz: 260 });
    thump(env, out, t + 0.66 / rate, 110 * rate, 70 * rate, 0.12 / rate, 0.45);
    return 0.9 / rate;
  },

  ketukan(env, out, t, rate) {
    let at = 0;
    for (const gap of [0, 0.3, 0.32]) {
      at += gap / rate;
      thump(env, out, t + at, 150 * rate, 80 * rate, 0.1 / rate, 0.85);
    }
    return at + 0.2 / rate;
  },

  bisikan(env, out, t, rate) {
    const syllables = 6 + Math.floor(Math.random() * 3);
    let at = 0;
    for (let i = 0; i < syllables; i++) {
      const dur = (0.07 + Math.random() * 0.14) / rate;
      burst(env, out, t + at, { dur, type: 'bandpass', freq: (1800 + Math.random() * 2200) * rate, q: 2.4, peak: 0.3 + Math.random() * 0.25, attack: 0.02 });
      burst(env, out, t + at, { dur, type: 'bandpass', freq: (700 + Math.random() * 500) * rate, q: 3, peak: 0.18, attack: 0.02 });
      at += dur + (0.04 + Math.random() * 0.1) / rate;
    }
    return at + 0.2 / rate;
  },

  tangis_anak(env, out, t, rate) {
    voice(env, out, t, { f0: 430 * rate, f0End: 520 * rate, dur: 1.0 / rate, peak: 0.45, f1: 380, f2: 2300, vibrato: 5.5, attack: 0.18, hold: 0.45 / rate });
    voice(env, out, t + 1.45 / rate, { f0: 470 * rate, f0End: 360 * rate, dur: 0.8 / rate, peak: 0.35, f1: 380, f2: 2200, vibrato: 6, attack: 0.12, hold: 0.25 / rate });
    return 2.4 / rate;
  },

  tawa_anak(env, out, t, rate) {
    let at = 0;
    for (let i = 0; i < 5; i++) {
      voice(env, out, t + at, { f0: (480 - i * 14) * rate, f0End: (430 - i * 14) * rate, dur: 0.11 / rate, peak: 0.5 - i * 0.07, f1: 850, f2: 1500, attack: 0.02, hold: 0.03 / rate });
      at += 0.15 / rate;
    }
    return at + 0.1 / rate;
  },

  napas_anak(env, out, t, rate) {
    burst(env, out, t, { dur: 0.6 / rate, type: 'bandpass', freq: 1300 * rate, freqEnd: 2000 * rate, q: 0.9, peak: 0.5, attack: 0.45 / rate });
    burst(env, out, t + 0.95 / rate, { dur: 0.9 / rate, type: 'bandpass', freq: 1700 * rate, freqEnd: 900 * rate, q: 0.9, peak: 0.45, attack: 0.1 / rate });
    return 1.9 / rate;
  },

  derit_kayu(env, out, t, rate) {
    creak(env, out, t, rate, 1.2 / rate, 95, 0.5);
    return 1.3 / rate;
  },

  pintu_tutup(env, out, t, rate) {
    creak(env, out, t, rate, 1.4 / rate, 88, 0.38);
    thump(env, out, t + 1.45 / rate, 58 * rate, 38 * rate, 0.32 / rate, 0.9);
    burst(env, out, t + 1.62 / rate, { dur: 0.03, type: 'highpass', freq: 2200, q: 0.7, peak: 0.4, attack: 0.002 });
    return 1.9 / rate;
  },

  pintu_terbuka(env, out, t, rate) {
    burst(env, out, t, { dur: 0.03, type: 'highpass', freq: 2200, q: 0.7, peak: 0.4, attack: 0.002 });
    creak(env, out, t + 0.08 / rate, rate, 1.3 / rate, 100, 0.4);
    return 1.5 / rate;
  },

  telepon_diangkat(env, out, t, rate) {
    burst(env, out, t, { dur: 0.025, type: 'highpass', freq: 2500, q: 0.7, peak: 0.45, attack: 0.002 });
    tone(env, out, t + 0.01, { type: 'sine', f0: 200 * rate, f1: 110 * rate, dur: 0.08, peak: 0.45, attack: 0.004 });
    burst(env, out, t + 0.08, { dur: 0.02, type: 'highpass', freq: 2500, q: 0.7, peak: 0.25, attack: 0.002 });
    return 0.3;
  },

  nada_telepon(env, out, t, rate) {
    const { ctx } = env;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 3200;
    const gain = ctx.createGain();
    envelope(gain.gain, t, 0.22, 0.08, 1.9 / rate, 0.3);
    lp.connect(gain).connect(out);
    for (const f of [350, 440]) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = f * rate;
      osc.connect(lp);
      osc.start(t);
      osc.stop(t + 2.5 / rate);
    }
    return 2.4 / rate;
  },

  telepon_sekali(env, out, t, rate) {
    const { ctx } = env;
    const gain = ctx.createGain();
    envelope(gain.gain, t, 0.5, 0.02, 1.0 / rate, 0.2);
    const am = ctx.createGain();
    am.gain.value = 0.5;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 22;
    const lfoDepth = ctx.createGain();
    lfoDepth.gain.value = 0.5;
    lfo.connect(lfoDepth).connect(am.gain);
    for (const f of [1300, 1580]) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = f * rate;
      osc.connect(am);
      osc.start(t);
      osc.stop(t + 1.4 / rate);
    }
    am.connect(gain).connect(out);
    lfo.start(t);
    lfo.stop(t + 1.4 / rate);
    burst(env, out, t, { dur: 0.04, type: 'highpass', freq: 3000, q: 0.7, peak: 0.3, attack: 0.003 });
    return 1.5 / rate;
  },

  tetes_air(env, out, t, rate) {
    const hit = (at: number, peak: number, pitch: number): void => {
      tone(env, out, t + at, { type: 'sine', f0: 1500 * pitch * rate, f1: 620 * pitch * rate, dur: 0.11 / rate, peak, attack: 0.003 });
      burst(env, out, t + at, { dur: 0.03, type: 'bandpass', freq: 2800 * rate, q: 2, peak: peak * 0.35, attack: 0.002 });
    };
    hit(0, 0.5, 1);
    hit(0.2 / rate, 0.16, 0.92);
    hit(0.36 / rate, 0.07, 0.86);
    return 0.6 / rate;
  },

  suara_telepon_anak(env, out, t, rate) {
    return phoneVoice(env, out, t, rate, TELEPON_ANAK);
  },

  suara_telepon_putus(env, out, t, rate) {
    return phoneVoice(env, out, t, rate, TELEPON_ANAK_PUTUS);
  },

  kaset_pria(env, out, t, rate) {
    return tapeVoice(env, out, t, rate, { f0: 112, formant: 0.9, syllables: [9, 14], peak: 0.5 });
  },

  kaset_wanita(env, out, t, rate) {
    return tapeVoice(env, out, t, rate, { f0: 205, formant: 1.1, syllables: [8, 13], peak: 0.45 });
  },

  kaset_anak(env, out, t, rate) {
    return tapeVoice(env, out, t, rate, { f0: 285, formant: 1.25, syllables: [6, 10], peak: 0.4 });
  },

  kaset_putar(env, out, t, rate) {
    burst(env, out, t, { dur: 0.03, type: 'highpass', freq: 2400, q: 0.7, peak: 0.4, attack: 0.002 });
    tone(env, out, t + 0.04, { type: 'sawtooth', f0: 48 * rate, f1: 64 * rate, dur: 0.6 / rate, peak: 0.18, attack: 0.15, filterHz: 260 });
    burst(env, out, t + 0.04, { dur: 0.7 / rate, type: 'highpass', freq: 3600, q: 0.5, peak: 0.1, attack: 0.25 });
    return 0.8 / rate;
  },

  kaset_berhenti(env, out, t, rate) {
    tone(env, out, t, { type: 'sawtooth', f0: 62 * rate, f1: 28 * rate, dur: 0.4 / rate, peak: 0.16, attack: 0.01, filterHz: 260 });
    burst(env, out, t, { dur: 0.3 / rate, type: 'highpass', freq: 3600, q: 0.5, peak: 0.08, attack: 0.01 });
    burst(env, out, t + 0.42 / rate, { dur: 0.03, type: 'highpass', freq: 2400, q: 0.7, peak: 0.35, attack: 0.002 });
    return 0.5 / rate;
  },

  kunci_putar(env, out, t, rate) {
    for (const [at, f] of [[0, 3400], [0.23, 2700]] as const) {
      burst(env, out, t + at / rate, { dur: 0.05, type: 'bandpass', freq: f * rate, q: 6, peak: 0.5, attack: 0.002 });
      tone(env, out, t + at / rate, { type: 'triangle', f0: 1800 * rate, f1: 1300 * rate, dur: 0.05, peak: 0.18, attack: 0.002 });
    }
    burst(env, out, t + 0.1 / rate, { dur: 0.12 / rate, type: 'bandpass', freq: 900 * rate, q: 2, peak: 0.1, attack: 0.03 });
    return 0.4 / rate;
  },

  kertas(env, out, t, rate) {
    // Gesekan kertas lembut: dua embusan derau halus, yang kedua lebih pendek.
    burst(env, out, t, { dur: 0.32 / rate, type: 'bandpass', freq: 3000 * rate, freqEnd: 1700 * rate, q: 0.9, peak: 0.32, attack: 0.07 });
    burst(env, out, t + 0.12 / rate, { dur: 0.2 / rate, type: 'highpass', freq: 4200 * rate, q: 0.5, peak: 0.12, attack: 0.05 });
    return 0.5 / rate;
  },

  ketuk(env, out, t, rate) {
    // Satu ketukan saja (ketukan biasa tiga kali berturut-turut). Dipakai untuk kode ketukan Raka dan Nadia.
    thump(env, out, t, 150 * rate, 80 * rate, 0.1 / rate, 0.85);
    return 0.3 / rate;
  },

  benda_jatuh(env, out, t, rate) {
    // Gagang telepon yang jatuh dan memantul pelan di ujung kabelnya.
    thump(env, out, t, 190 * rate, 70 * rate, 0.16 / rate, 0.8);
    burst(env, out, t, { dur: 0.08, type: 'bandpass', freq: 1700 * rate, q: 3, peak: 0.3, attack: 0.002 });
    thump(env, out, t + 0.22 / rate, 160 * rate, 70 * rate, 0.1 / rate, 0.35);
    thump(env, out, t + 0.38 / rate, 150 * rate, 70 * rate, 0.08 / rate, 0.16);
    return 0.55 / rate;
  },

  suara_ingatan_pria(env, out, t, rate) {
    return tapeVoice(env, out, t, rate, { f0: 108, formant: 0.9, syllables: [8, 13], peak: 0.5, hp: 160, lp: 2600, hiss: false });
  },

  suara_ingatan_wanita(env, out, t, rate) {
    return tapeVoice(env, out, t, rate, { f0: 200, formant: 1.1, syllables: [7, 12], peak: 0.45, hp: 160, lp: 2800, hiss: false });
  },

  dentang_piring(env, out, t, rate) {
    // Sendok menyentuh porselen: tiga denting kecil yang cepat meredup, tidak sama tingginya.
    const ping = (at: number, f: number, peak: number): void => {
      const when = t + at / rate;
      tone(env, out, when, { type: 'sine', f0: f * rate, f1: f * 0.985 * rate, dur: 0.22 / rate, peak, attack: 0.002 });
      tone(env, out, when, { type: 'sine', f0: f * 2.76 * rate, dur: 0.1 / rate, peak: peak * 0.35, attack: 0.002 });
      burst(env, out, when, { dur: 0.02, type: 'bandpass', freq: 4200 * rate, q: 3, peak: peak * 0.4, attack: 0.001 });
    };
    ping(0, 2350, 0.3);
    ping(0.31, 1980, 0.18);
    ping(0.58, 2600, 0.1);
    return 0.9 / rate;
  },

  hembus_rumah(env, out, t, rate) {
    // Rumah menarik napas: embusan derau rendah yang naik pelan lalu turun, ditemani dengung yang sangat rendah.
    burst(env, out, t, { dur: 2.6 / rate, type: 'lowpass', freq: 520 * rate, freqEnd: 180 * rate, q: 0.8, peak: 0.34, attack: 1.1 });
    tone(env, out, t, { type: 'sine', f0: 52 * rate, f1: 44 * rate, dur: 2.6 / rate, peak: 0.1, attack: 1.2 });
    return 2.7 / rate;
  },

  jam_tik(env, out, t, rate) {
    burst(env, out, t, { dur: 0.04, type: 'bandpass', freq: 2200 * rate, q: 8, peak: 0.55, attack: 0.002 });
    tone(env, out, t, { type: 'sine', f0: 900 * rate, f1: 500 * rate, dur: 0.07, peak: 0.3, attack: 0.002 });
    return 0.2 / rate;
  },
};

/** Membangun satu suara. Mengembalikan durasi alaminya dalam detik. */
export function buildSound(sound: SoundId, env: SynthEnv, out: AudioNode, t: number, rate = 1): number {
  return SOUNDS[sound](env, out, t, rate);
}

export const SYNTH_SOUND_IDS = Object.keys(SOUNDS) as SoundId[];
