# Aturan proyek RUMAH TERAKHIR

- Game horor investigasi naratif untuk browser (HP dan desktop). Bahasa game, dokumen, dan
  komentar: Bahasa Indonesia.
- **Tanpa jumpscare visual, tanpa monster yang menyerang, tanpa combat.** Horor dari suasana,
  cahaya, ruang kosong, keheningan, dan suara arah. Suara boleh mendadak, tetapi tidak harus
  diikuti sesuatu. `audio/event-map.json` dibatasi validator (volume maksimal 0,5, keheningan
  2 sampai 3 detik).
- **Jangan pernah memakai em dash atau en dash** di kode, komentar, dokumen, teks game, maupun
  pesan commit. Gunakan koma, titik dua, titik, atau kurung. `tests/no-dash.test.ts` memeriksanya
  untuk semua berkas teks (kecuali `node_modules` dan `dist`).
- Stack: Vite 6 (mesin ini Node 22.11, Vite 7 butuh 22.12), TypeScript strict, Phaser 3.90, Vitest.
  Phaser hanya merender ruangan; UI (judul, HUD, dialog, panel) adalah HTML/CSS.
- Semua aset buatan sendiri: grafis dilukis dengan kode, audio disintesis dengan Web Audio, font
  sistem. **Jangan mengunduh aset apa pun** (gambar, suara, font, termasuk Google Fonts) tanpa
  persetujuan pemilik, dan catat di README bagian "Lisensi aset".
- Solusi gratis saja.

## Struktur

```
story/*.json, data/*.json, audio/*.json   isi game (teks, ruangan, bukti, event audio)
src/core/        logika murni: tanpa DOM, Phaser, atau Web Audio. Dites di Node.
src/audio/       types, spatial, director, scheduler, validate (murni); engine dan synth (Web Audio)
src/game/        GameController (penyambung), RoomScene (Phaser), bridge, roomArt, phaserGame
src/ui/          komponen HTML/CSS
tests/           Vitest
docs/            game-design, story-bible, audio-design, roadmap
```

## Aturan arsitektur

- Isi game ada di JSON. Jangan menulis teks cerita, dialog, atau daftar bukti di komponen UI.
- `GameSession` (`src/core/session.ts`) adalah satu-satunya pintu mengubah `GameState`. UI dan
  adegan Phaser tidak mengubah state langsung.
- Suara hanya dipicu lewat **peristiwa cerita** (string id, mis. `evidence:foto_keluarga`) yang
  dipetakan di `audio/event-map.json` oleh `AudioDirector`. Scene dan UI tidak memanggil suara.
  Pola id peristiwa ada di `docs/audio-design.md`.
- Menambah field ke `GameState` berarti menaikkan `SAVE_VERSION`, menulis migrasi, dan menambah tes
  di `tests/save.test.ts`.
- Angka keseimbangan (skor kebenaran, ambang ending) hanya di `src/core/balance.ts`.
- Jangan membuat `AudioContext` sebelum gestur pemain. Pada sentuhan, gestur yang sah adalah
  `touchend` atau `pointerup` (bukan `pointerdown`); pendengar di `AudioEngine.arm()` sengaja tetap
  terpasang sampai konteks berjalan. Jangan disederhanakan.
- Lepas-jari yang berawal di elemen HTML di atas kanvas (tombol geser, Tutup, dialog) ikut
  diteruskan Phaser. Handler hotspot di `RoomScene.addHotspot` memeriksa `p.event.target ===
  game.canvas`. Jangan dihapus.
- `Scene.lights` di Phaser sudah dipakai bawaan; lampu ruangan dinamai `lamps`.
- Suasana suara yang berubah menurut progres memakai `RoomDef.audioVariants` dan
  `audioProfileFor` (`src/core/audioProfile.ts`), bukan kode di scene. Jam yang harus jatuh di
  waktu pasti memakai efek `clock`, bukan menjumlahkan efek `time`.
- Menambah ruangan berarti mengisi pintu dua arah (tes `isi Bab 1 yang lengkap` memeriksa
  keterjangkauan) dan, bila alurnya baru, memperbarui helper rute di `tests/slice.test.ts`.

## Verifikasi sebelum menyatakan selesai

1. `npm run typecheck`, `npm test`, `npm run build` harus sukses.
2. Buka hasil build di browser pada ukuran desktop (sekitar 1280x720) dan HP (375x812) tanpa galat
   konsol. Jalankan alur: Mulai, dialog, periksa benda, panel Bukti, Menu, simpan, muat ulang,
   Lanjutkan, kartu bab. Jalur cepat: `npm run build`, `npx vite preview --port <bebas>
   --strictPort`, lalu Chrome headless (`--headless=new`) dikendalikan lewat CDP (WebSocket bawaan
   Node 22). Pakai port debug dan profil sementara sendiri, jangan menyentuh Chrome milik pengguna.
   Matikan server dan Chrome headless setelahnya.
3. Pindai em dash dan en dash di seluruh proyek hingga nol (tes `no-dash` sudah melakukannya).
4. Perbarui `docs/roadmap.md` (yang selesai, langkah berikutnya). Simpan progres di dokumen supaya
   sesi berikutnya bisa lanjut.

## Jangan dikerjakan tanpa diminta

- `git init`, commit, push, dan deploy (Cloudflare Pages, itch.io). Tanya pemilik dulu.
- Integrasi proyek lain: statistik ke `laporan-game.pages.dev`, tombol Trakteer, review skor
  1 sampai 10, jumlah pemain di layar judul. Catatan dan rujukannya ada di `docs/roadmap.md`
  (bagian "Integrasi yang BELUM dikerjakan") dan di `../tanah-sunyi/CLAUDE.md`.
- Mengubah `.claude/agents/rumah-terakhir-dev.md`.

## Tahap berikutnya

Lihat `docs/roadmap.md`. Tahap 0 (fondasi) dan Tahap 1 (Bab 1 penuh, versi 0.2.0) selesai.
Urutan yang disarankan berikutnya: Bab 2 sampai 6, puzzle, UI tuduhan dan keputusan akhir, ending,
polish audio (kalibrasi dengan telinga), uji HP sungguhan.
