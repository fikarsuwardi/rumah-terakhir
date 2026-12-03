# story

Teks cerita sebagai JSON. Teks tidak pernah ditulis di komponen UI.

| Berkas | Isi |
|---|---|
| `chapters.json` | Enam bab: judul, ringkasan, status (`tersedia` atau `direncanakan`), ruangan dan jam awal, dialog pembuka |
| `characters.json` | Karakter dan pembicara khusus (`narator`, `suara`), dengan nama dan warna papan nama |
| `endings.json` | Empat ending: judul, epilog, dan kalimat bisikan terakhir "Kamu sudah dengar?" |
| `triggers.json` | Pemicu cerita sekali jalan (syarat dan efek), mis. satu menit terakhir Bab 1 |
| `dialog/babN.json` | Dialog per bab. Saat ini hanya `bab1.json` |

Dialog dan efek memakai format di `src/core/types.ts` (`DialogueDef`, `Effect`, `Condition`).
Berkas dialog baru harus didaftarkan di `src/core/content.ts`.

Pedoman penulisan, aturan "rumah mengingat", dan keputusan kreatif yang menunggu persetujuan ada di
`docs/story-bible.md`. Tanpa em dash dan en dash.
