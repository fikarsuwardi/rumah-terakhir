# Rumah Terakhir: Roadmap

Dokumen kerja untuk sesi berikutnya. Perbarui bagian "Selesai" dan centang langkah setiap kali
satu tahap rampung. Urutan tahap adalah urutan yang disarankan, bukan keharusan.

Status saat ini: **Tahap 0 (fondasi) selesai. Irisan awal Bab 1 bisa dimainkan.** Versi 0.1.0.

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

Konten Bab 1 (irisan):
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

## Tahap 1: Bab 1 penuh

Target: Bab 1 selesai dari kedatangan sampai kejadian pukul 03.13 yang mengubah arah cerita.

- [ ] Tambah ruangan: Lorong, Dapur (atau Ruang Makan), Tangga. Pintu antar ruangan, perubahan
      cahaya mengikuti progres.
- [ ] Hotspot dan dialog baru: kursi di ruang sebelah (menjelaskan kursi bergeser), telepon lantai
      atas, jejak lembap di tangga.
- [ ] Bukti baru: sedikitnya satu foto, satu catatan, satu bekas darah lama, satu ingatan.
- [ ] Peristiwa 03.13 yang sesungguhnya (telepon berdering), suara anak kecil bicara dengan kalimat
      tidak selesai.
- [ ] Transisi ke Bab 2 (efek `chapter`), kartu bab.
- [ ] Hubungkan Arka dengan panggilan 03.13 (keputusan kreatif nomor 1 di story bible).
- [ ] Tes alur penuh Bab 1 di `tests/slice.test.ts` (atau berkas baru) dan penyetelan level audio.

## Tahap 2: Bab 2 sampai Bab 6 (cerita dan ruangan)

Setiap bab punya berkas dialog sendiri (`story/dialog/babN.json`), ruangan baru di
`data/rooms.json`, dan bukti baru. Jangan mulai bab berikutnya sebelum bab sebelumnya lolos tes
alur.

- [ ] **Bab 2, Rumah yang Berbohong:** kamar Raka, ruang kerja Pak Santosa, buku harian Nadia,
      foto keluarga yang diubah, rekaman lama (kaset), ruang tersembunyi di bawah tangga.
      Mekanik baru: memutar rekaman (suara keluarga sebagai hantu audio).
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
- [ ] Rekaman keluarga sebagai hantu audio: suara ayah, tawa, tangis, nyanyian. Dibuat sendiri
      (rekam suara sendiri atau sintesis), bukan aset pihak ketiga tanpa lisensi.
- [ ] Event audio yang belum dipakai cerita: kamar Raka (pintu menutup di belakang), rekaman lama
      (suara ayah lalu pintu terbuka di dunia nyata), mendekati ruang rahasia (napas anak makin
      dekat), bukti Bima (telepon berdering sekali), hampir menemukan kebenaran (semua suara
      berhenti total), ending.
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
- **Keputusan kreatif belum disetujui** pemilik (lihat bagian terakhir `docs/story-bible.md`).
- **Chunk Phaser besar** (1,48 MB, 340 kB gzip). Bisa dipertimbangkan build Phaser kustom atau
  pengurangan modul. Dimuat malas, jadi layar judul tetap cepat.
- **Latar visual dilukis dengan kode.** Cukup untuk irisan, tetapi ruangan kompleks mungkin lebih
  baik memakai gambar buatan sendiri.
- **Simpanan belum punya slot ganda.** Satu simpanan otomatis.
- **Tidak ada pengujian otomatis untuk lapisan DOM, Phaser, dan Web Audio.** Diverifikasi manual
  lewat Chrome headless (lihat CLAUDE.md untuk cara).
