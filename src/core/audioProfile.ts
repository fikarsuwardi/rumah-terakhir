/**
 * Memilih profil ambience yang berlaku di sebuah ruangan menurut progres cerita. Murni: hanya
 * membaca ruangan dan state. Dipakai GameController supaya suasana suara ikut berubah ketika
 * rumah berubah (misalnya dengung listrik hilang begitu lampu padam).
 */
import { checkCondition } from './condition';
import type { GameState, RoomDef } from './types';

export function audioProfileFor(room: RoomDef, state: GameState): string {
  for (const variant of room.audioVariants ?? []) {
    if (checkCondition(variant.when, state)) return variant.profile;
  }
  return room.audioProfile;
}
