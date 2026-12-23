# Rumah Terakhir

Game horor investigasi naratif di browser. Detektif Arka Wijaya kembali ke rumah keluarga Santosa
yang kosong selama dua belas tahun, setelah laporan warga: suara anak kecil terdengar setiap
pukul 03.13. Tanpa jumpscare, tanpa monster, tanpa combat. Ketakutan dibangun dari suasana,
keheningan, dan suara yang datang dari arah yang salah.

Status: **versi 1.0.0, game bisa ditamatkan.** Bab 1 (Panggilan Terakhir), Bab 2 (Rumah yang
Berbohong), Bab 3 (Malam Pembunuhan), Bab 4 (Raka Bukan Satu-satunya), Bab 5 (Rumah Memilih Sisi),
dan Bab 6 (Kebenaran Terakhir) bisa dimainkan penuh, dengan keempat ending (Kebenaran Terbuka,
Keadilan Pahit, Rumah Menang, Yang Menjaga Rumah). Yang belum: kalibrasi level audio dengan telinga,
polish visual, dan uji HP sungguhan (lihat `docs/roadmap.md`). Gunakan headphone.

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
- Dua belas ruangan (dipakai ulang di Bab 3, 4, 5, dan 6 dengan lapisan baru): Teras Depan, Ruang Tamu, Kaki
  Tangga, Lorong, Dapur dan Ruang Makan (Bab 1), lalu Lorong Lantai Atas, Kamar Raka, Ruang Kerja
  Pak Santosa, Kamar Nadia, dan ruang tersembunyi di bawah tangga (Bab 2), dan rumah Pak Hadi di
  nomor 5 (Bab 4, hangat dan tenang, satu-satunya ruangan yang tidak dingin), dan Ruang di Bawah Papan
  (Bab 6, sempit, dirawat, nyaris tanpa suara). Ketuk atau klik
  benda yang berpendar samar, seret atau pakai tombol panah untuk melihat sekeliling. Di Bab 4
  teras sudah fajar: langit pucat, lampu jalan padam, satu jendela menyala di ujung gang.
- Tiga puluh sembilan bukti (delapan di Bab 1, delapan di Bab 2, tujuh di Bab 3, tujuh di Bab 4,
  lima di Bab 5, empat di Bab 6, dua di antaranya opsional): dari
  catatan laporan dan surat tanpa perangko sampai buku harian Nadia, salinan dokumen yayasan, kaset
  rekaman (dua sisi), buku jaga Pak Hadi, berita acara adopsi, dan surat seorang anak sebelas
  tahun. Urutan menemukannya bebas, kecuali kamar Nadia (kuncinya ada di jam besar), ruang
  tersembunyi (terbuka setelah buku harian), bukti Bab 3 yang membuka satu sama lain lewat papan
  kronologi, dan bukti Bab 4 yang menunggu Pak Hadi bicara, lalu brankas di balik piagam, lalu laci
  Raka dan pintu belakang, dan bukti Bab 5 yang berurutan lewat ingatan rumah (kursi kelima, telepon
  Bu Santosa, kamar Nadia, dinding hitungan). Bab 6 punya dua bukti opsional: gelas seng di ruang
  bawah dan sisi B kaset terakhir Raka. Tidak ada jalan buntu.
- **Panel Tersangka (mulai Bab 4):** tombol Tersangka di pojok layar. Pilih seseorang, baca
  catatan Arka tentangnya (kualitatif, tanpa angka), pilih sampai empat bukti yang menunjuknya,
  lalu Sebut nama. Nama Bima baru bisa disebut setelah Arka tahu siapa penulis surat B.
  Tuduhan yang salah menurunkan kebenaran, dicatat, dan rumah menjawab dengan suara. Tuduhan ke
  Bima tanpa dasar cukup ditolak Arka dengan lembut (tidak dihukum, tidak dicatat). Keputusan
  akhir membaca tuduhan terakhir ini di Bab 6.
- **Rumah memihak (Bab 5):** pagi tidak mau masuk dan rumah "menyerang" hanya lewat suara dan
  ruang: lorong yang tidak memendek, pintu yang menutup sendiri di belakang, dapur yang menata
  lima piring, dan hitungan anak kecil yang naik dari "satu" sampai lima puluh sembilan. Rumah
  memihak ingatan, bukan Arka: yang pernah menyebut nama yang salah mendapati rumah lebih dingin,
  yang menyebut Bima dengan benar mendapati rumah lebih tenang. Tanpa hukuman, tanpa sosok, tanpa
  jumpscare. Bab berakhir dengan tiga ketukan dari bawah lantai.
- **Bab 6 dan keputusan akhir:** papan lantai di ruang di bawah tangga dibuka dengan kode ketukan
  (jawaban yang salah hanya membuat rumah diam). Di bawahnya ada kaset terakhir Raka dengan dua
  sisi: sisi A wajib, sisi B opsional (kaset dibalik), dan sebuah gelas seng yang tidak dijelaskan.
  Setelah sisi A, tombol Keputusan muncul: Buka kasus kembali, Tutup kasus, atau Lindungi Raka,
  dengan nama di berkas mengikuti tuduhan terakhir di panel Tersangka. Keputusan dikonfirmasi dan
  tidak bisa dibatalkan.
- **Empat ending:** Kebenaran Terbuka (Bima terbukti dan kasus dibuka), Keadilan Pahit (kebenaran
  utuh, termasuk bagian Raka yang tidak enak), Rumah Menang (salah tuduh, kasus ditutup, atau bukti
  kurang), dan Yang Menjaga Rumah (ending rahasia, butuh kebenaran hampir utuh dan petunjuk halus).
  Layar ending menampilkan epilog pelan-pelan, lalu bisikan penutup. Layar judul menandai ending yang
  sudah dicapai, dan Main lagi tersedia dari layar ending.
- **Papan kronologi (Bab 3):** tombol Papan di pojok layar. Ketuk satu kepingan, lalu ketuk jam
  tempatnya (tanpa seret, nyaman di HP). Sembilan jam dalam tiga fase. Susunan salah tidak
  dihukum: rumah hanya bereaksi, dan makin sering salah makin jelas petunjuknya. Susunan benar
  membuat rumah memutar ingatan malam itu.
- Panel Bukti menandai bukti baru, menggulir otomatis ke sana, dan punya penyaring jenis yang
  tetap terlihat saat daftar digulir.
- Rekaman bisa diputar dari panel Bukti (tombol Putar rekaman). Teksnya tampil sebagai subtitle,
  suaranya sintetis, dan rumah menjawab sesudahnya.
- Rumah berubah menurut progres: lampu dapur menyala setelah surat dibaca, pada pukul 03.13 semua
  lampu padam (termasuk kap lampu yang dilukis) dan suasana suara berganti, dan pintu ruang kerja
  terbuka sejengkal setelah kaset keluarga didengar.
- Peristiwa 03.13: keheningan total, telepon berdering di lantai atas, suara anak yang terputus.
- Ingatan malam itu (Bab 3): suara keluarga yang diputar rumah, ketukan dari luar dan dari dalam
  kamar, selot yang digeser, gagang telepon yang naik sendiri. Tanpa sosok dan tanpa jumpscare.
- Panel Bukti, Menu (volume, bisu, simpan, kembali ke judul), simpan otomatis.
- Audio sintetis: hujan, angin, dengung listrik, jam, suara acak, suara arah, keheningan 2 sampai
  3 detik sebelum momen penting, dan suara yang sengaja tidak selesai.
- Kartu bab di setiap pergantian bab. Kartu Bab 2, 3, 4, 5, dan 6 membuka bab itu. Simpanan dari
  0.1.0 sampai 0.6.0 (termasuk yang berhenti di kartu Bab 3, 4, 5, atau 6) tetap bisa dimuat dan
  dilanjutkan.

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
    core/               logika murni (state, sesi, dialog, bukti, papan, tuduhan, kebenaran, keputusan, ending, simpanan)
    audio/              peta event ke suara, penjadwal, engine Web Audio, sintesis
    game/               penyambung (GameController), adegan Phaser, pelukis latar
    ui/                 HTML/CSS: judul, HUD, dialog, panel bukti, papan kronologi, panel tersangka, panel keputusan, layar ending, menu, kartu bab
    styles/             main.css
  story/                teks cerita (bab, karakter, ending, dialog, pemicu, tersangka) sebagai JSON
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

## Data pemain

Situs live dan itch.io mengirim empat hal ke laporan pribadi pembuat game
(https://laporan-game.pages.dev, hanya pemilik yang membaca): satu catatan kunjungan setiap halaman
dibuka (id acak perangkat, versi, browser, layar, bahasa; kota dan negara diperkirakan Cloudflare,
alamat IP tidak disimpan), nama panggilan yang wajib diisi sekali sebelum main (bisa diubah di
Pengaturan), review yang ditulis pemain sendiri dari Pengaturan atau Menu, dan permintaan baca
jumlah pemain untuk baris "Sudah dimainkan 100+ orang" di layar judul. Tidak ada yang dikirim dari
localhost atau dengan `?debug`.

Situs live (bukan itch.io) juga bertanya sekali lewat kartu kecil apakah game boleh tahu kira-kira
lokasi pemain (`src/lokasi.ts`). Opsional: izin lokasi browser baru diminta setelah pemain menekan
Boleh, posisinya dibulatkan ke 2 desimal (sekitar 1 km) di perangkat lalu dikirim sekali, dan
menolak tidak berpengaruh apa pun ke permainan.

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
