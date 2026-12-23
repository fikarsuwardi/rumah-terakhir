# Rumah Terakhir: Game Design

Dokumen desain mekanik dan arsitektur. Cerita ada di `docs/story-bible.md`, audio di
`docs/audio-design.md`, rencana kerja di `docs/roadmap.md`.

## 1. Pilar desain

1. **Waspada, bukan teror.** Pemain selalu merasa sesuatu mungkin muncul, tetapi tidak selalu
   muncul. Tidak ada jumpscare visual, tidak ada monster yang menyerang, tidak ada combat.
2. **Mendengar adalah bermain.** Suara arah, keheningan, dan suara yang tidak selesai membawa
   ketegangan. Game dimainkan dengan headphone.
3. **Bukti adalah cerita.** Pemain menyusun kebenaran dari foto, rekaman, surat, bekas darah,
   catatan, dan ingatan. Rumah berubah mengikuti apa yang sudah diketahui.
4. **Kebenaran bisa salah.** Pemain boleh menuduh Raka. Rumah mengingat kebohongan, dan salah
   tuduh membuat jalan menuju ending baik makin sempit.
5. **Mobile dulu.** Target ketuk besar, layar tegak 375x812 nyaman dimainkan satu tangan, desktop
   tetap penuh.

## 2. Loop permainan

1. Masuk ruangan: rumah memperlihatkan latar, cahaya, dan hotspot yang bisa diperiksa.
2. Periksa hotspot: ketuk atau klik. Muncul dialog (narasi atau percakapan), kadang bukti baru,
   perubahan waktu, atau perubahan ruangan.
3. Bukti masuk ke inventory. Skor kebenaran dan kecurigaan bergeser.
4. Peristiwa cerita memicu audio (peta event ke suara), pencahayaan, atau hotspot baru.
5. Pemain berpindah ruangan dan mengulang. Mulai Bab 3, bukti yang cukup disusun di papan
   kronologi dan rumah menjawabnya dengan ingatan. Mulai Bab 4 pemain bisa menuduh, dan pada Bab 6 pemain
   menjawab kode ketukan, mendengar rekaman terakhir, lalu memutuskan (satu kali, tanpa jalan kembali).

Tidak ada kegagalan keras. Pemain tidak "mati" oleh rumah; akibat paling buruk adalah ending
Rumah Menang.

## 3. Kontrol

| Perangkat | Periksa | Geser pandangan | Dialog |
|---|---|---|---|
| HP, tablet | Ketuk benda | Seret, atau tombol panah di tepi layar | Ketuk kotak dialog |
| Mouse | Klik benda | Seret, atau tombol panah di tepi layar | Klik kotak dialog |
| Papan ketik | Panah atas dan bawah memilih, Enter memeriksa | Panah kiri dan kanan (atau A dan D) | Enter atau spasi |

Zona ketuk hotspot minimal 64 piksel CSS. Tombol HUD minimal 44 piksel. Efek gerak mengikuti
`prefers-reduced-motion`.

## 4. Ruangan dan hotspot

Ruangan didefinisikan di `data/rooms.json`:

- `art`: kunci pelukis latar di `src/game/roomArt.ts` (grafis dilukis dengan kode, tanpa berkas gambar).
  `artVariants` (opsional, daftar `{ when, art }`) mengganti lukisan menurut progres. Dipakai untuk
  `*_padam`: setelah `lampu_mati`, kap lampu di ruang tamu, kaki tangga, lorong, dan dapur tidak lagi
  tampak menyala. `artFor(room, state)` di `src/core/artVariant.ts` memilih latar (murni dan teruji),
  dan RoomScene memudarkan lukisan baru di atas yang lama bila berganti di ruangan yang sama.
- `audioProfile`: profil ambience di `audio/profiles.json` (`luar`, `dalam`, `tangga`, `lorong`,
  `dapur`, `padam`, `atas`, `rahasia`, `ingatan`, `hadi`, `judul`). `audioVariants` (opsional) mengganti profil
  menurut progres, misalnya profil `padam` setelah lampu padam.
- `visual`: kerapatan hujan, jumlah debu, daftar lampu (posisi, warna, kedip, syarat nyala).
- `hotspots`: kotak di panggung 1600x900 (x, y adalah pojok kiri atas), label, jenis (`periksa`
  atau `pintu`), syarat `when`, dan daftar `interactions`.

`interactions` dievaluasi berurutan; yang pertama memenuhi syarat dijalankan. Karena itu satu
benda bisa punya beberapa keadaan (pertama kali, kedua kali, setelah bukti tertentu), dan rumah
"berubah sesuai progres" cukup dengan menambah syarat, tanpa kode.

Ruangan sekarang (Bab 1, 2, dan 4, sebelas ruangan), semua pintu dua arah:

```
Teras Depan <-> Ruang Tamu <-> Kaki Tangga <-> Lorong <-> Dapur dan Ruang Makan
                                  |    |          |
                                  |    |          +-> Kamar Nadia (terkunci sampai kunci jam besar)
                                  |    +-> Ruang di Bawah Tangga (panel, setelah buku harian)
                                  +-> Lorong Lantai Atas <-> Kamar Raka
                                                         <-> Ruang Kerja Pak Santosa
Teras Depan <-> Rumah Pak Hadi (nomor 5, sejak Bab 4)
```

Hotspot pintu baru Bab 2: `tangga_naik` (kaki tangga, hanya sejak Bab 2), `pintu_kamar_raka`,
`pintu_ruang_kerja`, `pintu_kamar_nadia` (di lorong, interaksi berurutan: sudah dibuka, kunci sudah
ada, masih terkunci), `panel_bawah_tangga` (interaksi pertama: ruang rahasia sudah terbuka, buku
harian sudah dimiliki, selain itu dialog Bab 1). Gerbang petunjuk: `foto_keluarga` (Bab 2) memberi
foto asli, `jam_besar` memberi kunci. Tata letak, isi, dan tempat bukti ada di
`docs/story-bible.md` (Isi Bab 2).

Ruang Tamu ke Kaki Tangga lewat hotspot `ke_tangga`; kaki tangga ke lorong lewat `tangga_ke_lorong`;
lorong ke dapur lewat `ke_dapur`. Pintu yang dibuka pertama kali memunculkan dialog masuk, setelah
itu langsung memindahkan pemain. Cahaya ruangan berubah menurut progres lewat syarat `when` pada
lampu (misalnya lampu gantung dapur baru menyala setelah surat dibaca, dan cahaya dingin muncul
setelah `lampu_mati`). Bab 3 tidak punya ruangan baru. Bab 4 menambah satu ruangan di luar rumah:
`rumah_hadi` (hotspot `ke_rumah_hadi` di teras, hanya sejak Bab 4, kunjungan pertama memicu dialog
lalu pindah ruangan; pintu pulang `hadi_ke_teras`). Teras memakai `artVariants` ke `teras_fajar` sejak
Bab 4 dan lampunya berubah lewat syarat `chapterMax: 3` (lampu jalan malam) dan `chapterMin: 4`
(jendela rumah nomor 5 dan cahaya pucat). Bab 5 tidak menambah ruangan, hanya mengubah isi yang
ada. Latar berganti lewat `artVariants` ke `ruang_tamu_gelap` (jendela hitam pada jam pagi),
`lorong_panjang` (empat kotak pintu yang mengecil, sampai lorong ditempuh) dan `dapur_tamu` (meja
lima piring, kursi kelima ditarik). Profil audio delapan ruangan dalam berganti ke `sisi`,
`sisi_dingin`, atau `sisi_tenang` menurut tuduhan Arka (bagian 8). Hotspot baru hanya satu:
`kursi_tamu` di dapur (muncul setelah `meja_lima_dilihat`). Hotspot lama yang berubah: `pintu_teras`
(ditahan selama Bab 5, bab 5 saja), `ke_dapur` (tiga interaksi berurutan: lorong memanjang sekali,
`lorong_ditempuh`), `meja_makan`, `telepon_lorong`, `meja_rias_nadia`, `rak_buku_nadia`, dan
`coretan_dinding` (masing-masing mendapat satu interaksi Bab 5 di depan yang lama, dengan syarat
bukti sebelumnya).

Bab 6 (1.0.0) menambah satu ruangan, `ruang_bawah` (Ruang di Bawah Papan): ruang sempit tanpa
debu, satu-satunya jalan lewat `papan_terbuka_pintu` di ruang di bawah tangga (tiga bidang ketuk
`ketuk_satu`, `ketuk_dua`, `ketuk_tiga` yang hilang saat papan terbuka). Isinya `pemutar_raka`,
`gelas_seng`, dan `dinding_bawah`. Latar baru lewat `artVariants` (`ruang_rahasia_terbuka`) dan
`ruang_bawah`, profil audio `bawah`.

## 5. Dialog

Dialog ada di `story/dialog/*.json`. Setiap baris punya `speaker` (id di
`story/characters.json`, termasuk `narator` dan `suara`), `text`, dan opsional `when` serta
`effects`. Dialog punya `onEnd` yang dijalankan setelah baris terakhir. Dialog baru yang dipicu
saat dialog lain berjalan masuk antrean dan dimulai setelah yang berjalan selesai.

Ketuk pertama pada kotak dialog menampilkan seluruh baris (melewati efek ketik), ketuk kedua
memajukan baris. Ketukan sesaat (220 ms) setelah baris baru muncul diabaikan supaya ketukan
sebelumnya tidak menembus. Efek ketik dilewati bila `prefers-reduced-motion`.

## 6. Efek dan syarat

Semua perubahan cerita memakai satu daftar efek terbatas (`Effect` di `src/core/types.ts`):

| Efek | Fungsi |
|---|---|
| `evidence` | Menambah bukti ke inventory (sekali) |
| `flag` | Mengubah flag cerita |
| `room` | Pindah ruangan |
| `truth` | Mengubah skor kebenaran |
| `chapter` | Maju ke bab tertentu |
| `event` | Memicu peristiwa cerita bebas (mis. untuk audio) |
| `dialogue` | Antre dialog lain |
| `time` | Menambah menit jam game |
| `clock` | Memajukan jam ke waktu tertentu (`"at": "03:12"`). Tidak pernah memundurkan. Dipakai bila adegan harus jatuh di jam yang pasti tanpa bergantung total efek `time` |
| `accuse` | Arka menuduh seorang tersangka |
| `decision` | Keputusan akhir Bab 6 (`buka_kasus`, `tutup_kasus`, `lindungi_raka`), dipakai `applyEffects` untuk efek dialog dan tes; pemain mengambilnya lewat `GameSession.decide` |

Syarat (`Condition`) memakai logika DAN dari: `flags`, `notFlags`, `anyFlags` (0.6.0: paling sedikit
satu flag menyala, logika ATAU di dalam satu syarat, dipakai bagi dialog yang memihak "Raka atau Pak
Hadi pernah dituduh"), `evidence`, `notEvidence`, `chapterMin/Max`, `truthMin/Max`.

Pemicu (`story/triggers.json`) menjalankan efek satu kali begitu syarat terpenuhi dan tidak ada dialog
berjalan. Dipakai untuk kemajuan cerita yang tidak terikat satu benda. Contoh: setelah kedelapan
bukti Bab 1 ditemukan, pemicu `bab1_0313` memulai dialog peristiwa 03.13 yang memajukan jam ke
03.12 lalu 03.13 (efek `clock`), memadamkan lampu, dan berakhir di Bab 2.

## 7. Bukti

Enam jenis: foto, rekaman, surat, bekas darah, catatan, ingatan. Setiap bukti ada di
`data/evidence.json` dengan `kind`, `title`, `summary`, `text`, `chapter`, `truth`, dan `leads`.
Panel Bukti memuat daftar, penyaring per jenis, dan teks lengkap. Bukti yang sudah dimiliki tidak
bisa dobel dan tidak bisa hilang.

### Rekaman yang bisa diputar (0.3.0)

Bukti jenis `rekaman` boleh punya field `recording` (`RecordingDef` di `src/core/types.ts`):

```json
"recording": {
  "dialogue": "rekaman_ayah_putar",
  "heardFlag": "rekaman_ayah_didengar",
  "requires": { "flags": ["pemutar_kaset"] },
  "lockedHint": "Aku butuh pemutar kaset. Mungkin di ruang kerjanya."
}
```

- Di detail bukti muncul tombol **Putar rekaman** (atau **Putar lagi**), nonaktif dengan petunjuk
  `lockedHint` selama `requires` belum terpenuhi (Bab 2: flag `pemutar_kaset` dari meja kerja).
- `GameSession.recordingStatus(id)` mengembalikan `{ playable, heard, hint }` (null bila bukan
  rekaman yang dimiliki). `GameSession.playRecording(id)` memancarkan `recording:start:<id>`, lalu
  memulai dialog rekaman. Panel ditutup oleh `GameController` sebelum dialog tampil.
- Teks rekaman adalah dialog biasa dengan pembicara karakter `rek_*` (tampil italic dan redup, kelas
  `dialog--tape`). Suara menyusul tiap baris lewat efek `event` pada baris itu (lihat
  `docs/audio-design.md`).
- Sesi mengisi `heardFlag` otomatis saat dialog rekaman selesai. Pemicu cerita memakai flag itu.
- Baris yang hanya berlaku pada pemutaran pertama memakai `when: { notFlags: [heardFlag] }` (waktu
  berlalu, jawaban dunia nyata), sehingga mendengar ulang aman.

### Panel Bukti: bukti baru dan penyaring (0.4.0)

Panel Bukti kini punya 23 bukti, jadi daftarnya dirapikan:
- Bukti yang baru sejak panel terakhir dibuka bertanda **Baru**, dan panel menggulir otomatis ke
  bukti baru pertama (ditengahkan di layar). Tanda bertahan selama panel itu terbuka.
- Penyaring jenis berupa chip dengan jumlahnya ("Foto 3", "Rekaman 3"), minimal 44 px, membungkus
  ke baris berikutnya (tidak menggeser ke samping, jadi semua terlihat di 375 px), dan menempel di
  atas daftar saat digulir (`position: sticky` dengan `top: -14px` untuk mengimbangi padding
  `.panel__body`).

### Prolog, Tujuan, dan hitungan bukti (1.4.0)

Isi di `story/case.json` (`CaseDef`): `prologue`, `facts`, `task`, `guide`, dan `objectives`. Logika
murni di `src/core/progress.ts`, tampilan di `src/ui/CasePanel.ts` dan `Hud.setGoal`.
- `currentObjective` memakai tujuan pertama di bab sekarang yang `until`-nya belum terpenuhi. Tujuan
  terakhir tiap bab tidak punya `until` (dijaga validator). Hilang setelah keputusan akhir.
- `chapterProgress` menghitung bukti menurut `EvidenceDef.chapter`. Ruangan dibaca dari hotspot dan
  dialog yang memberi bukti, jadi tidak ditulis tangan. Ruangan yang belum pernah dimasuki hanya
  dihitung jumlahnya, namanya tidak dibocorkan.
- Keduanya hanya membaca state. Tidak ada field baru di simpanan.

## Papan kronologi (0.4.0)

Mekanik inti Bab 3. Isinya di `story/board.json` (`BoardDef` di `src/core/types.ts`), logikanya
murni di `src/core/board.ts`, dan tampilannya di `src/ui/BoardPanel.ts`. `GameSession` yang mengubah
state (`openBoard`, `placeCard`, `liftCard`, `clearBoardPhase`, `checkBoard`).

```json
{ "phases": [ {
  "id": "fase1", "title": "Awal malam", "intro": "...",
  "slots": [ { "id": "j1930", "time": "19:30" } ],
  "cards": [ { "id": "p1_makan", "title": "...", "text": "...", "source": "...",
               "slot": "j1930", "requires": { "evidence": ["ingatan_makan_malam"] },
               "lockedHint": "Meja makan di dapur belum menceritakan apa pun." } ],
  "wrong": ["...", "...", "..."], "lie": "...", "hints": ["...", "..."],
  "solvedDialogue": "papan_fase1_benar"
} ] }
```

Aturan:
- **Fase berurutan.** Fase n aktif bila fase n-1 selesai (flag `papan_<id>_selesai`). Tombol Papan di
  HUD muncul setelah kartu Bab 3 ditutup (`boardAvailable`) dan berpenanda titik saat ada yang
  bisa dikerjakan.
- **Satu kepingan per jam.** Kepingan tanpa `slot` adalah umpan: ia tidak punya jam yang benar.
  Jumlah kepingan asli harus sama dengan jumlah jam (dicek `validateBoard`).
- **Kepingan terkunci oleh bukti.** `requires` memakai `Condition` biasa. Selama belum terpenuhi,
  kepingan tampil terkunci dengan `lockedHint` yang menunjuk tempat mencarinya.
- **Ketuk, bukan seret.** Ketuk kepingan, lalu ketuk jam. Mengetuk jam yang terisi mengangkat
  kepingannya kembali. Kepingan dari jam lain bertukar tempat, dan yang tertimpa kembali ke baki.
  Tombol Kosongkan mengosongkan satu fase. Tombol Periksa baru aktif setelah semua jam terisi.
- **Tanpa hukuman.** `resolvePhase` mengembalikan `tidak_bisa`, `belum_penuh`, `salah`, `bohong`,
  atau `benar`. Salah dan bohong tidak mengubah `truth` maupun `suspicion`, dan tidak mengunci apa pun.
  Percobaan belum penuh tidak dihitung. Hanya `tries` yang naik.
- **Umpan balik bertingkat.** Salah pertama: reaksi rumah dari `wrong` (bergilir). Salah kedua:
  ditambah "N kepingan terasa kokoh". Salah ketiga dan seterusnya: ditambah petunjuk Arka dari
  `hints`. Menaruh kepingan umpan memicu `lie` (kertas basah, pintu menutup di belakang).
- **Benar.** Flag selesai menyala, panel menutup, dan `solvedDialogue` diputar sebagai ingatan malam
  itu (pindah ke ruangan kejadian, suara keluarga, bukti ingatan baru). Fase terakhir berakhir di
  `bab3_akhir`.
- **Simpanan.** `GameState.board` menyimpan susunan dan `tries` per fase. `sanitizeBoard` membuang
  kepingan yang tidak ada dan duplikat, menyesuaikan panjang slot, dan mengisi fase yang flag selesainya
  aktif dengan susunan benar.

Menambah fase atau papan bab lain: tambah objek ke `phases` di `story/board.json`, tulis dialog
ingatannya, tambah event audio `board:wrong|lie|solved:<fase>` di `audio/event-map.json`, lalu
jalankan `npm test` (`tests/board.test.ts` dan `tests/bab3.test.ts` ikut memeriksa).

## 8. Sistem kebenaran dan tuduhan

State di `GameState`: `truth` (0 sampai 100), `suspicion` per tersangka (`raka`, `bima`,
`pak_hadi`), `accusation` terakhir, riwayat `accusations`, dan `decision`.

- Bukti asli menambah `truth` sesuai nilainya dan menambah `suspicion` sesuai `leads`.
- Tuduhan salah (Raka atau Pak Hadi) mengurangi `truth` sebesar 20 dan dicatat. Rumah bereaksi
  (suhu dingin dan pintu menutup, lihat audio). Bab 5 bisa membaca `accusations` untuk membuat
  rumah memihak.
- Tuduhan benar ke Bima menambah `truth` 5 bila `suspicion` Bima minimal 8 (artinya ada bukti),
  hanya sekali (flag `tuduhan_benar_dihitung`). Hadiah 15 di 0.4.0 diturunkan ke 5 di 0.5.0 supaya
  Bab 4 tidak menghabiskan anggaran kebenaran.
- Teks keyakinan Arka di panel Bukti bersifat kualitatif ("Belum ada pegangan" sampai "Arka tahu
  apa yang sebenarnya terjadi"). Skor angka tidak ditampilkan.
- Semua angka ada di `src/core/balance.ts` dan masih sementara.

### Sikap rumah (0.6.0, Bab 5)

Rumah memihak ingatan, bukan Arka. Sikapnya dibaca dari tuduhan yang pernah Arka sebut, lewat flag
yang sudah ada (`accused:<id>` dan `tuduhan_bima_berdasar`), tanpa field baru dan tanpa hukuman:

| Sikap | Kapan | Akibat di Bab 5 |
|---|---|---|
| Dingin | `accused:raka` atau `accused:pak_hadi` menyala (menang atas yang benar) | Profil `sisi_dingin`, langkah terlambat di lorong, kursi dan gagang dingin |
| Tenang | `tuduhan_bima_berdasar` menyala dan tidak ada tuduhan salah | Profil `sisi_tenang`, langkah teratur, kursi tidak mendingin |
| Menunggu | tidak ada tuduhan sama sekali | Profil `sisi`, rumah menimbang |

Ketiganya menyelesaikan bab yang sama dengan skor yang sama (+7 kebenaran, Bima +2 kecurigaan), jadi
yang berbeda hanya suasana, dialog pembuka, dan beberapa baris. Dialog membaca keadaan saat baris
tampil (bukan saat bab mulai), jadi menyebut nama di tengah Bab 5 menggeser sikap rumah dari saat
itu, termasuk dialog penutup. Tuduhan tetap dilakukan lewat panel Tersangka, yang tetap terbuka
selama Bab 5.

### Panel Tersangka (0.5.0)

Tombol Tersangka di HUD (terbuka oleh dialog pembuka Bab 4 lewat flag `tuduhan_dibuka`). Logika
murni di `src/core/accusation.ts`, isi di `story/suspects.json`, tampilan di `src/ui/AccusePanel.ts`
(ketuk saja, tanpa seret). Alur: pilih tersangka (catatan Arka tentangnya tampil), pilih sampai empat
bukti yang menunjuknya, Sebut nama, konfirmasi. `GameSession.accuseWith(suspect, evidenceIds)`
mengembalikan salah satu hasil:

| Hasil | Kapan | Akibat |
|---|---|---|
| `tidak_bisa` | dialog berjalan atau panel belum dibuka cerita | tidak ada |
| `tidak_dikenal` | nama belum diketahui Arka (Bima sebelum dokumen adopsi) | tidak ada |
| `tanpa_bukti` | tidak ada bukti yang dimiliki dan dipilih | tidak ada, pesan lembut |
| `sudah` | nama itu sudah pernah disebut | tidak ada (tidak bisa dihukum atau dihadiahi dua kali) |
| `belum_cukup` | Bima disebut tetapi kecurigaannya di bawah 8 atau bukti terpilih menunjuknya kurang dari 4 poin | tidak ada, tidak dicatat, Arka menahan diri |
| `salah` | Raka atau Pak Hadi disebut | `truth` turun 20, tercatat (`accusations`, flag `accused:<id>`), dialog `wrongDialogue`, peristiwa `accuse:<id>` |
| `benar` | Bima disebut dengan dasar cukup | `truth` naik 5 sekali, tercatat, flag `tuduhan_bima_berdasar`, dialog `rightDialogue`, peristiwa `accuse:bima` |

`SuspectDef` (`story/suspects.json`): `known` (syarat nama dikenal), `hiddenName` dan `hiddenSummary`
(samaran selama belum dikenal), `notes` (catatan bersyarat bukti), `wrongDialogue` atau
`rightDialogue`. Teks kecurigaan memakai `suspicionLabel` di `balance.ts`, sehingga angkanya tidak
pernah tampil. Tombol Tersangka bertitik bila Bima sudah dikenal, kecurigaannya melewati 8, dan ia
belum disebut (`AccuseView.attention`). Di layar sempit (maks 520 px) empat tombol HUD disusun dua
baris (kelas `hud__right--many`).

Keputusan akhir dan layar ending dibuat di Bab 6 (lihat bagian berikutnya). Panel ini hanya mencatat
tuduhan di state, dan Bab 6 membaca `accusation` tanpa mengubah panel. Panel Keputusan memakai
kembali gaya panel ini (`board accuse`).

### Keputusan akhir (1.0.0, Bab 6)

Setelah rekaman terakhir Raka (sisi A) selesai, cerita menyalakan flag `keputusan_dibuka` dan tombol
**Keputusan** muncul di HUD. Panel Keputusan (`src/ui/DecisionPanel.ts`, aturan di
`src/core/decision.ts`) menampilkan nama yang sekarang tercatat di berkas (tuduhan terakhir) dan
tiga pilihan: Buka kasus kembali, Tutup kasus, Lindungi Raka. Nama diubah lewat tombol di dalam
panel yang membuka panel Tersangka. Memilih satu opsi menampilkan catatannya (mis. bahwa Raka masih
hidup atau bahwa sisi B ikut masuk berkas), tombol Putuskan, lalu langkah konfirmasi yang
menyebut bahwa keputusan tidak bisa dibatalkan. `GameSession.decide(id)` mengisi `GameState.decision`
sekali saja, menyalakan flag `keputusan:<id>` dan `ending:<id>`, memicu peristiwa
`decision:<id>`, dan memutar adegan penutup (`story/dialog/ending.json`). Keputusan ditolak
bila dialog berjalan, belum dibuka, atau sudah diambil. Sebut ulang Bima dibolehkan bila tuduhan
terakhir telah berpindah ke orang lain (tanpa hadiah kedua).

## 9. Ending

Penilai murni di `src/core/ending.ts` (tidak mengubah state). Urutan: Rahasia, Keadilan Pahit,
Kebenaran Terbuka, Rumah Menang (lihat tabel dan skor jalur di `docs/story-bible.md` bagian 7 dan
`docs/roadmap.md`). Ambang: 75 untuk Kebenaran Terbuka dan Keadilan Pahit, 85 untuk Rahasia ditambah
penanda opsional `tanda_penghuni` (gelas seng).

Layar ending (`src/ui/EndingScreen.ts`) tampil setelah adegan penutup selesai (flag `ending_tiba`):
judul ending, epilog paragraf demi paragraf (jeda 1,6 detik lalu 2,8 detik antar paragraf, ketuk
untuk melihat semua), keheningan 3 detik, bisikan penutup "Kamu sudah dengar?", lalu dua tombol:
Main lagi dan Kembali ke layar judul. Bisikan itu **hanya** ada di sini (`finalWhisper` di
`story/endings.json`; dijaga `tests/bab6.test.ts`). Peristiwa audio `ending:<id>` hanya dipicu
`GameSession.revealFinalWhisper()` yang dipanggil layar ini. Ending yang pernah dicapai disimpan di
kunci `rt:endings`, tampil di layar judul ("Akhir yang dicapai: N dari 4", "???" untuk yang belum)
dan di layar ending, serta mengganti label Lanjutkan menjadi "Lihat akhir lagi" pada simpanan yang
sudah tamat. Tidak ada game over: hasil terburuk adalah Rumah Menang, yang tetap ending.

## 10. Waktu dalam game

Jam game dihitung dalam menit sejak tengah malam (`state.minute`) dan ditampilkan di HUD. Bab 1
mulai 02.41 dan berakhir 03.13, Bab 2 berakhir sekitar 04.03, Bab 3 berakhir sekitar 05.00, Bab 4 berakhir
sekitar 05.50, Bab 5 berakhir sekitar 06.17 (hari belum pagi di dalam rumah), dan Bab 6 berakhir
sekitar 07.05 (pagi baru tiba di ending Kebenaran Terbuka). Efek `time`
menggeser jam, efek `clock` memajukannya ke jam tertentu. Jam melambangkan tekanan, bukan batas
waktu: tidak ada game over karena waktu. Jam di papan kronologi (19.30 sampai 04.10) adalah jam malam
kejadian 2014, bukan jam game.

## 11. Penyimpanan

`localStorage`, kunci `rt:save` (progres), `rt:settings` (volume, bisu), dan `rt:endings` (ending yang pernah dicapai, daftar id, terpisah dari simpanan agar tidak ikut terhapus saat Mulai baru). Simpanan berversi
(`SAVE_VERSION`), dengan rantai migrasi berurutan dan `sanitizeState` yang membuang id yang sudah
tidak ada di katalog. Simpan otomatis setiap perubahan, hanya saat tidak ada dialog berjalan.
Bila `localStorage` diblokir, game tetap jalan dengan penyimpanan di memori.

Saat menambah field baru ke `GameState`: naikkan `SAVE_VERSION`, tambahkan migrasi, dan tambahkan
tes di `tests/save.test.ts`.

Riwayat versi simpanan:
- v1 (0.1.0): irisan awal Bab 1. Pemain yang sudah menamatkan irisan itu ditandai flag
  `irisan_bab1_selesai`.
- v2 (0.2.0): Bab 1 penuh. `migrateV1` mencabut flag irisan lama (`irisan_bab1_selesai`,
  `trigger:bab1_menit_terakhir`, `lampu_mati`) dan memundurkan jam ke paling lambat 03.02 supaya
  pemain lama bisa menamatkan Bab 1 yang baru dengan benar. Simpanan v1 yang belum sampai akhir
  irisan tidak diubah.
- v2 tetap berlaku di 0.3.0. Bab 2 hanya menambah flag, bukti, dan ruangan, jadi tidak ada migrasi.
  Simpanan asli 0.2.0 di kartu Bab 2 (chapter 2, Kaki Tangga, 03.13, delapan bukti) langsung
  Lanjutkan ke isi Bab 2 dan dibekukan sebagai fixture `SAVE_V2_BAB2_CARD` di `tests/playthrough.ts`.
- v3 (0.4.0): menambah `GameState.board` (susunan papan kronologi). `migrateV2` mengisi `board: {}`
  bila belum ada, dan rantai berurutan juga menangani simpanan v1. Simpanan asli 0.3.0 di kartu Bab 3
  (chapter 3, Ruang di Bawah Tangga, 04.03, 16 bukti) dibekukan sebagai fixture `SAVE_V2_BAB3_CARD`
  di `tests/playthrough.ts`. `GameSession.resume()` menyalakan flag kartu bab yang sudah ditutup untuk
  bab yang `tersedia`, jadi Lanjutkan di kartu Bab 3 langsung masuk ke isi Bab 3 (dialog pembuka
  jalan, tombol Papan muncul) tanpa kartu "sedang dibuat". Simpanan di bab yang belum tersedia
  (Bab 4 dan seterusnya) tetap menampilkan kartu "sedang dibuat".
- v3 tetap berlaku di 0.5.0. Bab 4 hanya menambah flag, bukti, ruangan, dan tuduhan yang memakai
  field `accusation` dan `accusations` yang sudah ada, jadi tidak ada migrasi. Simpanan asli 0.4.0 di
  kartu Bab 4 (chapter 4, Lorong Lantai Atas, 04.59, 23 bukti, kebenaran 70) dibekukan sebagai
  fixture `SAVE_V3_BAB4_CARD` di `tests/playthrough.ts` dan langsung Lanjutkan ke isi Bab 4 (pemicu
  `bab4_mulai` menunggu flag `kartu_bab4_ditutup`). Simpanan di awal Bab 5 menampilkan kartu "sedang
  dibuat".
- v3 tetap berlaku di 0.6.0. Bab 5 hanya menambah flag, bukti, dan dialog yang membaca flag tuduhan
  yang sudah ada, jadi tidak ada migrasi. Simpanan asli 0.5.0 di kartu Bab 5 (chapter 5, Ruang Tamu,
  05.48, 30 bukti, kebenaran 84, tanpa tuduhan) dan satu varian dengan tuduhan salah ke Raka
  (kebenaran 64) dibekukan sebagai fixture `SAVE_V3_BAB5_CARD` dan `SAVE_V3_BAB5_CARD_RAKA` di
  `tests/playthrough.ts`. Keduanya langsung Lanjutkan ke isi Bab 5 (pemicu `bab5_mulai` menunggu
  flag `kartu_bab5_ditutup`) dengan sikap rumah yang sesuai tuduhan. Simpanan di awal Bab 6
  menampilkan kartu "sedang dibuat".
- v3 tetap berlaku di 1.0.0. Bab 6 hanya menambah flag, bukti, ruangan, dan memakai field `decision`
  yang sudah ada sejak awal, jadi tidak ada migrasi. Simpanan asli 0.6.0 di kartu Bab 6 (chapter 6,
  Ruang di Bawah Tangga, 06.17, 35 bukti, kebenaran 91, tanpa tuduhan) dibekukan sebagai fixture
  `SAVE_V3_BAB6_CARD` di `tests/playthrough.ts` dan langsung Lanjutkan ke isi Bab 6 (pemicu
  `bab6_mulai` menunggu flag `kartu_bab6_ditutup`). Simpanan yang sudah menjalani ending
  (`decision` terisi dan flag `ending_tiba`) dimuat dan langsung menampilkan layar ending lagi.
- `sanitizeState` menerima bab yang berstatus `direncanakan` (simpanan di Bab 2 tetap dimuat), dan
  menolak bab yang tidak ada di katalog.

## 12. Arsitektur

```
story/*.json  data/*.json  audio/*.json   isi game (tanpa kode)
        |
src/core      logika murni: state, sesi, kondisi, dialog, bukti, papan, tuduhan, kebenaran, ending, simpanan
        |  peristiwa cerita (string id)
src/audio     peta event ke suara, penjadwal acak (murni) + engine Web Audio dan synth
        |
src/game      GameController (penyambung), adegan Phaser (hanya render ruangan), jembatan
src/ui        HTML/CSS: judul, HUD, dialog, panel Bukti, papan kronologi, panel Tersangka, menu, kartu bab
```

Aturan arsitektur:

- `src/core` tidak menyentuh DOM, Phaser, atau Web Audio, supaya dites di Node.
- `GameSession` adalah satu-satunya pintu mengubah `GameState`.
- Adegan Phaser hanya menggambar ruangan dan meneruskan ketukan hotspot lewat `RoomBridge`. Ia tidak
  menyimpan logika cerita dan tidak memanggil suara.
- Audio hanya dipanggil lewat peristiwa cerita yang dipetakan di `audio/event-map.json`.
- Teks cerita tidak pernah ditulis di komponen UI.
- Phaser dimuat malas (`import('./phaserGame')`) selagi pemain membaca layar judul.

## 13. Tata letak layar

- Landscape: panggung memenuhi layar (zoom penutup), dialog di bawah, HUD di atas.
- HUD sejak Bab 4 punya empat tombol (Papan, Bukti, Tersangka, Menu), dan lima sejak tombol
  Keputusan muncul di Bab 6. Di lebar 520 px atau kurang tombolnya disusun dua baris supaya nama
  ruangan tidak terjepit.
- Portrait (HP): panggung menjadi pita sekitar 60 persen tinggi layar, sisanya ruang gelap untuk
  dialog dan jempol. Kamera bisa digeser ke kiri dan kanan.
- Hotspot yang belum diperiksa memiliki cahaya penanda yang berdenyut halus; yang sudah diperiksa
  lebih redup. Penanda tidak berupa ikon, supaya suasana tetap terjaga.

## 14. Aksesibilitas

- Volume dan bisu di Menu dan tombol Suara di layar judul.
- Semua teks cerita tampil sebagai teks. Tidak ada cerita yang hanya disampaikan lewat suara
  (suara memperkuat, tidak menggantikan).
- Fokus papan ketik terlihat, panel menutup dengan Escape, label ARIA pada tombol geser.
- `prefers-reduced-motion` mematikan efek ketik, kedip lampu kuat, dan debu bergerak.
- Peringatan isi di layar judul: kematian dan kekerasan dalam rumah tangga.

## 15. Menambah konten (panduan cepat)

**Ruangan baru:** tambah objek di `data/rooms.json`, tambah pelukis latar di
`src/game/roomArt.ts` dengan kunci yang sama di `art`, tambah profil audio bila perlu.

**Hotspot baru:** tambah ke `hotspots` ruangan, tulis dialognya di `story/dialog/`, daftarkan berkas
dialog baru di `src/core/content.ts` bila berkasnya baru.

**Bukti baru:** tambah ke `data/evidence.json`, beri efek `evidence` pada interaksi. Untuk rekaman
yang bisa diputar, isi `recording` (lihat Bagian 7).

**Latar yang berubah menurut progres:** tambah pelukis varian di `roomArt.ts` (mis. `ruang_x_padam`)
dan `artVariants` pada ruangan.

**Peristiwa audio baru:** tambah id ke `audio/event-map.json` (lihat `docs/audio-design.md`).

**Tersangka atau tuduhan baru:** tambah ke `story/suspects.json` (catatan bersyarat bukti, dialog
tanggapan), dan bukti baru yang menunjuknya lewat `leads` di `data/evidence.json`.

**Fase papan baru:** lihat bagian "Papan kronologi". Isi `story/board.json`, tulis dialog ingatannya,
dan tambah event `board:*:<fase>`.

Setelah menambah konten: jalankan `npm test`. `tests/content.test.ts` memeriksa id ganda, rujukan
yang putus (dialog, ruangan, bukti, pembicara, bab, ending), syarat yang merujuk bukti yang tidak ada,
hotspot di luar panggung atau tanpa interaksi, ruangan yang tidak terjangkau, dan format id peristiwa.
