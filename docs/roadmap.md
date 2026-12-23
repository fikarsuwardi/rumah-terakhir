# Rumah Terakhir: Roadmap

Dokumen kerja untuk sesi berikutnya. Perbarui bagian "Selesai" dan centang langkah setiap kali
satu tahap rampung. Urutan tahap adalah urutan yang disarankan, bukan keharusan.

Status saat ini: **Tahap 0 sampai Tahap 2 (Bab 1 sampai Bab 6) dan Tahap 4 (keputusan akhir,
ending, penyetelan ambang) selesai. Versi 1.0.0: game bisa ditamatkan.** Bab 1 sampai Bab 6 bisa
dimainkan dari Mulai sampai layar ending, dengan keempat ending (Kebenaran Terbuka, Keadilan Pahit,
Rumah Menang, Yang Menjaga Rumah). Setelah Bab 5: 35 bukti, kebenaran 91; Bab 6 menambah paling
banyak 5 (total bukti 39) dan tuduhan benar +5 (dibatasi 100). Yang belum: puzzle tambahan (Tahap
3), kalibrasi audio dengan telinga (Tahap 5), polish visual (Tahap 6), uji HP sungguhan (Tahap 7),
dan integrasi proyek lain (butuh persetujuan pemilik). Langkah berikutnya yang disarankan: minta
Fikar membaca keputusan kreatif 52 sampai 65 di `docs/story-bible.md`, lalu kalibrasi audio.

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

## Selesai (Tahap 2e dan Tahap 4: Bab 6 Kebenaran Terakhir dan keempat ending, versi 1.0.0)

Target: game bisa ditamatkan, dengan keempat ending dan keputusan yang tidak bisa dibatalkan.

- [x] **Konten:** 16 dialog Bab 6 (`story/dialog/bab6.json`) dan empat adegan penutup
      (`story/dialog/ending.json`), empat bukti baru (kebenaran 5), satu ruangan baru
      (`ruang_bawah`, Ruang di Bawah Papan), dua latar baru (`ruang_rahasia_terbuka`,
      `ruang_bawah`), profil audio `bawah`, 20 event audio baru (total 144). Keputusan kreatif 52
      sampai 65 di `docs/story-bible.md`.
- [x] **Pembuka lewat kode ketukan** (satu, jeda, satu) di ruang di bawah tangga; jawaban salah
      tidak dihukum. Simpanan asli di kartu Bab 6 dari 0.6.0 dibekukan sebagai
      `SAVE_V3_BAB6_CARD` (tests/playthrough.ts) dan Lanjutkan langsung ke isi Bab 6.
- [x] **Rekaman terakhir Raka** (`EvidenceDef.recording`, dua sisi). Sisi A wajib, sisi B opsional
      (membalik kaset) dan menyalakan `raka_terlibat`. Gelas seng opsional (`tanda_penghuni`)
      menyalakan `raka_hidup` dan menjadi syarat jalur Rahasia.
- [x] **Keputusan akhir:** `GameSession.decide`, `src/core/decision.ts`, panel Keputusan
      (`src/ui/DecisionPanel.ts`, tombol HUD "Keputusan", dua langkah konfirmasi). Nama di berkas
      mengikuti tuduhan terakhir; Bima yang sudah disebut boleh ditegaskan ulang (supaya tidak ada
      jalan buntu).
- [x] **Layar ending** (`src/ui/EndingScreen.ts`): epilog paragraf demi paragraf, "Kamu sudah
      dengar?" hanya di sini (dijaga tes), lalu Main lagi dan Kembali ke layar judul. Ending yang
      sudah dicapai di kunci `rt:endings`, tampil di layar judul (`N dari 4`, "???" untuk yang
      belum) dan label "Lihat akhir lagi" pada simpanan yang sudah tamat.
- [x] **Ambang disetel** (`src/core/balance.ts`): Kebenaran Terbuka dan Keadilan Pahit 75,
      Rahasia 85 ditambah penanda opsional `SECRET_MARKER`. `ingatanSecretMin` dihapus.
- [x] **Tes:** `tests/bab6.test.ts` (49 tes, termasuk simulasi keempat ending, salah tuduh, tutup
      kasus, lindungi Raka tanpa syarat, dan tes penjaga bisikan penutup), `tests/decision.test.ts`,
      penambahan di `tests/save.test.ts` dan `tests/accusation.test.ts`. 401 tes di 17 berkas lolos.
- [x] **Browser:** `main-penuh.mjs` (desktop dan HP): main baru Bab 1 sampai ending Yang Menjaga
      Rumah, dan dari simpanan 0.6.0 di kartu Bab 6 mencapai keempat ending dengan klik dan ketuk
      nyata, kembali ke judul, Lihat akhir lagi, dan Main lagi. Tanpa galat konsol.
- [ ] **Level audio Bab 6 dan ending belum disetel dengan telinga.** Terutama keheningan 3 detik
      sebelum bisikan penutup, hitungan "enam puluh", suara orang dewasa di ujung pita, dan lampu meja
      di ending Rumah Menang.
- [ ] **Latar Bab 6 dilukis dengan kode dan belum dipoles** (`ruang_bawah` sederhana: meja, pemutar,
      gelas, dinding hitungan, tangga).
- [ ] **Keputusan yang diambil lalu tab ditutup sebelum adegan penutup selesai** kembali ke
      keputusan yang belum diambil (simpanan tidak dibuat saat dialog berjalan). Disengaja.
- [ ] **Satu jalur ending untuk "pembalasan".** Keadilan Pahit memakai pengakuan Raka membukakan
      pintu dan diam (keputusan 55). Bila pemilik menginginkan keterlibatan yang lebih aktif, ubah
      `story/dialog/bab6.json` (sisi B) dan epilog Keadilan Pahit; mesin tidak perlu berubah.

## Selesai (versi 1.1.0: layar judul, Pengaturan, review, Trakteer, dua bahasa)

Permintaan pemilik 4 Des 2026 ("teks ini hapus saja, kamu terlalu kaku", review, donasi, dua
bahasa, tanpa uji penuh):
- [x] Layar judul tanpa catatan headphone, peringatan isi, dan baris "Bab 1 sampai 6, versi".
      Versi pindah ke bawah panel Pengaturan; saran headphone pindah ke Cara bermain.
- [x] Tombol Pengaturan di pojok layar judul. Panelnya sama dengan Menu di dalam game
      (`MenuPanel`, mode `judul` atau `game`): volume, bahasa, review, dukungan, versi. Di game
      ditambah simpan, kembali ke layar judul, dan cara bermain.
- [x] Review pemain (`src/review.ts`, `src/ui/ReviewPanel.ts`): skor 1 sampai 10, teks, nama atau
      anonim, ke `https://laporan-game.pages.dev/api/review` (game `rumah-terakhir`). Bagian Review
      baru muncul setelah pernah main. laporan-game menerima asal
      `https://rumah-terakhir-47r.pages.dev` (lib/games.ts di proyek itu).
- [x] Tautan Trakteer `https://trakteer.id/fikarsuwardi/tip` di Pengaturan dan Menu, tab baru.
- [x] Dua bahasa: Indonesia (sumber) dan English. Teks UI lewat `L()` (`src/i18n/lang.ts`), isi
      game di `story/en/` dan `data/en/` (lapisan `src/i18n/overlay.ts`, dimuat terpisah lewat
      `src/i18n/en.ts`). Kunjungan pertama mengikuti bahasa browser; ganti bahasa di Pengaturan
      menyimpan pilihan (`rt:lang`) lalu memuat ulang halaman. Tes: `tests/i18n.test.ts`.
- [ ] Belum: uji main penuh dalam bahasa Inggris (pemilik minta tanpa uji penuh), uji kirim review
      dari situs live, dan pembacaan terjemahan oleh orang. Catatan kunjungan dan jumlah pemain
      menyusul di 1.2.0.

## Selesai (versi 1.2.0: catatan kunjungan dan jumlah pemain)

Permintaan pemilik 4 Des 2026 ("tambahkan juga statistik kunjungan dan jumlah pemain, disini
https://laporan-game.pages.dev/"), pola sama dengan TANAH SUNYI:
- [x] `src/kunjungan.ts`: sekali per halaman dibuka, situs live (`rumah-terakhir-47r.pages.dev`)
      mengirim satu catatan ke `https://laporan-game.pages.dev/api/visit`: id acak perangkat (sama
      dengan review, `rt:perangkat`), versi, browser, layar, bahasa, zona waktu. Tanpa IP, tanpa GPS.
      Tidak dikirim dari localhost, alamat pratinjau Pages, `?debug`, server pengembangan, atau saat
      offline. `sendBeacon` teks JSON, cadangan `fetch` no-cors, galat diabaikan.
- [x] `src/jumlahPemain.ts`: baris "Sudah dimainkan 400+ orang" (`title__players`) di layar judul,
      dibaca dari `/api/pemain?game=rumah-terakhir`. Tersembunyi di bawah 100, angka bulat, disimpan
      di `rt:pemain`, tidak pernah turun.
- [x] Kalimat pemberitahuan statistik di panel Pengaturan dan Menu (dua bahasa).
- [x] laporan-game (commit e0fbfd6, live): komentar, dokumen, dan tes untuk asal Rumah Terakhir.
      Penerimanya sudah ada sejak 581bfd2. Kunjungan tampil di https://laporan-game.pages.dev
      (saringan Rumah Terakhir) setelah 1.2.0 live.
- Tes: `tests/kunjungan.test.ts`.

## Selesai (versi 1.5.0: kartu izin lokasi opsional)

Permintaan pemilik 23 Des 2026 lewat sesi koordinator ("Ya, pasang"), pola sama dengan TANAH SUNYI
dan The Last Shift. Aturan lama "tanpa GPS" (1.2.0) diganti oleh izin opsional ini:
- [x] `src/lokasi.ts` (tanpa DOM): isi kiriman, jawaban di `rt:lokasi`, dan jadwal kartu
      (`JadwalKartu`). `GameState`, `SAVE_VERSION`, dan `rt:save` tidak disentuh; pemain lama juga
      ditanya sekali.
- [x] Kartu kecil (`src/ui/LocationCard.ts`) di bawah layar, 15 detik setelah permainan dimulai atau
      dilanjutkan. Hanya tampil saat pemain bebas menjelajah: tersembunyi selama dialog, panel, atau
      kartu nama terbuka, dan baru muncul 1 detik setelahnya, karena kotak dialog ada di tempat yang
      sama dan ketukan cepat tidak boleh mengenai tombolnya. Tidak mengambil fokus.
- [x] Izin lokasi browser baru diminta setelah Boleh. Posisi dibulatkan ke 2 desimal lalu dikirim
      sekali ke `https://laporan-game.pages.dev/api/lokasi` dengan id perangkat `rt:perangkat`, hanya
      dari situs live. Tidak tampil di itch.io, jadi zip itch tidak perlu diganti.
- [x] Kalimat pemberitahuan di Pengaturan dan Menu menyebut kartu lokasi (dua bahasa).
- laporan-game sudah menerima `rumah-terakhir` di `/api/lokasi` (daftar `GAMES`), tidak diubah.
- Tes: `tests/lokasi.test.ts`.
- [x] Deploy ke Cloudflare disetujui pemilik 23 Des 2026 ("Ya, deploy"). Live: commit 70aa758, semua
      berkas live sama dengan build bersih, kartu dicek di situs live dengan `?debug=1`. itch.io tetap
      1.4.1.
- [ ] Belum dicek: prompt izin lokasi asli di HP sungguhan (uji memakai lokasi tiruan).

## Selesai (versi 1.4.0: prolog, tujuan, dan hitungan bukti)

Dari masukan pemain yang diteruskan pemilik 23 Des 2026: tidak tahu bukti sudah lengkap atau belum,
langkah berikutnya tidak jelas, dan tidak jelas ini kasus apa.
- [x] Prolog sebelum permainan baru (perkara, korban, tersangka di berkas, tugas), ditutup dengan
      "Mulai penyelidikan". Baris pembuka Bab 1 juga menyebut tiga orang dibunuh.
- [x] Baris Tujuan di bawah nama ruangan, berganti menurut progres. Mengetuknya membuka Berkas kasus:
      tujuan, hitungan bukti, ringkasan perkara, tugas, dan cara menyebut pelaku.
- [x] Hitungan bukti per bab di tombol Bukti (mis. 3/8), di pemberitahuan bukti baru, dan di panel
      Bukti, beserta ruangan yang masih menyimpan bukti.
- [x] `GameState` dan `SAVE_VERSION` tidak berubah. Simpanan lama langsung mendapat tujuan.
- Tes: `tests/tujuan.test.ts` menamatkan game hanya dengan menuruti baris Tujuan.
- [x] Deploy ke Cloudflare disetujui pemilik 23 Des 2026 ("Ya, deploy keduanya").
- [x] 1.4.1: aturan cache setahun di `public/_headers` dihapus. Pemain yang membuka situs beberapa
      detik setelah deploy bisa terus melihat layar kosong. Berkas build pindah dari `assets/` ke `app/`.
- [x] Live 23 Des 2026: 1.4.1 (commit d272e63) di Cloudflare dan itch.io. Semua berkas live
      dibandingkan dengan build bersih dan sama. Zip 1.3.0 di itch disembunyikan, tidak dihapus.

## Selesai (versi 1.3.0: nama panggilan wajib)

Permintaan pemilik 23 Des 2026 lewat sesi koordinator ("pastikan semua game wajib isi nama"), pola
sama dengan The Last Shift dan TANAH SUNYI:
- [x] `src/nama.ts` (tanpa DOM): nama 2 sampai 20 karakter (emoji dihitung satu, dirapikan seperti
      `lib/nama.ts` laporan-game), disimpan di `rt:nama` sebagai `{ v, name, sent }`. `GameState`,
      `SAVE_VERSION`, dan `rt:save` tidak disentuh: simpanan lama tetap bisa Lanjutkan setelah nama
      diisi.
- [x] Kartu nama wajib (`src/ui/NamePanel.ts`) sebelum Mulai, Lanjutkan, dan Main lagi dari layar
      ending (`GameController.withName`), sekali per perangkat. Tanpa Tutup atau Batal, Escape dan
      latar tidak menutupnya, fokus tetap di kartu. Dari Pengaturan dan Menu (bagian "Nama
      panggilan") kartunya mengganti nama dan boleh dibatalkan.
- [x] Kiriman ke `https://laporan-game.pages.dev/api/nama` dengan id perangkat `rt:perangkat`,
      hanya dari situs live dan itch.io (`bolehKirim`). Dicoba lagi setiap halaman dibuka, saat
      kembali online, dan tiga kali dengan jeda 60 detik bila gagal. Gagal kirim tidak menahan
      pemain.
- [x] Kalimat pemberitahuan statistik menyebut nama panggilan (dua bahasa).
- Tes: `tests/nama.test.ts`. Data uji hanya dengan id perangkat `zztest`.
- [x] laporan-game 1.12.1 (commit 20f363b, 23 Des 2026, permintaan pemilik): `rumah-terakhir` masuk
      `GAME_BERNAMA`, jadi kolom Nama pemain selalu tampil untuk game ini. Sudah live.
- [x] Commit dan deploy disetujui pemilik 23 Des 2026 ("Ya, commit dan deploy").
- [x] Live 23 Des 2026: Cloudflare (commit 83c67c4) dan itch.io (zip 1.3.0 menggantikan 1.2.2,
      teks Privacy halaman itch menyebut nama panggilan). Bundel itch sama dengan Cloudflare.

## Selesai (versi 1.2.2: Ko-fi langsung ke form tip)

Permintaan pemilik 5 Des 2026: tombol Ko-fi membuka `https://ko-fi.com/freebenchtools/tip/` (form
traktiran langsung), bukan halaman Ko-fi penuh.

## Selesai (versi 1.2.1: tombol Ko-fi)

Permintaan pemilik 4 Des 2026 ("semua game harus bisa donasi pakai kofi dong, soalnya kita juga
punya bahasa english kan", tampilan "Selalu dua-duanya"):
- [x] Bagian "Dukung pembuat game" di Pengaturan dan Menu selalu berisi dua tombol di bahasa apa
      pun: Ko-fi (`https://ko-fi.com/freebenchtools/tip/`) dan Trakteer
      (`https://trakteer.id/fikarsuwardi/tip`), keduanya tab baru (`KOFI_URL`, `TRAKTEER_URL` di
      `src/ui/MenuPanel.ts`).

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
- [x] **Bab 6, Kebenaran Terakhir:** rekaman terakhir Raka, UI keputusan akhir (buka kasus, tutup
      kasus, lindungi Raka), jalur untuk keempat ending. Selesai di 1.0.0.

## Skor dan syarat ending (1.0.0)

Titik awal Bab 6: 35 bukti, kebenaran 91. Bab 6 menambah satu (ingatan ketukan) ditambah dua
(kaset A), satu (gelas), dan satu (sisi B), paling banyak 5. Tuduhan Bima yang benar +5, salah
-20 per orang. Dibatasi 100.

| Jalur | Kebenaran | Ending |
|---|---|---|
| Bima benar, gelas, sisi B | 100 | Kebenaran Terbuka atau Keadilan Pahit (buka kasus), Rahasia (lindungi), Rumah Menang (tutup) |
| Bima benar, tanpa gelas dan sisi B | 99 | Kebenaran Terbuka (buka kasus), Rumah Menang (lindungi atau tutup) |
| Bima benar, sisi B, tanpa gelas | 99 sampai 100 | Keadilan Pahit (buka kasus), Rumah Menang (lindungi) |
| Bima benar, gelas, tanpa sisi B | 100 | Kebenaran Terbuka (buka kasus), Rahasia (lindungi) |
| Raka salah sekali, lalu Bima benar | 79 sampai 82 | Kebenaran Terbuka atau Keadilan Pahit; Rahasia tertutup (di bawah 85) |
| Dua tuduhan salah lalu Bima benar | 59 sampai 62 | Rumah Menang (di bawah 75) |
| Hanya tuduhan salah (Raka) | 74 sampai 76 | Rumah Menang |
| Tanpa nama di berkas | 94 sampai 96 | Rumah Menang |

Syarat akhir (`src/core/ending.ts`, angka di `src/core/balance.ts`):
- Kebenaran Terbuka: keputusan Buka kasus, tuduhan terakhir Bima, kecurigaan Bima minimal 8,
  kebenaran minimal 75, `raka_terlibat` tidak menyala.
- Keadilan Pahit: sama, ditambah `raka_terlibat` (sisi B kaset didengar).
- Rahasia: keputusan Lindungi Raka, tuduhan terakhir Bima dengan bukti, `raka_hidup`, bukti
  `tanda_penghuni` (gelas seng), kebenaran minimal 85.
- Rumah Menang: semua yang lain, termasuk tutup kasus.

## Tahap 3: Puzzle investigasi

- [ ] Pilih 3 sampai 5 puzzle berbasis petunjuk (bukan reflek): kombinasi laci dari tanggal di
      foto, urutan kaset dari catatan, kata sandi buku harian, peta ruang tersembunyi.
- [ ] Mekanik "gabungkan bukti" di panel Bukti (dua bukti menghasilkan petunjuk baru).
- [ ] Petunjuk bertingkat (tanpa tombol bantuan yang merusak suasana: Arka bergumam bila pemain
      lama buntu).
- [ ] Tes logika puzzle di Node (murni).

## Tahap 4: Tuduhan, keputusan, dan ending (selesai, 1.0.0)

- [x] UI tuduhan (pilih tersangka, pilih bukti pendukung): selesai di 0.5.0 (panel Tersangka).
- [x] Keputusan akhir (buka kasus, tutup kasus, lindungi Raka) dan layar ending: 1.0.0.
- [x] Penyetelan angka di `src/core/balance.ts` (75 dan 85) dan simulasi jalur di
      `tests/bab6.test.ts`: semua bukti dan benar, salah tuduh, tutup kasus, lindungi Raka.
- [x] Layar ending dengan epilog (`story/endings.json`) dan kalimat "Kamu sudah dengar?".
- [x] Rekaman terakhir Raka dengan variasi yang menentukan `raka_terlibat` dan `raka_hidup`.
- [x] Ending Rahasia: syarat, petunjuk halus (gelas seng), dan ruang di bawah papan.
- [x] Penanda ending yang sudah dicapai (layar judul dan layar ending, kunci `rt:endings`).
- [ ] Layar kumpulan ending lengkap dengan ringkasan tiap ending yang sudah dicapai (opsional;
      sekarang hanya judul dan hitungan).

## Tahap 5: Polish audio

- [ ] Kalibrasi level dengan telinga di headphone dan speaker HP (lihat `docs/audio-design.md`).
- [ ] Rekaman keluarga sebagai hantu audio: sudah ada versi sintetis (suku kata berforman) untuk
      ayah, ibu, dan anak di Bab 2. Tahap ini: setel lewat telinga, tambah variasi (nyanyian, tangis),
      atau ganti dengan rekaman sendiri. Bukan aset pihak ketiga tanpa lisensi.
- [x] Semua event contoh dari brief sudah dipakai cerita: kamar Raka, rekaman lama, ruang rahasia,
      hampir menemukan kebenaran (Bab 2), papan kronologi dan ingatan malam itu (Bab 3), bukti
      Bima, telepon berdering sekali (Bab 4), keputusan dan ending (Bab 6, `decision:*` dan
      `ending:*`). Yang tersisa hanyalah penyetelan level dengan telinga.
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

- [x] **Statistik kunjungan ke laporan pribadi** (1.2.0, `laporan-game.pages.dev`): satu catatan per
      halaman dibuka dari situs live, tanpa IP, tanpa GPS (`src/kunjungan.ts`).
- [x] **Tombol Trakteer** (1.1.0): tautan biasa ke `https://trakteer.id/fikarsuwardi/tip` di Menu, dibuka
      di tab baru, tanpa SDK atau kode pembayaran. Sejak 1.2.1 selalu berdua dengan tombol Ko-fi
      (`https://ko-fi.com/freebenchtools/tip/`).
- [x] **Review skor 1 sampai 10** (1.1.0): bagian di Menu setelah pemain pernah bermain, tidak muncul di
      layar ending, dikirim ke laporan pribadi pemilik, satu review per perangkat.
- [x] **Jumlah pemain di layar judul** (1.2.0): angka bulat dari endpoint laporan, baru tampil mulai
      100, tidak pernah turun, tidak pernah menampilkan angka pasti (`src/jumlahPemain.ts`).
- [ ] **Deploy ke Cloudflare Pages** dan **itch.io:** tanya pemilik dulu. Rujuk `itch/` dan
      `tools/` di `../tanah-sunyi`. Build ini memakai `base: './'` sehingga bisa disajikan dari
      subfolder.
- [x] **itch.io** (1.2.1, 4 Des 2026, permintaan pemilik): https://fikarsuwardi.itch.io/rumah-terakhir,
      embed 960 x 540, jalan di iframe `html-classic.itch.zone` (`HOST_ITCH`); kunjungan masuk
      laporan sebagai "1.2.1 itch". Catatan halaman di `itch/page.md`.
- [x] **Dua bahasa (Indonesia dan Inggris)** (1.1.0): hanya bila pemilik meminta. Tanah Sunyi sudah punya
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
  11 sampai 19 (Bab 2), 20 sampai 28 (Bab 3), 29 sampai 38 (Bab 4), 39 sampai 51 (Bab 5), dan
  52 sampai 65 (Bab 6 dan ending) diambil tanpa konfirmasi (Fikar tidur, koordinator meminta
  diteruskan) dan bertanda "bisa diubah" (lihat bagian terakhir `docs/story-bible.md`). Minta
  Fikar membacanya, terutama nomor 3, 6, 7, 25, 29, 32, 33 (motif Bima dan keterlibatan Raka), 55
  (sisi B dan arti "pembalasan" di Keadilan Pahit), 56 (penanda jalur Rahasia), dan 61 (Rumah
  Menang tanpa kekerasan di layar).
- **Chunk Phaser besar** (1,48 MB, 340 kB gzip). Bisa dipertimbangkan build Phaser kustom atau
  pengurangan modul. Dimuat malas, jadi layar judul tetap cepat.
- **Latar visual dilukis dengan kode.** Cukup untuk irisan, tetapi ruangan kompleks mungkin lebih
  baik memakai gambar buatan sendiri.
- **Simpanan belum punya slot ganda.** Satu simpanan otomatis.
- **Skrip main penuh di HP kadang meleset satu ketukan** (pernah di `rak_buku_nadia`, Bab 5, saat mesin
  panas dan lambat), lalu semua pemeriksaan sesudahnya ikut gagal. Ulangi hanya skenario itu
  (mis. `lanjut050`); bukan galat game.
- **Tidak ada pengujian otomatis untuk lapisan DOM, Phaser, dan Web Audio.** Diverifikasi manual
  lewat Chrome headless (lihat CLAUDE.md untuk cara).
