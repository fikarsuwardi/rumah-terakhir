# Rumah Terakhir: Roadmap

Dokumen kerja untuk sesi berikutnya. Perbarui bagian "Selesai" dan centang langkah setiap kali
satu tahap rampung. Urutan tahap adalah urutan yang disarankan, bukan keharusan.

Status saat ini: **Tahap 0 (fondasi), Tahap 1 (Bab 1 penuh), dan Bab 2 (bagian pertama Tahap 2)
selesai.** Versi 0.3.0. Bab 1 dan Bab 2 bisa dimainkan dari Mulai sampai kartu Bab 3 (sedang dibuat).
Langkah berikutnya: Bab 3, Malam Pembunuhan.

## Selesai (Tahap 0: fondasi dan irisan Bab 1)

Teknologi dan proyek:
- [x] Stack: Vite 6 + TypeScript strict + Phaser 3.90 + Vitest (sama dengan `../tanah-sunyi`),
      Node 22.11. `npm audit` bersih.
- [x] Struktur folder `src/ assets/ audio/ story/ data/ docs/ tests/`, `.gitignore`, dokumen
      README, CLAUDE.md.
- [x] Phaser dimuat malas; build: `index` sekitar 66 kB (22 kB gzip), `phaserGame` 19 kB,
      `phaser` 1,48 MB (340 kB gzip).

Mesin game:
- [x] Sistem ruangan dan hotspot dari data (`data/rooms.json`), kamera pan (seret, panah, papan
      ketik), zona ketuk minimal 64 px, penanda cahaya, lampu berkedip, hujan, debu.
- [x] Sistem dialog dengan antrean, efek ketik, syarat, dan efek per baris.
- [x] Inventory bukti dengan enam jenis (foto, rekaman, surat, bekas darah, catatan, ingatan),
      penyaring, dan teks lengkap.
- [x] Progres cerita: bab, flag, waktu, bukti, skor kebenaran, kecurigaan, tuduhan salah ke Raka.
- [x] Simpan dan muat `localStorage` berversi dengan migrasi dan sanitasi. Lanjutkan di layar judul.
- [x] Penilai empat ending (`src/core/ending.ts`), teruji.
- [x] Pemicu cerita sekali jalan (`story/triggers.json`).

Audio:
- [x] Engine Web Audio sintetis (ambience: hujan, angin, dengung 50 Hz, jam), 13 suara sekali-bunyi,
      pool suara acak dengan variasi, audio spasial HRTF, keheningan 2 sampai 3 detik, suara yang
      dipotong, pembatas, volume dan bisu.
- [x] Peta event ke suara (`audio/event-map.json`) dengan validator dan tes.
- [x] AudioContext hanya setelah gestur (diperbaiki untuk sentuhan: `pointerup` dan `touchend`).

Konten Bab 1 (irisan 0.1.0, sudah digantikan Tahap 1):
- [x] Teras Depan dan Ruang Tamu, 5 hotspot, 4 bukti (catatan, surat, foto, ingatan), 10 dialog,
      satu pemicu "satu menit terakhir", kartu akhir irisan.
- [x] Layar judul dengan peringatan isi, responsif 375x812 sampai desktop.

Dokumentasi: `README.md`, `CLAUDE.md`, `docs/game-design.md`, `docs/story-bible.md`,
`docs/audio-design.md`, `docs/roadmap.md`.

Verifikasi sesi ini: `npm run typecheck` bersih, `npm test` 142 dari 142 lolos, `npm run build`
sukses, jalan penuh Bab 1 di Chrome headless desktop (1280x720) dan HP (375x812, dpr 2, sentuhan)
tanpa galat konsol; sintesis 13 suara dirender offline tanpa NaN.

Perbaikan yang ditemukan saat verifikasi (sudah dikerjakan):
- Jendela menyala di layar judul menimpa tombol Mulai: dipindah ke sisi kiri rumah.
- Di HP, AudioContext dibuat saat `pointerdown` sentuhan (belum dianggap gestur oleh Chrome)
  sehingga bisa tetap menangguhkan suara: pendengar kini tetap terpasang sampai konteks berjalan.
- Lepas-jari dari tombol HTML di atas kanvas (panah geser, Tutup) diteruskan Phaser dan bisa
  memeriksa benda di bawahnya: hotspot kini hanya merespons ketukan yang berawal di kanvas.

## Selesai (Tahap 1: Bab 1 penuh, versi 0.2.0)

Target: Bab 1 selesai dari kedatangan sampai kejadian pukul 03.13 yang mengubah arah cerita.

- [x] Tiga ruangan baru: Kaki Tangga, Lorong, Dapur dan Ruang Makan, dengan pintu dua arah
      (Teras, Ruang Tamu, Kaki Tangga, Lorong, Dapur berbentuk rantai). Pelukis latar baru di
      `src/game/roomArt.ts`. Cahaya berubah mengikuti progres (lampu dapur setelah surat, cahaya
      di ujung lorong, lampu padam dan cahaya dingin dari tangga setelah 03.13).
- [x] Hotspot dan dialog baru (20 dialog di `story/dialog/bab1_rumah.json`): kursi makan (menjelaskan
      kursi bergeser), telepon lorong, jejak lembap, noda lantai, dinding bawah tangga, kamar Nadia
      (terkunci), rak pisau, pintu belakang.
- [x] Empat bukti baru (total delapan, kebenaran 23): bekas darah (`noda_kaki_tangga`), foto
      (`foto_goresan_kursi`), catatan yang menunjuk Raka (`catatan_rak_pisau`), ingatan
      (`ingatan_telepon`).
- [x] Peristiwa 03.13: jam dimajukan lewat efek `clock`, lampu padam, keheningan total 3 detik,
      telepon berdering di lantai atas, gagang diangkat, suara anak yang terputus ("Kamu su...").
      Tanpa jumpscare, tanpa sosok. Setiap bunyi digerakkan baris dialog, bukan jam tetap.
- [x] Transisi ke Bab 2 (efek `chapter`) dengan kartu bab (`src/ui/ChapterCard.ts`, menggantikan
      kartu akhir irisan). Kartu mengatakan Bab 2 sedang dibuat, simpanan sudah di Bab 2, dan
      Lanjutkan membawa kembali ke kartu itu.
- [x] Arka dihubungkan dengan panggilan 03.13 (keputusan kreatif nomor 1, disetujui Fikar 4 Des
      2026): ia ingat pernah mengangkat telepon itu di meja piket. Kalimat utuh "Kamu sudah dengar?"
      disimpan untuk ending.
- [x] Simpanan 0.1.0 tetap bisa dimuat: `SAVE_VERSION` 2 dengan `migrateV1`, tes di
      `tests/save.test.ts`.
- [x] Tes alur penuh Bab 1 di `tests/slice.test.ts` (rute antar ruangan, urutan acak, event dan
      audio) dan validasi isi baru di `tests/content.test.ts`.
- [x] Suasana suara bergantung progres: `RoomDef.audioVariants` dan `audioProfileFor`.
      Profil baru `tangga`, `lorong`, `dapur`, `padam`. Suara baru `tetes_air`,
      `suara_telepon_anak`, `suara_telepon_putus`.

Verifikasi: `npm run typecheck` bersih, `npm test` 166 dari 166 lolos (9 berkas), `npm run build`
sukses (index 89,03 kB, 27,61 kB gzip; phaserGame 29,30 kB; phaser 1.481,77 kB, 339,84 kB gzip),
Bab 1 dimainkan dari Mulai sampai kartu Bab 2, Lanjutkan, dan menjelajah di Bab 2 pada Chrome
headless desktop (1280x720) dan HP (375x812, dpr 2, sentuhan) tanpa galat konsol. Sintesis 16
suara dirender offline tanpa NaN.

Bug yang ditemukan saat verifikasi (sudah dikerjakan):
- Suara 03.13 tidak sinkron dengan teks: satu peristiwa berjeda tetap membuat dering terdengar
  sebelum baris "telepon berdering" muncul pada kecepatan baca sedang, dan suara anak mendahului
  teksnya sekitar 6 detik. Diperbaiki dengan memecahnya: `story:telepon_0313` kini hanya keheningan, dan empat
  peristiwa lain menempel pada baris dialognya (`story:telepon_berdering`, `story:telepon_diangkat`, `story:suara_telepon`,
  `story:suara_telepon_akhir`). Suara anak kedua ("Kamu su...") sekarang punya suara sendiri.

Tertunda dari Tahap 1 (sengaja tidak dikerjakan):
- [ ] **Petunjuk bila pemain buntu.** Bab 1 punya delapan bukti wajib. Belum ada gumaman Arka bila
      pemain lama tidak menemukan bukti terakhir (lihat Tahap 3).
- [ ] **Level audio belum disetel telinga.** Termasuk selisih dering dan teks, panjang keheningan 3
      detik, dan seberapa jelas "mungkin cuma angin" untuk tangis di kaki tangga.
- [x] **Kamar Nadia terkunci dan dinding bawah tangga** adalah kait untuk Bab 2: selesai di 0.3.0.
- [x] **Bab 2 belum ada:** selesai di 0.3.0 (lihat bagian Tahap 2 di bawah). Event audio yang
      masih belum dipicu: `story:bukti_bima` (Bab 4).
- [ ] **Simpanan lama 0.1.0 yang sudah mencapai kartu akhir irisan** dikembalikan ke jam 03.02 dan
      tetap membawa empat bukti lamanya, jadi pemain itu harus menemukan empat bukti baru untuk
      sampai ke 03.13. Disengaja dan teruji, tetapi ini perubahan perilaku yang patut diketahui pemilik.
- [x] **Kap lampu yang dilukis tetap tampak terang setelah padam:** diperbaiki di 0.3.0 lewat
      `RoomDef.artVariants` dan latar `*_padam`.
- [ ] **Klik pada hotspot saat transisi ruangan diabaikan** (sekitar satu detik). Tidak bermasalah,
      tetapi pemain yang mengetuk cepat bisa mengira ketukannya gagal. Pertimbangkan antrean satu
      ketukan atau penanda transisi.
- [ ] **Uji di HP sungguhan** (sentuhan, audio setelah gestur) tetap ada di Tahap 7. Verifikasi
      Tahap 1 memakai Chrome headless dengan emulasi sentuhan.

## Selesai (Tahap 2a: Bab 2 Rumah yang Berbohong, versi 0.3.0)

Target: Bab 2 dapat dimainkan dari kartu Bab 2 sampai kartu Bab 3, dengan mekanik memutar rekaman.

- [x] Lima ruangan baru dengan pelukis latar sendiri: Lorong Lantai Atas, Kamar Raka, Ruang Kerja
      Pak Santosa, Kamar Nadia (dibuka dengan kunci), Ruang di Bawah Tangga (dibuka setelah buku
      harian). Pintu dua arah, sepuluh ruangan seluruhnya. Tata letak ada di `docs/story-bible.md`.
- [x] 39 dialog baru (`story/dialog/bab2.json`), ditulis oleh generator di luar repo tetapi hasilnya
      JSON biasa yang diedit langsung bila perlu. Karakter rekaman `rek_pak_santosa`, `rek_bu_santosa`,
      `rek_nadia`, `rek_raka`.
- [x] Delapan bukti baru (kebenaran 28, total 51; kecurigaan Raka 9, Bima 4, Pak Hadi 1): foto
      asli keluarga, ingatan selot kamar, laci kamar Raka (bukti rekayasa yang menunjuk Raka),
      kaset 21.10, kaset syukuran, buku harian Nadia, salinan dokumen yayasan, ingatan ruang rahasia.
- [x] **Mekanik memutar rekaman:** `EvidenceDef.recording` (dialog subtitle, flag didengar, syarat
      pemutar, petunjuk terkunci), `GameSession.recordingStatus/playRecording`, tombol Putar di
      panel Bukti, event `recording:start:<id bukti>`, tampilan subtitle pita (`dialog--tape`).
      Suara keluarga sebagai hantu audio: `kaset_pria`, `kaset_wanita`, `kaset_anak` (sintesis,
      suku kata berforman acak yang tidak terbaca), `kaset_putar`, `kaset_berhenti`. Setiap baris
      memicu suaranya sendiri.
- [x] **Satu gerbang petunjuk ringan:** foto asli, jam besar, kunci kamar Nadia (kursi dapur sebagai
      umpan). Membuka ruang rahasia mengikuti buku harian, bukan puzzle baru.
- [x] **Perbaikan kap lampu** (tertunda dari Tahap 1): `RoomDef.artVariants`, `artFor`, latar
      `ruang_tamu_padam`, `tangga_padam`, `lorong_padam`, `dapur_padam`. Latar baru memudar masuk di
      atas yang lama selama 1,6 detik (RoomScene.syncArt).
- [x] Akhir Bab 2 deterministik (`bab2_akhir`: delapan bukti dan kedua rekaman didengar), dengan
      pemicu `bab2_putar_rekaman` sebagai arahan bila bukti lengkap tetapi rekaman belum diputar.
- [x] Audio: profil `atas` dan `rahasia` (kolam `atas_malam`, `rahasia_malam`), 7 suara sintetis baru
      (total 23), 29 event baru (total 53). `story:putar_rekaman_lama` (belum pernah dipicu) dihapus dan diganti
      oleh alur rekaman nyata.
- [x] Simpanan 0.2.0 di kartu Bab 2 langsung bisa Lanjutkan ke isi Bab 2 tanpa migrasi
      (`SAVE_VERSION` tetap 2, Bab 2 hanya menambah flag). Fixture asli dibekukan di
      `tests/playthrough.ts` (`SAVE_V2_BAB2_CARD`).
- [x] Kartu bab: bab yang sudah tersedia tampil sebagai pembuka dengan tombol Lanjut. Bab yang
      belum selesai tetap bertombol Terus menjelajah dan menyebut "sedang dibuat".
- [x] Tes: `tests/bab2.test.ts` (16 tes: tata letak, gerbang, rekaman, kap lampu, alur penuh, 30
      urutan acak, simpanan 0.2.0), perluasan `tests/content.test.ts`, `tests/audio.test.ts`,
      `tests/save.test.ts`; pembantu alur bersama di `tests/playthrough.ts`.

Verifikasi: `npm run typecheck` bersih, `npm test` 195 dari 195 lolos (10 berkas), `npm run build`
sukses (index 143,07 kB, 40,72 kB gzip; phaserGame 41,52 kB, 14,12 kB gzip; css 11,77 kB, 3,43 kB
gzip; phaser 1.481,77 kB, 339,84 kB gzip). Main penuh dari Mulai sampai kartu Bab 3, dan dari
simpanan 0.2.0 di kartu Bab 2 sampai kartu Bab 3, di Chrome headless desktop (1280x720) dan HP
(375x812, dpr 2, sentuhan) tanpa galat konsol. Skrip: `main-penuh.mjs` (lihat bagian "Cara uji
browser" di CLAUDE.md). Sintesis 23 suara dirender offline tanpa NaN.

Temuan saat verifikasi (sudah dikerjakan):
- Goresan hitungan di ruang rahasia dilukis 52 garis, padahal dialog menyebut 21 (empat kelompok
  penuh dan satu garis): lukisan disesuaikan.
- Dua hotspot di ruang rahasia (`coretan_dinding` dan `kotak_dokumen`) tumpang tindih 10 px:
  `kotak_dokumen` dipersempit. Dicek untuk semua ruangan: tidak ada tumpang tindih lain.
- Kaset berisi suara keluarga terlalu tipis di volume 0,2 (RMS sekitar setengah suara telepon):
  dinaikkan ke 0,26 sampai 0,34, masih di bawah batas 0,5.
- Tes jam Bab 1 ikut menjumlah efek waktu Bab 2: dibatasi ke dialog Bab 1.
- Di panel Bukti dengan 11 bukti atau lebih, item rekaman ada di bawah lipatan layar. Bukan
  galat, tetapi pemain perlu menggulir atau memakai penyaring Rekaman (lihat tertunda).

Tertunda dari Bab 2 (sengaja tidak dikerjakan):
- [ ] **Level audio rekaman dan kaset belum disetel telinga.** Suara keluarga dari pita sengaja tipis
      dan tidak terbaca; apakah terlalu pelan di speaker HP perlu didengar.
- [ ] **Satu gerbang petunjuk, belum puzzle sungguhan.** Tahap 3 membahas puzzle yang lebih dalam.
      Petunjuk bila pemain buntu (gumaman Arka setelah lama tidak menemukan apa pun) belum ada.
- [ ] **Gambar latar upstairs dilukis seragam** (satu cangkang `upstairsShell` dipakai lima ruangan).
      Cukup untuk 0.3.0, perlu variasi di Tahap 6.
- [ ] **Subtitle rekaman tidak bisa dipercepat** dan tidak ada tombol "lewati rekaman" (setiap baris
      diketuk). Aman karena rekaman hanya panjang 8 sampai 20 baris, tetapi layak dipertimbangkan.
- [ ] **Panel Bukti tidak menggulir otomatis ke bukti baru.** Daftar makin panjang (16 bukti); pemain
      HP perlu menggulir atau memakai penyaring jenis "Rekaman".
- [ ] **Ruang rahasia belum menunjukkan Raka hidup atau tidak.** Sengaja samar (butir 9 dan 16).
- [ ] **Uji HP sungguhan** tetap di Tahap 7.

## Tahap 2: Bab 2 sampai Bab 6 (cerita dan ruangan)

Setiap bab punya berkas dialog sendiri (`story/dialog/babN.json`), ruangan baru di
`data/rooms.json`, dan bukti baru. Jangan mulai bab berikutnya sebelum bab sebelumnya lolos tes
alur.

- [x] **Bab 2, Rumah yang Berbohong:** kamar Raka, ruang kerja Pak Santosa, buku harian Nadia,
      foto keluarga yang diubah, rekaman lama (kaset), ruang tersembunyi di bawah tangga.
      Mekanik baru: memutar rekaman (suara keluarga sebagai hantu audio). Selesai di 0.3.0.
- [ ] **Bab 3, Malam Pembunuhan:** menyusun ulang kronologi malam itu dari rekaman dan petunjuk.
      Mekanik baru: papan kronologi (susun bukti menurut jam).
- [ ] **Bab 4, Raka Bukan Satu-satunya:** keberadaan Bima, dokumen adopsi, surat B yang lain.
      Pemain mulai bisa menuduh. Kecurigaan antar tersangka ditampilkan secara kualitatif.
- [ ] **Bab 5, Rumah Memilih Sisi:** rumah "menyerang" secara psikologis lewat suara, ruangan yang
      berubah, dan ingatan keluarga. Tanpa monster. Ruangan yang sama dengan isi berbeda, lorong
      yang terasa lebih panjang, pintu yang tertutup di belakang.
- [ ] **Bab 6, Kebenaran Terakhir:** rekaman terakhir Raka, UI tuduhan dan keputusan akhir
      (buka kasus, tutup kasus, lindungi Raka), jalur untuk keempat ending.

## Tahap 3: Puzzle investigasi

- [ ] Pilih 3 sampai 5 puzzle berbasis petunjuk (bukan reflek): kombinasi laci dari tanggal di
      foto, urutan kaset dari catatan, kata sandi buku harian, peta ruang tersembunyi.
- [ ] Mekanik "gabungkan bukti" di panel Bukti (dua bukti menghasilkan petunjuk baru).
- [ ] Petunjuk bertingkat (tanpa tombol bantuan yang merusak suasana: Arka bergumam bila pemain
      lama buntu).
- [ ] Tes logika puzzle di Node (murni).

## Tahap 4: Tuduhan, keputusan, dan ending

- [ ] UI tuduhan (pilih tersangka, pilih bukti pendukung) dan keputusan akhir.
- [ ] Penyetelan angka di `src/core/balance.ts` setelah semua bukti ada. Simulasikan jalur: semua
      bukti dan benar, salah tuduh, tutup kasus, lindungi Raka.
- [ ] Layar ending dengan epilog (`story/endings.json`) dan kalimat "Kamu sudah dengar?".
- [ ] Rekaman terakhir Raka dengan variasi yang menentukan `raka_terlibat` dan `raka_hidup`.
- [ ] Ending Rahasia: syarat, petunjuk halus, dan ruang di bawah tangga.
- [ ] Layar kumpulan ending (opsional): ending yang sudah dicapai.

## Tahap 5: Polish audio

- [ ] Kalibrasi level dengan telinga di headphone dan speaker HP (lihat `docs/audio-design.md`).
- [ ] Rekaman keluarga sebagai hantu audio: sudah ada versi sintetis (suku kata berforman) untuk
      ayah, ibu, dan anak di Bab 2. Tahap ini: setel lewat telinga, tambah variasi (nyanyian, tangis),
      atau ganti dengan rekaman sendiri. Bukan aset pihak ketiga tanpa lisensi.
- [ ] Event audio yang belum dipakai cerita: bukti Bima (telepon berdering sekali, Bab 4) dan
      ending. Kamar Raka, rekaman lama, ruang rahasia, dan hampir menemukan kebenaran sudah dipakai
      di Bab 2.
- [ ] Variasi suara: lebih banyak varian per suara, ambience bergantung bab.
- [ ] Opsi aksesibilitas: teks pengganti suara (misalnya "[kursi bergeser jauh]" opsional) untuk
      pemain tunarungu.
- [ ] Pemeriksaan performa audio di HP lama (jumlah node, glitch).

## Tahap 6: Visual dan UX

- [ ] Latar ruangan tambahan di `src/game/roomArt.ts` (atau gambar buatan sendiri di `assets/`).
- [ ] Transisi antar ruangan dan antar bab yang lebih sinematik.
- [ ] Layar jurnal: ringkasan kasus yang disusun Arka.
- [ ] Pengaturan: ukuran teks, kontras, mode tanpa kedip.
- [ ] PWA dan offline (service worker) bila diinginkan.

## Tahap 7: Uji perangkat nyata

- [ ] Uji di HP Android dan iPhone sungguhan: sentuhan, audio setelah gestur, layar tegak dan
      mendatar, notch dan area aman, mode hemat daya.
- [ ] Uji performa (FPS, memori) di HP kelas bawah.
- [ ] Uji `localStorage` yang diblokir dan penuh.
- [ ] Uji aksesibilitas: papan ketik saja, pembaca layar, `prefers-reduced-motion`.
- [ ] Uji bahasa dan alur dengan pemain baru (tanpa penjelasan).

## Integrasi yang BELUM dikerjakan

Tahap awal ini sengaja tidak menyentuh integrasi di bawah ini. Rujukan lengkapnya ada di
`../tanah-sunyi/CLAUDE.md` (jangan disalin mentah; baca lalu sesuaikan untuk game ini). Semuanya
butuh persetujuan pemilik sebelum dikerjakan.

- [ ] **Statistik kunjungan ke laporan pribadi** (`laporan-game.pages.dev`): satu catatan per
      halaman dibuka dari situs live, tanpa IP, tanpa GPS. Lihat `src/kunjungan.ts` di
      `../tanah-sunyi`.
- [ ] **Tombol Trakteer:** tautan biasa ke `https://trakteer.id/fikarsuwardi/tip` di Menu, dibuka
      di tab baru, tanpa SDK atau kode pembayaran.
- [ ] **Review skor 1 sampai 10:** bagian di Menu setelah pemain pernah bermain, tidak muncul di
      layar ending, dikirim ke laporan pribadi pemilik, satu review per perangkat.
- [ ] **Jumlah pemain di layar judul:** angka bulat dari endpoint laporan, baru tampil mulai 100,
      tidak pernah turun, tidak pernah menampilkan angka pasti.
- [ ] **Deploy ke Cloudflare Pages** dan **itch.io:** tanya pemilik dulu. Rujuk `itch/` dan
      `tools/` di `../tanah-sunyi`. Build ini memakai `base: './'` sehingga bisa disajikan dari
      subfolder, tetapi belum diuji di iframe itch.
- [ ] **Dua bahasa (Indonesia dan Inggris):** hanya bila pemilik meminta. Tanah Sunyi sudah punya
      lapisan terjemahan sebagai contoh.

## Usulan aset (belum diunduh, hanya usulan)

Game ini sekarang 100 persen aset buatan sendiri (kode). Bila nanti ingin menambah aset, pilih yang
CC0 atau bebas royalti, catat sumber dan lisensinya di README bagian "Lisensi aset", dan minta
persetujuan pemilik sebelum mengunduh apa pun.

- Suara ambient dan foley: kategori CC0 di Freesound dan OpenGameArt (cari hujan di atap seng,
  engsel pintu, kursi kayu, jam dinding). Periksa lisensi per berkas, hindari CC BY-NC.
- Kenney (kenney.nl): paket UI dan audio berlisensi CC0, bila perlu suara antarmuka.
- Tekstur kayu dan wallpaper: ambientCG atau Poly Haven (CC0), bila ingin tekstur nyata di
  `roomArt.ts`.
- Font: tetap font sistem. Bila perlu font khusus, pilih yang berlisensi OFL dan simpan lokal
  (tanpa Google Fonts langsung).
- Rekaman suara anak kecil: lebih baik direkam sendiri atau disintesis. Jangan memakai rekaman
  anak sungguhan dari sumber yang tidak jelas.

## Risiko dan catatan terbuka

- **Level audio belum diuji telinga.** Semua volume adalah perkiraan awal.
- **Keputusan kreatif:** nomor 1, 2, 4, 5, 8, 9 disetujui Fikar (4 Des 2026). Nomor 3, 6, 7, 10
  dan usulan baru 11 sampai 19 dari Bab 2 diambil tanpa konfirmasi (Fikar tidur, koordinator
  meminta diteruskan) dan bertanda "bisa diubah" (lihat bagian terakhir `docs/story-bible.md`).
  Minta Fikar membacanya sebelum Bab 3, terutama nomor 3, 6, 7 (motif Bima dan keterlibatan Raka).
- **Chunk Phaser besar** (1,48 MB, 340 kB gzip). Bisa dipertimbangkan build Phaser kustom atau
  pengurangan modul. Dimuat malas, jadi layar judul tetap cepat.
- **Latar visual dilukis dengan kode.** Cukup untuk irisan, tetapi ruangan kompleks mungkin lebih
  baik memakai gambar buatan sendiri.
- **Simpanan belum punya slot ganda.** Satu simpanan otomatis.
- **Tidak ada pengujian otomatis untuk lapisan DOM, Phaser, dan Web Audio.** Diverifikasi manual
  lewat Chrome headless (lihat CLAUDE.md untuk cara).
