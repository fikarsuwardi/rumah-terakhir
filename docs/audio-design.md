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
| `atas` | Lorong lantai atas, kamar Raka, ruang kerja, kamar Nadia (Bab 2) | Hujan teredam, angin lebih kuat, dengung tipis. Derit, langkah dari bawah, ketukan, napas dan tangis anak yang jauh |
| `rahasia` | Ruang di bawah tangga (Bab 2) | Hampir kedap: hujan dan angin sangat tipis. Napas anak dekat, langkah dari atas, tetes air |
| `hadi` | Rumah Pak Hadi, nomor 5 (Bab 4) | Satu-satunya ruangan yang hangat: hujan teredam, dengung nyaris tidak ada, jam dinding yang jelas. Suara acak jarang dan jauh: derit, kursi, jam di ruang sebelah, ketukan jauh, tangis anak yang sangat pelan dan terpotong. Rumah ini tidak "mengingat", jadi tidak ada napas dan bisikan |
| `ingatan` | Lorong lantai atas, kamar Raka, ruang kerja setelah papan fase 2 selesai (Bab 3) | Hujan, angin, dan dengung tipis. Suara acak jarang: ketukan di ruang sebelah, langkah di atas, bisikan, suara perempuan terpotong, napas anak di belakang. Seperti rumah yang masih menyimpan malam itu |

#### Suasana yang berubah menurut progres (`audioVariants`)

Sebuah ruangan bisa punya `audioVariants` di `data/rooms.json`: daftar `{ when, profile }`.
`audioProfileFor(room, state)` (`src/core/audioProfile.ts`, murni dan teruji) memilih varian pertama
yang syaratnya terpenuhi, atau `audioProfile` bawaan ruangan. `GameController` memanggilnya setiap
state berubah dan hanya memanggil `setProfile` bila nama profil berganti. Dipakai di Bab 1: begitu
flag `lampu_mati` aktif, semua ruangan dalam beralih ke profil `padam`. Teras (di luar rumah) tidak
berubah. Ini membuat rumah terasa berubah tanpa menambah tipe langkah audio baru. Bab 3 memakai
mekanisme yang sama: setelah flag `papan_fase2_selesai`, lantai atas, kamar Raka, dan ruang kerja
beralih ke profil `ingatan`.

### Suara acak (kolam)

Tiap profil menunjuk satu kolam di `audio/profiles.json` (`pools`) dan rentang jeda. Penjadwal
(`src/audio/scheduler.ts`) memilih entri berbobot, dengan aturan:

- peluang tidak berbunyi (sekitar 25 persen), supaya tidak terasa seperti jam beker;
- tidak mengulang suara yang sama berturut-turut;
- volume acak dalam rentang entri, jeda acak dalam rentang profil;
- arah `acak` dipilih saat bunyi.

Isi kolam: langkah jauh, gesekan kursi, ketukan, bisikan tidak jelas, tangis anak, napas anak,
derit kayu. Kolam Bab 2: `atas_malam` (derit acak, langkah dari bawah, ketukan ruang sebelah,
bisikan dari belakang, napas anak, tangis jauh, kursi geser) dan `rahasia_malam` (napas anak dekat
sangat pelan, langkah dari atas, tetes air). Kolam Bab 3: `ingatan_malam` (ketuk di ruang sebelah,
langkah dari atas, bisikan, suara perempuan terpotong, napas anak dari belakang; volume 0,04 sampai
0,12). Kolam Bab 4: `hadi_pagi` (derit, kursi geser, jam di ruang sebelah, ketukan jauh, tangis anak
jauh dan terpotong; volume 0,02 sampai 0,10, jeda 12 sampai 28 detik): paling jarang dan paling
pelan dari semua kolam, karena rumah Pak Hadi bukan rumah yang mengingat. Kolam Bab 5 (tiga
profil, satu kolam masing-masing, dipasang di delapan ruangan dalam lewat `audioVariants` pada
`chapterMin: 5` dan syarat tuduhan): `sisi_malam` (profil `sisi`, rumah menunggu: derit, langkah
dari atas, embusan jauh, bisikan, kursi geser dan dentang piring dari ruang sebelah, napas anak
dari belakang; angin 0,10 dan dengung 0,14, jeda 8 sampai 18 detik), `sisi_dingin` (profil
`sisi_dingin`, setelah tuduhan salah: hampir semua dari belakang, pintu tutup jauh, bisikan,
langkah, embusan, napas anak dekat; angin 0,20, dengung hampir hilang 0,04, jeda 7 sampai 16 detik),
dan `sisi_tenang` (profil `sisi_tenang`, setelah Bima disebut dengan benar tanpa tuduhan salah: jam
dan derit dari ruang sebelah, embusan jauh, napas anak sangat jauh; angin 0,05, jam 0,18, jeda 14
sampai 30 detik, paling jarang). Hujan tidak ada di profil Bab 5 (berhenti sejak akhir Bab 4).
Urutan `audioVariants` penting: varian Bab 5 diletakkan paling depan supaya didahulukan dari
`padam` dan `ingatan`, dan ruang di bawah tangga serta rumah Pak Hadi tidak ikut memihak.

### Suara event (cerita)

Suara yang dipicu peristiwa cerita lewat `audio/event-map.json` (bagian 4).

## 3. Suara yang tersedia (`src/audio/synth.ts`)

`langkah_jauh`, `kursi_geser`, `ketukan`, `bisikan`, `tangis_anak`, `tawa_anak`, `napas_anak`,
`derit_kayu`, `pintu_tutup`, `pintu_terbuka`, `telepon_diangkat`, `nada_telepon`, `telepon_sekali`,
`tetes_air` (tiga tetes yang meredup, kolam dapur), `suara_telepon_anak` (kalimat panjang anak
melalui saluran telepon), `suara_telepon_putus` (kalimat kedua yang pendek dan terputus).
Bab 2 menambah tujuh: `kaset_pria`, `kaset_wanita`, `kaset_anak` (suara keluarga dari pita),
`kaset_putar` dan `kaset_berhenti` (klik pemutar kaset dan desis pita), `kunci_putar` (kunci
kuningan kecil dan engsel panel), `jam_tik` (satu detak jam besar).

Bab 3 menambah lima: `kertas` (gesekan kertas lembut, papan kronologi), `ketuk` (satu dentuman
saja), `benda_jatuh` (gagang telepon jatuh dan memantul di ujung kabelnya), serta `suara_ingatan_pria`
dan `suara_ingatan_wanita` (suara keluarga yang diputar rumah, bukan dari pita: `tapeVoice` dengan
opsi `hp`, `lp`, dan `hiss: false`, sehingga tanpa desis pita dan bernada lebih bersih). Total 28
suara. Bab 5 menambah dua: `dentang_piring` (tiga denting keramik pelan yang meredup, piring di
meja makan) dan `hembus_rumah` (embusan derau yang naik lalu turun, penyaring lowpass 520 ke 180 Hz
dengan satu sinus rendah 52 ke 44 Hz di bawahnya, seperti rumah menghela napas panjang, bukan
angin). Total 30 suara, dan Bab 6 tidak menambah suara baru (hanya event dan satu profil).

Catatan `ketukan` dan `ketuk`: sound lama `ketukan` adalah tiga dentuman berurutan (cocok untuk
ketukan di pintu). Event Bab 2 yang menyebut "satu ketukan" atau "dua ketukan" memakai suara itu
sehingga kurang akurat. Tidak diubah karena tes Bab 2 bergantung padanya. Event Bab 3 memakai `ketuk`
(satu dentuman) untuk kode ketukan Raka dan Nadia (satu "aku di sini", dua "aku baik-baik saja").

Suara kaset memakai pembantu `tapeVoice` di `synth.ts`, turunan `phoneVoice`: suku kata berforman
acak (vokal a, i, u, e, o) tanpa kata yang bisa dikutip, penyaring pita 200 sampai 3600 Hz, desis
pita, nada turun pelan seperti pita yang melar. Tiga suara membedakan pembicara lewat nada dasar dan
forman: pria (112 Hz, 9 sampai 14 suku), wanita (205 Hz, 8 sampai 13 suku), anak (285 Hz, 6 sampai 10
suku). Jumlah suku kata acak supaya pemutaran ulang tidak identik. Remaja (Raka umur 16) memakai
suara anak dengan `rate` 0,8. Teks yang terbaca di subtitle adalah apa yang "ditangkap" Arka dari
pita, seperti pada telepon 03.13.

Kedua suara telepon adalah rangkaian suku kata sintetis berforman yang melewati penyaring telepon
(320 sampai 3200 Hz) dengan desis tipis, dibangun oleh pembantu `phoneVoice` di `synth.ts`. Isinya
sengaja tidak jelas sebagai kata utuh (tidak ada kalimat yang bisa dikutip). Teks yang terbaca di
dialog adalah apa yang "ditangkap" Arka, bukan apa yang disintesis. Keduanya dipakai dengan
`truncate` supaya terputus di tengah: `suara_telepon_anak` 0,82 dan `suara_telepon_putus` 0,85.

Setiap suara dibuat dari osilator, derau, dan penyaring dengan selubung lembut (tanpa serangan
tajam), dan menerima `rate` untuk menggeser nada dan kecepatan. Suara anak (tawa, tangis, napas)
sengaja dibuat samar dan tidak sepenuhnya manusiawi, karena tujuannya menimbulkan keraguan: itu
benar-benar suara atau hanya angin.

Pemeriksaan offline (OfflineAudioContext, 28 suara di 0.5.0 dan 30 suara di 0.6.0, pada nada 0,9; 1,0; 1,12): tidak ada nilai NaN,
tidak ada galat. Suara Bab 2 sebelum diberi volume: suara kaset puncak 0,13 sampai 0,21 (RMS 0,01 sampai
0,015), `kaset_putar` dan `kaset_berhenti` sekitar 0,38, `kunci_putar` 0,26, `jam_tik` 0,33. Karena
suara pita sengaja tipis, volume event-nya 0,26 sampai 0,34 (bukan 0,2 seperti suara telepon). Suara Bab 3 sebelum diberi volume: `kertas` puncak 0,18 sampai 0,19 (RMS 0,004), `ketuk` puncak
0,70 sampai 0,78, `benda_jatuh` puncak 0,74 sampai 0,86, suara ingatan pria dan wanita puncak 0,16 sampai
0,21 (RMS 0,010 sampai 0,017). Ketuk dan benda jatuh tajam di tingkat internal, jadi volume event-nya
dijaga rendah (0,12 sampai 0,22). Suara Bab 5 sebelum diberi volume (render offline 30 suara, tanpa NaN dan tanpa galat): `dentang_piring` puncak 0,38 sampai 0,42 (RMS 0,009), `hembus_rumah` puncak 0,13 sampai 0,16 (RMS 0,010) dan berbunyi 2,4 sampai 3,0 detik. Suara paling nyaring sebelum diberi volume: telepon sekali (puncak mendekati 1,0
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
| `recording:start:<id bukti>` | Pemain menekan Putar pada rekaman di panel Bukti (Bab 2) |
| `board:open`, `board:place` | Papan kronologi dibuka, satu kepingan ditaruh (Bab 3) |
| `board:wrong:<fase>`, `board:lie:<fase>`, `board:solved:<fase>` | Hasil Periksa susunan: salah, kepingan umpan ikut ditaruh, atau benar (Bab 3) |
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

#### Peta event Bab 2

| Peristiwa | Efek suara |
|---|---|
| `story:buka_kamar_raka` | Pintu menutup pelan di belakang pemain (sudah dipicu sejak Bab 2) |
| `recording:start:rekaman_ayah`, `recording:start:kaset_keluarga` | Klik pemutar kaset dan pita mulai berputar, dari dekat |
| `story:kaset_pria`, `story:kaset_pria_dingin`, `story:kaset_pria_pendek` | Suara ayah dari pita, dari depan. `_dingin` nada rendah (0,82), `_pendek` terpotong di 35 persen |
| `story:kaset_wanita`, `story:kaset_wanita_pendek` | Suara ibu dari pita, penuh atau terpotong |
| `story:kaset_anak`, `story:kaset_anak_pendek` | Suara Raka kecil, penuh atau terpotong |
| `story:kaset_remaja`, `story:kaset_remaja_pendek` | Raka remaja: suara anak dengan nada diturunkan (0,8) |
| `story:kaset_ketukan` | Satu ketukan tipis di pita (Nadia di luar pintu ruang kerja) |
| `story:kaset_berhenti` | Pemutar berhenti, desis habis |
| `story:ketukan_dari_bawah` | Keheningan 3 detik, lalu satu ketukan dari bawah lantai (setelah kaset 21.10 pertama kali) |
| `story:pintu_atas_terbuka` | Pintu terbuka di lantai atas, lalu langkah jauh terpotong (setelah kaset syukuran pertama kali) |
| `story:kunci_kamar_nadia` | Kunci diputar dekat, lalu pintu terbuka teredam |
| `story:panel_terbuka` | Kunci kecil, lalu kayu berderit dekat |
| `story:dekat_ruang_rahasia` | Tiga napas anak makin dekat (dipakai lagi saat panel terbuka) |
| `story:hampir_kebenaran` | Hening 3 detik, tanpa suara lain (akhir Bab 2) |
| `story:jam_tik` | Satu detak jam besar dari jauh, 1 detik setelah hening |
| `story:bisikan_hitung` | Bisikan dekat terpotong, nada rendah (hitungan "satu") |
| `room:first:lantai_atas` | Langkah jauh dari bawah terpotong (seolah ada yang mengikuti naik) |
| `room:first:ruang_kerja` | Kursi bergeser di ruang sebelah, 5 detik setelah masuk |
| `room:first:kamar_nadia` | Bisikan pelan dari kiri, terpotong |
| `room:first:ruang_rahasia` | Hening 2,5 detik, lalu langkah dari atas terpotong |
| `evidence:foto_asli_keluarga` | Hening 2 detik, lalu napas anak dari belakang |
| `evidence:ingatan_selot_kamar` | Dua ketukan dekat (kode Raka: aku baik-baik saja) |
| `evidence:laci_kamar_raka` | Langkah dari ruang sebelah, terpotong |
| `evidence:buku_harian_nadia` | Kunci diputar dari bawah (panel di bawah tangga) |
| `evidence:salinan_dokumen_yayasan` | Hening 2 detik, lalu bisikan dari belakang, nada rendah |
| `evidence:ingatan_ruang_rahasia` | Hening 2,5 detik, lalu tangis anak dari bawah, terpotong |

#### Peta event Bab 3

Pola yang dipakai ulang: **keheningan 2 sampai 3 detik sebelum momen penting** (susunan benar,
selot dari dapur, nama Raka dipanggil, bukti ingatan) dan **suara yang tidak selesai** (`truncate`
pada langkah, suara perempuan, bisikan). Tidak ada ledakan suara dan tidak ada suara yang diikuti
sosok.

| Peristiwa | Efek suara |
|---|---|
| `board:open` | Gesekan kertas dekat, sangat pelan |
| `board:place` | Gesekan kertas lebih pelan lagi (jeda minimal 0,2 detik antar ketukan) |
| `board:wrong:fase1` | Kursi bergeser di ruang sebelah, 1,6 detik kemudian |
| `board:wrong:fase2` | Langkah jauh dari atas terpotong, 1,8 detik kemudian |
| `board:wrong:fase3` | Satu detak jam dari jauh, 1,6 detik kemudian |
| `board:lie:fase2`, `board:lie:fase3` | Kertas basah di belakang pemain, lalu pintu menutup dari belakang (fase 3 sedikit lebih rendah) |
| `board:solved:fase1` | Hening 2,5 detik, lalu kertas dekat (kemudian dialog ingatan) |
| `board:solved:fase2` | Hening 3 detik, lalu langkah dari atas terpotong |
| `board:solved:fase3` | Hening 3 detik, lalu satu detak jam dari jauh |
| `story:ingatan_ayah`, `story:ingatan_ibu`, `story:nadia_ingatan` | Suara keluarga yang diputar rumah (pria atau wanita), dari depan, tidak terbaca |
| `story:ketuk_luar` | Satu ketukan dari luar pintu kamar Raka |
| `story:ketuk_dalam_dua` | Dua ketukan dekat (jawaban dari dalam: aku baik-baik saja) |
| `story:langkah_ragu`, `story:langkah_turun` | Langkah terpotong: ragu di ruang sebelah, atau turun dari bawah |
| `story:selot_geser` | Selot besi digeser dengan nada rendah, lalu derit kayu |
| `story:suara_dari_kerja` | Suara pria terpotong di tengah kalimat, dari ruang sebelah |
| `story:telepon_ingatan_angkat` | Gagang telepon diangkat dari atas |
| `story:langkah_naik` | Dua langkah dari bawah, tidak tergesa, jeda panjang di antaranya |
| `story:gagang_jatuh` | Gagang jatuh dan memantul di atas |
| `story:panggil_raka` | Hening 2 detik, lalu bisikan dekat terpotong (nama dipanggil lembut) |
| `story:pintu_jauh` | Satu pintu menutup jauh di bawah (akhir bab) |
| `recording:start:rekaman_sisi_b` | Klik pemutar dan pita mulai berputar |
| `story:suara_asing` | Suara kedua di pita sisi B: pria, jauh, nada diturunkan, terpotong 35 persen, sengaja tidak terbaca |
| `story:selot_dari_dapur` | Hening 3 detik, lalu dua selot besi digeser dari dapur (jawaban dunia nyata, pemutaran pertama saja) |
| `evidence:ingatan_makan_malam` | Kursi bergeser di ruang sebelah, 3 detik kemudian |
| `evidence:ingatan_janji_nadia` | Hening 2 detik, lalu langkah ragu terpotong dari ruang sebelah |
| `evidence:catatan_ronda_hadi` | Pintu menutup jauh, 2,2 detik kemudian |
| `evidence:ingatan_nadia_berani` | Hening 2,5 detik, lalu tangis anak sangat pelan dari bawah, terpotong |
| `evidence:noda_karpet_atas` | Napas anak dari belakang, terpotong |

Variasi audio di papan: reaksi susunan salah dibuat berbeda per fase supaya tidak terasa repetitif
(kursi, langkah, jam), dan bergantung pada arah yang berbeda (ruang sebelah, atas, jauh).
Pemeriksaan pola id `board:*` ada di `src/audio/validate.ts`: fase harus ada di `story/board.json`.

#### Peta event Bab 4

Pola yang sama (keheningan 2 sampai 3 detik sebelum momen penting, suara yang tidak selesai). Satu
perubahan rasa: rumah Pak Hadi nyaris tidak bersuara, jadi bukti dari sana lebih sunyi daripada di
dalam rumah Santosa.

| Peristiwa | Efek suara |
|---|---|
| `room:first:rumah_hadi` | Satu detak jam dari ruang sebelah, 2,5 detik kemudian, sangat pelan |
| `evidence:kesaksian_pak_hadi` | Derit kayu dari belakang, 2,2 detik kemudian, terpotong |
| `story:hadi_hening` | Hening 2,5 detik (Pak Hadi menyebut nomor 7), lalu tangis anak sangat pelan dan jauh, terpotong |
| `evidence:buku_jaga_tahunan`, `evidence:dokumen_adopsi`, `evidence:permohonan_bima`, `evidence:surat_b_lama` | Gesekan kertas dekat, sangat pelan (tiap bukti sedikit berbeda nada) |
| `story:bukti_bima` | Telepon rumah berdering **satu kali** dari ruang sebelah, saat brankas terbuka (volume 0,3, paling keras di bab ini) |
| `evidence:foto_dua_anak` | Hening 2 detik, lalu dua tawa anak terpotong dari kiri dan kanan, sangat pelan |
| `evidence:ingatan_pintu_belakang` | Hening 2,5 detik, lalu dua selot besi digeser dari dekat dengan nada rendah |
| `story:ingatan_tamu` | Suara pria tenang dari depan, terpotong 20 persen, tidak terbaca ("terima kasih") |
| `story:bab4_akhir` | Hening total 3 detik (semua suara rumah berhenti) |
| `story:kursi_menunggu` | Kursi bergeser di dapur, seperti ditarik untuk tamu yang ditunggu |
| `accuse:raka` | Pintu menutup di belakang, lalu derit dari atas terpotong (jeda 20 detik antar tuduhan) |
| `accuse:pak_hadi` | Pintu menutup jauh, lalu bisikan di belakang terpotong (jeda 20 detik) |
| `accuse:bima` | Hening 3 detik, lalu satu kunci berputar jauh dari arah pintu depan (rumah menjawab, bukan menyerang) |

Tuduhan sengaja tidak memakai suara keras: salah tuduh dijawab dingin dan pintu, tuduhan benar
dijawab keheningan dan satu kunci. Rumah memilih sisi baru di Bab 5.

Rekaman hanya satu pola: **dunia nyata menjawab setelah rekaman, bukan selama.** Selama pita
berputar, semua bunyi pada baris dialognya adalah suara pita (dari depan, tipis). Setelah baris
"Pita habis", untuk pertama kali diputar saja, rumah menjawab: kaset ayah dijawab hening lalu
ketukan dari bawah, kaset syukuran dijawab pintu atas terbuka dan langkah jauh. Mendengarkan ulang
tidak mengulang jawaban rumah. Contoh dari kerangka awal ("suara ayah muncul dari rekaman, lalu
pintu terbuka di dunia nyata") sekarang nyata, jadi event placeholder `story:putar_rekaman_lama`
dihapus.

`ending:*` (hening, lalu bisikan pelan "Kamu sudah dengar?"; Rumah Menang memakai pintu menutup,
Rahasia memakai dua ketukan dari bawah) dipicu layar ending di Bab 6 (lihat "Peta event Bab 6" dan
"Kata terakhir").

#### Peta event Bab 5

Rumah memihak lewat suara, tetapi tidak pernah menyerang: setiap bunyi muncul lalu selesai, dan
sebagian sengaja tidak dijelaskan. Dua pola baru: **hitungan anak yang naik** (bisikan `bisikan`,
sangat pelan, terpotong 45 sampai 55 persen, `rate` makin rendah dan arah makin dekat seiring angka
naik) dan **sikap rumah** (suara pembuka per sikap). Total 124 event (24 baru).

| Peristiwa | Efek suara |
|---|---|
| `story:rumah_menghembus` | Hening 2,5 detik (jendela hitam), lalu embusan rumah dari depan, sangat pelan |
| `story:sisi_dingin` | Embusan dari belakang (`rate` 0,85), lalu pintu menutup jauh 2,8 detik kemudian |
| `story:sisi_tenang` | Satu kunci berputar jauh (`rate` 0,8), sangat pelan |
| `story:sisi_menunggu` | Satu detak jam dari jauh |
| `story:hitung_2` | Bisikan "dua" dari ruang sebelah (menyambung "satu" dari akhir Bab 2) |
| `story:hitung_7` | Bisikan "tujuh" dari belakang, setelah pintu lorong menutup (melompat dari dua) |
| `story:hitung_12` | Bisikan dari atas, kursi kelima |
| `story:hitung_28` | Bisikan dari kiri, setelah telepon Bu Santosa |
| `story:hitung_41` | Bisikan dari dekat, setelah bedak Nadia |
| `story:hitung_banyak` | Empat bisikan bertumpuk dari dekat, kiri, kanan, belakang (hitungan dari banyak malam) |
| `story:hitung_59` | Bisikan sangat dekat, `rate` 0,82, lalu berhenti (angka terakhir yang diucapkan, enam puluh tidak pernah) |
| `story:lorong_memanjang` | Embusan dari depan (`rate` 0,8), lorong terasa memanjang |
| `story:langkah_terlambat` | Satu langkah jauh dari belakang, terlambat setengah detik (hanya sikap dingin) |
| `story:pintu_belakang_tutup` | Pintu menutup pelan dari belakang (volume 0,2, paling keras bab ini) |
| `story:piring_dentang` | Tiga denting keramik dari kiri |
| `story:kursi_tamu_tarik` | Kursi bergeser dekat, terpotong 20 persen |
| `story:ingatan_tamu_dekat` | Suara ingatan pria dari depan (suara keluarga tipis tanpa kata terbaca) |
| `story:telepon_lorong_angkat` | Gagang telepon terangkat dari ruang sebelah |
| `story:anak_tangga_derit` | Satu derit dari atas, terpotong |
| `story:pintu_nadia_geser` | Pintu bergeser dari kiri, terpotong |
| `story:tepuk_bedak` | Gesekan lembut dekat (`kertas` dengan `rate` 1,3) |
| `story:ketuk_meja` | Satu ketukan (`ketuk`, bukan `ketukan`) di dekat: kode "aku di sini" |
| `story:kertas_dekat` | Dua gesekan kertas dekat, pensil di atas halaman |
| `story:ketukan_tolong` | Tiga dentuman (`ketukan`, memang tiga) dari bawah, volume 0,14: kode "tolong" |
| `story:hampir_kebenaran` | Hening total 3 detik (sudah ada dari Bab 2), sekarang dipakai tepat sebelum tiga ketukan |

Pilihan sadar `ketukan` dan `ketuk` di Bab 5: tiga ketukan "tolong" dari bawah papan memakai
`ketukan` (tiga dentuman berurutan), sedangkan satu ketukan "aku di sini" di meja rias Nadia memakai
`ketuk` (satu dentuman). Tes `tests/bab5.test.ts` menjaga keduanya. Event Bab 2 yang memakai `ketukan`
untuk "satu" dan "dua" ketukan tetap tidak diubah.

Level Bab 5 (belum disetel telinga): volume event 0,08 sampai 0,2, semua di bawah 0,3 (jauh di
bawah pembatas 0,5), keheningan 2,5 dan 3 detik, dan tidak ada ledakan suara. Suara paling keras
bab ini hanya pintu lorong yang menutup di belakang (0,2) dan suara ingatan pria (0,2).

#### Peta event Bab 6

Bab 6 tidak menambah suara sintetis baru (tetap 30 suara). Ia menata ulang suara yang ada untuk
tiga hal: **menjawab ketukan** (kode satu dan satu, jawaban dua ketukan dari bawah), **rekaman
terakhir Raka** (suara pita tipis, hening 3 detik sebelum "enam puluh"), dan **keputusan serta
ending** (kertas, pintu, lalu bisikan penutup). Total 144 event (20 baru) dan satu profil audio baru (`bawah`).

| Peristiwa | Efek suara |
|---|---|
| `story:ketuk_jawab_1` | Satu ketukan (`ketuk`) dekat: Arka menjawab di papan |
| `story:ketuk_bawah_dua` | Hening 2,5 detik, lalu dua ketukan pelan dari bawah (volume 0,13): jawaban "aku baik-baik saja" |
| `story:ketuk_diam` | Hening total 3 detik: jawaban salah, rumah tidak membalas |
| `story:papan_longgar` | Hening 2,5 detik, kunci berputar pelan, lalu derit kayu dari bawah: papan melonggar |
| `story:ambil_kaset` | Gesekan kertas dekat |
| `story:balik_kaset` | Klik pemutar, terpotong 35 persen |
| `story:gelas_air` | Satu tetes air dekat (volume 0,1): gelas yang masih basah |
| `room:first:ruang_bawah` | Hening 2,5 detik, lalu satu tetes dari kiri (volume 0,08) |
| `recording:start:kaset_terakhir_raka` dan `recording:start:kaset_raka_sisi_b` | Pemutar menyala, volume 0,26 |
| `story:kaset_remaja`, `kaset_remaja_pendek`, `kaset_berhenti` | Suara Raka remaja di pita (dipakai ulang dari Bab 2), volume mengikuti event lama |
| `story:enam_puluh` | Hening 3 detik, lalu "enam puluh" (`kaset_anak`, `rate` 0,8, terpotong) dari depan, volume 0,22 |
| `story:kaset_dewasa` | Suara orang dewasa di ujung pita (`kaset_pria`, `rate` 1,2), volume 0,24, tipis dan tanpa kata terbaca |
| `story:keputusan_buka` | Gesekan kertas dekat: berkas diletakkan di meja |
| `decision:buka_kasus`, `decision:tutup_kasus`, `decision:lindungi_raka` | Hening 2,5 detik, lalu satu gesekan kertas dekat (volume 0,14): tanda tangan |
| `story:pintu_depan_tahan` | Kunci berputar rendah dari depan, lalu pintu menutup dari belakang (Rumah Menang) |
| `story:lampu_meja_nyala` | Embusan rumah dekat (volume 0,14) |
| `story:pintu_depan_lepas` | Pintu depan terbuka dari depan (Kebenaran Terbuka, tidak ada yang menahan) |
| `story:jam_tik` dan `story:selot_dari_dapur` | Dipakai ulang: satu detak jam besar dari jauh (ending yang tenang), dan hening 3 detik lalu dua selot digeser pelan dari ruang sebelah (Rumah Menang) |
| `story:suara_bima` | Suara ingatan pria dekat (`suara_ingatan_pria`, `rate` 0,9, volume 0,22): undangan duduk di Rumah Menang |

Profil `bawah` (ruang di bawah papan): hujan 0,04, angin 0,03, jam 0,12, kolam sendiri
(`bawah_senyap`) dengan interval 16 sampai 34 detik. Hampir sunyi: ruang itu dirawat, bukan
ditinggalkan.

Rekaman terakhir Raka memakai pola rekaman Bab 2: setiap baris pembicara `rek_*` membawa efek
`event` dan suaranya tipis. Sisi A diakhiri hening 3 detik lalu "enam puluh" (angka yang tidak
pernah diucapkan di Bab 5), lalu suara orang dewasa. Tidak ada sampel suara sungguhan.

Level Bab 6 (belum disetel telinga): volume event 0,08 sampai 0,3, semua di bawah pembatas 0,5,
keheningan 2,5 dan 3 detik. Suara paling keras adalah pintu yang menutup di ending Rumah Menang (0,3).

### Kata terakhir

Kalimat "Kamu sudah dengar?" ada di `finalWhisper` tiap ending (`story/endings.json`) dan **hanya
tampil di layar ending**. Layar ending (`src/ui/EndingScreen.ts`) memanggil `onWhisper` setelah epilog
selesai atau pemain mengetuk layar, yang memicu `GameSession.revealFinalWhisper()` dan peristiwa
`ending:<id>`: hening 3 detik, lalu `bisikan` dekat (volume 0,16, `rate` 1,1) sekitar 3,4 detik
kemudian. Teksnya baru muncul setelah jeda yang sama, jadi ia tampil bersamaan dengan bisikannya.
Suara itu sintesis dan samar, bukan rekaman anak sungguhan. Ending Rahasia menambah dua `ketuk`
pelan dari bawah (jawaban "aku baik-baik saja"), Rumah Menang menambah pintu menutup dari belakang.

Di Bab 1 kalimat itu hanya diisyaratkan: suara di telepon 03.13 berkata "Kamu su..." dan terputus
(disetujui Fikar, 4 Des 2026). Di Bab 2 tidak ada rekaman yang mengucapkannya utuh. Di Bab 3 ingatan
telepon lantai atas memutar bagian sebelumnya (Raka kecil melapor) dan lagi-lagi terputus di
"Kamu su...". Kalimat utuh tidak diucapkan sebelum layar ending (dijaga `tests/bab3.test.ts` dan
`tests/bab6.test.ts`, yang memeriksa dialog, bukti, tersangka, keputusan, papan, ruangan, dan epilog).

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

**Rekaman baru:** beri bukti jenis `rekaman` field `recording` (dialog subtitle, `heardFlag`,
opsional `requires` dan `lockedHint`) di `data/evidence.json`. Pada dialog rekaman, beri tiap baris
suara pembicara karakter `rek_*` sebuah efek `event` sendiri (mis. `story:kaset_pria`) supaya
suara menyusul teks, bukan jam tetap. `recording:start:<id>` otomatis dipancarkan sesi. Beri event
`story:kaset_berhenti` pada baris "Pita habis". Jawaban dunia nyata cukup satu baris bersyarat
`notFlags: [heardFlag]` supaya hanya terjadi pada pemutaran pertama.

**Peristiwa papan:** `board:wrong|lie|solved:<fase>` harus punya satu entri per fase di
`story/board.json` (validator menolak fase yang tidak ada). `board:open` dan `board:place` global.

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
