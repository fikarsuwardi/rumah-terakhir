# audio

Data audio game (bukan berkas suara). Semua suara disintesis dengan Web Audio di
`src/audio/synth.ts`, jadi folder ini hanya berisi JSON yang mengatur kapan dan bagaimana suara
berbunyi.

| Berkas | Isi |
|---|---|
| `profiles.json` | Profil ambience per jenis ruangan (level hujan, angin, dengung, jam), kolam suara acak, dan jeda antar suara acak |
| `event-map.json` | Peta dari peristiwa cerita (mis. `evidence:foto_keluarga`) ke langkah suara: `play` (suara, arah, volume, jeda, terpotong, nada) dan `silence` (keheningan 2 sampai 3 detik) |

Penjelasan lengkap, tabel arah spasial, pola id peristiwa, dan batas keselamatan ada di
`docs/audio-design.md`. Data divalidasi oleh `src/audio/validate.ts` dan `tests/audio.test.ts`:
volume maksimal 0,5, keheningan 2 sampai 3 detik, suara dan arah harus dikenal.

Menambah event baru: tambahkan id ke `event-map.json`, lalu jalankan `npm test`.
