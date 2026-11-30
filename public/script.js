// ==============================================
// UCAPIN — Multimedia & Interactive Frontend JS
// Features: Web Audio API (BGM & SFX), Canvas PNG Export, 3D Tilt, Envelope Animation, Confetti
// ==============================================

const qs = new URLSearchParams(location.search);
const isEditor   = !!document.getElementById('cardForm');
const isReceiver = !!document.getElementById('envelopeScene');

// ----------------------------------------------
// MULTIMEDIA AUDIO ENGINE (Web Audio API - 100% Offline)
// ----------------------------------------------
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.isPlaying = false;
    this.currentTrack = null;
    this.timer = null;
    this.isMuted = false;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  // Play paper / flap opening sound effect
  playFlapSFX() {
    this.init();
    if (!this.ctx || this.isMuted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.18);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.08, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + 0.22);
  }

  // Play sparkle / chime sound effect when opening envelope
  playChimeSFX() {
    this.init();
    if (!this.ctx || this.isMuted) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.50, 1318.51]; // C5, E5, G5, C6, E6
    notes.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.08);

      gain.gain.setValueAtTime(0.001, now + idx * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.18, now + idx * 0.08 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.08 + 0.5);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 0.55);
    });
  }

  // Play melodic arpeggios (Piano / Kalimba style procedural BGM)
  playMelody(type = 'ceria') {
    this.stop();
    this.init();
    if (!this.ctx || this.isMuted || type === 'none') return;

    this.isPlaying = true;
    this.currentTrack = type;

    // Frequencies — tiap melodi punya karakter beda: notes, waveform, tempo, gain, durasi
    const melodies = {
      ceria: {
        notes: [523.25, 659.25, 783.99, 659.25, 880.00, 783.99, 659.25, 587.33, 523.25, 587.33, 659.25, 783.99, 1046.50, 880.00, 783.99, 659.25],
        type: 'triangle', interval: 320, gain: 0.09, decay: 0.45
      },
      hangat: {
        notes: [440.00, 523.25, 659.25, 523.25, 392.00, 493.88, 587.33, 493.88, 349.23, 440.00, 523.25, 440.00, 392.00, 493.88, 587.33, 659.25],
        type: 'sine', interval: 480, gain: 0.07, decay: 0.7
      },
      syahdu: {
        notes: [261.63, 329.63, 392.00, 329.63, 293.66, 349.23, 440.00, 349.23, 261.63, 311.13, 392.00, 311.13, 246.94, 293.66, 349.23, 293.66],
        type: 'sine', interval: 560, gain: 0.055, decay: 0.9
      },
      semangat: {
        notes: [659.25, 783.99, 880.00, 1046.50, 880.00, 783.99, 659.25, 783.99, 987.77, 1046.50, 1174.66, 1046.50, 987.77, 880.00, 783.99, 659.25],
        type: 'sawtooth', interval: 220, gain: 0.035, decay: 0.28
      }
    };

    const melodyObj = melodies[type] || melodies.ceria;
    const melody = melodyObj.notes;
    let step = 0;

    const playStep = () => {
      if (!this.isPlaying || this.isMuted) return;
      const freq = melody[step % melody.length];
      const now = this.ctx.currentTime;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = melodyObj.type;
      osc.frequency.setValueAtTime(freq, now);

      const peak = melodyObj.gain || 0.08;
      const decay = melodyObj.decay || 0.5;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(peak, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + decay);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + decay + 0.05);

      step++;
      this.timer = setTimeout(playStep, melodyObj.interval || 360);
    };

    playStep();
  }

  stop() {
    this.isPlaying = false;
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }

  toggleMute() {
    this.isMuted = !this.isMuted;
    if (this.isMuted) {
      this.stop();
    } else {
      if (this.currentTrack) this.playMelody(this.currentTrack);
    }
    return this.isMuted;
  }
}

const audio = new SoundEngine();

// ==============================================
// DATA SHARED (single source of truth)
// ==============================================
const THEMES = {
  pastel:  { bg: '#fbe2d4', img: '/assets/images/card-1.png' },
  floral:  { bg: '#f1e9dd', img: '/assets/images/card-2.png' },
  wedding: { bg: '#efe3f5', img: '/assets/images/card-3.png' },
  grad:    { bg: '#dceafb', img: '/assets/images/card-4.png' },
  modern:  { bg: '#fef3c7', img: '/assets/images/card-5.png' },
  dark:    { bg: '#e2e8f0', img: '/assets/images/card-6.png' },
  retro:   { bg: '#ffedd5', img: '/assets/images/card-7.png' },
  soft:    { bg: '#f0fdf4', img: '/assets/images/card-8.png' },
  elegant: { bg: '#faf5ff', img: '/assets/images/card-9.png' },
  kids:    { bg: '#fff1f2', img: '/assets/images/card-10.png' }
};

// Konfeti sederhana tanpa dependensi eksternal
function burstConfetti() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const colors = ['#0f4cde', '#e11d48', '#0f234a', '#fbe2d4', '#162748'];
  const count = 60;
  const canvas = document.createElement('canvas');
  canvas.style.position = 'fixed';
  canvas.style.top = '0';
  canvas.style.left = '0';
  canvas.style.width = '100vw';
  canvas.style.height = '100vh';
  canvas.style.pointerEvents = 'none';
  canvas.style.zIndex = '9999';
  document.body.appendChild(canvas);
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  const ctx = canvas.getContext('2d');
  const pieces = Array.from({ length: count }, () => ({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height - canvas.height,
    vx: (Math.random() - 0.5) * 4,
    vy: Math.random() * 6 + 2,
    rot: Math.random() * 360,
    vr: (Math.random() - 0.5) * 10,
    size: Math.random() * 6 + 4,
    color: colors[Math.floor(Math.random() * colors.length)]
  }));
  let frame = 0;
  function tick() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const p of pieces) {
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vr;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate((p.rot * Math.PI) / 180);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
      ctx.restore();
    }
    frame++;
    if (frame < 120) {
      requestAnimationFrame(tick);
    } else {
      canvas.remove();
    }
  }
  tick();
}

// ----------------------------------------------
// 3D TILT EFFECT FOR CARDS
// ----------------------------------------------
function init3DTilt(cardElement) {
  if (!cardElement) return;
  const glare = cardElement.querySelector('.card-glare');

  cardElement.addEventListener('mousemove', e => {
    const rect = cardElement.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    const rotateX = ((y - centerY) / centerY) * -12;
    const rotateY = ((x - centerX) / centerX) * 12;

    cardElement.style.transform = `perspective(1000px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) scale(1.02)`;

    if (glare) {
      glare.style.opacity = '1';
      glare.style.background = `radial-gradient(circle at ${(x / rect.width) * 100}% ${(y / rect.height) * 100}%, rgba(255,255,255,0.4) 0%, rgba(255,255,255,0) 70%)`;
    }
  });

  cardElement.addEventListener('mouseleave', () => {
    cardElement.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale(1)';
    if (glare) glare.style.opacity = '0';
  });
}

// ----------------------------------------------
// FRONTEND-ONLY CANVAS PNG EXPORT (SAFE WORD WRAPPING)
// ----------------------------------------------
function downloadCardAsImage({ bgUrl, to, headline, message, from, fileName = 'kartu-ucapin.png' }) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');

  // High Resolution 2x
  const width = 612;
  const height = 788;
  canvas.width = width;
  canvas.height = height;

  const bgImg = new Image();
  bgImg.crossOrigin = 'anonymous';

  bgImg.onload = () => {
    // 1. Gambar latar belakang
    ctx.drawImage(bgImg, 0, 0, width, height);

    // Area batas aman di dalam kertas warna
    const innerLeft = 70;
    const innerRight = width - 70;
    const maxWidth = innerRight - innerLeft; // ~472px

    // 2. Teks Penerima
    ctx.fillStyle = '#0f4cde';
    ctx.font = '700 22px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(('UNTUK: ' + to).toUpperCase(), width / 2, 95);

    // 3. Judul Ucapan (Playfair) - auto wrap jika panjang
    ctx.fillStyle = '#0f234a';
    ctx.font = '700 36px "Playfair Display", serif';
    const headlineWords = headline.split(' ');
    let hLine = '';
    let hy = 150;
    for (let w of headlineWords) {
      const test = hLine + w + ' ';
      if (ctx.measureText(test).width > maxWidth && hLine !== '') {
        ctx.fillText(hLine.trim(), width / 2, hy);
        hLine = w + ' ';
        hy += 42;
      } else {
        hLine = test;
      }
    }
    ctx.fillText(hLine.trim(), width / 2, hy);

    // Divider line di bawah judul
    const divY = hy + 18;
    ctx.fillStyle = '#0f4cde';
    ctx.fillRect(width / 2 - 35, divY, 70, 3);

    // 4. Pesan Ucapan (Wrap text dengan auto-break per karakter jika tidak ada spasi)
    ctx.fillStyle = '#334155';
    ctx.font = '400 22px Inter, sans-serif';
    const lineHeight = 32;
    let y = divY + 38;
    const maxY = 560; // jangan sampai menabrak ilustrasi kue/topi di bawah

    // Pecah per baris newline terlebih dahulu
    const paragraphs = message.split('\n');
    for (const para of paragraphs) {
      if (y > maxY) break;
      let currentLine = '';
      
      // Pecah per kata
      const words = para.split(' ');
      for (let word of words) {
        if (y > maxY) break;

        // Jika satu kata sendiri lebih panjang dari maxWidth (misal user ketik tanpa spasi)
        if (ctx.measureText(word).width > maxWidth) {
          // Cetak line sebelumnya dulu
          if (currentLine) {
            ctx.fillText(currentLine.trim(), width / 2, y);
            y += lineHeight;
            currentLine = '';
          }
          // Pecah kata panjang per karakter
          for (let char of word) {
            if (y > maxY) break;
            if (ctx.measureText(currentLine + char).width > maxWidth) {
              ctx.fillText(currentLine, width / 2, y);
              y += lineHeight;
              currentLine = char;
            } else {
              currentLine += char;
            }
          }
          currentLine += ' ';
        } else {
          const testLine = currentLine + word + ' ';
          if (ctx.measureText(testLine).width > maxWidth) {
            ctx.fillText(currentLine.trim(), width / 2, y);
            y += lineHeight;
            currentLine = word + ' ';
          } else {
            currentLine = testLine;
          }
        }
      }
      if (currentLine && y <= maxY) {
        ctx.fillText(currentLine.trim(), width / 2, y);
        y += lineHeight;
      }
    }

    // 5. Garis putus-putus dan Pengirim di bagian bawah kertas
    ctx.strokeStyle = 'rgba(15, 76, 222, 0.25)';
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(innerLeft + 20, 680);
    ctx.lineTo(innerRight - 20, 680);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#64748b';
    ctx.font = 'italic 18px Inter, sans-serif';
    ctx.fillText('Salam hangat dari,', width / 2, 708);

    ctx.fillStyle = '#0f4cde';
    ctx.font = '700 24px Inter, sans-serif';
    ctx.fillText(from, width / 2, 738);

    // Watermark
    ctx.fillStyle = 'rgba(15, 76, 222, 0.4)';
    ctx.font = '800 18px Nunito, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('ucapin', width - 36, height - 24);

    // Trigger download
    const link = document.createElement('a');
    link.download = fileName;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  bgImg.onerror = () => alert('Gagal memuat latar kartu. Cek path atau koneksi.');

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => { bgImg.src = bgUrl; });
  } else {
    bgImg.src = bgUrl;
  }
}

// ----------------------------------------------
// NAVBAR & COMMON
// ----------------------------------------------
const navbar = document.querySelector('.navbar');
if (navbar) {
  addEventListener('scroll', () => navbar.classList.toggle('scrolled', scrollY > 10));
}
const hamburger = document.getElementById('hamburger');
const navDrawer = document.getElementById('navDrawer');
hamburger?.addEventListener('click', () => {
  hamburger.classList.toggle('open');
  navDrawer.classList.toggle('open');
});

// Template filter
document.querySelectorAll('.filter-row').forEach(row => {
  const cards = document.querySelectorAll('.tcard');
  row.querySelectorAll('.chip').forEach(chip => {
    chip.addEventListener('click', () => {
      row.querySelectorAll('.chip').forEach(c => c.classList.remove('chip--active'));
      chip.classList.add('chip--active');
      const f = chip.dataset.filter;
      cards.forEach(card => {
        card.classList.toggle('hidden', f !== 'all' && card.dataset.category !== f);
      });
    });
  });
});

// ==============================================
// EDITOR PAGE (BUAT-KARTU.HTML)
// ==============================================
if (isEditor) {
  const $ = id => document.getElementById(id);
  const liveCard      = $('liveCard');
  const liveCardBg    = $('liveCardBg');
  const recipientIn   = $('recipientInput');
  const senderIn      = $('senderInput');
  const headlineIn    = $('headlineInput');
  const messageIn     = $('messageInput');
  const charCount     = $('charCount');

  init3DTilt(liveCard);

  let activeTheme = qs.get('theme') && THEMES[qs.get('theme')] ? qs.get('theme') : 'pastel';
  if (qs.get('title')) headlineIn.value = qs.get('title');

  function update() {
    liveCard.style.background = THEMES[activeTheme].bg;
    liveCardBg.src = THEMES[activeTheme].img;
    $('liveTo').textContent       = 'Untuk: ' + (recipientIn.value.trim() || '—');
    $('liveHeadline').textContent = headlineIn.value.trim() || 'Judul Kartu';
    $('liveMessage').textContent  = messageIn.value.trim() || 'Pesanmu muncul di sini.';
    $('liveFrom').textContent     = 'Dari: ' + (senderIn.value.trim() || '—');

    if (charCount) charCount.textContent = `${messageIn.value.length}/400`;

    document.querySelectorAll('.theme-option').forEach(o =>
      o.classList.toggle('active', o.dataset.theme === activeTheme));
  }

  document.querySelectorAll('.theme-option').forEach(opt => {
    opt.addEventListener('click', () => { activeTheme = opt.dataset.theme; update(); });
  });

  [recipientIn, senderIn, headlineIn, messageIn].forEach(el =>
    el.addEventListener('input', update));

  update();

  // Audio preview buttons in form
  document.querySelectorAll('.btn-play-preview').forEach(btn => {
    btn.addEventListener('click', e => {
      e.preventDefault();
      e.stopPropagation();
      const type = btn.dataset.previewMusic;
      audio.playMelody(type);
      btn.textContent = '🔊 Memutar...';
      setTimeout(() => { btn.textContent = '▶ Tes Suara'; }, 3500);
    });
  });

  // Download Card as PNG from Editor
  $('btnDownloadCard')?.addEventListener('click', () => {
    downloadCardAsImage({
      bgUrl: THEMES[activeTheme].img,
      to: recipientIn.value.trim() || 'Sahabat',
      headline: headlineIn.value.trim() || 'Sebuah Ucapan',
      message: messageIn.value.trim() || 'Semoga harimu menyenangkan!',
      from: senderIn.value.trim() || 'Seseorang',
      fileName: `ucapin-${recipientIn.value.trim() || 'kartu'}.png`
    });
  });

  function buildLegacyUrl() {
    const music = document.querySelector('input[name="musicChoice"]:checked')?.value || 'ceria';
    const p = new URLSearchParams({
      to: recipientIn.value.trim() || 'Kamu',
      from: senderIn.value.trim() || 'Seseorang',
      title: headlineIn.value.trim() || 'Sebuah Ucapan',
      msg: messageIn.value.trim() || 'Semoga harimu menyenangkan!',
      theme: activeTheme,
      music: music
    });
    return new URL('penerima.html?' + p.toString(), location.href).href;
  }

  async function createShortLink() {
    const music = document.querySelector('input[name="musicChoice"]:checked')?.value || 'ceria';
    const payload = {
      to: recipientIn.value.trim() || 'Kamu',
      from: senderIn.value.trim() || 'Seseorang',
      title: headlineIn.value.trim() || 'Sebuah Ucapan',
      message: messageIn.value.trim() || 'Semoga harimu menyenangkan!',
      theme: activeTheme,
      music: music
    };
    const res = await fetch('/api/cards', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Gagal membuat link');
    }
    const data = await res.json();
    return data.shortUrl;
  }

  const shareModal = $('shareModal');
  const shareUrlIn = $('shareUrlInput');

  async function openShare() {
    const btns = [$('btnGenerateLink'), $('btnShareTop')];
    btns.forEach(b => { if (b) { b.disabled = true; b.dataset.orig = b.textContent; b.textContent = 'Membuat link...'; } });
    let url;
    try {
      url = await createShortLink();
    } catch (e) {
      // Backend tidak tersedia (mis. Live Server) → fallback ke link panjang
      console.warn('Shortlink gagal, pakai link panjang:', e.message);
      url = buildLegacyUrl();
    } finally {
      btns.forEach(b => { if (b) { b.disabled = false; b.textContent = b.dataset.orig || b.textContent; } });
    }
    shareUrlIn.value = url;
    $('btnDirectOpen').href = url;
    $('btnWaShare').href = 'https://wa.me/?text=' + encodeURIComponent('Ada kartu ucapan istimewa untukmu! 💌\nBuka di sini:\n' + url);
    shareModal.classList.add('open');
  }

  $('btnGenerateLink')?.addEventListener('click', openShare);
  $('btnShareTop')?.addEventListener('click', openShare);
  $('btnPreviewPenerima')?.addEventListener('click', () => { location.href = buildLegacyUrl(); });
  $('btnCloseModal')?.addEventListener('click', () => shareModal.classList.remove('open'));
  shareModal?.addEventListener('click', e => { if (e.target === shareModal) shareModal.classList.remove('open'); });

  $('btnCopyUrl')?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(shareUrlIn.value);
      $('btnCopyUrl').textContent = 'Tersalin ✓';
      setTimeout(() => $('btnCopyUrl').textContent = 'Salin Link', 1600);
    } catch {
      shareUrlIn.select();
      document.execCommand('copy');
    }
  });
}

// ==============================================
// RECEIVER PAGE (PENERIMA.HTML) — 2-STEP INTERACTION
// ==============================================
if (isReceiver) {
  // Detect if we're on a /k/:slug URL
  const pathParts = location.pathname.split('/');
  const isShortLink = pathParts.length >= 3 && pathParts[pathParts.length - 2] === 'k';
  const slug = isShortLink ? pathParts[pathParts.length - 1] : null;

  // Default data from query params (legacy / preview mode)
  const fallback = {
    to: qs.get('to') || 'Untukmu yang Berharga',
    from: qs.get('from') || 'Seseorang yang Peduli',
    title: qs.get('title') || 'Selamat Ulang Tahun!',
    message: qs.get('msg') || 'Semoga hari-harimu selalu dipenuhi senyuman, kebahagiaan, dan kesehatan. Terima kasih selalu menjadi bagian terbaik dalam hidup!',
    theme: THEMES[qs.get('theme')] ? qs.get('theme') : 'pastel',
    music: qs.get('music') || 'ceria'
  };

  async function loadCard() {
    if (!slug) return fallback;
    try {
      const res = await fetch('/api/cards/' + encodeURIComponent(slug));
      if (res.ok) {
        const data = await res.json();
        if (data.card) return { ...fallback, ...data.card };
      } else if (res.status === 404) {
        // Tampilkan 404
        window.location.replace('/404.html');
        return null;
      }
    } catch (e) {
      console.warn('Gagal fetch kartu, pakai fallback:', e);
    }
    return fallback;
  }

  loadCard().then(card => {
    if (!card) return; // Redirected to 404

    const { to, from, title, message, theme, music } = card;

    document.getElementById('envelopeToText').textContent = 'Untuk ' + to;
    document.title = 'ucapin — Untuk ' + to;

    // Set kartu intip asli
    const peekCardBg = document.getElementById('peekCardBg');
    if (peekCardBg) peekCardBg.src = THEMES[theme].img;
    const peekTo = document.getElementById('peekTo');
    if (peekTo) peekTo.textContent = 'UNTUK: ' + to.toUpperCase();
    const peekTitle = document.getElementById('peekTitle');
    if (peekTitle) peekTitle.textContent = title;
    const peekBy = document.getElementById('peekBy');
    if (peekBy) peekBy.textContent = 'by ' + from;

    document.getElementById('finalTo').textContent       = 'Untuk: ' + to;
    document.getElementById('finalHeadline').textContent = title;
    document.getElementById('finalMessage').textContent  = message;
    document.getElementById('finalFrom').textContent     = from;
    document.getElementById('finalCard').style.background = THEMES[theme].bg;
    document.getElementById('finalCardBg').src           = THEMES[theme].img;

    init3DTilt(document.getElementById('finalCard'));

    // ── ALUR DUA KALI KLIK INTERAKTIF ──
    const scene  = document.getElementById('envelopeScene');
    const reveal = document.getElementById('revealedScene');
    const wrap   = document.getElementById('envelopeBtn');
    const prompt = document.getElementById('envelopePrompt');
    let clickStep = 0;

    function handleEnvelopeInteraction() {
      if (clickStep === 0) {
        clickStep = 1;
        audio.playFlapSFX();
        wrap.classList.add('step1');
        scene.classList.add('step1-active');
        if (prompt) {
          prompt.textContent = 'Ketuk kartu untuk membaca pesan lengkap 💌';
          prompt.style.color = '#e11d48';
        }
      } else if (clickStep === 1) {
        clickStep = 2;
        audio.playChimeSFX();

        // Musik melodi procedural (Web Audio API)
        if (music !== 'none') {
          setTimeout(() => audio.playMelody(music), 500);
        }

        wrap.classList.add('step2');
        scene.classList.add('fading-out');
        setTimeout(() => {
          scene.style.display = 'none';
          reveal.style.display = 'flex';
          burstConfetti();
        }, 550);
      }
    }

    wrap?.addEventListener('click', handleEnvelopeInteraction);
    wrap?.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleEnvelopeInteraction();
      }
    });

    // Demo mode
    if (qs.get('demo') === '1') {
      setTimeout(() => {
        handleEnvelopeInteraction();
        setTimeout(() => handleEnvelopeInteraction(), 1400);
      }, 500);
    }

    // Audio Toggle Button
    const audioBtn = document.getElementById('audioToggleBtn');
    const audioLabel = document.getElementById('audioLabel');
    const audioIcon = document.getElementById('audioIcon');

    audioBtn?.addEventListener('click', () => {
      const muted = audio.toggleMute();
      audioBtn.classList.toggle('muted', muted);
      audioIcon.textContent = muted ? '🔇' : '🎵';
      audioLabel.textContent = muted ? 'Musik: Hening' : 'Musik: Aktif';
    });

    // Download Card from Receiver
    document.getElementById('btnDownloadReceiver')?.addEventListener('click', () => {
      downloadCardAsImage({
        bgUrl: THEMES[theme].img,
        to: to,
        headline: title,
        message: message,
        from: from,
        fileName: `ucapin-${to}.png`
      });
    });

    // Reply Modal
    const replyModal = document.getElementById('replyModal');
    document.getElementById('btnBalas')?.addEventListener('click', () => replyModal.classList.add('open'));
    document.getElementById('btnCloseReplyModal')?.addEventListener('click', () => replyModal.classList.remove('open'));
    replyModal?.addEventListener('click', e => { if (e.target === replyModal) replyModal.classList.remove('open'); });

    document.getElementById('btnSendWaReply')?.addEventListener('click', () => {
      const text = document.getElementById('replyMessageInput').value;
      location.href = 'https://wa.me/?text=' + encodeURIComponent(text + '\n\n— dibalas lewat ucapin');
    });
  });
}

console.log('ucapin multimedia engine ready ✓');
