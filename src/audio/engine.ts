/**
 * Mesin audio Web Audio. Menerima instruksi dari AudioDirector (AudioSink): suara sekali-bunyi
 * dengan arah 3D, keheningan mendadak, dan pergantian profil ambience.
 *
 * Aturan penting:
 * - AudioContext baru dibuat setelah gestur pertama pemain (klik, ketuk, tombol), sehingga
 *   browser tidak mengeluarkan peringatan autoplay.
 * - Semua ambience lewat satu bus yang bisa dibungkam 2 sampai 3 detik sebelum momen penting.
 * - Pembatas (compressor) di ujung rantai menjaga tidak ada ledakan suara, apa pun datanya.
 */
import type { Rng } from '../core/rng';
import { RandomScheduler } from './scheduler';
import { spatialParams } from './spatial';
import { buildSound, createNoiseBuffer, type SynthEnv } from './synth';
import {
  LAYER_IDS,
  type AudioProfile,
  type AudioProfiles,
  type AudioSink,
  type LayerId,
  type ResolvedPlay,
} from './types';

/** Pengali per lapisan agar level 0 sampai 1 di profil terdengar seimbang satu sama lain. */
const LAYER_SCALE: Record<LayerId, number> = { hujan: 0.16, angin: 0.2, dengung: 0.05, jam: 0.45 };
/** Waktu pergeseran antar profil (konstanta waktu, detik). */
const PROFILE_TAU = 0.9;

interface Settings {
  volume: number;
  muted: boolean;
}

function setPosition(panner: PannerNode, x: number, y: number, z: number): void {
  if ('positionX' in panner) {
    panner.positionX.value = x;
    panner.positionY.value = y;
    panner.positionZ.value = z;
  } else {
    (panner as PannerNode).setPosition(x, y, z);
  }
}

export class AudioEngine implements AudioSink {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private ambienceBus: GainNode | null = null;
  private cueBus: GainNode | null = null;
  private reverbIn: GainNode | null = null;
  private env: SynthEnv | null = null;
  private readonly layers = new Map<LayerId, GainNode>();
  private randomTimer: number | null = null;
  private tickInput: GainNode | null = null;
  private nextTick = 0;
  private tickFlip = false;
  private quietUntil = 0;
  private profileName: string | null = null;
  private settings: Settings = { volume: 0.7, muted: false };
  private readonly scheduler: RandomScheduler;

  constructor(
    private readonly data: AudioProfiles,
    rng: Rng = Math.random,
  ) {
    this.scheduler = new RandomScheduler(data.pools, rng);
  }

  /** Sudah ada AudioContext yang berjalan (artinya pemain sudah berinteraksi). */
  get unlocked(): boolean {
    return this.ctx !== null;
  }

  /** Memasang pendengar gestur pertama. Sebelum itu tidak ada AudioContext sama sekali. */
  arm(): void {
    if (typeof window === 'undefined') return;
    // Peramban hanya menganggap gestur tertentu sebagai izin audio: pointerdown hanya untuk mouse,
    // sedangkan sentuhan baru dihitung saat pointerup atau touchend. Karena itu pendengar tetap
    // terpasang sampai AudioContext benar-benar berjalan.
    const events = ['pointerdown', 'pointerup', 'keydown', 'touchend'] as const;
    const remove = (): void => {
      for (const name of events) window.removeEventListener(name, unlock, true);
    };
    const unlock = (e: Event): void => {
      if (e.type === 'pointerdown' && (e as PointerEvent).pointerType !== 'mouse') return;
      this.start();
      const ctx = this.ctx;
      if (!ctx) return;
      if (ctx.state === 'running') {
        remove();
        return;
      }
      ctx.resume().then(
        () => {
          if (ctx.state === 'running') remove();
        },
        () => undefined,
      );
    };
    for (const name of events) window.addEventListener(name, unlock, true);
    document.addEventListener('visibilitychange', () => {
      if (!this.ctx) return;
      if (document.hidden) void this.ctx.suspend();
      else if (!this.settings.muted) void this.ctx.resume();
    });
  }

  /** Volume (0 sampai 1) dan bisu. Boleh dipanggil kapan saja, termasuk sebelum gestur pertama. */
  configure(settings: Settings): void {
    this.settings = { volume: Math.min(1, Math.max(0, settings.volume)), muted: settings.muted };
    this.applyMaster();
  }

  private applyMaster(): void {
    if (!this.ctx || !this.master) return;
    const level = this.settings.muted ? 0 : this.settings.volume * this.settings.volume;
    this.master.gain.setTargetAtTime(level, this.ctx.currentTime, 0.08);
  }

  private start(): void {
    if (this.ctx) return;
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    let ctx: AudioContext;
    try {
      ctx = new Ctor();
    } catch {
      return;
    }
    this.ctx = ctx;
    void ctx.resume();

    // Rantai keluaran: bus -> master -> pembatas -> speaker.
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -16;
    limiter.knee.value = 12;
    limiter.ratio.value = 8;
    limiter.attack.value = 0.004;
    limiter.release.value = 0.3;
    limiter.connect(ctx.destination);

    this.master = ctx.createGain();
    this.master.gain.value = 0;
    this.master.connect(limiter);
    this.ambienceBus = ctx.createGain();
    this.ambienceBus.connect(this.master);
    this.cueBus = ctx.createGain();
    this.cueBus.connect(this.master);

    this.env = { ctx, noise: createNoiseBuffer(ctx, 3) };

    // Gaung ruangan bersama: derau yang meluruh perlahan.
    const convolver = ctx.createConvolver();
    convolver.buffer = this.makeImpulse(ctx, 1.8);
    this.reverbIn = ctx.createGain();
    this.reverbIn.connect(convolver).connect(this.master);

    this.buildAmbience(ctx);
    this.applyMaster();
    this.applyProfile();
  }

  private makeImpulse(ctx: AudioContext, seconds: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * seconds);
    const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 3);
    }
    return impulse;
  }

  // ------------------------------------------------------------ ambience

  private loopNoise(ctx: AudioContext, rate: number): AudioBufferSourceNode {
    const src = ctx.createBufferSource();
    src.buffer = this.env!.noise;
    src.loop = true;
    src.playbackRate.value = rate;
    src.start(0, Math.random() * 2.5);
    return src;
  }

  private lfo(ctx: AudioContext, hz: number, depth: number, target: AudioParam): void {
    const osc = ctx.createOscillator();
    osc.frequency.value = hz;
    const gain = ctx.createGain();
    gain.gain.value = depth;
    osc.connect(gain).connect(target);
    osc.start();
  }

  private addLayer(id: LayerId, node: AudioNode, ctx: AudioContext): void {
    const level = ctx.createGain();
    level.gain.value = 0;
    node.connect(level).connect(this.ambienceBus!);
    this.layers.set(id, level);
  }

  private buildAmbience(ctx: AudioContext): void {
    // Hujan: derau yang disaring, dengan variasi lambat.
    const rain = this.loopNoise(ctx, 1);
    const rainHp = ctx.createBiquadFilter();
    rainHp.type = 'highpass';
    rainHp.frequency.value = 900;
    const rainLp = ctx.createBiquadFilter();
    rainLp.type = 'lowpass';
    rainLp.frequency.value = 7500;
    const rainShape = ctx.createGain();
    rainShape.gain.value = 0.85;
    this.lfo(ctx, 0.17, 0.12, rainShape.gain);
    rain.connect(rainHp).connect(rainLp).connect(rainShape);
    this.addLayer('hujan', rainShape, ctx);

    // Angin: derau pita sempit yang frekuensi dan kekuatannya naik turun.
    const wind = this.loopNoise(ctx, 0.6);
    const windBand = ctx.createBiquadFilter();
    windBand.type = 'bandpass';
    windBand.Q.value = 1.1;
    windBand.frequency.value = 350;
    this.lfo(ctx, 0.07, 140, windBand.frequency);
    const gust = ctx.createGain();
    gust.gain.value = 0.65;
    this.lfo(ctx, 0.11, 0.35, gust.gain);
    wind.connect(windBand).connect(gust);
    this.addLayer('angin', gust, ctx);

    // Dengung listrik 50 Hz (frekuensi jaringan di Indonesia) dengan harmoniknya.
    const hum = ctx.createGain();
    hum.gain.value = 1;
    const humLp = ctx.createBiquadFilter();
    humLp.type = 'lowpass';
    humLp.frequency.value = 500;
    for (const [freq, level, type] of [[50, 0.5, 'sine'], [100.4, 0.22, 'sine'], [150, 0.06, 'triangle'], [200.7, 0.02, 'sine']] as const) {
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.value = level;
      osc.connect(g).connect(humLp);
      osc.start();
    }
    this.lfo(ctx, 0.17, 0.1, hum.gain);
    humLp.connect(hum);
    this.addLayer('dengung', hum, ctx);

    // Detak jam dinding: klik per detik, sedikit di kiri depan.
    const tickBus = ctx.createGain();
    const tickPanner = ctx.createPanner();
    tickPanner.panningModel = 'HRTF';
    tickPanner.rolloffFactor = 0.2;
    setPosition(tickPanner, -2.4, 0.3, -2.2);
    tickBus.connect(tickPanner);
    this.addLayer('jam', tickPanner, ctx);
    this.tickInput = tickBus;
    this.nextTick = ctx.currentTime + 0.5;
    window.setInterval(() => this.scheduleTicks(), 500);
  }

  private scheduleTicks(): void {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running' || !this.tickInput || !this.env) return;
    // Hanya menjadwalkan jika lapisan jam terdengar, dan tidak menumpuk setelah tab ditidurkan.
    if (this.nextTick < ctx.currentTime) this.nextTick = ctx.currentTime + 0.05;
    while (this.nextTick < ctx.currentTime + 1.2) {
      const level = this.layers.get('jam')?.gain.value ?? 0;
      if (level > 0.001) {
        this.tickFlip = !this.tickFlip;
        const t = this.nextTick;
        const freq = this.tickFlip ? 2800 : 2300;
        const src = ctx.createBufferSource();
        src.buffer = this.env.noise;
        src.start(t, Math.random() * 2);
        src.stop(t + 0.03);
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = freq;
        bp.Q.value = 4;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.5, t + 0.002);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.022);
        src.connect(bp).connect(g).connect(this.tickInput);
      }
      this.nextTick += 1;
    }
  }

  // ------------------------------------------------------------ profil dan suara acak

  setProfile(name: string): void {
    if (this.profileName === name) return;
    this.profileName = name;
    this.scheduler.reset();
    this.applyProfile();
  }

  private currentProfile(): AudioProfile | null {
    return this.profileName ? (this.data.profiles[this.profileName] ?? null) : null;
  }

  private applyProfile(): void {
    const ctx = this.ctx;
    const profile = this.currentProfile();
    if (!ctx || !profile) return;
    for (const id of LAYER_IDS) {
      const level = (profile.layers[id] ?? 0) * LAYER_SCALE[id];
      this.layers.get(id)?.gain.setTargetAtTime(level, ctx.currentTime, PROFILE_TAU);
    }
    this.restartRandom();
  }

  private restartRandom(): void {
    if (this.randomTimer !== null) window.clearTimeout(this.randomTimer);
    this.randomTimer = null;
    const profile = this.currentProfile();
    if (!profile) return;
    const plan = this.scheduler.next(profile);
    if (!plan) return;
    this.randomTimer = window.setTimeout(() => {
      const ctx = this.ctx;
      if (plan.play && ctx && ctx.state === 'running' && ctx.currentTime >= this.quietUntil && !this.settings.muted) {
        this.play(plan.play);
      }
      this.restartRandom();
    }, plan.waitSec * 1000);
  }

  // ------------------------------------------------------------ AudioSink

  /** Keheningan mendadak: ambience (dan detak jam) berhenti, lalu kembali perlahan. */
  silence(durationSec: number, delaySec: number): void {
    const ctx = this.ctx;
    const bus = this.ambienceBus;
    if (!ctx || !bus) return;
    const t0 = ctx.currentTime + delaySec;
    bus.gain.setTargetAtTime(0, t0, 0.12);
    bus.gain.setTargetAtTime(1, t0 + durationSec, 0.8);
    this.quietUntil = Math.max(this.quietUntil, t0 + durationSec + 1);
  }

  play(step: ResolvedPlay): void {
    const ctx = this.ctx;
    const env = this.env;
    if (!ctx || !env || !this.cueBus || !this.reverbIn) return;
    const when = ctx.currentTime + step.delay + 0.02;
    const sp = spatialParams(step.direction);

    // Rantai satu suara: pembangun -> pemotong -> low-pass arah -> level -> panner 3D -> bus.
    const input = ctx.createGain();
    const cut = ctx.createGain();
    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = sp.lowpassHz;
    lowpass.Q.value = 0.5;
    const level = ctx.createGain();
    level.gain.value = step.volume * sp.gain;
    const panner = ctx.createPanner();
    panner.panningModel = 'HRTF';
    panner.distanceModel = 'inverse';
    panner.refDistance = 1;
    panner.rolloffFactor = 0.2;
    setPosition(panner, sp.x, sp.y, sp.z);
    const send = ctx.createGain();
    send.gain.value = sp.reverb;

    input.connect(cut).connect(lowpass).connect(level);
    level.connect(panner).connect(this.cueBus);
    level.connect(send).connect(this.reverbIn);

    const duration = buildSound(step.sound, env, input, when, step.rate);

    // Suara tidak selesai: dipotong dengan pelemahan halus, bukan klik.
    if (step.truncate < 1) {
      const end = when + duration * step.truncate;
      cut.gain.setValueAtTime(1, end);
      cut.gain.linearRampToValueAtTime(0, end + 0.18);
    }

    // Membersihkan rantai setelah suara dan gaungnya selesai.
    const lifetimeMs = (step.delay + duration + 0.5) * 1000;
    window.setTimeout(() => {
      input.disconnect();
      cut.disconnect();
      lowpass.disconnect();
      level.disconnect();
      panner.disconnect();
      send.disconnect();
    }, lifetimeMs);
  }
}
