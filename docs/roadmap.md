# Rumah Terakhir: Roadmap

Dokumen kerja untuk sesi berikutnya. Perbarui bagian "Selesai" dan centang langkah setiap kali
satu tahap rampung. Urutan tahap adalah urutan yang disarankan, bukan keharusan.

Status saat ini: **Tahap 0 (fondasi), Tahap 1 (Bab 1 penuh), Bab 2, Bab 3, Bab 4, dan Bab 5
(bagian dari Tahap 2) selesai.** Versi 0.6.0. Bab 1 sampai Bab 5 bisa dimainkan dari Mulai sampai
kartu Bab 6 (sedang dibuat). Setelah Bab 5: 35 bukti, kebenaran 91, kecurigaan Raka 11, Bima 16, Pak
Hadi 3 (kebenaran 96 bila pemain menyebut Bima dengan benar, 71 bila ia menyebut Raka dengan salah).
Panel Tersangka, aksi tuduhan, dan sikap rumah (Bab 5) sudah ada; keputusan akhir dan layar ending
belum. Langkah berikutnya: Bab 6, Kebenaran Terakhir.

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
- [x] **Panel Bukti tidak menggulir otomatis ke bukti baru:** selesai di 0.4.0 (tanda Baru, gulir
      otomatis, penyaring dengan jumlah dan menempel di atas).
- [ ] **Ruang rahasia belum menunjukkan Raka hidup atau tidak.** Sengaja samar (butir 9 dan 16).
- [ ] **Uji HP sungguhan** tetap di Tahap 7.

## Selesai (Tahap 2b: Bab 3 Malam Pembunuhan, versi 0.4.0)

Target: Bab 3 dapat dimainkan dari kartu Bab 3 sampai kartu Bab 4, dengan mekanik papan kronologi.

- [x] **Papan kronologi:** `story/board.json` (tiga fase, sembilan jam, dua kepingan umpan),
      `src/core/board.ts` (logika murni dan dites), `src/ui/BoardPanel.ts` (ketuk kepingan lalu ketuk
      jam, tanpa seret, 375x812 muat), tombol Papan di HUD dengan penanda titik, `GameState.board`
      (simpanan v3). Susunan salah tanpa hukuman dengan umpan balik bertingkat (reaksi rumah,
      jumlah kepingan kokoh, petunjuk Arka). Aturan lengkap di `docs/game-design.md`.
- [x] **Konten:** 14 dialog (`story/dialog/bab3.json`), tujuh bukti baru (kebenaran 19, total 70;
      kecurigaan Raka +2, Pak Hadi +1), dua hotspot baru (`meja_makan`, `karpet_atas`)
      dan interaksi baru pada tiga hotspot lama (`pintu_belakang`, `meja_kerja`, `telepon_atas`), kronologi
      mengikuti story-bible bagian 4 (21.10 dan 04.10 tidak digeser), bukti yang tampak menunjuk
      Raka tetap ada (`catatan_ronda_hadi` dan `laci_kamar_raka`). Motif Bima dan keterlibatan Raka
      belum diungkap, dan "Kamu sudah dengar?" tidak utuh (dijaga tes).
- [x] **Rumah berubah:** latar `ruang_kerja_malam` (`artVariants`), profil audio `ingatan` untuk
      lantai atas, kamar Raka, dan ruang kerja setelah fase 2 (`audioVariants`), hotspot yang muncul
      menurut progres. Ruangan lama dipakai ulang, tanpa ruangan baru.
- [x] **Audio:** lima suara sintetis baru (`kertas`, `ketuk`, `benda_jatuh`, `suara_ingatan_pria`,
      `suara_ingatan_wanita`, total 28), 32 event baru (total 85), kolam `ingatan_malam`. Keheningan
      2 sampai 3 detik sebelum setiap susunan benar, pola `board:*` divalidasi.
- [x] **UX panel Bukti** (tertunda dari Bab 2): tanda Baru, gulir otomatis ke bukti baru, penyaring
      jenis yang membungkus (tanpa geser samping), menempel di atas saat digulir, dan chip 44 px.
- [x] **Simpanan:** `SAVE_VERSION` 3 dengan `migrateV2` (mengisi `board`). Simpanan 0.3.0 di kartu
      Bab 3 langsung Lanjutkan ke isi Bab 3 (`resume()` menyalakan flag kartu bab, pemicu `bab3_mulai`).
      Fixture asli `SAVE_V2_BAB3_CARD` dibekukan di `tests/playthrough.ts`. Simpanan tercatat di
      awal Bab 4 saat bab berakhir.
- [x] **Tes:** `tests/board.test.ts` (23 tes logika papan), `tests/bab3.test.ts` (alur penuh dari
      Mulai sampai kartu Bab 4, dari simpanan kartu Bab 3, 30 urutan acak dengan percobaan salah
      acak, simpanan di tengah bab, "Kamu sudah dengar?" tidak utuh), perluasan
      `tests/content.test.ts`, `tests/save.test.ts`, `tests/audio.test.ts`.

Verifikasi: `npm run typecheck` bersih, `npm test` 258 dari 258 lolos (12 berkas), `npm run build`
sukses (index 193,57 kB, 53,28 kB gzip; phaserGame 42,19 kB, 14,40 kB gzip; css 15,29 kB, 4,10 kB
gzip; phaser 1.481,77 kB, 339,84 kB gzip). Main penuh dari Mulai sampai kartu Bab 4, dan dari
simpanan 0.2.0 dan 0.3.0, di Chrome headless desktop (1280x720) dan HP (375x812, dpr 2, sentuhan)
tanpa galat konsol. Setiap run Bab 3 selalu berakhir dengan kebenaran 70 dan kecurigaan
Raka 11, Bima 4, Pak Hadi 2, baik dari 30 urutan acak di tes maupun di browser.

Temuan saat verifikasi (sudah dikerjakan):
- Penyaring jenis di panel Bukti tidak menempel di atas saat daftar digulir: `position: sticky`
  dengan `top: 0` berhenti 14 px dari tepi karena padding `.panel__body`. Diperbaiki dengan
  `top: -14px`.
- Bilah tombol Periksa dan Kosongkan di papan (dan penyaring jenis di panel Bukti) memakai latar
  `--panel` yang sedikit tembus, sehingga di HP teks kepingan yang digulir samar terlihat di balik
  tombol. Keduanya kini memakai `--panel-solid` yang buram.
- Validator papan tidak menandai jam yang tidak valid seperti "25:99" (regex terlalu longgar):
  kini memeriksa jam sampai 23 dan menit sampai 59.
- Sound `ketukan` ternyata tiga dentuman, jadi dua event Bab 2 ("satu ketukan", "dua ketukan")
  kurang akurat. Bab 3 memakai `ketuk` baru. Event Bab 2 belum diperbaiki (lihat tertunda).
- Tes yang menuliskan en dash atau em dash sebagai literal tertangkap tes `no-dash`: pakai
  `String.fromCharCode` bila perlu menyebutnya.

Skor setelah Bab 3 dan ambang ending:
- Kebenaran 70 (51 + 19). Kecurigaan Raka 11, Bima 4, Pak Hadi 2. Kebenaran dan kecurigaan sengaja
  tidak seimbang: kebenaran naik tajam karena Bab 3 paling banyak menyusun kejadian, kecurigaan
  nyaris diam supaya Raka tetap yang paling tinggi di permukaan sampai Bab 4.
- Ambang ending **tidak diubah** (Terbuka dan Pahit 60, Rahasia 85, tiga ingatan). Kebenaran 70 sudah
  melewati 60, tetapi ending itu juga butuh keputusan, tuduhan, dan bukti Bima (kecurigaan Bima 8)
  yang baru datang di Bab 4 sampai Bab 6, jadi 60 bukan satu-satunya gerbang. Usulan di Tahap 4.

Tertunda dari Bab 3 (sengaja tidak dikerjakan):
- [ ] **Level audio Bab 3 belum disetel telinga.** Terutama: jeda antara teks dan suara ingatan,
      seberapa terbaca suara keluarga yang diputar rumah, dan apakah "Raka." yang dibisikkan terasa
      lembut dan bukan ancaman, serta panjang keheningan 2 sampai 3 detik di akhir tiap susunan benar.
- [ ] **Event Bab 2 dengan `ketukan`** ("satu ketukan", "dua ketukan") masih tiga dentuman. Ganti ke
      `ketuk` bersama perbaikan `tests/bab2.test.ts`.
- [ ] **Papan belum bisa dipakai ulang setelah selesai** selain melihat susunan benar. Tidak ada
      mode "putar ulang ingatan". Pertimbangkan tombol di fase yang selesai.
- [ ] **Petunjuk bila pemain buntu di luar papan** (belum menemukan buku jaga atau karpet) hanya
      lewat gumaman akhir fase. Belum ada gumaman setelah lama tidak menemukan apa pun (Tahap 3).
- [ ] **Hanya ruang_kerja yang punya latar malam.** Kamar Raka dan lorong atas berubah di audio dan
      dialog, tetapi latarnya tetap sama. Tahap 6.
- [ ] **Fokus kembali ke tombol HUD setelah panel ditutup,** sehingga tombol panah kiri dan kanan
      tidak menggeser kamera sampai fokus berpindah (adegan sengaja mengabaikan tombol panah selama
      sebuah tombol berfokus). Perilaku ini sudah ada sejak panel Bukti dan benar untuk pembaca
      layar, tetapi pemain papan ketik perlu menekan Escape atau Tab dulu. Pertimbangkan menaruh
      fokus pada kanvas bila panel ditutup lewat papan ketik. Skrip uji harus melepas fokus
      (`blur`) sebelum menekan panah.
- [ ] **Uji HP sungguhan** tetap di Tahap 7.

## Selesai (Tahap 2c: Bab 4 Raka Bukan Satu-satunya, versi 0.5.0)

Target: Bab 4 dapat dimainkan dari kartu Bab 4 sampai kartu Bab 5, dengan panel Tersangka.

- [x] **Konten:** 21 dialog (`story/dialog/bab4.json`), tujuh bukti baru (kebenaran 14, total 84;
      kecurigaan Bima +10, Pak Hadi +1, Raka tidak berubah), satu ruangan baru (`rumah_hadi`, nomor 5,
      lima hotspot, pintu dua arah dari teras), latar `teras_fajar` lewat `artVariants`, dan
      interaksi baru pada tiga hotspot lama (`piagam_dinding` brankas, `laci_raka` dasar laci,
      `pintu_belakang` ingatan). Alur: Pak Hadi, lalu buku jaga dan brankas, lalu laci dan pintu
      belakang, tanpa jalan buntu (30 urutan acak teruji). Motif Bima hanya lewat dokumen, dan
      keterlibatan Raka tetap ambigu (dijaga tes, keputusan 32 dan 33).
- [x] **Panel Tersangka dan tuduhan:** `src/core/accusation.ts` (murni dan dites), `story/suspects.json`,
      `src/ui/AccusePanel.ts`, tombol Tersangka di HUD dengan titik perhatian, `GameSession.accuseWith`.
      Pilih tersangka, pilih sampai empat bukti, konfirmasi. Tuduhan salah turun 20 dan tercatat,
      "belum cukup" tidak dihukum, benar naik 5 sekali. Aturan lengkap di `docs/game-design.md`
      bagian 8. Keputusan akhir dan layar ending BELUM (Bab 6).
- [x] **Audio:** profil `hadi` dan kolam `hadi_pagi` (paling pelan dan jarang), 15 event baru
      (total 100): `room:first:rumah_hadi`, `story:hadi_hening`, bukti Bab 4, `story:kursi_menunggu`,
      `story:bab4_akhir`, `story:ingatan_tamu`, `accuse:pak_hadi`, dan `accuse:bima` yang diperbarui
      (keheningan 3 detik, lalu satu kunci berputar jauh). Telepon berdering sekali
      (`story:bukti_bima`) sekarang dipakai cerita. Tanpa suara sintetis baru.
- [x] **Simpanan:** `SAVE_VERSION` tetap 3 (tidak ada field baru). Simpanan 0.4.0 di kartu Bab 4
      langsung Lanjutkan ke isi Bab 4 (pemicu `bab4_mulai` menunggu `kartu_bab4_ditutup`). Fixture
      asli `SAVE_V3_BAB4_CARD` dibekukan di `tests/playthrough.ts` (ditangkap dari 0.4.0 di
      browser). Simpanan di awal Bab 5 menampilkan kartu "sedang dibuat".
- [x] **UX:** empat tombol HUD (Papan, Bukti, Tersangka, Menu) tidak muat satu baris di 375 px, jadi
      disusun dua baris di layar sempit (`hud__right--many`).
- [x] **Tes:** `tests/bab4.test.ts` (alur penuh, gerbang, 25 urutan acak, simpanan 0.4.0, suara,
      ambiguitas Raka), `tests/accusation.test.ts` (semua hasil tuduhan, hadiah sekali, simpanan),
      perluasan `tests/content.test.ts` (validasi tersangka), `tests/playthrough.ts` (pintu rumah
      Hadi, `BAB4_STEPS`, `startBab4`).

Verifikasi: `npm run typecheck` bersih, `npm test` 302 dari 302 lolos (14 berkas), `npm run build`
sukses (index 243,22 kB, 66,03 kB gzip; phaserGame 46,75 kB, 15,86 kB gzip; css 16,35 kB, 4,27 kB
gzip; phaser 1.481,77 kB, 339,84 kB gzip). Main penuh dengan klik dan ketuk nyata di Chrome headless
desktop (1280x720) dan HP (375x812, dpr 2, sentuhan), skenario `semua` (main baru dari Mulai sampai
kartu Bab 5 dengan satu tuduhan benar ke Bima, Lanjutkan dari simpanan 0.3.0 di kartu Bab 3, dan
Lanjutkan dari simpanan 0.4.0 di kartu Bab 4 dengan satu tuduhan salah ke Raka lebih dulu): 354
pemeriksaan per perangkat, semuanya lolos, tanpa galat konsol. Skenario lama dari simpanan 0.2.0
di kartu Bab 2 (`lanjut020`) juga lolos di desktop. Hasil akhir selalu kebenaran 89 (tuduhan benar
saja) atau 69 (tuduhan salah ke Raka lalu benar ke Bima), kecurigaan Raka 11, Bima 14, Pak Hadi 3.

Temuan saat pengerjaan (sudah dikerjakan):
- Empat tombol HUD (Papan, Bukti, Tersangka, Menu) hanya menyisakan sekitar 33 px untuk nama
  ruangan di 375 px. Diperbaiki dengan susunan dua baris di layar sempit (`hud__right--many`),
  diverifikasi di HP (dua baris, nama ruangan tidak menimpa tombol, semua tombol 44 px).
- Tes lama yang mengandaikan Bab 4 `direncanakan` (`tests/content.test.ts`, `tests/bab3.test.ts`)
  dan tes jam Bab 1 yang menghitung semua efek `time` di luar dialog bab lain diperbarui.
- Kalender di rumah Pak Hadi pertama kali menandai hari yang salah (lingkaran di tanggal 10 dan
  coretan acak); sekarang tanggal tercetak, hari sebelum 9 dicoret, dan 9 dilingkari.

Skor setelah Bab 4 dan ambang ending:
- Kebenaran 84 (70 + 14), 89 bila Bima disebut dengan benar, turun 20 per tuduhan salah. Kecurigaan
  Raka 11, Bima 14, Pak Hadi 3. Bima kini jelas tertinggi tetapi Raka tidak turun, karena Arka
  belum mendengar dari Raka sendiri. Hadiah tuduhan benar diturunkan dari 15 ke 5 supaya Bab 4
  tidak menghabiskan anggaran kebenaran.
- Ambang ending **tidak diubah** (Terbuka dan Pahit 60, Rahasia 85, tiga ingatan). Pemain yang
  menuduh dengan benar sudah di 89 setelah Bab 4, jadi ambang Rahasia 85 sudah terlewati. Sisa
  anggaran: kebenaran tinggal 11 sampai 16 poin untuk Bab 5 dan 6. Setel ulang di Tahap 4.

Tertunda dari Bab 4 (sengaja tidak dikerjakan):
- [ ] **Level audio Bab 4 belum disetel telinga.** Terutama: telepon berdering sekali (volume 0,3,
      paling keras), keheningan 3 detik saat tuduhan benar, dan seberapa "tenang" rumah Pak Hadi
      terasa dibanding rumah Santosa.
- [ ] **Tuduhan belum punya konsekuensi cerita** selain dialog dan skor. Bab 5 sebaiknya membaca
      `accusations` (rumah memihak) dan Bab 6 `accusation` (keputusan akhir dan ending).
- [ ] **Panel Tersangka tidak punya riwayat bukti yang dipakai** (hanya ingat siapa yang sudah
      disebut). Bila Bab 6 butuh itu, tambahkan field dan migrasi.
- [ ] **Daftar bukti di panel Tersangka panjang** (30 item, terbaru di atas). Bila bab berikutnya
      menambah banyak bukti, pertimbangkan penyaring jenis seperti di panel Bukti.
- [ ] **Lukisan rumah Pak Hadi dan teras fajar baru dilukis dengan kode** dan belum dipoles (tanpa
      siluet Pak Hadi yang bergerak, tanpa animasi radio). Tahap 6.
- [ ] **Event Bab 2 dengan `ketukan`** masih tiga dentuman (tertunda sejak Bab 3).
- [ ] **Uji HP sungguhan** tetap di Tahap 7.

## Selesai (Tahap 2d: Bab 5 Rumah Memilih Sisi, versi 0.6.0)

Target: Bab 5 dapat dimainkan dari kartu Bab 5 sampai kartu Bab 6, dengan rumah yang memihak
ingatan.

- [x] **Konten:** 14 dialog (`story/dialog/bab5.json`), lima bukti baru (kebenaran 7, total 91;
      kecurigaan Bima +2, lainnya tidak berubah), tanpa ruangan baru. Tiga latar baru lewat
      `artVariants` (`ruang_tamu_gelap`, `lorong_panjang`, `dapur_tamu`), satu hotspot baru
      (`kursi_tamu`), dan interaksi Bab 5 pada tujuh hotspot lama. Alur: lorong tiga langkah, kursi
      kelima, telepon Bu Santosa, lalu bedak Nadia dan halaman robek (bebas urutan), lalu dinding
      hitungan; tanpa jalan buntu (25 urutan acak teruji). Pertanyaan Bab 6 tetap terbuka (dijaga
      tes): siapa yang membuka selot, isi balasan Raka, dan apakah Raka hidup.
- [x] **Rumah memihak:** sikap dingin, tenang, atau menunggu dibaca dari `accusations` lewat flag
      yang sudah ada (`accused:raka`, `accused:pak_hadi`, `tuduhan_bima_berdasar`), tanpa field
      `GameState` baru. Variasinya di dialog pembuka dan penutup, lorong, kursi kelima, pintu depan,
      dan profil audio. Tidak ada hukuman: tiga sikap menyelesaikan bab dengan skor yang sama.
      Kondisi baru `anyFlags` (ATAU) di `Condition`, divalidasi di `validateContent`.
- [x] **Audio:** dua suara sintetis baru (`dentang_piring`, `hembus_rumah`, total 30), tiga profil
      (`sisi`, `sisi_dingin`, `sisi_tenang`) dengan kolam sendiri di delapan ruangan dalam, dan 24
      event baru (total 124). Hitungan anak naik sampai 59 dan berhenti, keheningan 2,5 dan 3 detik,
      tiga ketukan "tolong" memakai `ketukan` sedangkan satu ketukan memakai `ketuk`. Volume event
      0,08 sampai 0,2.
- [x] **Simpanan:** `SAVE_VERSION` tetap 3 (tidak ada field baru). Simpanan 0.5.0 di kartu Bab 5
      langsung Lanjutkan ke isi Bab 5 (pemicu `bab5_mulai` menunggu `kartu_bab5_ditutup`). Fixture
      asli `SAVE_V3_BAB5_CARD` (tanpa tuduhan) dan `SAVE_V3_BAB5_CARD_RAKA` (tuduhan salah ke Raka)
      dibekukan di `tests/playthrough.ts`, ditangkap dari build 0.5.0 di browser. Simpanan di awal
      Bab 6 menampilkan kartu "sedang dibuat".
- [x] **Tes:** `tests/bab5.test.ts` (alur penuh, gerbang, 25 urutan acak, tiga sikap rumah dan
      perubahan di tengah bab, suara, ambiguitas, dua fixture 0.5.0, `anyFlags`),
      perluasan `tests/content.test.ts`, `tests/bab4.test.ts`, `tests/accusation.test.ts`, dan
      `tests/playthrough.ts` (`BAB5_STEPS`, `startBab5`).

Verifikasi: `npm run typecheck` bersih, `npm test` 339 dari 339 lolos (15 berkas), `npm run build`
sukses (index 280,35 kB, 73,46 kB gzip; phaserGame 48,96 kB, 16,59 kB gzip; css 16,35 kB, 4,27 kB
gzip; phaser 1.481,77 kB, 339,84 kB gzip). Main penuh dengan klik dan ketuk nyata di Chrome headless
desktop (1280x720) dan HP (375x812, dpr 2, sentuhan), skenario `semua`: main baru dari Mulai sampai
kartu Bab 6 (satu tuduhan benar ke Bima, rumah tenang), Lanjutkan dari simpanan 0.3.0 di kartu Bab 3,
Lanjutkan dari simpanan 0.4.0 di kartu Bab 4 sampai kartu Bab 6 (tuduhan salah ke Raka lalu benar ke
Bima, rumah dingin), serta Lanjutkan dari dua simpanan asli 0.5.0 di kartu Bab 5 (tanpa tuduhan,
rumah menunggu; dan tuduhan salah ke Raka, rumah dingin): 560 pemeriksaan per perangkat, semuanya
lolos, tanpa galat konsol. Skenario lama `lanjut020` (simpanan 0.2.0 di kartu Bab 2) juga lolos di
desktop. Hasil akhir: kebenaran 96 (tenang), 91 (menunggu), 76 dan 71 (dingin), kecurigaan Raka 11,
Bima 16, Pak Hadi 3, 35 bukti, kartu Bab 6 "sedang dibuat". Render offline 30 suara: tanpa NaN.

Temuan saat pengerjaan (sudah dikerjakan):
- Setelah Bab 5 menjadi `tersedia` dan varian Bab 5 diletakkan paling depan, sepuluh tes lama
  (status bab, indeks `audioVariants[0]`, jumlah efek `time` Bab 1, simpanan di awal Bab 5) gagal dan
  diperbarui (`.find` menurut nama, bukan indeks).
- Pada main HP penuh yang pertama (dua Chrome berjalan bersamaan, CPU padat) satu ketukan ke `ke_dapur`
  di langkah ketiga lorong tidak sampai ke hotspot dan rangkaian pemeriksaan sesudahnya ikut gagal.
  Tidak terulang pada dua main HP berikutnya (satu skenario tunggal dan satu `semua` penuh, tanpa
  peringatan diagnostik) dan tidak pernah terjadi di desktop, jadi dinilai ketukan yang hilang akibat
  beban pada skrip uji, bukan galat game. Skrip uji sekarang mencatat peringatan dan mengulang satu
  kali bila itu terjadi lagi. Patut dicek di perangkat sungguhan (Tahap 7).
- Kondisi `anyFlags` baru dibuat karena sikap dingin ("Raka atau Pak Hadi pernah dituduh") butuh
  logika ATAU yang tidak bisa diungkapkan dengan `flags` dan `notFlags`.

Skor setelah Bab 5 dan ambang ending:
- Kebenaran 91 (84 + 7) tanpa tuduhan. Dengan tuduhan: 96 (Bima disebut benar), 71 (Raka atau Pak
  Hadi disebut salah), 76 (Raka salah lalu Bima benar), 51 (dua salah), 56 (dua salah lalu Bima
  benar). Kecurigaan Raka 11, Bima 16, Pak Hadi 3 (hanya `ingatan_kursi_tamu` menunjuk Bima, +2).
  Bab 5 sendiri tidak menghukum dan tidak menghadiahi.
- Ambang ending **tidak diubah** (Terbuka dan Pahit 60, Rahasia 85, tiga ingatan). Usulan angka
  ada di "Saran untuk Bab 6".

Tertunda dari Bab 5 (sengaja tidak dikerjakan):
- [ ] **Level audio Bab 5 belum disetel telinga.** Terutama: pintu lorong yang menutup di belakang
      (0,2), embusan rumah, kerapatan bisikan hitungan, dan perbedaan terasa antara profil `sisi`,
      `sisi_dingin`, dan `sisi_tenang`. Suara baru hanya diperiksa lewat render offline.
- [ ] **Latar Bab 5 baru dilukis dengan kode dan belum dipoles** (`lorong_panjang` hanya empat
      kotak pintu, `dapur_tamu` tanpa animasi uap). Tahap 6.
- [ ] **Sikap rumah hanya mengubah suara dan teks**, bukan lukisan. Sikap dingin tidak punya
      varian latar sendiri (sengaja, supaya tes varian tetap sederhana).
- [ ] **Sikap tidak tersimpan** sebagai field: dibaca dari flag tuduhan setiap kali. Bila Bab 6
      menambah tuduhan baru di tengah bab, dialog Bab 5 yang diulang ikut berubah (tidak ada yang
      diulang saat ini).
- [ ] **Lorong yang memanjang hanya sekali.** Pulang dari dapur lewat lorong lagi tidak
      memanjang. Bila ingin lebih menekan, tambah variasi per kunjungan (hati-hati agar tidak
      menjadi gerbang paksa).
- [ ] **Event Bab 2 dengan `ketukan`** masih tiga dentuman (tertunda sejak Bab 3).
- [ ] **Uji HP sungguhan** tetap di Tahap 7.

## Tahap 2: Bab 2 sampai Bab 6 (cerita dan ruangan)

Setiap bab punya berkas dialog sendiri (`story/dialog/babN.json`), ruangan baru di
`data/rooms.json`, dan bukti baru. Jangan mulai bab berikutnya sebelum bab sebelumnya lolos tes
alur.

- [x] **Bab 2, Rumah yang Berbohong:** kamar Raka, ruang kerja Pak Santosa, buku harian Nadia,
      foto keluarga yang diubah, rekaman lama (kaset), ruang tersembunyi di bawah tangga.
      Mekanik baru: memutar rekaman (suara keluarga sebagai hantu audio). Selesai di 0.3.0.
- [x] **Bab 3, Malam Pembunuhan:** menyusun ulang kronologi malam itu dari rekaman dan petunjuk.
      Mekanik baru: papan kronologi (susun bukti menurut jam). Selesai di 0.4.0.
- [x] **Bab 4, Raka Bukan Satu-satunya:** keberadaan Bima, dokumen adopsi, surat B yang lain.
      Pemain mulai bisa menuduh (panel Tersangka). Kecurigaan antar tersangka ditampilkan secara
      kualitatif. Selesai di 0.5.0.
- [x] **Bab 5, Rumah Memilih Sisi:** rumah "menyerang" secara psikologis lewat suara, ruangan yang
      berubah, dan ingatan keluarga. Tanpa monster. Ruangan yang sama dengan isi berbeda, lorong
      yang terasa lebih panjang, pintu yang tertutup di belakang. Rumah memihak lewat tuduhan
      Arka. Selesai di 0.6.0.
- [ ] **Bab 6, Kebenaran Terakhir:** rekaman terakhir Raka, UI tuduhan dan keputusan akhir
      (buka kasus, tutup kasus, lindungi Raka), jalur untuk keempat ending.

## Saran untuk Bab 6 (dari sesi Bab 5)

- Mulai dari kartu Bab 6 (simpanan sudah di awal Bab 6: ganti `status` di `story/chapters.json`
  dari `direncanakan` ke `tersedia`, lengkapi `startRoom` dan `startTime`; Bab 5 berakhir di ruang di
  bawah tangga sekitar 06.10 sampai 06.20). Ikuti pola kartu bab: `chapterCardFlag(6)`, pemicu
  `bab6_mulai` menunggu `kartu_bab6_ditutup`. Bekukan simpanan asli di kartu Bab 6 sebagai fixture
  (`SAVE_V3_BAB6_CARD`), ditangkap dari build **0.6.0** di browser, sebelum mengubah apa pun. Bila
  Bab 6 menambah field ke `GameState` (mis. `decision` sudah ada, tetapi bukti yang dipakai tuduhan
  belum), naikkan `SAVE_VERSION`, tulis migrasi, dan tambah tes di `tests/save.test.ts`.
- Pintu ke Bab 6 sudah dibuka Bab 5: halaman robek menunjuk kaset terakhir Raka "di bawah", papan di
  bawah selimut lebih terang dan paku terpasang dari bawah, dan tiga ketukan "tolong" baru saja
  terdengar. Saran mekanik pembukaan (puzzle ringan, tanpa hukuman): Arka menjawab kode ketukan
  Nadia dan Raka dari buku harian (satu "aku di sini", dua "aku baik-baik saja") dengan urutan yang
  benar, lalu papan melonggar. Jawaban salah hanya membuat rumah diam. Ini juga menjadi satu puzzle
  Tahap 3.
- Pertanyaan yang sengaja dibiarkan terbuka (jangan dijawab sebelum Bab 6): siapa yang membukakan
  selot pukul 01.30, apa yang Raka tulis membalas surat Bima, apakah tiga ketukan di Bab 5 adalah
  ingatan atau Raka yang masih hidup, dan keterlibatan Raka. Rekaman terakhir Raka menjawab
  semuanya dan menentukan flag `raka_terlibat` dan `raka_hidup` (keputusan 6, 7, 25, 32, 33, 43).
  "Kamu sudah dengar?" baru boleh diucapkan utuh di ending, dan angka "enam puluh" dicadangkan untuk
  Bab 6 atau ending (hitungan berhenti di lima puluh sembilan).
- Rumah sudah memihak di Bab 5 tanpa hukuman. Bab 6 boleh membaca `accusations` lagi untuk nuansa
  (rekaman diputar lebih lembut bila rumah tenang), tetapi jangan menambah gerbang yang memaksa
  pemain menebus tuduhan salah.
- Anggaran kebenaran: setelah Bab 5 sisa 9 poin (kebenaran 91), dan tuduhan benar ke Bima menambah 5
  sekali. Bab 6 sebaiknya menambah **sekitar 5 poin** supaya jalur sempurna (tanpa tuduhan salah,
  Bima disebut benar) berakhir tepat di 100 (91 + 5 + 5, dibatasi 100 oleh `truthMax`).
- Jalur dan skor akhir bila Bab 6 menambah 5: sempurna 100; Raka salah sekali lalu Bima benar 81;
  dua tuduhan salah lalu Bima benar 61; tanpa tuduhan 96 (tetapi ending selalu Rumah Menang karena
  `accusation` null); hanya tuduhan salah 76 atau 56 (selalu Rumah Menang).
- **Usulan ambang ending untuk Tahap 4** (semua di `src/core/balance.ts`, jangan diubah sebelum
  Bab 6 ada, lalu tes `tests/ending.test.ts` dan `tests/bab4.test.ts` ikut diperbarui):
  - `truthOpenMin` 60 menjadi **75**: pemain dengan satu tuduhan salah (81) masih dapat Kebenaran
    Terbuka atau Keadilan Pahit, tetapi dua tuduhan salah (61) tidak. Pada 60 ambang ini sudah
    terlewati sejak Bab 3 dan tidak membedakan siapa pun.
  - `truthSecretMin` tetap **85**: hanya jalur sempurna (100) yang melewatinya, karena satu tuduhan
    salah (81) sudah di bawah. Menaikkannya ke 92 tidak mengubah siapa yang lolos, jadi tidak perlu.
  - `ingatanSecretMin` 3 sudah tidak berarti (ada 13 ingatan dan semuanya wajib). Usulan: ganti
    dengan satu bukti atau flag opsional Bab 6 untuk jalur Rahasia (mis. ingatan di papan bawah
    tangga yang hanya terbuka bila Arka menjawab kode ketukan dua kali), atau naikkan ke 13 bila
    tidak ingin menambah mekanik.
  - `bimaProofThreshold` 8 aman (Bima 16 setelah Bab 5). Pembeda sebenarnya adalah aturan bukti
    pendukung tuduhan (`accuseSupportMin` 4), bukan ambang ini.
- **Syarat keempat ending berdasarkan skor sekarang:**
  1. **Kebenaran Terbuka:** keputusan `buka_kasus`, `accusation` = Bima, kecurigaan Bima minimal 8
     (sudah 16), kebenaran minimal 75, dan `raka_terlibat` tidak menyala.
  2. **Keadilan Pahit:** syarat yang sama dengan Kebenaran Terbuka, ditambah `raka_terlibat`
     (rekaman terakhir didengar penuh dan mengungkap keterlibatan Raka, keputusan 6 dan 7).
  3. **Rumah Menang:** semua yang lain: tutup kasus, tidak ada tuduhan, tuduhan terakhir bukan
     Bima, kebenaran di bawah 75, atau melindungi Raka tanpa syarat Rahasia.
  4. **Rahasia:** keputusan `lindungi_raka`, `accusation` = Bima dengan bukti, `raka_hidup` menyala,
     kebenaran minimal 85 (jalur sempurna saja), dan satu penanda opsional jalur Rahasia (di atas).
- Keputusan akhir (buka kasus, tutup kasus, lindungi Raka) masuk lewat `GameSession.decide` dan
  layar ending; panel Tersangka tidak perlu diubah. Kalimat "Kamu sudah dengar?" hanya di layar
  ending (`finalWhisper`), dan teks ending belum ditulis (`story/endings.json` masih kerangka).
- Panel Tersangka sudah menyala dan tuduhan sudah dicatat. Ending Rumah Menang sebaiknya tetap tanpa
  sosok dan tanpa adegan penyerangan eksplisit (aturan proyek): cukup suara, pintu, dan keheningan.

## Tahap 3: Puzzle investigasi

- [ ] Pilih 3 sampai 5 puzzle berbasis petunjuk (bukan reflek): kombinasi laci dari tanggal di
      foto, urutan kaset dari catatan, kata sandi buku harian, peta ruang tersembunyi.
- [ ] Mekanik "gabungkan bukti" di panel Bukti (dua bukti menghasilkan petunjuk baru).
- [ ] Petunjuk bertingkat (tanpa tombol bantuan yang merusak suasana: Arka bergumam bila pemain
      lama buntu).
- [ ] Tes logika puzzle di Node (murni).

## Tahap 4: Tuduhan, keputusan, dan ending

- [x] UI tuduhan (pilih tersangka, pilih bukti pendukung): selesai di 0.5.0 (panel Tersangka).
- [ ] Keputusan akhir (buka kasus, tutup kasus, lindungi Raka) dan layar ending.
- [ ] Penyetelan angka di `src/core/balance.ts` setelah semua bukti ada. Simulasikan jalur: semua
      bukti dan benar, salah tuduh, tutup kasus, lindungi Raka. Titik awal setelah Bab 3: kebenaran
      sudah 70, jadi ambang 60 untuk Kebenaran Terbuka sudah terlewati dan tidak lagi membedakan
      pemain. Usulan: naikkan Terbuka dan Pahit ke 75 dan Rahasia ke 92, atau (lebih aman) batasi
      total tambahan Bab 4 sampai Bab 6 sekitar 30 poin kebenaran (Bab 4 sekitar 14, Bab 5 sekitar 8,
      Bab 6 sekitar 8) supaya total pas di 100 dan ambang tetap bermakna. Putuskan setelah Bab 6 ada,
      karena jumlah bukti Bab 4 sampai 6 belum pasti.
- [ ] Layar ending dengan epilog (`story/endings.json`) dan kalimat "Kamu sudah dengar?".
- [ ] Rekaman terakhir Raka dengan variasi yang menentukan `raka_terlibat` dan `raka_hidup`.
- [ ] Ending Rahasia: syarat, petunjuk halus, dan ruang di bawah tangga.
- [ ] Layar kumpulan ending (opsional): ending yang sudah dicapai.

## Tahap 5: Polish audio

- [ ] Kalibrasi level dengan telinga di headphone dan speaker HP (lihat `docs/audio-design.md`).
- [ ] Rekaman keluarga sebagai hantu audio: sudah ada versi sintetis (suku kata berforman) untuk
      ayah, ibu, dan anak di Bab 2. Tahap ini: setel lewat telinga, tambah variasi (nyanyian, tangis),
      atau ganti dengan rekaman sendiri. Bukan aset pihak ketiga tanpa lisensi.
- [ ] Event audio yang belum dipakai cerita: ending. Bukti Bima (telepon berdering sekali) dipakai
      di Bab 4. Kamar Raka, rekaman lama, ruang rahasia, dan hampir menemukan kebenaran sudah dipakai
      di Bab 2. Papan kronologi dan ingatan malam itu sudah dipakai di Bab 3.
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
- **Keputusan kreatif:** nomor 1, 2, 4, 5, 8, 9 disetujui Fikar (4 Des 2026). Nomor 3, 6, 7, 10,
  usulan 11 sampai 19 dari Bab 2, usulan 20 sampai 28 dari Bab 3, dan usulan 29 sampai 38 dari Bab 4
  diambil tanpa konfirmasi (Fikar tidur, koordinator meminta diteruskan) dan bertanda "bisa diubah"
  (lihat bagian terakhir `docs/story-bible.md`). Minta Fikar membacanya sebelum Bab 5, terutama
  nomor 3, 6, 7, 25, 29, 32, 33 (motif Bima, keterlibatan Raka, dan siapa yang membukakan selot)
  karena Bab 4 sudah mengungkap Bima lewat dokumen dan Bab 5 sampai 6 menuntaskannya.
- **Chunk Phaser besar** (1,48 MB, 340 kB gzip). Bisa dipertimbangkan build Phaser kustom atau
  pengurangan modul. Dimuat malas, jadi layar judul tetap cepat.
- **Latar visual dilukis dengan kode.** Cukup untuk irisan, tetapi ruangan kompleks mungkin lebih
  baik memakai gambar buatan sendiri.
- **Simpanan belum punya slot ganda.** Satu simpanan otomatis.
- **Tidak ada pengujian otomatis untuk lapisan DOM, Phaser, dan Web Audio.** Diverifikasi manual
  lewat Chrome headless (lihat CLAUDE.md untuk cara).
