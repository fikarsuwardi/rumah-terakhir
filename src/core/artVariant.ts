/**
 * Memilih latar ruangan yang berlaku menurut progres cerita. Murni: hanya membaca ruangan dan
 * state. Dipakai GameController supaya lukisan ikut berubah ketika rumah berubah (misalnya kap
 * lampu tidak lagi tampak menyala begitu listrik gaib padam).
 */
import { checkCondition } from './condition';
import type { GameState, RoomDef } from './types';

export function artFor(room: RoomDef, state: GameState): string {
  for (const variant of room.artVariants ?? []) {
    if (checkCondition(variant.when, state)) return variant.art;
  }
  return room.art;
}
