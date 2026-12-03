# Rumah Terakhir: Audio Design

Audio adalah mesin horor utama game ini. Semua suara dibuat dengan Web Audio di dalam kode
(sintesis), tanpa berkas audio dan tanpa aset berlisensi. Kode ada di `src/audio/`, data di `audio/`.

## 1. Prinsip

1. **Antisipasi, bukan ledakan.** Suara membangun rasa waspada. Tidak ada jumpscare audio dan tidak
   ada suara keras yang langsung diikuti sesuatu. Volume tiap suara dibatasi keras
   (`MAX_CUE_VOLUME = 0.5`) dan ada pembatas (limiter) di keluaran.
2. **Suara tidak harus punya sumber.** Banyak suara dipotong sebelum selesai (`truncate`), atau
   datang dari arah yang tidak bisa dilihat. Tidak semua suara dijelaskan.
3. **Arah itu cerita.** Belakang, atas, ruang sebelah, jauh: pemain menoleh ke tempat yang
   tidak ada apa-apanya.
4. **Keheningan adalah suara.** Sebelum momen penting, seluruh ambience dimatikan 2 sampai 3
   detik.
5. **Jangan berulang.** Tiap suara punya variasi nada, volume, waktu, dan arah. Penjadwal tidak
   mengulang suara yang sama berturut-turut dan kadang sengaja tidak berbunyi.
6. **Keluarga Santosa sebagai hantu audio.** Rekaman, tawa, tangis, dan napas anak adalah ingatan
   rumah. Rencana: rekaman keluarga sebagai bukti yang bisa diputar (lihat roadmap).

## 2. Lapisan suara

### Ambience dasar (terus berbunyi)

| Lapisan | Isi |
|---|---|
| `hujan` | Derau disaring, naik turun halus |
| `angin` | Derau rendah dengan lengkung lambat |
| `dengung` | Dengung listrik 50 Hz (frekuensi jaringan di Indonesia) dengan harmoniknya |
| `jam` | Detak jam dinding, bergantian dua nada (tik dan tak) |

Profil ambience ada di `audio/profiles.json`: tiap profil mengatur level tiap lapisan (0 sampai 1).
Pindah ruangan memanggil `setProfile`, dan lapisan beralih dengan pemudaran halus.

| Profil | Dipakai di | Isi |
|---|---|---|
| `judul` | Layar judul | Angin pelan, dengung tipis |
| `luar` | Teras | Hujan dan angin kuat |
| `dalam` | Ruang tamu | Hujan teredam, dengung listrik, jam |
| `tangga` | Kaki tangga | Angin dari atas, jam samar, derit dan langkah dari lantai atas |
| `lorong` | Lorong | Dengung lebih keras, jam jauh, ketukan dari ruang sebelah |
| `dapur` | Dapur dan ruang makan | Dengung paling keras, tetes air di kiri, tanpa jam |
| `padam` | Semua ruangan dalam setelah lampu padam (03.13) | Hanya hujan dan angin tipis. Tanpa dengung dan tanpa jam: kesunyian listrik |

#### Suasana yang berubah menurut progres (`audioVariants`)

Sebuah ruangan bisa punya `audioVariants` di `data/rooms.json`: daftar `{ when, profile }`.
`audioProfileFor(room, state)` (`src/core/audioProfile.ts`, murni dan teruji) memilih varian pertama
yang syaratnya terpenuhi, atau `audioProfile` bawaan ruangan. `GameController` memanggilnya setiap
state berubah dan hanya memanggil `setProfile` bila nama profil berganti. Dipakai di Bab 1: begitu
flag `lampu_mati` aktif, semua ruangan dalam beralih ke profil `padam`. Teras (di luar rumah) tidak
berubah. Ini membuat rumah terasa berubah tanpa menambah tipe langkah audio baru.

### Suara acak (kolam)

Tiap profil menunjuk satu kolam di `audio/profiles.json` (`pools`) dan rentang jeda. Penjadwal
(`src/audio/scheduler.ts`) memilih entri berbobot, dengan aturan:

- peluang tidak berbunyi (sekitar 25 persen), supaya tidak terasa seperti jam beker;
- tidak mengulang suara yang sama berturut-turut;
- volume acak dalam rentang entri, jeda acak dalam rentang profil;
- arah `acak` dipilih saat bunyi.

Isi kolam: langkah jauh, gesekan kursi, ketukan, bisikan tidak jelas, tangis anak, napas anak,
derit kayu.

### Suara event (cerita)

Suara yang dipicu peristiwa cerita lewat `audio/event-map.json` (bagian 4).

## 3. Suara yang tersedia (`src/audio/synth.ts`)

`langkah_jauh`, `kursi_geser`, `ketukan`, `bisikan`, `tangis_anak`, `tawa_anak`, `napas_anak`,
`derit_kayu`, `pintu_tutup`, `pintu_terbuka`, `telepon_diangkat`, `nada_telepon`, `telepon_sekali`,
`tetes_air` (tiga tetes yang meredup, kolam dapur), `suara_telepon_anak` (kalimat panjang anak
melalui saluran telepon), `suara_telepon_putus` (kalimat kedua yang pendek dan terputus).

Kedua suara telepon adalah rangkaian suku kata sintetis berforman yang melewati penyaring telepon
(320 sampai 3200 Hz) dengan desis tipis, dibangun oleh pembantu `phoneVoice` di `synth.ts`. Isinya
sengaja tidak jelas sebagai kata utuh (tidak ada kalimat yang bisa dikutip). Teks yang terbaca di
dialog adalah apa yang "ditangkap" Arka, bukan apa yang disintesis. Keduanya dipakai dengan
`truncate` supaya terputus di tengah: `suara_telepon_anak` 0,82 dan `suara_telepon_putus` 0,85.

Setiap suara dibuat dari osilator, derau, dan penyaring dengan selubung lembut (tanpa serangan
tajam), dan menerima `rate` untuk menggeser nada dan kecepatan. Suara anak (tawa, tangis, napas)
sengaja dibuat samar dan tidak sepenuhnya manusiawi, karena tujuannya menimbulkan keraguan: itu
benar-benar suara atau hanya angin.

Pemeriksaan offline (OfflineAudioContext, 16 suara pada nada 0,9; 1,0; 1,12): tidak ada nilai NaN,
tidak ada galat. Suara paling nyaring sebelum diberi volume: telepon sekali (puncak mendekati 1,0
pada tingkat internal). Suara baru Tahap 1: `tetes_air` puncak sekitar 0,5, `suara_telepon_anak`
dan `suara_telepon_putus` puncak sekitar 0,3. Level akhir selalu melalui volume langkah (maksimal 0,3 pada telepon),
pembatas 0,5, master volume, dan pembatas keluaran.

## 4. Peta event ke suara

Scene dan UI tidak pernah memanggil suara. Alurnya:

```
GameSession memancarkan peristiwa cerita (string id)
   -> AudioDirector mencari id di audio/event-map.json
   -> AudioSink (AudioEngine) membunyikan langkah-langkahnya
```

### Pola id peristiwa

| Pola | Kapan |
|---|---|
| `chapter:N:start` | Bab N dimulai |
| `room:enter:<ruangan>` | Setiap masuk ruangan |
| `room:first:<ruangan>` | Pertama kali masuk ruangan |
| `hotspot:<id>` | Hotspot diperiksa |
| `evidence:<id>` | Bukti ditemukan |
| `dialogue:end:<id>` | Dialog selesai |
| `accuse:<tersangka>` | Arka menuduh |
| `decision:<keputusan>` | Keputusan akhir |
| `story:<nama>` | Peristiwa bebas lewat efek `event` |
| `ending:<id>` | Ending dimulai |

### Format

```json
"evidence:foto_keluarga": {
  "chance": 1,
  "cooldown": 20,
  "steps": [
    { "type": "silence", "duration": 2.5, "delay": 0.6 },
    { "type": "play", "sound": "tawa_anak", "direction": "atas", "volume": 0.16, "delay": 3.1, "truncate": 0.6 }
  ]
}
```

Langkah `play`: `sound`, `direction` (default `depan`), `volume` (0 sampai 0,5), `delay` (detik sejak
peristiwa), `truncate` (0 sampai 1, bagian yang diputar), `rate` (nada dan kecepatan).
Langkah `silence`: `duration` (2 sampai 3 detik), `delay`.
Event: `steps`, `chance` (peluang berbunyi), `cooldown` (detik sebelum boleh berbunyi lagi).

Director menambahkan variasi kecil (volume dan nada) agar pemutaran berikutnya tidak identik.

### Peta event yang sudah ada

| Peristiwa | Efek suara |
|---|---|
| `story:kursi_bergeser` (membaca surat Raka) | Kursi bergeser di ruang sebelah |
| `room:first:ruang_tamu` | Kayu berderit dari atas |
| `room:first:tangga` | Kayu berderit dari atas, 3,5 detik setelah masuk |
| `room:first:lorong` | Satu ketukan pelan dari ruang sebelah, 5 detik setelah masuk |
| `evidence:foto_keluarga` | Hening 2,5 detik, lalu tawa anak sangat pelan dari atas, terpotong |
| `evidence:ingatan_jam` | Hening 2,5 detik, lalu bisikan dari kiri, terpotong |
| `hotspot:jejak_lembap` | Langkah jauh dari atas, terpotong (jejak yang hanya naik) |
| `evidence:noda_kaki_tangga` | Tangis anak sangat pelan dari atas, terpotong di 45 persen |
| `evidence:foto_goresan_kursi` | Bisikan pelan dari belakang, nada rendah, terpotong |
| `evidence:ingatan_telepon` | Hening 2 detik, lalu langkah berat dari atas (di atas kepala tangan yang menelepon) |
| `story:dekat_ruang_rahasia` (dinding bawah tangga) | Tiga napas anak dari jauh, ruang sebelah, lalu dekat (cooldown 20 detik) |
| `story:telepon_0313` | Hening 3 detik, tanpa suara lain |
| `story:telepon_berdering` | Dua dering dari atas (0,9 dan 3,1 detik setelah baris) |
| `story:telepon_diangkat` | Dering ketiga terpotong di 35 persen, lalu gagang diangkat |
| `story:suara_telepon` | Suara anak dari atas ("Halo? Halo, tolong..."), terputus di 82 persen |
| `story:suara_telepon_akhir` | Kalimat kedua yang lebih pendek ("Kamu su..."), terputus di 85 persen |
| `story:jawaban_dari_bawah` | Satu ketukan sangat pelan dari bawah, 1,4 detik kemudian |

**Peristiwa yang digerakkan baris dialog, bukan jam.** Dialog digerakkan pemain (ketuk untuk
lanjut), dan pembaca yang pelan dan cepat berselisih beberapa detik. Karena itu urutan 03.13 tidak
memakai satu peristiwa dengan jeda tetap: tiap baris kunci di `bab1_0313` memicu peristiwanya
sendiri lewat efek `event` pada baris itu, dan suara menyusul baris yang sama (jeda 0,2 sampai
0,9 detik hanya untuk efek ketik). Percobaan pertama memakai satu peristiwa berjeda tetap dan
terbukti tidak sinkron pada kecepatan baca sedang: dering terdengar sebelum teks "telepon
berdering" muncul. Pola ini dipakai untuk adegan bersuara berikutnya.

Peta yang sudah disiapkan untuk bab berikutnya (belum dipicu cerita; `story:dekat_ruang_rahasia` sudah dipicu di Bab 1): `story:buka_kamar_raka`
(pintu kamar menutup di belakang), `story:putar_rekaman_lama` (suara ayah dari rekaman, lalu pintu
terbuka di dunia nyata), `story:bukti_bima` (telepon rumah berdering sekali), `story:hampir_kebenaran` (semua suara berhenti),
dan `ending:*` (hening, lalu bisikan pelan "Kamu sudah dengar?"; Rumah Menang memakai pintu menutup,
Rahasia memakai ketukan dari bawah).

### Kata terakhir

Kalimat "Kamu sudah dengar?" ada di teks ending (`finalWhisper`) dan saat ini hanya terwakili oleh
bisikan sintetis. Rencana: rekam suara anak kecil sendiri (tanpa aset pihak ketiga) atau pertahankan
sintesis agar tetap samar.

Di Bab 1 kalimat itu hanya diisyaratkan: suara di telepon 03.13 berkata "Kamu su..." dan terputus
(disetujui Fikar, 4 Des 2026). Kalimat utuh tidak diucapkan sebelum ending.

## 5. Audio spasial

`src/audio/spatial.ts` memetakan arah ke posisi 3D untuk `PannerNode` HRTF, ditambah penyaring
low-pass, pengali volume, dan kirim gaung. Pendengar menghadap -z, atas +y, kanan +x.

| Arah | Posisi (x, y, z) | Low-pass | Volume | Gaung | Kesan |
|---|---|---|---|---|---|
| `depan` | 0, 0, -2 | 20000 | 1,0 | 0,10 | Langsung |
| `belakang` | 0, 0,1, 2,2 | 5000 | 0,9 | 0,15 | Di belakang pemain |
| `atas` | 0, 3, -0,8 | 2200 | 0,75 | 0,35 | Lantai atas |
| `bawah` | 0, -3, -0,8 | 1400 | 0,7 | 0,30 | Dari bawah (ruang tersembunyi) |
| `kiri`, `kanan` | -3 atau 3, 0, -0,4 | 9000 | 0,9 | 0,15 | Samping |
| `ruang_sebelah` | 3,5, 0, -3 | 1100 | 0,6 | 0,45 | Teredam dinding |
| `jauh` | 0, 0, -14 | 1800 | 0,5 | 0,50 | Ujung rumah |
| `dekat` | 0,35, 0, -0,3 | 18000 | 1,0 | 0,05 | Dekat sekali di telinga |
| `acak` | Dipilih saat bunyi | | | | Salah satu dari kiri, kanan, belakang, atas, ruang sebelah, jauh |

HRTF paling terasa di headphone. Di speaker HP, arah tetap terbaca lewat penyaring dan gaung.

## 6. Keheningan mendadak

Langkah `silence` mematikan bus ambience selama `duration` (2 sampai 3 detik), memudar sangat cepat
tetapi tanpa klik, lalu menyalakannya kembali pelan. Dalam keheningan itu suara acak juga ditahan
(`quietUntil`). Urutan yang dipakai: keheningan dulu, baru suara kecil. Pemain merasakan ruang
kosong sebelum ada yang terdengar.

## 7. Batasan keselamatan (diperiksa otomatis)

`src/audio/validate.ts` dan `tests/audio.test.ts` menolak data audio bila:

- `volume` di luar (0, 0,5], atau rentang volume kolam tidak valid (min lebih besar dari maks, atau
  maks lebih dari 0,5);
- `silence` di luar 2 sampai 3 detik;
- `truncate` di luar (0, 1] atau `rate` di luar 0,5 sampai 2;
- `delay` negatif atau lebih dari 30 detik, `chance` di luar (0, 1], `cooldown` negatif;
- suara, arah, lapisan, profil, atau kolam yang tidak dikenal, kolam kosong, bobot tidak positif;
- id peristiwa dengan format yang tidak dikenal, atau yang merujuk ruangan, bukti, dialog, atau
  ending yang tidak ada di cerita (diperiksa terhadap isi game di `tests/content.test.ts`).

Karena batas volume keras ada di validator dan di Director (`Math.min(MAX_CUE_VOLUME, ...)`), suara
yang meledak tidak mungkin lolos lewat data.

## 8. Browser dan perangkat

- `AudioContext` baru dibuat setelah gestur pertama pemain. Pada sentuhan, yang dihitung adalah
  `touchend` atau `pointerup` (bukan `pointerdown`), sehingga pendengar gestur tetap terpasang
  sampai konteks benar-benar berjalan.
- Tab disembunyikan menangguhkan audio, kembali ke tab melanjutkan.
- Volume dan bisu disimpan di `rt:settings`. Master volume dikuadratkan agar slider terasa
  proporsional.
- Tidak ada audio berbasis `autoplay` dan tidak ada berkas besar.

## 9. Menambah suara atau event

**Event baru:** tambah id ke `audio/event-map.json` mengikuti pola bagian 4. Pastikan `volume`
tidak lebih dari 0,5 dan `silence` 2 sampai 3 detik. Jalankan `npm test`. Untuk memicunya dari
cerita bebas, beri efek `{ "type": "event", "id": "story:nama_baru" }`.

**Suara baru:** tambah id ke `SOUND_IDS` di `src/audio/types.ts`, tambah pembangun di
`src/audio/synth.ts` (kembalikan durasi alami, hindari serangan tajam), lalu pakai di peta atau
kolam. Cek di OfflineAudioContext bahwa puncak dan RMS wajar dan tidak ada NaN.

**Profil atau kolam baru:** edit `audio/profiles.json`, rujuk dari `audioProfile` ruangan. Untuk
suasana yang berubah menurut progres, tambahkan `audioVariants` pada ruangan (lihat Bagian 2).

## 10. Kalibrasi (masih perlu telinga)

Semua level di dokumen ini adalah perkiraan awal dan belum diuji dengan telinga. Saran urutan
penyetelan: headphone dulu, lalu speaker HP.

1. Setel `LAYER_SCALE` di `src/audio/engine.ts` sampai ambience terdengar tapi tidak mengganggu
   dialog.
2. Setel volume event di peta sampai tawa anak di lantai atas "mungkin cuma angin".
3. Pastikan keheningan 2 sampai 3 detik terasa mendadak tapi tidak membuat pemain mengira game
   macet.
4. Pastikan tidak ada suara yang membuat pemain melonjak. Bila ada, turunkan.

Daftar pekerjaan audio berikutnya ada di `docs/roadmap.md`.
