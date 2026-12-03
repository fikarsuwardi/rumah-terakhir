/**
 * Jembatan antara pengendali game (logika, UI, audio) dan adegan Phaser. Tidak mengimpor Phaser
 * supaya pengendali bisa memuat Phaser belakangan. Arah komunikasi:
 *   pengendali -> adegan : setView, setLocked, panBy
 *   adegan -> pengendali : hotspot (dipilih), hover (label), pan (apakah masih bisa digeser)
 */
import type { HotspotDef, RoomDef, RoomLight } from '../core/types';

export interface HotspotView {
  def: HotspotDef;
  /** Sudah pernah diperiksa (cahaya penanda lebih redup). */
  seen: boolean;
}

/** Gambaran satu ruangan pada satu saat, sudah disaring sesuai progres cerita. */
export interface RoomView {
  room: RoomDef;
  /** Kunci latar yang berlaku saat ini (bisa berbeda dari room.art, mis. saat lampu padam). */
  art: string;
  hotspots: HotspotView[];
  lights: RoomLight[];
}

export interface PanState {
  left: boolean;
  right: boolean;
}

type Handlers = {
  view: (view: RoomView) => void;
  lock: (locked: boolean) => void;
  panBy: (direction: -1 | 1) => void;
  hotspot: (id: string) => void;
  hover: (label: string | null) => void;
  pan: (state: PanState) => void;
};

export class RoomBridge {
  /** Tampilan terakhir, supaya adegan yang baru siap langsung mendapatkannya. */
  view: RoomView | null = null;
  locked = false;
  readonly reducedMotion: boolean;
  private readonly handlers: { [K in keyof Handlers]: Set<Handlers[K]> } = {
    view: new Set(),
    lock: new Set(),
    panBy: new Set(),
    hotspot: new Set(),
    hover: new Set(),
    pan: new Set(),
  };

  constructor(reducedMotion: boolean) {
    this.reducedMotion = reducedMotion;
  }

  on<K extends keyof Handlers>(name: K, fn: Handlers[K]): () => void {
    this.handlers[name].add(fn);
    return () => this.handlers[name].delete(fn);
  }

  private fire<K extends keyof Handlers>(name: K, ...args: Parameters<Handlers[K]>): void {
    for (const fn of this.handlers[name]) (fn as (...a: Parameters<Handlers[K]>) => void)(...args);
  }

  setView(view: RoomView): void {
    this.view = view;
    this.fire('view', view);
  }

  setLocked(locked: boolean): void {
    if (this.locked === locked) return;
    this.locked = locked;
    this.fire('lock', locked);
  }

  panBy(direction: -1 | 1): void {
    this.fire('panBy', direction);
  }

  selectHotspot(id: string): void {
    this.fire('hotspot', id);
  }

  hover(label: string | null): void {
    this.fire('hover', label);
  }

  reportPan(state: PanState): void {
    this.fire('pan', state);
  }
}
