/**
 * Adegan ruangan (Phaser): menampilkan latar hasil lukisan kode, cahaya lampu yang berkedip,
 * hujan, debu melayang, dan hotspot yang bisa disentuh. Tidak menyimpan logika cerita: semua
 * keputusan ada di GameSession, adegan hanya menggambar apa yang diberikan lewat RoomBridge.
 *
 * Panggung 1600 x 900 selalu lebih lebar daripada layar HP tegak, jadi pemain menggeser
 * ruangan (seret, tombol panah, atau tombol tepi layar). Di HP tegak panggung dikecilkan menjadi
 * pita sinematik di tengah layar supaya dialog tidak menutupi lukisan.
 */
import Phaser from 'phaser';
import { STAGE_HEIGHT as H, STAGE_WIDTH as W, type RoomLight } from '../core/types';
import type { HotspotView, RoomBridge, RoomView } from './bridge';
import { ROOM_ART } from './roomArt';

export interface RoomSceneData {
  bridge: RoomBridge;
  dpr: number;
}

const BACKDROP = '#050709';
/** Ukuran ketuk minimal (piksel CSS) agar hotspot mudah ditekan di HP. */
const MIN_TAP_CSS = 64;
/** Jarak geser (piksel CSS) yang dianggap menyeret, bukan mengetuk. */
const DRAG_CSS = 10;
/** Di HP tegak, tinggi panggung dibatasi sebagian dari tinggi layar. */
const PORTRAIT_FRACTION = 0.6;

interface LightObj {
  key: string;
  img: Phaser.GameObjects.Image;
  base: number;
  flicker: number;
  seed: number;
  stutterUntil: number;
}

interface HotspotObj {
  id: string;
  def: HotspotView['def'];
  zone: Phaser.GameObjects.Zone;
  glow: Phaser.GameObjects.Image;
  seen: boolean;
  phase: number;
}

interface Mote {
  img: Phaser.GameObjects.Image;
  vx: number;
  vy: number;
  phase: number;
}

function lightKey(l: RoomLight): string {
  return `${l.x}:${l.y}:${l.color}`;
}

function colorToInt(css: string): number {
  return Phaser.Display.Color.HexStringToColor(css).color;
}

export class RoomScene extends Phaser.Scene {
  private bridge!: RoomBridge;
  private dpr = 1;
  private world: Phaser.GameObjects.Container | null = null;
  private background: Phaser.GameObjects.Image | null = null;
  private roomId: string | null = null;
  private artId: string | null = null;
  private pending: RoomView | null = null;
  private transitioning = false;
  private locked = false;

  private zoom = 1;
  private cx = W / 2;
  private cxTarget = W / 2;
  private lastPan = { left: false, right: false };

  private readonly lamps = new Map<string, LightObj>();
  private readonly hotspots = new Map<string, HotspotObj>();
  private rain: { sprite: Phaser.GameObjects.TileSprite; speed: number }[] = [];
  private motes: Mote[] = [];
  private focusGfx: Phaser.GameObjects.Graphics | null = null;
  private focusId: string | null = null;
  private hoverId: string | null = null;
  private dragOrigin: { x: number; cx: number } | null = null;
  private dragging = false;
  private unsubscribe: (() => void)[] = [];

  constructor() {
    super('room');
  }

  init(data: RoomSceneData): void {
    this.bridge = data.bridge;
    this.dpr = data.dpr;
  }

  create(): void {
    this.cameras.main.setBackgroundColor(BACKDROP);
    this.makeTextures();

    this.unsubscribe.push(
      this.bridge.on('view', (view) => this.applyView(view)),
      this.bridge.on('lock', (locked) => this.setLocked(locked)),
      this.bridge.on('panBy', (dir) => {
        this.cxTarget += dir * (this.visibleWidth() * 0.45);
        this.dragging = false;
      }),
    );
    this.locked = this.bridge.locked;

    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (this.locked) return;
      this.dragOrigin = { x: p.x, cx: this.cxTarget };
      this.dragging = false;
    });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (!p.isDown || this.locked || !this.dragOrigin) return;
      const dx = p.x - this.dragOrigin.x;
      if (Math.abs(dx) > DRAG_CSS * this.dpr) this.dragging = true;
      if (this.dragging) {
        this.cxTarget = this.dragOrigin.cx - dx / this.zoom;
        this.cx = this.cxTarget;
      }
    });
    this.input.on('pointerup', () => {
      this.dragOrigin = null;
      this.dragging = false;
    });
    this.input.keyboard?.on('keydown', (e: KeyboardEvent) => this.onKey(e));

    this.scale.on('resize', () => this.layout());
    this.events.once('shutdown', () => {
      for (const off of this.unsubscribe) off();
      this.unsubscribe = [];
    });

    this.layout();
    if (this.bridge.view) this.applyView(this.bridge.view);
  }

  // ------------------------------------------------------------ tekstur

  private makeTextures(): void {
    if (!this.textures.exists('glow')) {
      const tex = this.textures.createCanvas('glow', 256, 256);
      if (tex) {
        const c = tex.getContext();
        const g = c.createRadialGradient(128, 128, 0, 128, 128, 128);
        g.addColorStop(0, 'rgba(255,255,255,1)');
        g.addColorStop(0.35, 'rgba(255,255,255,0.4)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = g;
        c.fillRect(0, 0, 256, 256);
        tex.refresh();
      }
    }
    if (!this.textures.exists('dot')) {
      const tex = this.textures.createCanvas('dot', 8, 8);
      if (tex) {
        const c = tex.getContext();
        const g = c.createRadialGradient(4, 4, 0, 4, 4, 4);
        g.addColorStop(0, 'rgba(255,255,255,1)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = g;
        c.fillRect(0, 0, 8, 8);
        tex.refresh();
      }
    }
    if (!this.textures.exists('rain')) {
      const tex = this.textures.createCanvas('rain', 256, 256);
      if (tex) {
        const c = tex.getContext();
        c.strokeStyle = 'rgba(185,210,235,0.5)';
        c.lineWidth = 1.2;
        let seed = 77;
        const rnd = (): number => {
          seed = (seed * 16807) % 2147483647;
          return seed / 2147483647;
        };
        for (let i = 0; i < 46; i++) {
          const x = rnd() * 256;
          const y = rnd() * 256;
          for (const dx of [-256, 0, 256]) {
            for (const dy of [-256, 0, 256]) {
              c.beginPath();
              c.moveTo(x + dx, y + dy);
              c.lineTo(x + dx - 6, y + dy + 22);
              c.stroke();
            }
          }
        }
        tex.refresh();
      }
    }
  }

  /** Memastikan tekstur latar ada (dilukis sekali, lalu dipakai ulang). Mengembalikan kuncinya. */
  private ensureArt(art: string): string {
    const key = `art:${art}`;
    if (!this.textures.exists(key)) this.paintArt(key, art);
    return key;
  }

  private paintArt(key: string, art: string): void {
    const tex = this.textures.createCanvas(key, W, H);
    if (!tex) return;
    const ctx = tex.getContext();
    const painter = ROOM_ART[art];
    if (painter) painter(ctx);
    else {
      ctx.fillStyle = '#0a0c0f';
      ctx.fillRect(0, 0, W, H);
    }
    // Tepi atas dan bawah memudar ke latar, supaya menyatu bila panggung lebih pendek dari layar.
    const top = ctx.createLinearGradient(0, 0, 0, 90);
    top.addColorStop(0, BACKDROP);
    top.addColorStop(1, 'rgba(5,7,9,0)');
    ctx.fillStyle = top;
    ctx.fillRect(0, 0, W, 90);
    const bottom = ctx.createLinearGradient(0, H - 120, 0, H);
    bottom.addColorStop(0, 'rgba(5,7,9,0)');
    bottom.addColorStop(1, BACKDROP);
    ctx.fillStyle = bottom;
    ctx.fillRect(0, H - 120, W, 120);
    tex.refresh();
  }

  // ------------------------------------------------------------ tampilan ruangan

  private applyView(view: RoomView): void {
    this.pending = view;
    if (this.roomId === view.room.id && !this.transitioning) {
      this.syncRoom(view);
      return;
    }
    if (this.transitioning) return;

    this.transitioning = true;
    const reduced = this.bridge.reducedMotion;
    const out = this.roomId === null ? 0 : reduced ? 60 : 280;
    const enter = (): void => {
      const latest = this.pending as RoomView;
      this.buildRoom(latest);
      this.cameras.main.fadeIn(reduced ? 150 : 1100, 5, 7, 9);
      this.transitioning = false;
      // Bila tampilan berubah lagi selagi layar gelap, segarkan sekarang.
      if (this.pending && this.pending !== latest) this.applyView(this.pending);
    };
    if (out === 0) enter();
    else {
      this.cameras.main.fadeOut(out, 5, 7, 9);
      this.time.delayedCall(out, enter);
    }
  }

  private buildRoom(view: RoomView): void {
    this.world?.destroy(true);
    this.lamps.clear();
    this.hotspots.clear();
    this.rain = [];
    this.motes = [];
    this.focusId = null;
    this.hoverId = null;
    this.bridge.hover(null);

    const world = this.add.container(0, 0);
    this.world = world;
    this.background = this.add.image(0, 0, this.ensureArt(view.art)).setOrigin(0);
    this.artId = view.art;
    world.add(this.background);

    const rain = view.room.visual?.rain ?? 0;
    if (rain > 0) {
      const back = this.add.tileSprite(0, 0, W, H, 'rain').setOrigin(0).setAlpha(rain * 0.3).setTileScale(1);
      const front = this.add.tileSprite(0, 0, W, H, 'rain').setOrigin(0).setAlpha(rain * 0.42).setTileScale(1.7);
      world.add([back, front]);
      this.rain = [
        { sprite: back, speed: 620 },
        { sprite: front, speed: 980 },
      ];
    }

    for (const light of view.lights) this.addLight(light, false);

    const dust = view.room.visual?.dust ?? 0;
    for (let i = 0; i < dust; i++) {
      const img = this.add
        .image(Math.random() * W, Math.random() * H, 'dot')
        .setBlendMode(Phaser.BlendModes.ADD)
        .setAlpha(0.08 + Math.random() * 0.2)
        .setScale(0.5 + Math.random() * 0.9);
      world.add(img);
      this.motes.push({ img, vx: (Math.random() - 0.5) * 7, vy: -2 + Math.random() * 6, phase: Math.random() * 6 });
    }

    for (const hv of view.hotspots) this.addHotspot(hv);

    this.focusGfx = this.add.graphics();
    world.add(this.focusGfx);

    this.roomId = view.room.id;
    this.cx = this.cxTarget = W / 2;
    this.layout();
  }

  /** Perubahan di ruangan yang sama: lampu padam atau menyala, hotspot muncul atau hilang. */
  private syncRoom(view: RoomView): void {
    this.syncArt(view.art);
    const wanted = new Map(view.lights.map((l) => [lightKey(l), l]));
    for (const [key, obj] of [...this.lamps]) {
      if (wanted.has(key)) continue;
      this.lamps.delete(key);
      this.tweens.add({ targets: obj.img, alpha: 0, duration: this.bridge.reducedMotion ? 100 : 1600, onComplete: () => obj.img.destroy() });
    }
    for (const [key, light] of wanted) if (!this.lamps.has(key)) this.addLight(light, true);

    const visible = new Set(view.hotspots.map((h) => h.def.id));
    for (const [id, obj] of [...this.hotspots]) {
      if (visible.has(id)) continue;
      obj.zone.destroy();
      obj.glow.destroy();
      this.hotspots.delete(id);
    }
    for (const hv of view.hotspots) {
      const existing = this.hotspots.get(hv.def.id);
      if (existing) existing.seen = hv.seen;
      else this.addHotspot(hv);
    }
    this.layout();
  }

  /** Latar berganti di ruangan yang sama (mis. kap lampu padam): lukisan baru memudar masuk di atas yang lama. */
  private syncArt(art: string): void {
    const bg = this.background;
    if (!this.world || !bg || this.artId === art) return;
    this.artId = art;
    const key = this.ensureArt(art);
    const overlay = this.add.image(0, 0, key).setOrigin(0).setAlpha(0);
    this.world.addAt(overlay, 1);
    this.tweens.add({
      targets: overlay,
      alpha: 1,
      duration: this.bridge.reducedMotion ? 100 : 1600,
      onComplete: () => {
        if (!overlay.active) return;
        if (this.background === bg && bg.active) bg.setTexture(key);
        overlay.destroy();
      },
    });
  }

  private addLight(light: RoomLight, fadeIn: boolean): void {
    if (!this.world) return;
    const base = light.intensity;
    const img = this.add
      .image(light.x, light.y, 'glow')
      .setBlendMode(Phaser.BlendModes.ADD)
      .setTint(colorToInt(light.color))
      .setScale((light.radius * 2) / 256)
      .setAlpha(fadeIn ? 0 : base);
    // Cahaya di belakang hotspot dan debu, tetapi di depan latar.
    this.world.addAt(img, 1);
    if (fadeIn) this.tweens.add({ targets: img, alpha: base, duration: this.bridge.reducedMotion ? 100 : 900 });
    this.lamps.set(lightKey(light), { key: lightKey(light), img, base, flicker: light.flicker, seed: Math.random() * 100, stutterUntil: 0 });
  }

  private addHotspot(hv: HotspotView): void {
    if (!this.world) return;
    const def = hv.def;
    const mx = def.x + def.w / 2;
    const my = def.y + def.h / 2;
    const glow = this.add
      .image(mx, my, 'glow')
      .setBlendMode(Phaser.BlendModes.ADD)
      .setTint(def.kind === 'pintu' ? 0x7fa6c8 : 0xffd9a0)
      .setScale((Math.max(def.w, def.h) * 0.8) / 256)
      .setAlpha(hv.seen ? 0.05 : 0.14);
    const zone = this.add.zone(mx, my, def.w, def.h).setInteractive({ useHandCursor: true });
    zone.on('pointerover', () => {
      if (this.locked) return;
      this.hoverId = def.id;
      this.bridge.hover(def.label);
      this.drawFocus();
    });
    zone.on('pointerout', () => {
      if (this.hoverId !== def.id) return;
      this.hoverId = null;
      this.bridge.hover(this.focusId ? this.labelOf(this.focusId) : null);
      this.drawFocus();
    });
    zone.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (this.locked || this.transitioning) return;
      // Phaser juga meneruskan lepas-jari yang berawal di elemen HTML di atas kanvas (tombol geser, Tutup,
      // kotak dialog). Hanya sentuhan yang benar-benar berawal di kanvas boleh memeriksa benda.
      if (p.event && p.event.target !== this.game.canvas) return;
      if (p.getDistance() > DRAG_CSS * this.dpr) return;
      this.bridge.selectHotspot(def.id);
    });
    this.world.add([glow, zone]);
    this.hotspots.set(def.id, { id: def.id, def, zone, glow, seen: hv.seen, phase: Math.random() * 6 });
  }

  private labelOf(id: string): string | null {
    return this.hotspots.get(id)?.def.label ?? null;
  }

  private setLocked(locked: boolean): void {
    this.locked = locked;
    if (locked) {
      this.hoverId = null;
      this.focusId = null;
      this.dragOrigin = null;
      this.bridge.hover(null);
      this.drawFocus();
    }
  }

  // ------------------------------------------------------------ kamera dan tata letak

  private visibleWidth(): number {
    return this.scale.width / this.zoom;
  }

  private layout(): void {
    const vw = this.scale.width;
    const vh = this.scale.height;
    if (vw < 2 || vh < 2) return;
    const portrait = vw < vh;
    this.zoom = portrait ? Math.max(vw / W, (vh * PORTRAIT_FRACTION) / H) : Math.max(vw / W, vh / H);
    const cam = this.cameras.main;
    cam.setSize(vw, vh);
    cam.setZoom(this.zoom);

    const minTap = (MIN_TAP_CSS * this.dpr) / this.zoom;
    for (const obj of this.hotspots.values()) {
      obj.zone.setSize(Math.max(obj.def.w, minTap), Math.max(obj.def.h, minTap));
    }
    this.applyCamera();
    this.drawFocus();
  }

  private applyCamera(): void {
    const cam = this.cameras.main;
    const vw = this.scale.width;
    const vh = this.scale.height;
    const halfW = vw / (2 * this.zoom);
    const halfH = vh / (2 * this.zoom);

    if (halfW * 2 >= W) this.cx = this.cxTarget = W / 2;
    else {
      this.cxTarget = Phaser.Math.Clamp(this.cxTarget, halfW, W - halfW);
      this.cx = Phaser.Math.Clamp(this.cx, halfW, W - halfW);
    }
    // Layar lebih tinggi daripada panggung (HP tegak): pita sedikit naik. Selain itu, tidak keluar panggung.
    const cy =
      halfH * 2 > H
        ? H / 2 + (vw < vh ? (0.04 * vh) / this.zoom : 0)
        : Phaser.Math.Clamp(H / 2, halfH, H - halfH);
    cam.centerOn(this.cx, cy);

    const pan = { left: this.cx - halfW > 24, right: this.cx + halfW < W - 24 };
    if (pan.left !== this.lastPan.left || pan.right !== this.lastPan.right) {
      this.lastPan = pan;
      this.bridge.reportPan(pan);
    }
  }

  // ------------------------------------------------------------ keyboard

  private visibleOrdered(): HotspotObj[] {
    return [...this.hotspots.values()].sort((a, b) => a.def.x - b.def.x);
  }

  private onKey(e: KeyboardEvent): void {
    if (this.locked || this.transitioning) return;
    const active = document.activeElement;
    if (active && active !== document.body && active.tagName !== 'CANVAS') return;
    const key = e.key;
    if (key === 'ArrowLeft' || key === 'a' || key === 'A') this.cxTarget -= this.visibleWidth() * 0.25;
    else if (key === 'ArrowRight' || key === 'd' || key === 'D') this.cxTarget += this.visibleWidth() * 0.25;
    else if (key === 'ArrowDown' || key === 's' || key === 'S') this.cycleFocus(1);
    else if (key === 'ArrowUp' || key === 'w' || key === 'W') this.cycleFocus(-1);
    else if ((key === 'Enter' || key === ' ') && this.focusId) this.bridge.selectHotspot(this.focusId);
  }

  private cycleFocus(step: 1 | -1): void {
    const list = this.visibleOrdered();
    if (list.length === 0) return;
    const at = list.findIndex((o) => o.id === this.focusId);
    const next = list[(at + step + list.length * 2) % list.length];
    this.focusId = next.id;
    this.cxTarget = next.def.x + next.def.w / 2;
    this.bridge.hover(next.def.label);
    this.drawFocus();
  }

  private drawFocus(): void {
    const g = this.focusGfx;
    if (!g) return;
    g.clear();
    const id = this.hoverId ?? this.focusId;
    const obj = id ? this.hotspots.get(id) : undefined;
    if (!obj) return;
    const pad = 10;
    g.lineStyle((2 * this.dpr) / this.zoom, 0xffe2a8, 0.75);
    g.strokeRoundedRect(obj.def.x - pad, obj.def.y - pad, obj.def.w + pad * 2, obj.def.h + pad * 2, 14);
  }

  // ------------------------------------------------------------ pembaruan per bingkai

  update(time: number, delta: number): void {
    const dt = Math.min(delta, 100) / 1000;
    const reduced = this.bridge.reducedMotion;

    if (!this.dragging) this.cx += (this.cxTarget - this.cx) * (1 - Math.exp(-dt * 9));
    this.applyCamera();

    for (const r of this.rain) {
      r.sprite.tilePositionY -= r.speed * dt;
      r.sprite.tilePositionX += r.speed * dt * 0.27;
    }

    for (const l of this.lamps.values()) {
      if (l.img.alpha <= 0 || this.tweens.isTweening(l.img)) continue;
      const amp = reduced ? l.flicker * 0.25 : l.flicker;
      const wave = 0.5 + 0.5 * Math.sin(time * 0.0071 + l.seed) * Math.sin(time * 0.0113 + l.seed * 1.7);
      let k = 1 - amp * 0.5 * (1 - wave);
      if (!reduced && amp > 0.25) {
        if (time > l.stutterUntil && Math.random() < 0.0035 * amp) l.stutterUntil = time + 60 + Math.random() * 110;
        if (time < l.stutterUntil) k *= 0.35;
      }
      l.img.setAlpha(l.base * k);
    }

    if (!reduced) {
      for (const m of this.motes) {
        m.img.x += (m.vx + Math.sin(time * 0.0006 + m.phase) * 4) * dt;
        m.img.y += m.vy * dt;
        if (m.img.x < -10) m.img.x = W + 10;
        if (m.img.x > W + 10) m.img.x = -10;
        if (m.img.y < -10) m.img.y = H + 10;
        if (m.img.y > H + 10) m.img.y = -10;
      }
    }

    for (const o of this.hotspots.values()) {
      const pulse = reduced ? 0.5 : 0.5 + 0.5 * Math.sin(time * 0.0016 + o.phase);
      o.glow.setAlpha(o.seen ? 0.04 + pulse * 0.02 : 0.08 + pulse * 0.1);
    }
  }
}
