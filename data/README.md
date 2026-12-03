# data

Data permainan sebagai JSON (bukan teks cerita panjang).

| Berkas | Isi |
|---|---|
| `rooms.json` | Ruangan: pelukis latar, profil audio, kerapatan hujan dan debu, lampu, dan hotspot (kotak di panggung 1600x900, label, syarat, daftar interaksi) |
| `evidence.json` | Katalog bukti: jenis (foto, rekaman, surat, bekas darah, catatan, ingatan), judul, ringkasan, teks lengkap, bab, nilai kebenaran, dan arah kecurigaan |

`interactions` pada hotspot dievaluasi berurutan, yang pertama memenuhi syarat dijalankan. Karena
itu satu benda bisa punya beberapa keadaan sesuai progres cerita.

Setelah mengubah berkas di sini, jalankan `npm test`: `tests/content.test.ts` memeriksa id ganda,
rujukan yang putus, hotspot di luar panggung, dan ruangan yang tidak terjangkau.
Panduan menambah konten ada di `docs/game-design.md` bagian 15.
