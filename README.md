# ucapin — Frontend Tube Sismul

Aplikasi kartu ucapan interaktif (multimedia). Frontend-only, HTML/CSS/JS. Dibangun untuk kolaborasi dengan tim: teman akan mengerjakan fitur editor & receiver setelah dasar sudah solid.

---

## Struktur folder

```
C:\sem 3\tubes sismul\
├─ index.html        — landing page (hero, kategori, template, footer)
├─ buat-kartu.html   — editor kartu (tema, teks, musik, preview, unduhan)
├─ penerima.html     — halaman penerima (animasi amplop 2-step, musik, unduhan)
├─ style.css         — gaya global, komponen, halaman
├─ script.js         — logika: SoundEngine, 3D tilt, Canvas export, editor & receiver
└─ assets/
   ├─ images/      (card-1..card-10, user-avatar)
   └─ icons/       (33 ikon: heart-cat, cake-cat, dll)
```

---

## Cara jalanin

1. Buka `index.html` di browser (rekomendasikan Chrome/Edge/Firefox terbaru).
2. Semua fitur jalan tanpa backend — hanya file statis.
3. Untuk test editor: buka `buat-kartu.html` — isi form, klik **Pratinjau**, **Unduh**, atau **Dapatkan Link**.
4. Untuk test receiver: tambahkan parameter ke URL, contoh:
   ```
   penerima.html?demo=1           → jalankan alur demo otomatis
   penerima.html?to=Nama&from=Saya&theme=pastel&title=Selamat&msg=Test
   ```

---

## Kontrak URL Parameter (shared between editor & receiver)

| Param | Default | Valid values | Deskripsi |
|-------|---------|--------------|-----------|
| `theme` | `pastel` | `pastel`, `floral`, `wedding`, `grad` | Ganti latar/kartu |
| `title` | — | any | Judul di atas kartu |
| `msg` | — | any | Pesan di tengah kartu |
| `to` | — | any | Nama penerima |
| `from` | — | any | Nama pengirim |
| `music` | `ceria` | `ceria`, `hangat`, `none` | Melody yang diputar di receiver |

**Catatan:** Editor menghasilkan URL via `buildUrl()` dan membuka `penerima.html?`. Receiver membaca `URLSearchParams`. Pastikan nama param sesuai agar link share bekerja.

---

## Fitur utama (sudah ada)

- **Tema 4** (pastel/floral/wedding/grad) dengan latar & ikon khusus.
- **Web Audio API** — efek flap kertas, chime, melodie ceria/lembut procedurale.
- **3D tilt effect** pada kartu saat digerakkan mouse.
- **Canvas PNG export** dengan wrap teks otomatis (judul, penerima, pesan, pengirim).
- **Animasi amplop 2-step** di penerima (klik 1: flap terbuka, klik 2: kartu meluncur, konfetti, musik).
- **Share WhatsApp** & kopi link satu klik.
- **Responsive** (mobile-first via media queries).

---

## Fitur belum selesai / Known bugs (perhatikan teman)

| Issue | File | Detail |
|-------|------|--------|
| ~~`burstConfetti` tak terdefinisi~~ | ~~`script.js:553`~~ | **FIXED** — fungsi konfeti sederhana tanpa dependensi eksternal ditambahkan. |
| ~~Canvas export sebelum font siap~~ | ~~`script.js:184`~~ | **FIXED** — sekarang menunggu `document.fonts.ready` sebelum `bgImg.src` diproses. |
| ~~`bgImg.onerror` tak ada~~ | ~~`script.js:197`~~ | **FIXED** — ditambahkan handler `onerror` + `alert`. |
| ~~`THEMES` duplikat~~ | ~~`script.js:366` & `:481`~~ | **FIXED** — `THEMES` diekstrak ke satu objek global di atas sebagai single source of truth. |
| Tidak ada `README` | — | Teman butuh dokumentasi cara kerja, struktur, dan daftar tugas. |
| Modal tanpa Escape / focus trap | modal di `buat-kartu.html` & `penerima.html` | Hanya bisa tutup via ✕ atau klik backdrop. Tak ada `keydown` Escape, tak ada `aria-modal` / focus trap. |
| Tak ada OG / Twitter meta | semua HTML | ~~Tidak ada~~ **FIXED** — `og:title`, `og:description`, `og:image`, `twitter:card`, `theme-color` ditambahkan. Catatan: `og:image` pakai path relatif; untuk preview sosmed produksi butuh URL absolut. |
| `card-5.png`..`card-10.png` ada tapi tak terpakai | assets/images/ | Dikumpulkan tapi belum di-wire ke grid/katalog. |
| ~~Tidak ada `prefers-reduced-motion`~~ | CSS/JS | **FIXED** — media query global + guard di `burstConfetti`. |

---

## TODO (atau bisa diambil teman)

1. ~~Fix bug kritis: `burstConfetti()` — definisikan fungsi atau hapus panggilannya.~~ ✅
2. ~~Tambah `document.fonts.ready` sebelum canvas draw di `downloadCardAsImage`.~~ ✅
3. ~~Tambah `bgImg.onerror` handler agar user tau kalau gagal load.~~ ✅
4. ~~Ekstrak `THEMES` ke satu tempat (misal `data/themes.js`) agar editor & receiver selalu konsisten.~~ ✅
5. ~~Tambah OG meta tags di ketiga HTML untuk preview share link.~~ ✅
6. ~~Tambah `prefers-reduced-motion` toggle atau reduced-motion media query.~~ ✅
7. **Tambah `README` / TODO list** lain sesuka hati. ✅

---

## Catatan kolaborasi

- `script.js` monolitik 600+ baris. Jika dua orang edit sekaligus, gunakan fitur `git` atau lock file saat edit.
- Jangan pecah `THEMES` menjadi dua tanpa sinkronkan keduanya.
- Jika menambah template baru: tambah entry di `THEMES`, tambah HTML card di `index.html`, dan (opsional) tambah di `buat-kartu.html` form.
- Semua path gambar bersifat relatif dari root project (`/assets/images/...`).