# Changelog — ucapin Frontend

> Riwayat perubahan lengkap dari sesi pengembangan.
> Project: ucapin (kartu ucapan digital interaktif)
> Tujuan: Frontend-only, siap handoff ke tim backend/editor.

---

## Ringkasan Fitur Utama (Sudah Ada)

- **4 Halaman**: `index.html` (landing), `buat-kartu.html` (editor), `penerima.html` (receiver), `style.css` + `script.js`
- **10 Tema Kartu**: pastel, floral, wedding, grad, modern, dark, retro, soft, elegant, kids
- **Web Audio API**: efek flap kertas, chime, melodie ceria/lembut (procedural)
- **3D Tilt Effect**: kartu responsif terhadap gerakan mouse
- **Canvas PNG Export**: unduh kartu sebagai gambar resolusi tinggi
- **Animasi Amplop 2-Step**: klik 1 buka flap, klik 2 kartu meluncur + konfeti + musik
- **Share Link**: parameter URL (`to`, `from`, `title`, `msg`, `theme`, `music`)
- **Responsive**: mobile-first dengan media queries

---

## Perubahan yang Dilakukan

### 1. Dokumentasi & Kolaborasi

| File | Perubahan |
|------|-----------|
| `README.md` (baru) | Dokumentasi lengkap: struktur folder, cara jalanin, kontrak URL parameter, daftar fitur, known bugs, TODO untuk tim |
| `CHANGELOG.md` (baru) | File ini — riwayat perubahan lengkap untuk referensi tim |

### 2. Bug Fix Kritis (`script.js`)

| Bug | Solusi |
|-----|--------|
| `burstConfetti()` tidak terdefinisi | Dibuat fungsi konfeti canvas sederhana (60 partikel, 120 frame, auto-remove). Guard `prefers-reduced-motion` |
| Canvas export sebelum font siap | Tambah `document.fonts.ready.then(...)` sebelum `bgImg.src` diproses |
| `bgImg.onerror` tidak ada | Tambah handler `onerror` → `alert('Gagal memuat latar kartu...')` |
| `THEMES` duplikat di 2 blok | Diekstrak jadi satu objek global di atas file (single source of truth) |

### 3. Aksesibilitas & Meta Tags

| File | Perubahan |
|------|-----------|
| `index.html` | Tambah `meta description`, `og:type`, `og:title`, `og:description`, `og:image`, `og:site_name`, `twitter:card`, `twitter:title`, `twitter:description`, `twitter:image`, `theme-color` |
| `buat-kartu.html` | Tambah `meta description`, `og:*`, `theme-color` |
| `penerima.html` | Tambah `meta description`, `og:*`, `theme-color` |
| `style.css` | Tambah `@media (prefers-reduced-motion: reduce)` — matikan semua animasi untuk user yang minta kurangi gerak |

### 4. UI/UX — Hapus Tombol Save (Love)

| File | Perubahan |
|------|-----------|
| `index.html` | Hapus semua `<button class="card-float__save">` dan `<button class="tcard__save">` |
| `script.js` | Hapus block "Save button heart toggle" (event listener tidak lagi dibutuhkan) |
| `style.css` | Hapus gaya `.card-float__save`, `.tcard__save`, `.tcard__save img`, `.tcard__access--plus` |

### 5. Template — 10 Kartu Penuh

| File | Perubahan |
|------|-----------|
| `index.html` | Tambah 6 kartu baru (`card-5` sampai `card-10`) dengan judul & sub-text bermakna |
| `buat-kartu.html` | Tambah 6 opsi tema baru di form selector: modern, dark, retro, soft, elegant, kids |
| `script.js` | Expand `THEMES` dari 4 jadi 10 entry |

#### Detail 6 Kartu Baru:

| # | Tema | Nama | Judul Kartu | Sub-text | Kategori |
|---|------|------|-------------|----------|----------|
| 5 | modern | Modern Gold | Rayakan hari ini | Setiap detik adalah hadiah. Selamat atas pencapaianmu. | Ulang tahun |
| 6 | dark | Deep Slate | Terima kasih tulus | Untuk dukungan tanpa henti. Kamu adalah inspirasiku. | Terima kasih |
| 7 | retro | Retro Orange | Awal selamanya | Dua jiwa, satu janji suci. Selamat menempuh babak baru. | Pernikahan |
| 8 | soft | Soft Mint | Langkah penuh arti | Satu tahap terlewati. Dunia menanti petualanganmu. | Kelulusan |
| 9 | elegant | Elegant Purple | Semoga bahagia | Di hari istimewamu ini, semua doa terbaik untukmu. | Ulang tahun |
| 10 | kids | Kids Rose | Penuh keceriaan | Terima kasih sudah berbagi tawa. Kamu membuat hari jadi cerah. | Terima kasih |

#### Perbaikan Teks Kartu Lama:

| Kartu | Perubahan |
|-------|-----------|
| card-4 (grad) | Judul: "Kamu hebat!" → "Langkah baru" (konsisten dengan nama template) |

### 6. Ganti Label "Plus" → "Gratis"

| File | Perubahan |
|------|-----------|
| `index.html` | Kartu pernikahan (card-3): label "Plus" diganti "Gratis" |
| `style.css` | Hapus class `.tcard__access--plus` (tidak lagi dipakai) |

---

## Struktur Data (Kontrak URL)

Parameter yang dibagikan antara editor (`buat-kartu.html`) dan receiver (`penerima.html`):

```
penerima.html?to=Nama&from=Saya&title=Judul&msg=Pesan&theme=pastel&music=ceria
```

| Param | Default | Valid Values |
|-------|---------|--------------|
| `theme` | `pastel` | pastel, floral, wedding, grad, modern, dark, retro, soft, elegant, kids |
| `music` | `ceria` | ceria, hangat, none |
| `title` | — | bebas |
| `msg` | — | bebas |
| `to` | — | bebas |
| `from` | — | bebas |

---

## TODO untuk Tim Selanjutnya

1. **Backend/Database**: Simpan data kartu (saat ini hanya lewat URL params)
2. **OG Image absolut**: `og:image` masih path relatif; untuk preview WhatsApp/sosmed butuh URL absolut (`https://...`)
3. **Modal accessibility**: Tambah `Escape` key, focus trap, `aria-modal`
4. **LocalStorage**: Simpan state "favorit" atau riwayat kartu yang dibuat
5. **PWA**: Tambah `manifest.json`, service worker untuk offline
6. **Testing**: Browser testing cross-device (iOS Safari, Android Chrome)
7. **Asset optimization**: Kompres gambar card-1..card-10 untuk load lebih cepat

---

## Catatan Pengembang

- Semua perubahan di atas sudah diverifikasi: `node --check script.js` lulus.
- `THEMES` hanya 1 definisi, 10 referensi.
- `index.html` memiliki 10 kartu `tcard`.
- Tidak ada error console dari fungsi yang tidak terdefinisi.

---

*Terakhir diupdate: sesi pengembangan ucapin frontend*
