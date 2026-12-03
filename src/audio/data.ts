/** Data audio dari audio/*.json, diberi tipe. Isinya dijaga oleh src/audio/validate.ts dan tes. */
import eventMapJson from '../../audio/event-map.json';
import profilesJson from '../../audio/profiles.json';
import type { AudioMap, AudioProfiles } from './types';

export const AUDIO_MAP: AudioMap = eventMapJson as unknown as AudioMap;
export const AUDIO_PROFILES: AudioProfiles = profilesJson as unknown as AudioProfiles;
