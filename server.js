require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const { nanoid } = require('nanoid');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;

app.set('trust proxy', 1);

// ==============================================
// MIDDLEWARE
// ==============================================
app.use(cors());
app.use(express.json({ limit: '1mb' }));

// Security headers ringan
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Terlalu banyak request, coba lagi nanti.' }
});
app.use('/api/', apiLimiter);

// ==============================================
// DATABASE (MongoDB + fallback memori untuk dev)
// ==============================================
const cardSchema = new mongoose.Schema({
  slug:         { type: String, unique: true, required: true, index: true },
  to:           { type: String, required: true, maxlength: 100 },
  from:         { type: String, required: true, maxlength: 100 },
  title:        { type: String, required: true, maxlength: 200 },
  message:      { type: String, required: true, maxlength: 400 },
  theme:        { type: String, required: true },
  music:        { type: String, default: 'ceria' },
  createdAt:    { type: Date, default: Date.now, expires: 7776000 } // 90 hari
});
const CardModel = mongoose.model('Card', cardSchema);

let useMongo = false;
const memory = new Map();

async function connectDB() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.warn('⚠️  MONGODB_URI tidak diset — pakai penyimpanan memori (data hilang saat restart).');
    return;
  }
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 4000 });
    useMongo = true;
    console.log('✅ MongoDB connected');
  } catch (e) {
    console.warn('⚠️  Gagal konek MongoDB (' + e.message + '). Pakai penyimpanan memori.');
  }
}

// Koneksi dijalankan on-demand (jalan di lokal & Vercel serverless)
let dbPromise = null;
function ensureDB() {
  if (!dbPromise) dbPromise = connectDB();
  return dbPromise;
}

async function createCard(data) {
  await ensureDB();
  const slug = nanoid(8);
  const doc = { slug, ...data, createdAt: new Date() };
  if (useMongo) await new CardModel(doc).save();
  else memory.set(slug, doc);
  return doc;
}

async function getCard(slug) {
  await ensureDB();
  if (useMongo) return CardModel.findOne({ slug }).lean();
  return memory.get(slug) || null;
}

// ==============================================
// THEME MAP
// ==============================================
const THEME_IMG = {
  pastel: '/assets/images/card-1.png', floral: '/assets/images/card-2.png',
  wedding: '/assets/images/card-3.png', grad: '/assets/images/card-4.png',
  modern: '/assets/images/card-5.png', dark: '/assets/images/card-6.png',
  retro: '/assets/images/card-7.png', soft: '/assets/images/card-8.png',
  elegant: '/assets/images/card-9.png', kids: '/assets/images/card-10.png',
  kado1: '/assets/images/card-11.png', kado2: '/assets/images/card-12.png',
  kado3: '/assets/images/card-13.png', kado4: '/assets/images/card-14.png',
  kado5: '/assets/images/card-15.png'
};

// ==============================================
// API ROUTES
// ==============================================
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', db: useMongo ? 'mongo' : 'memory', time: new Date().toISOString() });
});

app.post('/api/cards', async (req, res) => {
  try {
    const { to, from, title, message, theme, music } = req.body || {};
    if (!to || !from || !title || !message || !theme) {
      return res.status(400).json({ error: 'Field to, from, title, message, theme wajib diisi.' });
    }
    if (String(message).length > 400) {
      return res.status(400).json({ error: 'Pesan maksimal 400 karakter.' });
    }

    const card = await createCard({
      to: String(to).slice(0, 100),
      from: String(from).slice(0, 100),
      title: String(title).slice(0, 200),
      message: String(message).slice(0, 400),
      theme: THEME_IMG[theme] ? theme : 'pastel',
      music: ['ceria', 'birthday', 'congrats', 'wedding', 'semangat', 'none'].includes(music) ? music : 'ceria'
    });

    const shortUrl = `${req.protocol}://${req.get('host')}/k/${card.slug}`;
    res.status(201).json({ success: true, slug: card.slug, shortUrl });
  } catch (err) {
    console.error('Create card error:', err);
    res.status(500).json({ error: 'Gagal membuat kartu. Coba lagi.' });
  }
});

app.get('/api/cards/:slug', async (req, res) => {
  try {
    const card = await getCard(req.params.slug);
    if (!card) return res.status(404).json({ error: 'Kartu tidak ditemukan atau sudah kadaluarsa.' });
    const { slug, to, from, title, message, theme, music } = card;
    res.json({ card: { slug, to, from, title, message, theme, music } });
  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
});

// ==============================================
// SHORTLINK + OG TAG DINAMIS
// ==============================================
const PENERIMA_HTML = fs.readFileSync(path.join(__dirname, 'public', 'penerima.html'), 'utf8');

function esc(s) {
  return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

function injectMeta(html, card, origin) {
  const img = origin + (THEME_IMG[card.theme] || THEME_IMG.pastel);
  const ogTitle = `Kartu untuk ${card.to} — ucapin`;
  const shortMsg = card.message.length > 120 ? card.message.slice(0, 120) + '…' : card.message;
  const ogDesc = `${card.title}. ${shortMsg}`;
  return html
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(ogTitle)}</title>`)
    .replace(/(<meta property="og:title" content=")[^"]*(")/, `$1${esc(ogTitle)}$2`)
    .replace(/(<meta property="og:description" content=")[^"]*(")/, `$1${esc(ogDesc)}$2`)
    .replace(/(<meta property="og:image" content=")[^"]*(")/, `$1${esc(img)}$2`)
    .replace(/(<meta name="twitter:title" content=")[^"]*(")/, `$1${esc(ogTitle)}$2`)
    .replace(/(<meta name="twitter:description" content=")[^"]*(")/, `$1${esc(ogDesc)}$2`)
    .replace(/(<meta name="twitter:image" content=")[^"]*(")/, `$1${esc(img)}$2`);
}

app.get('/k/:slug', async (req, res) => {
  try {
    const card = await getCard(req.params.slug);
    if (!card) return res.status(404).sendFile(path.join(__dirname, 'public', '404.html'));
    const origin = `${req.protocol}://${req.get('host')}`;
    res.type('html').send(injectMeta(PENERIMA_HTML, card, origin));
  } catch (err) {
    res.status(500).send('Server error.');
  }
});

// ==============================================
// STATIC + 404
// ==============================================
app.use(express.static(path.join(__dirname, 'public'), { maxAge: '1h', extensions: ['html'] }));

app.use((req, res) => {
  res.status(404).sendFile(path.join(__dirname, 'public', '404.html'));
});

// ==============================================
// START (hanya untuk lokal development, Vercel akan override)
// ==============================================
if (require.main === module) {
  connectDB().then(() => {
    app.listen(PORT, () => {
      console.log(`🚀 ucapin running on http://localhost:${PORT}`);
      console.log(`📦 Environment: ${process.env.NODE_ENV || 'development'}`);
    });
  });
}

// Export untuk Vercel Serverless Function
module.exports = app;
