/**
 * Tipe bersama untuk logika game. Berkas di src/core/ adalah TypeScript murni:
 * tanpa DOM, tanpa Phaser, tanpa Web Audio, supaya semuanya bisa dites di Node.
 */
import { L } from '../i18n/lang';

/** Ukuran panggung ruangan (koordinat hotspot dan lampu memakai satuan ini). */
export const STAGE_WIDTH = 1600;
export const STAGE_HEIGHT = 900;

export const EVIDENCE_KINDS = ['foto', 'rekaman', 'surat', 'bekas_darah', 'catatan', 'ingatan'] as const;
export type EvidenceKind = (typeof EVIDENCE_KINDS)[number];

export const EVIDENCE_KIND_LABEL: Record<EvidenceKind, string> = {
  foto: L('Foto', 'Photo'),
  rekaman: L('Rekaman', 'Recording'),
  surat: L('Surat', 'Letter'),
  bekas_darah: L('Bekas darah', 'Bloodstain'),
  catatan: L('Catatan', 'Note'),
  ingatan: L('Ingatan', 'Memory'),
};

/** Tersangka yang bisa dituduh Arka. Pelaku sebenarnya: lihat CULPRIT di balance.ts. */
export const SUSPECTS = ['raka', 'bima', 'pak_hadi'] as const;
export type SuspectId = (typeof SUSPECTS)[number];

/** Keputusan akhir di Bab 6. */
export const DECISIONS = ['buka_kasus', 'tutup_kasus', 'lindungi_raka'] as const;
export type DecisionId = (typeof DECISIONS)[number];

export const ENDING_IDS = ['kebenaran_terbuka', 'keadilan_pahit', 'rumah_menang', 'rahasia'] as const;
export type EndingId = (typeof ENDING_IDS)[number];

/** Syarat sederhana. Semua bagian yang diisi harus terpenuhi (logika DAN). */
export interface Condition {
  /** Semua flag ini harus bernilai true. */
  flags?: string[];
  /** Semua flag ini harus tidak true. */
  notFlags?: string[];
  /** Paling sedikit satu flag ini harus true (logika ATAU, mis. salah satu tuduhan salah pernah diucapkan). */
  anyFlags?: string[];
  /** Semua bukti ini harus sudah dimiliki. */
  evidence?: string[];
  /** Semua bukti ini belum boleh dimiliki. */
  notEvidence?: string[];
  chapterMin?: number;
  chapterMax?: number;
  truthMin?: number;
  truthMax?: number;
}

/** Perubahan yang dijalankan oleh hotspot, baris dialog, atau akhir dialog. */
export type Effect =
  | { type: 'evidence'; id: string }
  | { type: 'flag'; flag: string; value?: boolean }
  | { type: 'room'; id: string }
  | { type: 'truth'; delta: number }
  | { type: 'chapter'; chapter: number }
  /** Memicu peristiwa cerita bebas (id mengikuti pola di docs/audio-design.md). */
  | { type: 'event'; id: string }
  /** Antre dialog lain, dimulai setelah dialog yang berjalan selesai. */
  | { type: 'dialogue'; id: string }
  /** Menambah waktu dalam game (menit). */
  | { type: 'time'; add: number }
  /** Memajukan jam ke waktu tertentu ("HH:MM"). Tidak pernah memundurkan jam. */
  | { type: 'clock'; at: string }
  | { type: 'accuse'; suspect: SuspectId }
  | { type: 'decision'; id: DecisionId };

export interface DialogueLine {
  /** Id karakter di story/characters.json, termasuk "narator" dan "suara". */
  speaker: string;
  text: string;
  /** Baris dilewati bila syarat tidak terpenuhi. */
  when?: Condition;
  /** Dijalankan saat baris ini mulai tampil. */
  effects?: Effect[];
}

export interface DialogueDef {
  id: string;
  lines: DialogueLine[];
  /** Dijalankan setelah baris terakhir ditutup. */
  onEnd?: Effect[];
}

export interface CharacterDef {
  id: string;
  /** Nama yang tampil di dialog. Kosong berarti narasi tanpa papan nama. */
  name: string;
  role: string;
  /** Warna papan nama (CSS). */
  color: string;
}

export interface EvidenceDef {
  id: string;
  kind: EvidenceKind;
  title: string;
  /** Satu kalimat untuk daftar. */
  summary: string;
  /** Isi lengkap (isi surat, deskripsi foto, transkrip). Boleh berisi baris baru. */
  text: string;
  /** Bab tempat bukti ini ditemukan. */
  chapter: number;
  /** Perubahan skor kebenaran saat ditemukan (default 0). */
  truth?: number;
  /** Ke arah siapa bukti ini menunjuk di permukaan (menambah kecurigaan). */
  leads?: Partial<Record<SuspectId, number>>;
  /** Hanya untuk bukti jenis rekaman: bisa diputar dari panel Bukti, tekstnya tampil sebagai subtitle. */
  recording?: RecordingDef;
}

/** Cara memutar sebuah rekaman. Teks rekaman adalah dialog biasa dengan pembicara berawalan "rek_". */
export interface RecordingDef {
  /** Id dialog yang diputar sebagai subtitle. */
  dialogue: string;
  /** Rekaman hanya bisa diputar bila syarat ini terpenuhi (mis. pemutar kaset sudah ditemukan). */
  requires?: Condition;
  /** Petunjuk yang tampil di panel bila syarat belum terpenuhi. */
  lockedHint?: string;
  /** Flag yang diisi saat rekaman selesai didengar sampai habis (untuk syarat cerita). */
  heardFlag: string;
}

export interface Interaction {
  when?: Condition;
  dialogue?: string;
  effects?: Effect[];
}

export interface HotspotDef {
  id: string;
  label: string;
  kind?: 'periksa' | 'pintu';
  /** Kotak di panggung: x, y adalah pojok kiri atas. */
  x: number;
  y: number;
  w: number;
  h: number;
  /** Hotspot hanya tampil bila syarat ini terpenuhi. */
  when?: Condition;
  /** Dievaluasi berurutan, yang pertama terpenuhi dijalankan. */
  interactions: Interaction[];
}

export interface RoomLight {
  x: number;
  y: number;
  radius: number;
  /** Warna CSS. */
  color: string;
  /** Kekuatan cahaya 0 sampai 1. */
  intensity: number;
  /** Seberapa sering cahaya berkedip 0 sampai 1. */
  flicker: number;
  /** Cahaya hanya menyala bila syarat ini terpenuhi (rumah berubah mengikuti cerita). */
  when?: Condition;
}

/** Profil ambience pengganti yang berlaku di sebuah ruangan selama syaratnya terpenuhi. */
export interface AudioVariant {
  when: Condition;
  /** Kunci profil ambience di audio/profiles.json. */
  profile: string;
}

/** Latar pengganti yang berlaku di sebuah ruangan selama syaratnya terpenuhi (mis. lampu padam). */
export interface ArtVariant {
  when: Condition;
  /** Kunci pelukis latar di src/game/roomArt.ts. */
  art: string;
}

export interface RoomDef {
  id: string;
  name: string;
  /** Kunci pelukis latar di src/game/roomArt.ts. */
  art: string;
  /** Kunci profil ambience di audio/profiles.json. */
  audioProfile: string;
  /** Dievaluasi berurutan; yang pertama terpenuhi menggantikan audioProfile (suasana ikut berubah). */
  audioVariants?: AudioVariant[];
  /** Dievaluasi berurutan; yang pertama terpenuhi menggantikan art. Dipilih saat masuk ruangan. */
  artVariants?: ArtVariant[];
  visual?: {
    /** Kerapatan hujan 0 sampai 1. */
    rain?: number;
    /** Jumlah debu melayang. */
    dust?: number;
    lights?: RoomLight[];
  };
  hotspots: HotspotDef[];
}

export interface ChapterDef {
  id: number;
  title: string;
  summary: string;
  status: 'tersedia' | 'direncanakan';
  /** Hanya untuk bab yang tersedia. */
  startRoom?: string;
  /** Jam awal "HH:MM". */
  startTime?: string;
  startDialogue?: string;
}

export interface EndingDef {
  id: EndingId;
  title: string;
  /** Id dialog adegan penutup: diputar di dunia permainan sebelum layar ending. Akhirnya memancarkan ending:<id>. */
  scene: string;
  /** Epilog singkat (paragraf). */
  epilogue: string[];
  /** Kalimat terakhir suara anak kecil di akhir game. Hanya boleh muncul di layar ending. */
  finalWhisper: string;
}

/** Satu pilihan di panel Keputusan (Bab 6). Catatan tambahan tampil bila syaratnya terpenuhi. */
export interface DecisionOptionDef {
  id: DecisionId;
  title: string;
  summary: string;
  notes: SuspectNoteDef[];
}

/** Teks panel Keputusan. `filed` adalah nama yang tercatat di berkas menurut tuduhan terakhir. */
export interface DecisionDef {
  intro: string;
  filed: Record<SuspectId | 'none', string>;
  /** Peringatan di langkah konfirmasi: keputusan tidak bisa dibatalkan. */
  confirm: string;
  options: DecisionOptionDef[];
}

/** Satu catatan tentang tersangka yang tampil di panel Tersangka begitu syaratnya terpenuhi. */
export interface SuspectNoteDef {
  when?: Condition;
  text: string;
}

/** Tersangka di panel Tersangka. Teksnya di story/suspects.json, bukan di komponen UI. */
export interface SuspectDef {
  id: SuspectId;
  /** Nama yang tampil. Bila `known` belum terpenuhi, yang tampil `hiddenName`. */
  name: string;
  summary: string;
  /** Syarat nama orang ini diketahui Arka. Selama belum, ia tidak bisa dituduh. */
  known?: Condition;
  hiddenName?: string;
  hiddenSummary?: string;
  /** Catatan Arka yang bertambah bersama bukti (semua yang syaratnya terpenuhi tampil berurutan). */
  notes: SuspectNoteDef[];
  /** Dialog yang diputar setelah tuduhan salah ke orang ini. */
  wrongDialogue?: string;
  /** Dialog yang diputar setelah tuduhan benar dan berdasar. */
  rightDialogue?: string;
}

/** Teks panel Tersangka (pengantar, konfirmasi, penolakan) dan daftar tersangkanya. */
export interface SuspectsDef {
  intro: string;
  evidenceHint: string;
  confirm: string;
  messages: {
    noEvidence: string;
    unknown: string;
    notEnough: string;
    already: string;
  };
  suspects: SuspectDef[];
}

/**
 * Tujuan yang tampil di atas layar. Per bab, yang pertama dan belum tercapai yang dipakai. Tujuan
 * terakhir di tiap bab tidak punya `until`, supaya pemain selalu melihat langkah berikutnya.
 */
export interface ObjectiveDef {
  id: string;
  chapter: number;
  /** Tujuan tercapai begitu syarat ini terpenuhi. */
  until?: Condition;
  text: string;
}

/** Berkas kasus (story/case.json): prolog, ringkasan perkara, tugas, cara main, dan daftar tujuan. */
export interface CaseDef {
  title: string;
  prologue: string[];
  facts: { id: string; label: string; text: string }[];
  task: string;
  guide: string[];
  objectives: ObjectiveDef[];
}

/**
 * Pemicu cerita: begitu syarat terpenuhi (dan tidak ada dialog yang sedang berjalan), efeknya
 * dijalankan satu kali. Dipakai untuk kemajuan cerita yang tidak terikat satu hotspot.
 */
export interface TriggerDef {
  id: string;
  when: Condition;
  effects: Effect[];
}

/** Satu kepingan di papan kronologi: kejadian malam itu yang harus ditaruh pada jamnya. */
export interface BoardCardDef {
  id: string;
  title: string;
  text: string;
  /** Asal kepingan (nama bukti atau berkas), tampil di kartu. */
  source: string;
  /** Id slot jam yang benar. Kosong berarti kepingan menyesatkan (versi berkas yang salah). */
  slot?: string;
  /** Kepingan baru bisa dipakai bila syarat ini terpenuhi (bukti sudah ditemukan atau didengar). */
  requires?: Condition;
  /** Petunjuk yang tampil di papan selama kepingan belum bisa dipakai. */
  lockedHint?: string;
}

/** Satu jam di papan, "HH:MM" menurut malam kejadian (bukan jam game). */
export interface BoardSlotDef {
  id: string;
  time: string;
}

/** Satu bagian papan: beberapa jam yang harus diisi dengan kepingan yang tepat. */
export interface BoardPhaseDef {
  id: string;
  title: string;
  intro: string;
  slots: BoardSlotDef[];
  cards: BoardCardDef[];
  /** Reaksi rumah untuk susunan salah, bergilir menurut jumlah percobaan. */
  wrong: string[];
  /** Reaksi rumah bila kepingan menyesatkan ikut ditaruh. */
  lie: string;
  /** Petunjuk Arka, muncul bertahap sesudah percobaan ketiga. */
  hints: string[];
  /** Dialog ingatan yang diputar rumah saat susunan benar. */
  solvedDialogue: string;
}

export interface BoardDef {
  phases: BoardPhaseDef[];
}

/** Susunan pemain di satu bagian papan: id kepingan per slot (null bila kosong) dan jumlah percobaan salah. */
export interface BoardPhaseState {
  slots: (string | null)[];
  tries: number;
}

export interface GameState {
  chapter: number;
  roomId: string;
  /** Menit sejak tengah malam. */
  minute: number;
  visited: string[];
  flags: Record<string, boolean>;
  /** Id bukti menurut urutan ditemukan, tanpa duplikat. */
  evidence: string[];
  /** Skor kebenaran 0 sampai 100: seberapa dekat pemahaman Arka dengan kejadian sebenarnya. */
  truth: number;
  /** Kecurigaan Arka per tersangka (dari bukti dan tuduhan). */
  suspicion: Record<SuspectId, number>;
  /** Tuduhan terakhir yang masih berlaku. */
  accusation: SuspectId | null;
  accusations: SuspectId[];
  decision: DecisionId | null;
  /** Susunan papan kronologi per bagian (mulai Bab 3). */
  board: Record<string, BoardPhaseState>;
}

/** Id peristiwa cerita, mis. "evidence:foto_keluarga". Pola lengkap ada di docs/audio-design.md. */
export type StoryEventId = string;
