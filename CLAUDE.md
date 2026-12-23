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
  keterjangkauan) dan, bila alurnya baru, memperbarui helper rute di `tests/playthrough.ts`
  (`DOORS`, `BAB2_STEPS`, `playBab1`, dipakai bersama oleh `tests/slice.test.ts` dan
  `tests/bab2.test.ts`).
- Latar yang berubah menurut progres memakai `RoomDef.artVariants` dan `artFor`
  (`src/core/artVariant.ts`), bukan kode di scene. Lukisan latar baru memudar masuk di atas yang
  lama (`RoomScene.syncArt`).
- Rekaman yang bisa diputar memakai `EvidenceDef.recording` dan `GameSession.playRecording`.
  Teksnya dialog dengan pembicara `rek_*`, suaranya per baris lewat efek `event`, flag didengar
  diisi sesi. Jangan memutar suara rekaman dari UI atau scene.
- Suara keluarga dari pita (`kaset_*`) sengaja tipis dan tidak terbaca sebagai kata. Jangan diganti
  dengan sampel suara orang sungguhan tanpa persetujuan pemilik.
- Bab yang sudah `tersedia` tampil di kartu bab sebagai pembuka (tombol Lanjut). Bab yang
  `direncanakan` menampilkan "sedang dibuat" dan kemajuan tetap tersimpan. Simpanan di kartu bab
  yang kemudian dibuat langsung Lanjutkan ke isinya: `GameSession.resume()` menyalakan flag
  `kartu_bab<n>_ditutup` untuk bab `tersedia`, dan pemicu pembuka bab menunggu flag itu
  (`bab3_mulai`). Bila membuat bab baru, ikuti pola ini dan bekukan simpanan asli di kartu bab
  sebelumnya sebagai fixture di `tests/playthrough.ts`.
- Papan kronologi (Bab 3) memakai `story/board.json`, `src/core/board.ts` (murni), dan
  `GameSession.placeCard/liftCard/clearBoardPhase/checkBoard`. Aturan yang jangan dilanggar: salah
  susun tidak pernah mengubah `truth` atau `suspicion` dan tidak mengunci apa pun, kepingan umpan
  tidak punya `slot`, jumlah kepingan asli sama dengan jumlah jam, dan tombol Papan (HUD) hanya
  muncul bila `boardAvailable`. UI hanya ketuk, tanpa seret.
- Penyaring jenis di panel Bukti (`.chips`) memakai `position: sticky; top: -14px` untuk
  mengimbangi padding atas `.panel__body`. `top: 0` membuatnya berhenti 14 px dari tepi. Elemen
  yang menempel di atas isi yang bergulir (`.chips`, `.board__actions`) memakai `--panel-solid`
  (buram), bukan `--panel` (tembus 4 persen), supaya isi tidak tampak di baliknya.
- Setelah panel ditutup, fokus kembali ke tombol HUD dan adegan mengabaikan tombol panah. Skrip uji
  HP yang menggeser kamera dengan panah harus melepas fokus dulu (`document.activeElement.blur()`).
- Panel Tersangka (mulai Bab 4) memakai `story/suspects.json`, `src/core/accusation.ts` (murni),
  `GameSession.accuseWith`, dan `src/ui/AccusePanel.ts`. UI tidak memanggil `accuse` di `truth.ts`
  langsung. Aturan yang jangan dilanggar: tuduhan `belum_cukup` ke Bima tidak pernah menghukum atau
  mencatat apa pun, nama Bima disembunyikan (`known`, `hiddenName`) sampai flag `bima_diketahui`,
  angka kecurigaan tidak pernah tampil (pakai `suspicionLabel`), hadiah tuduhan benar hanya sekali
  (`BONUS_FLAG`), dan tuduhan ke nama yang sama tidak bisa diulang (`sudah`). Menambah field ke
  `GameState` untuk tuduhan berarti menaikkan `SAVE_VERSION`. Keputusan akhir dan ending (Bab 6)
  membaca `state.accusation` dan `accusations`, bukan panel.
- Empat tombol HUD (Papan, Bukti, Tersangka, Menu) tidak muat satu baris di 375 px: `Hud.setAccuse`
  dan `setBoard` memberi kelas `hud__right--many`, dan CSS menyusunnya dua baris di lebar 520 px
  atau kurang. Jangan dihapus bila menambah tombol.
- Rumah Pak Hadi (`rumah_hadi`) dan latar `teras_fajar` memakai pola yang sama dengan ruangan lain
  (`artVariants`, `audioProfile: hadi`). Hotspot `ke_rumah_hadi` hanya ada sejak Bab 4
  (`when.chapterMin`), jadi `DOORS` di `tests/playthrough.ts` memuatnya tetapi `travel` tidak
  melewatinya kecuali tujuannya.
- Syarat `anyFlags` di `Condition` berarti paling sedikit satu flag menyala (ATAU). Sikap rumah di
  Bab 5 dibaca dari flag tuduhan yang sudah ada: dingin bila `accused:raka` atau `accused:pak_hadi`
  (menang atas yang benar), tenang bila `tuduhan_bima_berdasar` dan tidak ada tuduhan salah,
  menunggu selain itu. Tiga syarat itu ada di `story/dialog/bab5.json` (COLD, CALM, NEUTRAL) dan
  `audioVariants`. Sikap tidak boleh menghukum: ketiganya menyelesaikan bab yang sama dengan skor
  yang sama. Jangan menambah field sikap ke `GameState`.
- Varian Bab 5 (`artVariants` dan `audioVariants`) diletakkan paling depan di `data/rooms.json`
  karena yang pertama memenuhi syarat menang. Tes yang membaca varian memakai `.find` menurut nama,
  bukan indeks. Lorong ke dapur butuh tiga kali menekan `ke_dapur` sekali saja (`lorong_ditempuh`),
  dan `travel` di `tests/playthrough.ts` menekan pintu sampai ruangan berganti. Pintu depan ditahan
  selama Bab 5 saja (dialog, bukan kunci), jadi jangan menutup jalan lain.
- Hitungan anak naik sepanjang Bab 5 (dua, tujuh, dua belas, dua puluh delapan, empat puluh satu,
  lima puluh sembilan) dan **berhenti di lima puluh sembilan**: "enam puluh" tidak boleh diucapkan
  sebelum Bab 6 atau ending. Tiga ketukan "tolong" dari bawah memakai `ketukan` (tiga), satu ketukan
  "aku di sini" memakai `ketuk`. Bab 5 sengaja tidak menjawab apakah Raka hidup, terlibat, atau
  siapa yang membukakan selot (`raka_hidup` dan `raka_terlibat` tidak boleh menyala di Bab 5).
- Fixture Bab 5: `SAVE_V3_BAB5_CARD` (tanpa tuduhan, kebenaran 84) dan `SAVE_V3_BAB5_CARD_RAKA`
  (tuduhan salah ke Raka, kebenaran 64) di `tests/playthrough.ts`, ditangkap dari build 0.5.0 di
  browser. Pola yang sama dipakai bila membuat Bab 6: bekukan simpanan asli di kartu Bab 6 dari
  build 0.6.0 sebelum mengubah isinya.
- Suara `ketukan` adalah tiga dentuman. Satu ketukan memakai `ketuk`. Jangan mengganti `ketukan`
  pada event Bab 2 tanpa memperbarui `tests/bab2.test.ts`.
- Bab 6 dibuka lewat kode ketukan di `ruang_rahasia` (hotspot `ketuk_satu`, `ketuk_dua`,
  `ketuk_tiga`, hilang saat flag `papan_terbuka`): satu ketukan, jeda, satu ketukan. Jawaban salah
  hanya membuat rumah diam dan tidak boleh mengubah kebenaran atau mengunci apa pun.
- Keputusan akhir hanya lewat `GameSession.decide` (panel Keputusan, tombol HUD muncul setelah flag
  `keputusan_dibuka`). Satu kali, tidak bisa dibatalkan, ditolak saat dialog berjalan. Nama di berkas
  adalah tuduhan terakhir; Bima yang sudah disebut boleh ditegaskan ulang (jangan dihapus: mencegah
  jalan buntu). Ending dinilai `evaluateEnding`: Rahasia butuh bukti `SECRET_MARKER`
  (`tanda_penghuni`), `raka_hidup`, dan kebenaran 85; Kebenaran Terbuka dan Keadilan Pahit 75.
- "Kamu sudah dengar?" HANYA ada di `finalWhisper` di `story/endings.json` dan hanya diperdengarkan
  layar ending (`EndingScreen` memanggil `revealFinalWhisper`, peristiwa `ending:<id>`). Jangan
  menaruhnya di dialog, bukti, saran, atau epilog. `tests/bab6.test.ts` menjaganya.
- Ending yang pernah dicapai disimpan di `rt:endings` (`loadEndings`, `recordEnding`), terpisah dari
  simpanan permainan dan bukan field `GameState`. Simpanan tidak dibuat saat dialog berjalan,
  jadi keputusan baru tersimpan setelah adegan penutup (`ending_tiba`) selesai.
- Panel Keputusan memakai kelas `board accuse` (gaya yang sama dengan Tersangka). Di skrip uji
  browser, batasi selektor ke overlay (`.overlay[aria-label="Keputusan"]` atau `"Tersangka"`).

- Prolog, baris Tujuan, dan hitungan bukti per bab (masukan pemain 23 Des 2026) memakai
  `story/case.json`, `src/core/progress.ts` (murni), dan `src/ui/CasePanel.ts`. Menambah langkah wajib
  atau bab berarti menambah `objectives` (tujuan terakhir tiap bab tanpa `until`) dan langkahnya di
  `FOLLOW` (`tests/tujuan.test.ts`), yang menamatkan game hanya dengan menuruti Tujuan. Teksnya tidak
  boleh menyebut Bima atau membocorkan pelaku.

- Layar judul sengaja polos (permintaan pemilik 4 Des 2026): tanpa catatan headphone, peringatan
  isi, atau baris versi. Jangan ditambah lagi tanpa diminta. Versi ada di bawah panel Pengaturan.
- Pengaturan (layar judul) dan Menu (game) adalah satu `MenuPanel` dengan mode `judul` atau `game`.
- Dua bahasa (permintaan pemilik 4 Des 2026): Bahasa Indonesia sumber, English lapisan terjemahan.
  Teks di kode lewat `L('id', 'en')` dari `src/i18n/lang.ts`. Isi game di `story/en/` dan
  `data/en/`, bentuk sama dengan sumber tetapi hanya teks (larik ber-id menjadi objek ber-id).
  Menambah atau mengubah teks cerita berarti memperbarui berkas `en` yang sama; `tests/i18n.test.ts`
  menunjukkan jalur yang hilang. Bahasa tidak berubah di tengah sesi: ganti bahasa menyimpan
  `rt:lang` lalu memuat ulang (ditolak saat dialog berjalan). Di Node (tes) bahasa selalu `id`.
  Versi Inggris bisikan penutup adalah "Did you hear it?" dan hanya ada di `finalWhisper`.
- Review pemain (permintaan pemilik 4 Des 2026): `src/review.ts` dan `src/ui/ReviewPanel.ts`, ke
  `https://laporan-game.pages.dev/api/review` (proyek `../laporan-game`, hanya pemilik yang
  membaca). Bagian Review hanya muncul setelah pernah main, tidak pernah sebagai pop-up atau di
  layar ending. Satu review per perangkat (`rt:perangkat`), review terkirim di `rt:review`.
  Alamat live baru harus didaftarkan di `lib/games.ts` laporan-game dan laporan-game di-deploy dulu.
- Tautan donasi: `KOFI_URL` dan `TRAKTEER_URL` di `src/ui/MenuPanel.ts`, dua tautan biasa ke tab
  baru yang selalu tampil berdua di bahasa apa pun (permintaan pemilik 4 Des 2026). Tanpa SDK,
  kode pembayaran, atau pelacakan.
- Catatan kunjungan dan jumlah pemain (permintaan pemilik 4 Des 2026, pola TANAH SUNYI):
  `src/kunjungan.ts` mengirim sekali per halaman ke `laporan-game.pages.dev/api/visit`, hanya dari
  `HOST_LIVE` (bukan localhost, pratinjau Pages, `?debug`, atau dev), id perangkat sama dengan
  review. `src/jumlahPemain.ts` mengisi baris `title__players` di layar judul (angka bulat mulai
  100, `rt:pemain`, tidak pernah turun). Kalimat pemberitahuan statistik ada di `MenuPanel`.
  Tanpa IP, tanpa GPS. Alamat live baru: ubah `HOST_LIVE`, daftarkan di laporan-game, deploy
  laporan-game dulu.
- itch.io (permintaan pemilik 4 Des 2026): build yang sama juga terbit di
  https://fikarsuwardi.itch.io/rumah-terakhir. itch menjalankannya dalam iframe di
  `html-classic.itch.zone` (`HOST_ITCH` di `src/kunjungan.ts`); laporan-game menerima kunjungan dan
  review dari sana dan menandai versinya " itch". Setiap rilis baru: unggah ulang zip `dist/` tanpa
  `_headers`, dibangun dari `git archive HEAD`, di halaman sunting itch (catatan di `itch/page.md`).

- Jangan memasang `Cache-Control: immutable` atau `max-age` panjang (`public/_headers` sengaja tidak
  ada). Beberapa detik setelah deploy, Cloudflare Pages menjawab berkas JS baru dengan `index.html`
  berstatus 200. Dengan aturan itu browser menyimpannya setahun dan pemain melihat layar kosong
  (terjadi di 1.4.0, 23 Des 2026). Bawaan Pages (`max-age=0, must-revalidate`) sembuh sendiri. Setelah
  deploy, tunggu `/app/index-*.js` berjenis `application/javascript` sebelum membuka situs live.

## Verifikasi sebelum menyatakan selesai

1. `npm run typecheck`, `npm test`, `npm run build` harus sukses.
2. Buka hasil build di browser pada ukuran desktop (sekitar 1280x720) dan HP (375x812) tanpa galat
   konsol. Jalankan alur: Mulai, dialog, periksa benda, panel Bukti, Menu, simpan, muat ulang,
   Lanjutkan, kartu bab. Jalur cepat: `npm run build`, `npx vite preview --port <bebas>
   --strictPort`, lalu Chrome headless (`--headless=new`) dikendalikan lewat CDP (WebSocket bawaan
   Node 22). Pakai port debug dan profil sementara sendiri, jangan menyentuh Chrome milik pengguna.
   Matikan server dan Chrome headless setelahnya.
   Skrip main penuh (Bab 1 sampai layar ending, juga dari simpanan 0.2.0 di kartu Bab 2, 0.3.0 di
   kartu Bab 3, 0.4.0 di kartu Bab 4, 0.5.0 di kartu Bab 5, dan 0.6.0 di kartu Bab 6 yang mencapai
   keempat ending) bukan bagian repo:
   `node main-penuh.mjs <desktop|hp> [url] [semua|baru|lanjut|lanjut040|lanjut050|lanjut050raka|lanjut060[:id ending]]`
   di scratchpad sesi, dengan klik/ketuk nyata lewat CDP. Bila tidak ada, tulis ulang dengan pola yang sama:
   hitung koordinat klik dari `data/rooms.json`, geser kamera dengan panah di HP, tunggu sekitar 1,4
   detik setelah pindah ruangan (klik saat transisi diabaikan), dan gulirkan item panel Bukti ke
   tengah sebelum mengetuknya. Untuk papan, ketuk kepingan lalu ketuk jam; tombol di dalam panel
   digulirkan ke tengah dulu seperti item Bukti. Untuk panel Tersangka dan Keputusan, ketuk nama
   atau opsi, ketuk bukti, lalu Sebut nama atau Putuskan dan konfirmasi; digulirkan ke tengah dulu
   juga. Simpanan hanya dibuat saat tidak ada dialog, jadi baca `rt:save` setelah dialog selesai.
   Chrome headless yang baru mati kadang masih memegang port debug: matikan prosesnya
   (`pkill -f remote-debugging-port=<port>`) sebelum skenario berikutnya.
3. Pindai em dash dan en dash di seluruh proyek hingga nol (tes `no-dash` sudah melakukannya).
4. Perbarui `docs/roadmap.md` (yang selesai, langkah berikutnya). Simpan progres di dokumen supaya
   sesi berikutnya bisa lanjut.

## Jangan dikerjakan tanpa diminta

- Deploy (Cloudflare Pages, itch.io) dan mengubah halaman publik: tanya pemilik dulu. Aksi git
  (commit, push, branch) boleh tanpa bertanya (izin pemilik 23 Des 2026); repo publik, jadi jangan
  commit nama pemain, data laporan, atau rahasia.
- Menambah data yang dikirim ke laporan-game (kunjungan, review) atau mengubah kalimat
  pemberitahuannya.
- Mengubah `.claude/agents/rumah-terakhir-dev.md`.

## Tahap berikutnya

Lihat `docs/roadmap.md`. Versi **1.0.0**: Tahap 0 (fondasi), Tahap 1 (Bab 1 penuh), Bab 2 sampai 6,
keputusan akhir, layar ending, dan keempat ending selesai; game bisa ditamatkan. Yang belum:
kalibrasi level audio dengan telinga (Tahap 5), puzzle tambahan (Tahap 3), polish visual (Tahap 6),
dan uji HP sungguhan (Tahap 7). itch.io terbit 4 Des 2026. Versi 1.2.0 menambah
Pengaturan, review, Trakteer, dua bahasa, catatan kunjungan, dan jumlah pemain. Keputusan kreatif
yang diambil tanpa konfirmasi (nomor 3, 6, 7, 10, 11 sampai 19, 20 sampai 28, 29 sampai 38, 39 sampai
51, dan 52 sampai 65) bertanda "bisa diubah" di `docs/story-bible.md` bagian 10; minta pemilik
membacanya, terutama motif Bima dan keterlibatan Raka (3, 6, 7, 25), sisi B kaset dan arti
"pembalasan" (55), penanda jalur Rahasia (56), dan Rumah Menang tanpa kekerasan di layar (61).
Skor jalur dan syarat ending ada di `docs/roadmap.md` ("Skor dan syarat ending (1.0.0)"): sempurna
100, satu salah tuduh 79 sampai 82 (Rahasia tertutup), dua salah tuduh sekitar 60 (Rumah Menang).
Simpanan asli 0.6.0 di kartu Bab 6 dibekukan sebagai `SAVE_V3_BAB6_CARD` di `tests/playthrough.ts`.
