# ucapin — Kartu Ucapan Digital Interaktif

Buat kartu ucapan digital, bagikan lewat shortlink, penerima buka amplop animasi + musik.
Node.js/Express + MongoDB, frontend vanilla HTML/CSS/JS.

**Live:** https://ucapin-delta.vercel.app

---

## Fitur

- **10 tema** kartu (pastel, floral, wedding, grad, modern, dark, retro, soft, elegant, kids)
- **Shortlink** `/k/:slug` — kartu tersimpan di MongoDB, berlaku **90 hari**
- **Animasi amplop 2-step** + konfeti di halaman penerima
- **Musik procedural** Web Audio API (ceria / hangat / none) — tanpa file audio, tanpa YouTube
- **Unduh kartu PNG** (resolusi 2x, wrap teks otomatis)
- **Share WhatsApp** + salin link satu klik
- **OG tags dinamis** — preview WhatsApp menampilkan nama penerima + gambar tema
- Responsif (mobile-first), `prefers-reduced-motion` aware

---

## Struktur

```
.
├─ server.js            — Express API, shortlink, OG injection, Mongo + fallback memori
├─ public/
│  ├─ index.html        — landing page
│  ├─ buat-kartu.html   — editor kartu
│  ├─ penerima.html     — halaman penerima (amplop)
│  ├─ 404.html
│  ├─ style.css
│  ├─ script.js         — SoundEngine, 3D tilt, export PNG, editor & receiver
│  ├─ manifest.json, robots.txt, sitemap.xml
│  └─ assets/images, assets/icons
├─ vercel.json          — konfigurasi deploy Vercel
└─ package.json
```

Semua aset di HTML pakai path **absolut** (`/assets/...`, `/style.css`, `/script.js`) supaya tetap benar saat dibuka dari URL bersarang `/k/:slug`.

---

## Jalan lokal

```bash
npm install
# buat .env
# MONGODB_URI=mongodb+srv://...
# PORT=3000
npm run dev        # nodemon, atau: npm start
```

Buka `http://localhost:3000`.

**Tanpa `MONGODB_URI`** app tetap jalan pakai penyimpanan memori — data hilang saat restart. Cocok untuk dev, **jangan** untuk produksi.

---

## API

| Method | Path | Keterangan |
|--------|------|-----------|
| `GET` | `/api/health` | Status server + `db: "mongo"`/`"memory"` |
| `POST` | `/api/cards` | Buat kartu → `{ slug, shortUrl }` |
| `GET` | `/api/cards/:slug` | Ambil data kartu |
| `GET` | `/k/:slug` | Halaman penerima (HTML + OG tags dinamis) |

Body `POST /api/cards`:

```json
{
  "to": "Sarah", "from": "Dimas",
  "title": "Selamat Ulang Tahun!",
  "message": "Semoga bahagia selalu!",
  "theme": "pastel", "music": "ceria"
}
```

Validasi: `to`/`from` ≤100, `title` ≤200, `message` ≤400, `theme` salah → `pastel`, `music` salah → `ceria`. Rate limit 100 req / 15 menit per IP.

---

## Environment

| Variabel | Wajib | Keterangan |
|----------|-------|-----------|
| `MONGODB_URI` | produksi | Connection string MongoDB Atlas |
| `PORT` | tidak | Default `3000` |
| `NODE_ENV` | tidak | `development` / `production` |

`.env` di-gitignore — jangan commit kredensial.

---

## Deploy (Vercel)

1. Push ke GitHub, import repo di Vercel.
2. Set `MONGODB_URI` di **Settings → Environment Variables**.
3. Redeploy (perubahan env var butuh redeploy).
4. Atlas **Network Access** harus mengizinkan IP Vercel — pakai `0.0.0.0/0` untuk serverless.
5. Cek `/api/health` → harus `{"db":"mongo"}`.

`server.js` mengekspor `app` (Vercel serverless) dan hanya `app.listen()` saat dijalankan langsung.

---

## Catatan

- Kartu kadaluarsa otomatis 90 hari lewat TTL index Mongo, atau fallback memori saat dev.
- `THEMES` (di `script.js`) dan `THEME_IMG` (di `server.js`) harus tetap sinkron — tambah tema di keduanya.
- Fallback memori dipakai otomatis kalau Mongo gagal konek; cek `/api/health` untuk memastikan `db: "mongo"`.
