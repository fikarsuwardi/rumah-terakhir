/**
 * Membuat game Phaser yang hanya bertugas menggambar ruangan. Kanvas selalu seukuran elemen
 * induknya, dirender pada rasio piksel perangkat (maksimal 2) supaya tajam di layar HP.
 * Modul ini dimuat belakangan (import dinamis) supaya layar judul muncul tanpa menunggu Phaser.
 */
import Phaser from 'phaser';
import type { RoomBridge } from './bridge';
import { RoomScene } from './RoomScene';

export function createPhaserGame(parent: HTMLElement, bridge: RoomBridge): Phaser.Game {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    width: Math.max(2, Math.round(parent.clientWidth * dpr)),
    height: Math.max(2, Math.round(parent.clientHeight * dpr)),
    backgroundColor: '#050709',
    scale: { mode: Phaser.Scale.NONE },
    // Suara seluruhnya ditangani src/audio (Web Audio sintetis), bukan Phaser.
    audio: { noAudio: true },
    banner: false,
    render: { antialias: true, powerPreference: 'low-power' },
    scene: [],
  });
  game.scene.add('room', RoomScene, true, { bridge, dpr });

  let lastW = 0;
  let lastH = 0;
  const apply = (): void => {
    const w = Math.max(2, Math.round(parent.clientWidth));
    const h = Math.max(2, Math.round(parent.clientHeight));
    if (w === lastW && h === lastH) return;
    lastW = w;
    lastH = h;
    game.scale.resize(Math.round(w * dpr), Math.round(h * dpr));
    if (game.canvas) {
      game.canvas.style.width = `${w}px`;
      game.canvas.style.height = `${h}px`;
    }
    game.scale.refresh();
  };
  const watch = (): void => {
    new ResizeObserver(apply).observe(parent);
    window.addEventListener('orientationchange', apply);
    apply();
  };
  if (game.isBooted) watch();
  else game.events.once(Phaser.Core.Events.READY, watch);
  return game;
}
