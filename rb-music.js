/* ==========================================================================
   PANEL MUSIK — pemutar YouTube untuk menemani belajar.

   Prinsip desain:
   - Saat dibuka, panel mengambil fokus penuh: latar halaman diredupkan dan
     deretan tab aplikasi disembunyikan, jadi tidak ada tab "nyelip" di balik
     panel (dulu tab Beranda/Belajar ikut terlihat dan mengganggu).
   - Dikecilkan menjadi bilah mini yang ringkas di sudut kanan bawah: tidak
     menutupi konten, tetap bisa play/jeda, lagu berikutnya, dan dibesarkan.
   - Putar berulang: Ulangi semua (🔁) → Ulangi satu (🔂) → tidak diulang.
     Lagu otomatis lanjut ke antrean berikutnya tanpa berhenti.
   - Pencarian lewat /api/yt yang dijaga token Firebase; tanpa token ditolak.
   ========================================================================== */
(function () {
  'use strict';

  var RBM = {
    panel: null, player: null, ready: false, apiLoading: false, apiFailed: false,
    queue: [], index: -1, playing: false, pending: null,
    volume: 70, muted: false, timer: 0, results: [], note: '',
    minimized: false, full: false, searchBusy: false, wantPlay: false,
    loop: 'all', shuffle: false, view: 'results', queueDragging: false
  };
  var CHIPS = ['Lofi belajar', 'Jazz santai', 'Piano fokus', 'Suara hujan', 'Instrumental', 'Musik tidur'];
  var LOOP_NEXT = { all: 'one', one: 'off', off: 'all' };

  function store(k, v) {
    try {
      if (v === undefined) return localStorage.getItem('rbm_' + k);
      if (v === null) localStorage.removeItem('rbm_' + k); else localStorage.setItem('rbm_' + k, String(v));
    } catch (e) { }
    return null;
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function $(id) { return document.getElementById(id); }
  function setText(id, t) { var e = $(id); if (e) e.textContent = t; }

  /* ---------- sesi ---------- */
  function curUser() {
    if (window.rbUser && window.rbUser.uid) return window.rbUser;
    if (window.user && window.user.uid) return window.user;
    try { if (window.firebase && window.firebase.auth) return window.firebase.auth().currentUser || null; } catch (e) { }
    return null;
  }
  function token() {
    return new Promise(function (resolve, reject) {
      var u = curUser();
      if (!u || typeof u.getIdToken !== 'function') {
        reject(new Error('Kamu belum masuk. Muat ulang halaman lalu masuk dengan akun Google.'));
        return;
      }
      u.getIdToken(false).then(function (t) { resolve(t); }, function () {
        u.getIdToken(true).then(function (t) { resolve(t); }, function (e) {
          reject(new Error('Sesi login tidak bisa dibaca: ' + ((e && e.message) || e)));
        });
      });
    });
  }
  function userName() {
    var u = curUser();
    return (u && (u.displayName || u.email)) || '';
  }

  /* ---------- kerangka panel ---------- */
  function build() {
    if (RBM.panel) return;
    var wrap = document.createElement('section');
    wrap.id = 'rbMusicPanel';
    wrap.className = 'rbm';
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    wrap.setAttribute('aria-label', 'Pemutar musik YouTube');
    wrap.innerHTML =
      '<div class="rbm-scrim" aria-hidden="true" onclick="rbMusicClose()"></div>' +
      '<div class="rbm-win">' +
        '<header class="rbm-head">' +
          '<div class="rbm-disc" id="rbm-disc" aria-hidden="true"><span>♪</span><i></i><i></i><i></i></div>' +
          '<div class="rbm-now">' +
            '<span class="rbm-eyebrow" id="rbm-badge">Sedang diputar</span>' +
            '<b id="rbm-title">Musik Belajar</b>' +
            '<span id="rbm-sub">Cari lagu untuk mulai</span>' +
          '</div>' +
          '<div class="rbm-tools">' +
            '<button type="button" class="rbm-ico play" id="rbm-miniplay" onclick="rbMusicToggle()" aria-label="Putar atau jeda" title="Putar / jeda">▶</button>' +
            '<button type="button" class="rbm-ico" onclick="rbMusicMin()" aria-label="Kecilkan" title="Kecilkan jadi bilah mini">—</button>' +
            '<button type="button" class="rbm-ico" id="rbm-fsbtn" onclick="rbMusicFull()" aria-label="Layar penuh" title="Layar penuh">⛶</button>' +
            '<button type="button" class="rbm-ico danger" onclick="rbMusicClose()" aria-label="Tutup" title="Tutup">✕</button>' +
          '</div>' +
        '</header>' +
        '<div class="rbm-body">' +
          '<div class="rbm-stage">' +
            '<div class="rbm-frame"><div id="rbm-player"></div>' +
              '<div class="rbm-skel" id="rbm-loading"><i class="rbm-spin"></i><em>Menyiapkan pemutar…</em></div>' +
            '</div>' +
          '</div>' +
          '<div class="rbm-progress">' +
            '<input id="rbm-seek" type="range" min="0" max="1000" value="0" step="1" aria-label="Posisi lagu">' +
            '<div class="rbm-times"><span id="rbm-cur">0:00</span><span id="rbm-dur">0:00</span></div>' +
          '</div>' +
          '<div class="rbm-controls">' +
            '<div class="rbm-transport">' +
              '<button type="button" class="rbm-btn" id="rbm-loopbtn" onclick="rbMusicLoop()" aria-label="Mode ulang" title="Ulangi: semua">🔁</button>' +
              '<button type="button" class="rbm-btn" onclick="rbMusicPrev()" aria-label="Sebelumnya" title="Sebelumnya">⏮</button>' +
              '<button type="button" class="rbm-btn main" id="rbm-play" onclick="rbMusicToggle()" aria-label="Putar atau jeda" title="Putar / jeda">▶</button>' +
              '<button type="button" class="rbm-btn" onclick="rbMusicNext()" aria-label="Berikutnya" title="Berikutnya">⏭</button>' +
              '<button type="button" class="rbm-btn" id="rbm-shufbtn" onclick="rbMusicShuffle()" aria-label="Acak urutan" title="Acak urutan">🔀</button>' +
            '</div>' +
            '<div class="rbm-vol">' +
              '<button type="button" class="rbm-vol-ico" id="rbm-mute" onclick="rbMusicMute()" aria-label="Bisukan" title="Bisukan">🔊</button>' +
              '<input id="rbm-vol" type="range" min="0" max="100" value="70" aria-label="Volume">' +
            '</div>' +
          '</div>' +
          '<form class="rbm-find" onsubmit="rbMusicSearch();return false">' +
            '<input id="rbm-q" type="search" autocomplete="off" spellcheck="false" placeholder="Cari lagu, artis, atau tempel tautan YouTube">' +
            '<button type="submit" class="rbm-go" aria-label="Cari lagu">Cari</button>' +
          '</form>' +
          '<div class="rbm-chips" id="rbm-chips"></div>' +
          '<div class="rbm-switch" role="tablist" aria-label="Daftar">' +
            '<button type="button" id="rbm-tabres" class="on" role="tab" aria-selected="true" onclick="rbMusicView(\'results\')">Hasil pencarian</button>' +
            '<button type="button" id="rbm-tabqueue" role="tab" aria-selected="false" onclick="rbMusicView(\'queue\')">Antrean <span id="rbm-qcount">0</span></button>' +
          '</div>' +
          '<div class="rbm-list" id="rbm-results" role="tabpanel"></div>' +
          '<div class="rbm-foot" id="rbm-note"></div>' +
        '</div>' +
        '<div class="rbm-mini">' +
          '<img id="rbm-miniart" alt="" referrerpolicy="no-referrer">' +
          '<div class="rbm-mini-txt"><b id="rbm-minititle">Belum ada lagu</b><span id="rbm-minisub">Tekan cari untuk mulai</span></div>' +
          '<button type="button" class="rbm-btn main" onclick="rbMusicToggle()" aria-label="Putar atau jeda">▶</button>' +
          '<button type="button" class="rbm-btn" onclick="rbMusicNext()" aria-label="Berikutnya">⏭</button>' +
          '<button type="button" class="rbm-btn" onclick="rbMusicMin()" aria-label="Besarkan" title="Besarkan">⤢</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(wrap);
    RBM.panel = wrap;
    applyLoopUI();
    applyShuffleUI();

    var vol = $('rbm-vol');
    if (vol) {
      var v = parseInt(store('vol') || '70', 10);
      RBM.volume = isFinite(v) ? Math.max(0, Math.min(100, v)) : 70;
      vol.value = RBM.volume;
      vol.addEventListener('input', function () {
        RBM.volume = +this.value;
        RBM.muted = RBM.volume === 0;
        store('vol', RBM.volume);
        applyVolume();
      });
    }
    var seek = $('rbm-seek');
    if (seek) {
      seek.addEventListener('input', function () {
        if (!RBM.player || !RBM.player.getDuration) return;
        var d = RBM.player.getDuration();
        if (d) RBM.player.seekTo(d * (+this.value) / 1000, true);
      });
    }

    var chips = $('rbm-chips');
    if (chips) {
      chips.innerHTML = CHIPS.map(function (c) {
        return '<button type="button" class="rbm-chip" data-q="' + esc(c) + '">' + esc(c) + '</button>';
      }).join('');
      chips.addEventListener('click', function (e) {
        var b = e.target.closest('.rbm-chip');
        if (!b) return;
        var q = $('rbm-q');
        if (q) q.value = b.getAttribute('data-q');
        window.rbMusicSearch();
      });
    }
    try { RBM.loop = store('loop') || 'all'; RBM.shuffle = store('shuffle') === '1'; } catch (e) { }
    applyLoopUI(); applyShuffleUI();
    renderResults([]);
    paintNote();
  }

  function applyVolume() {
    if (RBM.player) {
      try {
        if (RBM.muted) { if (RBM.player.mute) RBM.player.mute(); }
        else { if (RBM.player.unMute) RBM.player.unMute(); if (RBM.player.setVolume) RBM.player.setVolume(RBM.volume); }
      } catch (e) { }
    }
    var b = $('rbm-mute');
    if (b) b.textContent = RBM.muted ? '🔇' : RBM.volume > 55 ? '🔊' : '🔉';
    var s = $('rbm-vol');
    if (s && +s.value !== RBM.volume) s.value = RBM.volume;
  }

  /* ---------- API YouTube ---------- */
  function loadApi() {
    if (window.YT && window.YT.Player) return Promise.resolve(true);
    if (RBM.apiLoading) {
      return new Promise(function (resolve) {
        var waited = 0;
        var t = setInterval(function () {
          waited += 120;
          if (window.YT && window.YT.Player) { clearInterval(t); resolve(true); }
          else if (waited > 9000) { clearInterval(t); resolve(false); }
        }, 120);
      });
    }
    RBM.apiLoading = true;
    return new Promise(function (resolve) {
      var done = false;
      var finish = function (ok) { if (done) return; done = true; resolve(ok); };
      window.onYouTubeIframeAPIReady = function () { finish(true); };
      var s = document.createElement('script');
      s.src = 'https://www.youtube.com/iframe_api';
      s.async = true;
      s.onerror = function () { RBM.apiFailed = true; finish(false); };
      document.head.appendChild(s);
      setTimeout(function () { finish(!!(window.YT && window.YT.Player)); }, 9000);
    });
  }

  function mount() {
    build();
    return loadApi().then(function (ok) {
      if (!ok || !(window.YT && window.YT.Player)) {
        showLoading('Pemutar YouTube tidak bisa dimuat. Periksa koneksi atau pemblokir iklan, lalu tekan tombol muat ulang.');
        note('Pemutar YouTube gagal dimuat. <button type="button" class="rbm-link" onclick="rbMusicReload()">Muat ulang pemutar</button> atau buka <a href="https://www.youtube.com" target="_blank" rel="noopener">youtube.com</a>.');
        return;
      }
      if (RBM.player) return;
      try {
        RBM.player = new window.YT.Player('rbm-player', {
          height: '100%', width: '100%', videoId: '',
          playerVars: {
            autoplay: 0, controls: 0, rel: 0, playsinline: 1,
            modestbranding: 1, iv_load_policy: 3, disablekb: 1, fs: 0, origin: location.origin
          },
          events: {
            onReady: function () {
              RBM.ready = true;
              applyVolume();
              hideLoading();
              var p = RBM.pending;
              RBM.pending = null;
              if (p) play(p.id, p.title);
            },
            onStateChange: function (e) {
              var st = e.data;
              RBM.playing = st === 1;
              paintPlay();
              if (st === 1) { hideLoading(); syncMeta(); startTimer(); }
              if (st === 2) { stopTimer(); }
              if (st === 0) { stopTimer(); onEnded(); }
              if (st === 5) { showLoading('Memuat video…'); }
            },
            onError: function (e) {
              hideLoading();
              stopTimer();
              RBM.playing = false;
              paintPlay();
              var code = e && e.data;
              var msg = code === 101 || code === 150
                ? 'Video ini melarang pemutaran di luar YouTube. Pilih hasil lain.'
                : code === 100 ? 'Video tidak tersedia atau sudah dihapus.'
                  : 'Video ini tidak bisa diputar di web. Pilih hasil lain atau tempel tautan yang berbeda.';
              note(msg);
            }
          }
        });
      } catch (e) {
        note('Pemutar tidak bisa dibuat: ' + esc((e && e.message) || e));
      }
    });
  }

  function hideLoading() { var l = $('rbm-loading'); if (l) l.style.display = 'none'; }
  function showLoading(t) {
    var l = $('rbm-loading');
    if (l) { l.innerHTML = '<i class="rbm-spin"></i><em>' + esc(t || 'Memuat video…') + '</em>'; l.style.display = 'grid'; }
  }
  function note(html) { RBM.note = html; paintNote(); }
  function paintNote() {
    var n = $('rbm-note');
    if (!n) return;
    if (RBM.note) { n.innerHTML = RBM.note; return; }
    var u = userName();
    n.innerHTML = (u ? 'Masuk sebagai <b>' + esc(u) + '</b>. ' : '') +
      'Spasi = putar/jeda · ← → = geser 5 detik · M = bisukan · L = mode ulang.';
  }
  function paintPlay() {
    var label = RBM.playing ? '⏸' : '▶';
    setText('rbm-play', label);
    setText('rbm-miniplay', label);
    var b = $('rbm-play');
    if (b) b.setAttribute('aria-label', RBM.playing ? 'Jeda' : 'Putar');
    var disc = $('rbm-disc');
    if (disc) disc.classList.toggle('spin', !!RBM.playing);
  }
  function currentItem() { return RBM.queue[RBM.index] || null; }
  function syncMeta() {
    if (!RBM.player || !RBM.player.getVideoData) return;
    var d = RBM.player.getVideoData() || {};
    var cur = currentItem() || {};
    var t = d.title || cur.title || 'Musik YouTube';
    setText('rbm-title', t);
    setText('rbm-sub', d.author || cur.channel || 'YouTube');
    setText('rbm-badge', RBM.playing ? 'Sedang diputar' : 'Siap diputar');
    setText('rbm-minititle', t);
    setText('rbm-minisub', d.author || cur.channel || 'YouTube');
    var art = $('rbm-miniart');
    if (art && cur.id) art.src = cur.thumb || ('https://i.ytimg.com/vi/' + cur.id + '/mqdefault.jpg');
    document.title = RBM.playing ? t + ' · Ruang Belajar' : 'Ruang Belajar';
    paintQueueCount();
  }
  function fmtTime(s) {
    s = Math.max(0, Math.floor(Number(s) || 0));
    var h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    return (h ? h + ':' + String(m).padStart(2, '0') : String(m)) + ':' + String(sec).padStart(2, '0');
  }
  function startTimer() {
    stopTimer();
    RBM.timer = setInterval(function () {
      if (!RBM.player || !RBM.player.getCurrentTime) return;
      var c = 0, d = 0;
      try { c = RBM.player.getCurrentTime() || 0; d = RBM.player.getDuration() || 0; } catch (e) { return; }
      setText('rbm-cur', fmtTime(c));
      setText('rbm-dur', fmtTime(d));
      var sk = $('rbm-seek');
      if (sk && d && document.activeElement !== sk) sk.value = String(Math.round(c / d * 1000));
    }, 800);
  }
  function stopTimer() { if (RBM.timer) { clearInterval(RBM.timer); RBM.timer = 0; } }

  /* ---------- pemutaran ---------- */
  function play(id, title) {
    if (!id) return;
    build();
    open();
    RBM.wantPlay = true;
    if (!RBM.ready) {
      RBM.pending = { id: id, title: title };
      showLoading('Menyiapkan ' + (title || 'video') + '…');
      mount();
      setText('rbm-title', title || 'Musik YouTube');
      setText('rbm-minititle', title || 'Musik YouTube');
      return;
    }
    showLoading('Memuat ' + (title || 'video') + '…');
    setText('rbm-title', title || 'Musik YouTube');
    setText('rbm-sub', 'Menyiapkan…');
    try {
      RBM.player.loadVideoById(id);
    } catch (e) {
      note('Pemutar belum siap. Coba tekan putar lagi.');
      return;
    }
    store('lastId', id);
    store('lastTitle', title || '');
    RBM.playing = true;
    paintPlay();
    setTimeout(function () {
      try { if (RBM.player && RBM.player.playVideo) RBM.player.playVideo(); } catch (e) { }
    }, 260);
  }

  function onEnded() {
    RBM.playing = false;
    paintPlay();
    if (RBM.loop === 'one') {
      try { RBM.player.seekTo(0, true); RBM.player.playVideo(); RBM.playing = true; paintPlay(); } catch (e) { }
      return;
    }
    if (!RBM.queue.length) return;
    if (RBM.queue.length === 1) {
      if (RBM.loop === 'all') { try { RBM.player.seekTo(0, true); RBM.player.playVideo(); } catch (e) { } }
      else note('Lagu selesai. Tekan putar untuk mengulang atau cari lagu lain.');
      return;
    }
    window.rbMusicNext(true);
  }

  function open() {
    build();
    RBM.panel.classList.add('on');
    RBM.panel.classList.remove('min');
    RBM.minimized = false;
    document.documentElement.classList.add('rbm-open');
    document.body.classList.add('rbm-open');
    paintNote();
    paintQueueCount();
    if (!RBM.player) mount();
    var q = $('rbm-q');
    if (q && !RBM.results.length && !q.value) setTimeout(function () { try { q.focus({ preventScroll: true }); } catch (e) { } }, 220);
  }

  function close() {
    if (!RBM.panel) return;
    RBM.panel.classList.remove('on', 'min');
    RBM.minimized = false;
    document.documentElement.classList.remove('rbm-open');
    document.body.classList.remove('rbm-open');
    if (RBM.full) window.rbMusicFull();
  }

  function parseId(s) {
    s = String(s || '').trim();
    if (/^[A-Za-z0-9_-]{11}$/.test(s)) return s;
    var m = /(?:youtu\.be\/|v=|vi=|embed\/|shorts\/|live\/)([A-Za-z0-9_-]{11})/.exec(s);
    return m ? m[1] : '';
  }

  function paintQueueCount() {
    var c = $('rbm-qcount');
    if (c) c.textContent = String(RBM.queue.length);
  }

  function renderResults(items) {
    RBM.results = items || [];
    var box = $('rbm-results');
    if (!box) return;
    if (RBM.view === 'queue') return renderQueue();
    if (!RBM.results.length) {
      box.innerHTML = '<div class="rbm-empty"><b>Mulai dari sini</b><span>Ketik judul lagu, pilih pintasan di atas, atau tempel tautan YouTube.</span></div>';
      return;
    }
    box.innerHTML = RBM.results.map(function (x, i) {
      var cur = currentItem();
      var on = cur && cur.id === x.id;
      return '<button type="button" class="rbm-item' + (on ? ' on' : '') + '" onclick="rbMusicPlayIdx(' + i + ')" title="' + esc(x.title) + '">' +
        '<span class="rbm-art"><img src="' + esc(x.thumb || ('https://i.ytimg.com/vi/' + x.id + '/mqdefault.jpg')) + '" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.style.visibility=\'hidden\'"><i aria-hidden="true">' + (on && RBM.playing ? '⏸' : '▶') + '</i></span>' +
        '<span class="rbm-item-txt"><b>' + esc(x.title) + '</b><small>' + esc(x.channel || 'YouTube') + (x.duration ? ' · ' + esc(x.duration) : '') + '</small></span>' +
        '</button>';
    }).join('');
    box.scrollTop = 0;
  }

  function renderQueue() {
    var box = $('rbm-results');
    if (!box) return;
    if (!RBM.queue.length) {
      box.innerHTML = '<div class="rbm-empty"><b>Antrean kosong</b><span>Putar satu lagu dari hasil pencarian; lagu lain otomatis masuk antrean.</span></div>';
      return;
    }
    box.innerHTML = RBM.queue.map(function (x, i) {
      var on = i === RBM.index;
      return '<div class="rbm-item' + (on ? ' on' : '') + '">' +
        '<button type="button" class="rbm-art" onclick="rbMusicQueuePlay(' + i + ')" aria-label="Putar ' + esc(x.title) + '">' +
        '<img src="' + esc(x.thumb || ('https://i.ytimg.com/vi/' + x.id + '/mqdefault.jpg')) + '" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.style.visibility=\'hidden\'"><i aria-hidden="true">' + (on && RBM.playing ? '⏸' : '▶') + '</i></button>' +
        '<button type="button" class="rbm-item-txt" onclick="rbMusicQueuePlay(' + i + ')"><b>' + esc(x.title) + '</b><small>' + esc(x.channel || 'YouTube') + (on ? ' · sedang diputar' : '') + '</small></button>' +
        '<button type="button" class="rbm-btn tiny" onclick="rbMusicQueueDrop(' + i + ')" aria-label="Hapus dari antrean" title="Hapus dari antrean">✕</button>' +
        '</div>';
    }).join('');
  }

  function searchError(q, msg) {
    renderResults([]);
    var box = $('rbm-results');
    if (box) {
      box.innerHTML = '<div class="rbm-empty"><b>Pencarian belum berhasil</b><span>' + esc(msg) + '</span></div>' +
        '<a class="rbm-ext" href="https://www.youtube.com/results?search_query=' + encodeURIComponent(q) + '" target="_blank" rel="noopener">Buka pencarian “' + esc(q) + '” di YouTube ↗</a>';
    }
    note(esc(msg));
  }

  /* ---------- jendela ---------- */
  window.rbMusicOpen = function () { open(); };
  window.rbMusicClose = close;
  window.rbMusicMin = function () {
    if (!RBM.panel) return;
    RBM.minimized = !RBM.minimized;
    RBM.panel.classList.toggle('min', RBM.minimized);
    if (RBM.minimized) {
      document.documentElement.classList.remove('rbm-open');
      document.body.classList.remove('rbm-open');
      syncMeta();
    } else {
      document.documentElement.classList.add('rbm-open');
      document.body.classList.add('rbm-open');
    }
  };
  window.rbMusicFull = function () {
    if (!RBM.panel) return;
    RBM.full = !RBM.full;
    RBM.panel.classList.toggle('full', RBM.full);
    var b = $('rbm-fsbtn');
    if (b) { b.textContent = RBM.full ? '⤡' : '⛶'; b.setAttribute('title', RBM.full ? 'Keluar layar penuh' : 'Layar penuh'); }
    try {
      if (RBM.full) { if (RBM.panel.requestFullscreen) RBM.panel.requestFullscreen().catch(function () { }); }
      else if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(function () { });
    } catch (e) { }
  };
  window.rbMusicReload = function () {
    try { if (RBM.player && RBM.player.destroy) RBM.player.destroy(); } catch (e) { }
    RBM.player = null; RBM.ready = false;
    var host = $('rbm-player');
    if (host) host.innerHTML = '';
    showLoading('Menyiapkan pemutar…');
    mount();
  };
  window.rbMusicView = function (v) {
    RBM.view = v === 'queue' ? 'queue' : 'results';
    var a = $('rbm-tabres'), b = $('rbm-tabqueue');
    if (a) { a.classList.toggle('on', RBM.view === 'results'); a.setAttribute('aria-selected', String(RBM.view === 'results')); }
    if (b) { b.classList.toggle('on', RBM.view === 'queue'); b.setAttribute('aria-selected', String(RBM.view === 'queue')); }
    if (RBM.view === 'queue') renderQueue(); else renderResults(RBM.results);
  };

  /* ---------- kontrol ---------- */
  window.rbMusicToggle = function () {
    if (!RBM.player || !RBM.ready) { build(); mount(); return; }
    try {
      if (RBM.playing) { RBM.player.pauseVideo(); RBM.playing = false; }
      else { RBM.player.playVideo(); RBM.playing = true; }
    } catch (e) { note('Pemutar belum siap.'); }
    paintPlay();
  };
  window.rbMusicStop = function () {
    try { if (RBM.player && RBM.player.stopVideo) RBM.player.stopVideo(); } catch (e) { }
    RBM.playing = false;
    RBM.wantPlay = false;
    stopTimer();
    paintPlay();
    setText('rbm-cur', '0:00');
    setText('rbm-dur', '0:00');
    var s = $('rbm-seek'); if (s) s.value = 0;
    hideLoading();
    document.title = 'Ruang Belajar';
    note('Musik dihentikan. Tekan putar untuk melanjutkan lagu yang sama.');
  };
  window.rbMusicNext = function (auto) {
    if (!RBM.queue.length) { if (!auto) note('Antrean masih kosong. Cari lagu dulu.'); return; }
    if (RBM.queue.length === 1) {
      if (RBM.loop === 'all') { try { RBM.player.seekTo(0, true); RBM.player.playVideo(); } catch (e) { } return; }
      if (!auto) note('Antrean hanya berisi satu lagu. Tambah lagu lain agar bisa lanjut.');
      return;
    }
    if (RBM.shuffle) {
      var n = RBM.index;
      while (n === RBM.index && RBM.queue.length > 1) n = Math.floor(Math.random() * RBM.queue.length);
      RBM.index = n;
    } else {
      RBM.index = (RBM.index + 1) % RBM.queue.length;
    }
    var x = RBM.queue[RBM.index];
    play(x.id, x.title);
    if (RBM.view === 'queue') renderQueue();
  };
  window.rbMusicPrev = function () {
    if (!RBM.queue.length) { note('Antrean masih kosong. Cari lagu dulu.'); return; }
    if (RBM.queue.length === 1) { note('Antrean hanya berisi satu lagu.'); return; }
    RBM.index = (RBM.index - 1 + RBM.queue.length) % RBM.queue.length;
    var x = RBM.queue[RBM.index];
    play(x.id, x.title);
    if (RBM.view === 'queue') renderQueue();
  };
  window.rbMusicPlayIdx = function (i) {
    var x = RBM.results[i];
    if (!x) return;
    RBM.queue = RBM.results.map(function (y) { return { id: y.id, title: y.title, channel: y.channel, thumb: y.thumb, duration: y.duration }; });
    RBM.index = i;
    play(x.id, x.title);
    paintQueueCount();
    renderResults(RBM.results);
  };
  window.rbMusicQueuePlay = function (i) {
    var x = RBM.queue[i];
    if (!x) return;
    RBM.index = i;
    play(x.id, x.title);
    renderQueue();
  };
  window.rbMusicQueueDrop = function (i) {
    if (!RBM.queue[i]) return;
    var wasCur = i === RBM.index;
    RBM.queue.splice(i, 1);
    if (wasCur) RBM.index = Math.max(0, Math.min(RBM.index, RBM.queue.length - 1));
    else if (i < RBM.index) RBM.index--;
    paintQueueCount();
    if (!RBM.queue.length) { RBM.index = -1; renderQueue(); return; }
    renderQueue();
  };
  window.rbMusicMute = function () {
    RBM.muted = !RBM.muted;
    applyVolume();
  };
  window.rbMusicLoop = function () {
    RBM.loop = LOOP_NEXT[RBM.loop] || 'all';
    store('loop', RBM.loop);
    applyLoopUI();
  };
  function applyLoopUI() {
    var b = $('rbm-loopbtn');
    if (!b) return;
    var map = { all: ['🔁', 'Ulangi semua lagu di antrean', 'on'], one: ['🔂', 'Ulangi lagu ini terus', 'one'], off: ['➡', 'Tidak diulang', ''] };
    var v = map[RBM.loop] || map.all;
    b.textContent = v[0];
    b.title = 'Ulangi: ' + v[1];
    b.setAttribute('aria-label', v[1]);
    b.classList.toggle('on', RBM.loop !== 'off');
    b.classList.toggle('one', RBM.loop === 'one');
  }
  window.rbMusicShuffle = function () {
    RBM.shuffle = !RBM.shuffle;
    store('shuffle', RBM.shuffle ? '1' : '0');
    applyShuffleUI();
    note(RBM.shuffle ? 'Urutan acak aktif.' : 'Urutan acak nonaktif.');
  };
  function applyShuffleUI() {
    var b = $('rbm-shufbtn');
    if (b) b.classList.toggle('on', !!RBM.shuffle);
  }

  window.rbMusicSearch = function () {
    var inp = $('rbm-q');
    if (!inp) return;
    var q = String(inp.value || '').trim();
    if (!q) { note('Tulis judul lagu atau tempel tautan YouTube.'); inp.focus(); return; }
    var id = parseId(q);
    if (id) {
      RBM.queue = [{ id: id, title: 'Video YouTube', channel: '' }];
      RBM.index = 0;
      paintQueueCount();
      play(id, 'Video YouTube');
      note('Memutar tautan langsung.');
      return;
    }
    if (RBM.searchBusy) return;
    if (RBM.view === 'queue') window.rbMusicView('results');
    RBM.searchBusy = true;
    note('Mencari “' + esc(q) + '”…');
    var box = $('rbm-results');
    if (box) box.innerHTML = '<div class="rbm-empty"><i class="rbm-spin"></i> Mencari di YouTube…</div>';

    token().then(function (tk) {
      return fetch('/api/yt?q=' + encodeURIComponent(q), {
        headers: { Authorization: 'Bearer ' + tk },
        credentials: 'same-origin'
      }).then(function (r) {
        return r.text().then(function (txt) {
          var j = null;
          try { j = JSON.parse(txt); } catch (e) { }
          return { status: r.status, j: j, txt: txt };
        });
      });
    }).then(function (res) {
      RBM.searchBusy = false;
      if (res.status === 401 || res.status === 403) {
        searchError(q, (res.j && res.j.error) || 'Sesi login tidak valid. Muat ulang halaman lalu masuk lagi.');
        return;
      }
      if (!res.j) {
        searchError(q, 'Server pencarian tidak menjawab dengan benar (HTTP ' + res.status + ').');
        return;
      }
      if (!res.j.ok) {
        searchError(q, res.j.error || 'Pencarian gagal.');
        return;
      }
      renderResults(res.j.items || []);
      if (!(res.j.items || []).length) { searchError(q, 'Tidak ada video yang cocok.'); return; }
      store('lastQuery', q);
      note((res.j.source === 'youtube-api' ? 'Hasil YouTube Data API' : 'Hasil pencarian YouTube') +
        ' · ' + res.j.items.length + ' video. Tekan salah satu untuk memutar.');
    }).catch(function (e) {
      RBM.searchBusy = false;
      var m = String((e && e.message) || e);
      if (/belum masuk/i.test(m)) searchError(q, m);
      else searchError(q, 'Pencarian gagal: ' + m);
    });
  };

  document.addEventListener('fullscreenchange', function () {
    if (!document.fullscreenElement && RBM.full) {
      RBM.full = false;
      if (RBM.panel) RBM.panel.classList.remove('full');
      var b = $('rbm-fsbtn'); if (b) b.textContent = '⛶';
    }
  });
  document.addEventListener('keydown', function (e) {
    if (!RBM.panel || !RBM.panel.classList.contains('on')) return;
    var tag = (e.target && e.target.tagName || '').toLowerCase();
    var typing = tag === 'input' || tag === 'textarea' || tag === 'select';
    if (e.key === 'Escape') {
      if (RBM.full) { e.preventDefault(); window.rbMusicFull(); }
      else if (!typing) { e.preventDefault(); close(); }
      return;
    }
    if (typing) return;
    if (e.code === 'Space') { e.preventDefault(); window.rbMusicToggle(); }
    else if (e.key === 'ArrowRight' && RBM.player) { try { RBM.player.seekTo((RBM.player.getCurrentTime() || 0) + 5, true); } catch (x) { } }
    else if (e.key === 'ArrowLeft' && RBM.player) { try { RBM.player.seekTo(Math.max(0, (RBM.player.getCurrentTime() || 0) - 5), true); } catch (x) { } }
    else if (e.key === 'm' || e.key === 'M') window.rbMusicMute();
    else if (e.key === 'l' || e.key === 'L') window.rbMusicLoop();
  });

  document.addEventListener('DOMContentLoaded', function () {
    build();
    var last = store('lastId');
    if (last && /^[A-Za-z0-9_-]{11}$/.test(last)) {
      RBM.queue = [{ id: last, title: store('lastTitle') || 'Terakhir diputar', channel: '' }];
      RBM.index = 0;
      setText('rbm-title', store('lastTitle') || 'Terakhir diputar');
      setText('rbm-sub', 'Tekan ▶ untuk melanjutkan');
      setText('rbm-minititle', store('lastTitle') || 'Terakhir diputar');
      setText('rbm-minisub', 'Tekan ▶ untuk melanjutkan');
      paintQueueCount();
      var art = $('rbm-miniart');
      if (art) art.src = 'https://i.ytimg.com/vi/' + last + '/mqdefault.jpg';
    }
    var q = store('lastQuery');
    if (q) { var f = $('rbm-q'); if (f) f.value = q; }
    renderResults([]);
  });
})();
