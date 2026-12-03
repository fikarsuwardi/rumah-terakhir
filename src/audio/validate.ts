/**
 * Validasi data audio: pola id peristiwa, rujukan ke isi cerita, dan aturan horor
 * (tidak ada ledakan suara, keheningan 2 sampai 3 detik, suara sekali-bunyi selalu pelan).
 */
import {
  DECISIONS,
  ENDING_IDS,
  SUSPECTS,
} from '../core/types';
import {
  DIRECTIONS,
  LAYER_IDS,
  MAX_CUE_VOLUME,
  SILENCE_MAX_SEC,
  SILENCE_MIN_SEC,
  SOUND_IDS,
  type AudioMap,
  type AudioProfiles,
} from './types';

/** Daftar id isi cerita yang dirujuk oleh peristiwa. */
export interface StoryIds {
  chapters: readonly number[];
  rooms: readonly string[];
  hotspots: readonly string[];
  evidence: readonly string[];
  dialogues: readonly string[];
  /** Id bagian papan kronologi (story/board.json). */
  boardPhases: readonly string[];
}

const NAME = '[a-z0-9_]+';

/** Memeriksa satu id peristiwa terhadap pola dan rujukannya. Mengembalikan pesan galat atau null. */
export function checkEventId(id: string, ids: StoryIds): string | null {
  let m: RegExpExecArray | null;
  if ((m = new RegExp(`^chapter:(\\d+):start$`).exec(id))) {
    return ids.chapters.includes(Number(m[1])) ? null : `bab tidak ada: ${m[1]}`;
  }
  if ((m = new RegExp(`^room:(enter|first):(${NAME})$`).exec(id))) {
    return ids.rooms.includes(m[2]) ? null : `ruangan tidak ada: ${m[2]}`;
  }
  if ((m = new RegExp(`^hotspot:(${NAME})$`).exec(id))) {
    return ids.hotspots.includes(m[1]) ? null : `hotspot tidak ada: ${m[1]}`;
  }
  if ((m = new RegExp(`^evidence:(${NAME})$`).exec(id))) {
    return ids.evidence.includes(m[1]) ? null : `bukti tidak ada: ${m[1]}`;
  }
  if ((m = new RegExp(`^recording:start:(${NAME})$`).exec(id))) {
    return ids.evidence.includes(m[1]) ? null : `bukti tidak ada: ${m[1]}`;
  }
  if ((m = new RegExp(`^dialogue:end:(${NAME})$`).exec(id))) {
    return ids.dialogues.includes(m[1]) ? null : `dialog tidak ada: ${m[1]}`;
  }
  if ((m = new RegExp(`^accuse:(${NAME})$`).exec(id))) {
    return (SUSPECTS as readonly string[]).includes(m[1]) ? null : `tersangka tidak dikenal: ${m[1]}`;
  }
  if ((m = new RegExp(`^decision:(${NAME})$`).exec(id))) {
    return (DECISIONS as readonly string[]).includes(m[1]) ? null : `keputusan tidak dikenal: ${m[1]}`;
  }
  if ((m = new RegExp(`^ending:(${NAME})$`).exec(id))) {
    return (ENDING_IDS as readonly string[]).includes(m[1]) ? null : `ending tidak dikenal: ${m[1]}`;
  }
  if (id === 'board:open' || id === 'board:place') return null;
  if ((m = new RegExp(`^board:(wrong|lie|solved):(${NAME})$`).exec(id))) {
    return ids.boardPhases.includes(m[2]) ? null : `bagian papan tidak ada: ${m[2]}`;
  }
  if (new RegExp(`^story:${NAME}$`).test(id)) return null;
  return 'format id peristiwa tidak dikenal';
}

export function validateAudio(map: AudioMap, data: AudioProfiles, ids: StoryIds): string[] {
  const problems: string[] = [];
  const say = (message: string): number => problems.push(message);

  for (const [eventId, def] of Object.entries(map.events)) {
    const where = `Event ${eventId}`;
    const idError = checkEventId(eventId, ids);
    if (idError) say(`${where}: ${idError}`);
    if (def.chance !== undefined && !(def.chance > 0 && def.chance <= 1)) say(`${where}: chance harus di (0, 1]`);
    if (def.cooldown !== undefined && def.cooldown < 0) say(`${where}: cooldown tidak boleh negatif`);
    def.steps.forEach((step, i) => {
      const at = `${where} langkah ${i + 1}`;
      if ((step.delay ?? 0) < 0 || (step.delay ?? 0) > 30) say(`${at}: delay di luar 0 sampai 30 detik`);
      if (step.type === 'silence') {
        if (step.duration < SILENCE_MIN_SEC || step.duration > SILENCE_MAX_SEC) {
          say(`${at}: keheningan harus ${SILENCE_MIN_SEC} sampai ${SILENCE_MAX_SEC} detik`);
        }
        return;
      }
      if (!(SOUND_IDS as readonly string[]).includes(step.sound)) say(`${at}: suara tidak dikenal: ${step.sound}`);
      if (step.direction !== undefined && !(DIRECTIONS as readonly string[]).includes(step.direction)) {
        say(`${at}: arah tidak dikenal: ${step.direction}`);
      }
      if (!(step.volume > 0 && step.volume <= MAX_CUE_VOLUME)) say(`${at}: volume harus di (0, ${MAX_CUE_VOLUME}]`);
      if (step.truncate !== undefined && !(step.truncate > 0 && step.truncate <= 1)) say(`${at}: truncate harus di (0, 1]`);
      if (step.rate !== undefined && !(step.rate >= 0.5 && step.rate <= 2)) say(`${at}: rate harus 0.5 sampai 2`);
    });
  }

  for (const [name, profile] of Object.entries(data.profiles)) {
    const where = `Profil ${name}`;
    for (const [layer, level] of Object.entries(profile.layers)) {
      if (!(LAYER_IDS as readonly string[]).includes(layer)) say(`${where}: lapisan tidak dikenal: ${layer}`);
      if (!(level >= 0 && level <= 1)) say(`${where}: level ${layer} harus 0 sampai 1`);
    }
    if (profile.pool && !data.pools[profile.pool]) say(`${where}: kolam tidak ada: ${profile.pool}`);
    if (profile.interval && !(profile.interval[0] > 0 && profile.interval[0] <= profile.interval[1])) {
      say(`${where}: interval tidak valid`);
    }
  }

  for (const [name, pool] of Object.entries(data.pools)) {
    if (pool.length === 0) say(`Kolam ${name}: kosong`);
    pool.forEach((entry, i) => {
      const at = `Kolam ${name} entri ${i + 1}`;
      if (!(SOUND_IDS as readonly string[]).includes(entry.sound)) say(`${at}: suara tidak dikenal: ${entry.sound}`);
      if (!(entry.weight > 0)) say(`${at}: bobot harus positif`);
      if (entry.direction !== undefined && !(DIRECTIONS as readonly string[]).includes(entry.direction)) {
        say(`${at}: arah tidak dikenal: ${entry.direction}`);
      }
      const [lo, hi] = entry.volume;
      if (!(lo > 0 && lo <= hi && hi <= MAX_CUE_VOLUME)) say(`${at}: rentang volume tidak valid`);
      if (entry.truncate !== undefined && !(entry.truncate > 0 && entry.truncate <= 1)) say(`${at}: truncate harus di (0, 1]`);
    });
  }

  return problems;
}
