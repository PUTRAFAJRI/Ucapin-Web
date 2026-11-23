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

    // Frequencies
    const ceriaMelody = [
      523.25, 659.25, 783.99, 659.25, 880.00, 783.99, 659.25, 587.33,
      523.25, 587.33, 659.25, 783.99, 1046.50, 880.00, 783.99, 659.25
    ];
    const hangatMelody = [
      440.00, 523.25, 659.25, 523.25, 392.00, 493.88, 587.33, 493.88,
      349.23, 440.00, 523.25, 440.00, 392.00, 493.88, 587.33, 659.25
    ];

    const melody = type === 'hangat' ? hangatMelody : ceriaMelody;
    let step = 0;

    const playStep = () => {
      if (!this.isPlaying || this.isMuted) return;
      const freq = melody[step % melody.length];
      const now = this.ctx.currentTime;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = type === 'hangat' ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.08, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.5);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.55);

      step++;
      this.timer = setTimeout(playStep, 360);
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

  bgImg.src = bgUrl;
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

// Save button heart toggle
document.querySelectorAll('.tcard__save, .card-float__save').forEach(btn => {
  btn.addEventListener('click', e => {
    e.preventDefault();
    e.stopPropagation();
    const on = btn.classList.toggle('saved');
    btn.style.background = on ? 'rgba(255,80,80,.9)' : 'rgba(255,255,255,.86)';
  });
});

// ==============================================
// EDITOR PAGE (BUAT-KARTU.HTML)
// ==============================================
if (isEditor) {
  const THEMES = {
    pastel:  { bg: '#fbe2d4', img: 'assets/images/card-1.png' },
    floral:  { bg: '#f1e9dd', img: 'assets/images/card-2.png' },
    wedding: { bg: '#efe3f5', img: 'assets/images/card-3.png' },
    grad:    { bg: '#dceafb', img: 'assets/images/card-4.png' }
  };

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

  // Build URL for Sharing
  function buildUrl() {
    const selectedMusic = document.querySelector('input[name="musicChoice"]:checked')?.value || 'ceria';
    const p = new URLSearchParams({
      to:      recipientIn.value.trim() || 'Kamu',
      from:    senderIn.value.trim()    || 'Seseorang',
      title:   headlineIn.value.trim()  || 'Sebuah Ucapan',
      msg:     messageIn.value.trim(),
      theme:   activeTheme,
      music:   selectedMusic
    });
    return new URL('penerima.html?' + p.toString(), location.href).href;
  }

  const shareModal = $('shareModal');
  const shareUrlIn = $('shareUrlInput');

  function openShare() {
    const url = buildUrl();
    shareUrlIn.value = url;
    $('btnDirectOpen').href = url;
    $('btnWaShare').href = 'https://wa.me/?text=' + encodeURIComponent('Ada kartu ucapan istimewa untukmu! 💌\nBuka di sini:\n' + url);
    shareModal.classList.add('open');
  }

  $('btnGenerateLink')?.addEventListener('click', openShare);
  $('btnShareTop')?.addEventListener('click', openShare);
  $('btnPreviewPenerima')?.addEventListener('click', () => { location.href = buildUrl(); });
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
  const THEMES = {
    pastel:  { bg: '#fbe2d4', img: 'assets/images/card-1.png' },
    floral:  { bg: '#f1e9dd', img: 'assets/images/card-2.png' },
    wedding: { bg: '#efe3f5', img: 'assets/images/card-3.png' },
    grad:    { bg: '#dceafb', img: 'assets/images/card-4.png' }
  };

  const to    = qs.get('to')    || 'Untukmu yang Berharga';
  const from  = qs.get('from')  || 'Seseorang yang Peduli';
  const title = qs.get('title') || 'Selamat Ulang Tahun!';
  const msg   = qs.get('msg')   || 'Semoga hari-harimu selalu dipenuhi senyuman, kebahagiaan, dan kesehatan. Terima kasih selalu menjadi bagian terbaik dalam hidup!';
  const theme = THEMES[qs.get('theme')] ? qs.get('theme') : 'pastel';
  const musicChoice = qs.get('music') || 'ceria';

  document.getElementById('envelopeToText').textContent = 'Untuk ' + to;
  document.title = 'ucapin — Untuk ' + to;

  // Set kartu intip asli (peek greeting card) di dalam amplop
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
  document.getElementById('finalMessage').textContent  = msg;
  document.getElementById('finalFrom').textContent     = from;
  document.getElementById('finalCard').style.background = THEMES[theme].bg;
  document.getElementById('finalCardBg').src           = THEMES[theme].img;

  init3DTilt(document.getElementById('finalCard'));

  // ── ALUR DUA KALI KLIK INTERAKTIF ──
  // Klik 1: Buka flap atas, kartu ngeslide keluar sedikit (menampilkan "Dari Siapa")
  // Klik 2: Kartu meluncur penuh keluar, amplop hilang, kartu utama terbuka & musik play
  const scene  = document.getElementById('envelopeScene');
  const reveal = document.getElementById('revealedScene');
  const wrap   = document.getElementById('envelopeBtn');
  const prompt = document.getElementById('envelopePrompt');
  let clickStep = 0;

  function handleEnvelopeInteraction() {
    if (clickStep === 0) {
      // ── KLIK PERTAMA: Buka flap amplop & kartu meluncur keluar sedikit ──
      clickStep = 1;
      audio.playFlapSFX();
      wrap.classList.add('step1');
      scene.classList.add('step1-active');

      if (prompt) {
        prompt.textContent = 'Ketuk kartu untuk membaca pesan lengkap 💌';
        prompt.style.color = '#e11d48';
      }
    } else if (clickStep === 1) {
      // ── KLIK KEDUA: Kartu meluncur keluar penuh & amplop mekar ke kartu utama ──
      clickStep = 2;
      audio.playChimeSFX();

      if (musicChoice !== 'none') {
        setTimeout(() => audio.playMelody(musicChoice), 500);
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

  // Jika parameter ?demo=1, jalankan otomatis bertahap agar penguji langsung melihat alurnya
  if (qs.get('demo') === '1') {
    setTimeout(() => {
      handleEnvelopeInteraction(); // Klik 1 otomatis
      setTimeout(() => {
        handleEnvelopeInteraction(); // Klik 2 otomatis
      }, 1400);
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
      message: msg,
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
}

console.log('ucapin multimedia engine ready ✓');
