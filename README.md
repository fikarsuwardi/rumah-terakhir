# Rumah Terakhir

Game horor investigasi naratif di browser. Detektif Arka Wijaya kembali ke rumah keluarga Santosa
yang kosong selama dua belas tahun, setelah laporan warga: suara anak kecil terdengar setiap
pukul 03.13. Tanpa jumpscare, tanpa monster, tanpa combat. Ketakutan dibangun dari suasana,
keheningan, dan suara yang datang dari arah yang salah.

Status: **versi 0.3.0, Bab 1 (Panggilan Terakhir) dan Bab 2 (Rumah yang Berbohong) bisa dimainkan
penuh.** Bab 3 sampai 6, puzzle, dan keempat ending masih direncanakan (lihat `docs/roadmap.md`).
Gunakan headphone.

Peringatan isi: kematian dan kekerasan dalam rumah tangga.

## Cara menjalankan

Butuh Node 22.11 atau lebih baru.

```bash
npm install
npm run dev        # server pengembangan di http://localhost:5176
```

Build dan lihat hasilnya:

```bash
npm run build      # typecheck + tes tipe + build produksi ke dist/
npm run preview    # menyajikan dist/ di http://localhost:4176
```

Hasil build berada di `dist/` dan bisa disajikan dari folder mana saja (`base: './'`).

## Skrip

| Skrip | Fungsi |
|---|---|
| `npm run dev` | Server pengembangan Vite |
| `npm run build` | `tsc --noEmit`, tipe untuk tes, lalu `vite build` |
| `npm run preview` | Menyajikan hasil build |
| `npm run typecheck` | Hanya pemeriksaan tipe (game dan tes) |
| `npm test` | Vitest: logika murni, data cerita, audio, simpanan, dan pemindai em dash |

## Yang bisa dicoba sekarang

- Layar judul dengan Mulai dan Lanjutkan (bila ada simpanan), tombol Suara.
- Sepuluh ruangan: Teras Depan, Ruang Tamu, Kaki Tangga, Lorong, Dapur dan Ruang Makan (Bab 1),
  lalu Lorong Lantai Atas, Kamar Raka, Ruang Kerja Pak Santosa, Kamar Nadia, dan ruang tersembunyi
  di bawah tangga (Bab 2). Ketuk atau klik benda yang berpendar samar, seret atau pakai tombol
  panah untuk melihat sekeliling.
- Enam belas bukti (delapan per bab): dari catatan laporan dan surat tanpa perangko sampai buku
  harian Nadia, salinan dokumen yayasan, dan dua kaset rekaman. Urutan menemukannya bebas, kecuali
  kamar Nadia (kuncinya ada di jam besar) dan ruang tersembunyi (terbuka setelah buku harian).
- Rekaman bisa diputar dari panel Bukti (tombol Putar rekaman). Teksnya tampil sebagai subtitle,
  suaranya sintetis, dan rumah menjawab sesudahnya.
- Rumah berubah menurut progres: lampu dapur menyala setelah surat dibaca, pada pukul 03.13 semua
  lampu padam (termasuk kap lampu yang dilukis) dan suasana suara berganti, dan pintu ruang kerja
  terbuka sejengkal setelah kaset keluarga didengar.
- Peristiwa 03.13: keheningan total, telepon berdering di lantai atas, suara anak yang terputus.
- Panel Bukti, Menu (volume, bisu, simpan, kembali ke judul), simpan otomatis.
- Audio sintetis: hujan, angin, dengung listrik, jam, suara acak, suara arah, keheningan 2 sampai
  3 detik sebelum momen penting, dan suara yang sengaja tidak selesai.
- Kartu bab di setiap pergantian bab. Kartu Bab 2 membuka Bab 2. Setelah Bab 2, kartu Bab 3 muncul:
  Bab 3 belum bisa dimainkan, tetapi kemajuan sudah tersimpan di awal Bab 3 (Lanjutkan membawa
  kembali ke kartu itu). Simpanan dari 0.1.0 dan 0.2.0 tetap bisa dimuat dan dilanjutkan.

Kontrol: ketuk atau klik benda untuk memeriksa. Papan ketik: panah kiri dan kanan menggeser
pandangan, panah atas dan bawah memilih benda, Enter memeriksa, Escape menutup panel.

## Teknologi

| Bagian | Pilihan | Alasan |
|---|---|---|
| Bundler | Vite 6 | Cepat, kompatibel dengan Node 22.11 (Vite 7 butuh 22.12) |
| Bahasa | TypeScript strict | Isi game berupa data, tipe menjaga agar rujukan tidak putus |
| Render ruangan | Phaser 3.90 | Kamera, input, WebGL, dan animasi siap pakai untuk ruangan 2D berlapis cahaya |
| UI | HTML dan CSS biasa | Teks, tombol, dan panel lebih mudah dibuat responsif dan dapat diakses |
| Audio | Web Audio API (sintesis) | Tanpa berkas audio, tanpa lisensi, mendukung audio spasial HRTF |
| Tes | Vitest | Logika murni dites di Node, tanpa browser |

Phaser dipilih karena proyek acuan (`../tanah-sunyi`) sudah memakainya, jadi pola, versi, dan
pengalaman bisa dipakai ulang, dan karena kamera, hitbox, dan animasi cahaya ruangan jadi sederhana.
Phaser dimuat malas selagi pemain membaca layar judul, sehingga layar judul tampil cepat.

## Struktur

```
rumah-terakhir/
  index.html            titik masuk Vite
  public/               favicon (buatan sendiri)
  src/
    core/               logika murni (state, sesi, dialog, bukti, kebenaran, ending, simpanan)
    audio/              peta event ke suara, penjadwal, engine Web Audio, sintesis
    game/               penyambung (GameController), adegan Phaser, pelukis latar
    ui/                 HTML/CSS: judul, HUD, dialog, panel bukti, menu, kartu bab
    styles/             main.css
  story/                teks cerita (bab, karakter, ending, dialog, pemicu) sebagai JSON
  data/                 ruangan, hotspot, bukti sebagai JSON
  audio/                profil ambience, kolam suara acak, peta event ke suara (JSON)
  assets/               cadangan untuk aset buatan sendiri (kosong, lihat README di dalamnya)
  docs/                 game-design, story-bible, audio-design, roadmap
  tests/                Vitest
```

Prinsip utama: **semua isi game (teks, ruangan, bukti, event audio) berada di JSON**, bukan di
komponen UI. `src/core` tidak menyentuh DOM, Phaser, atau Web Audio, jadi bisa dites di Node.

## Dokumentasi

- `docs/game-design.md`: mekanik, sistem, arsitektur, cara menambah konten.
- `docs/story-bible.md`: premis, karakter, kronologi, bab, ending, bukti, pedoman penulisan.
- `docs/audio-design.md`: prinsip audio, lapisan, peta event, arah spasial, kalibrasi.
- `docs/roadmap.md`: yang sudah selesai, langkah berikutnya, integrasi yang belum dikerjakan.
- `CLAUDE.md`: aturan proyek untuk sesi pengembangan berikutnya.

## Lisensi aset

Semua aset di proyek ini **dibuat sendiri** di dalam kode dan tidak ada yang diunduh atau disalin:

- **Grafis:** ruangan, hujan, debu, cahaya, dan siluet rumah di layar judul dilukis dengan kode
  (Canvas 2D di `src/game/roomArt.ts`, SVG di `src/ui/TitleScreen.ts`). Tidak ada berkas gambar.
- **Favicon:** `public/favicon.svg`, dibuat sendiri.
- **Audio:** semua suara (ambience dan suara sekali-bunyi) disintesis dengan Web Audio di
  `src/audio/synth.ts` dan `src/audio/engine.ts`. Tidak ada berkas audio dan tidak ada sampel.
- **Font:** font sistem pengguna (`system-ui` untuk antarmuka, `Iowan Old Style`, `Palatino`,
  `Georgia` untuk teks cerita). Tidak ada font yang diunduh, termasuk dari Google Fonts.
- **Teks dan cerita:** ditulis sendiri untuk proyek ini.
- **Paket npm:** Phaser (MIT), Vite (MIT), TypeScript (Apache 2.0), Vitest (MIT), dan
  dependensinya, dipasang lewat `npm install`.

Bila nanti ada aset pihak ketiga, tambahkan sumber, penulis, lisensi, dan tautannya di bagian
ini sebelum aset itu dipakai.
