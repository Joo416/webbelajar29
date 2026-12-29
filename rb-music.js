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
    panel: null, mini: null, player: null, ready: false, apiLoading: false, apiFailed: false,
    queue: [], index: -1, playing: false, pending: null,
    volume: 70, muted: false, timer: 0, results: [], note: '',
    minimized: false, full: false, searchBusy: false, wantPlay: false,
    loop: 'all', shuffle: false, rate: 1,
    resumeTo: 0, cinema: false, playerOpen: true, kbIdx: -1,
    seekOnPlay: 0, loading: false, mounting: null,
    quality: 'auto', autoHide: true, openedOnce: false
  };
  var CHIPS = ['Lofi belajar', 'Jazz santai', 'Piano fokus', 'Suara hujan', 'Instrumental', 'Musik tidur'];
  var LOOP_NEXT = { all: 'one', one: 'off', off: 'all' };
  /* Kualitas video: pilihan pengguna → nilai YouTube IFrame API. */
  var QUALITY_MAP = { '480': 'large', '720': 'hd720', '1080': 'hd1080' };
  var QUALITY_LABEL = { highres: 'HDR', hd2160: '2160p', hd1440: '1440p', hd1080: '1080p', hd720: '720p', large: '480p', medium: '360p', small: '240p', tiny: '144p' };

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

  /* ---------- favorit (Firestore + antrean unggah) ----------
     Logika gabung/tombstone ada di rb-fav.js (RBFav) agar bisa diuji di Node.
     Setiap perubahan lokal ditandai `pending` lalu dikirim ke Firestore; lagu
     yang dihapus disimpan sebagai tombstone (deleted:true), bukan dibuang,
     supaya tidak muncul lagi dari perangkat lain. */
  var FAV = { list: [], loaded: false, uid: '', err: '', t: 0, flushing: null, dirty: false, q: '' };
  var FV = window.RBFav;
  function favDb() {
    try { if (window.firebase && window.firebase.firestore) return window.firebase.firestore(); } catch (e) { }
    return null;
  }
  function favUid() { var u = curUser(); return (u && u.uid) || ''; }
  function favKey(uid) { return 'rbmfav_' + (uid || 'tamu'); }
  function favRead(key) {
    if (!FV) return [];
    try { return FV.clean(JSON.parse(localStorage.getItem(key) || '[]')); } catch (e) { return []; }
  }
  function favWrite(key, list) {
    if (!FV) return;
    try { localStorage.setItem(key, JSON.stringify(FV.clean(list))); } catch (e) { }
  }
  /* Favorit selalu urut A–Z (judul, lalu kanal) agar mudah dicari. */
  function favSort(a, b) {
    var ta = String(a.title || '').toLocaleLowerCase('id'), tb = String(b.title || '').toLocaleLowerCase('id');
    try {
      var c = ta.localeCompare(tb, 'id', { sensitivity: 'base', numeric: true });
      if (c) return c;
      var ca = String(a.channel || '').toLocaleLowerCase('id'), cb = String(b.channel || '').toLocaleLowerCase('id');
      c = ca.localeCompare(cb, 'id', { sensitivity: 'base' });
      if (c) return c;
    } catch (e) { if (ta < tb) return -1; if (ta > tb) return 1; }
    return String(a.id).localeCompare(String(b.id));
  }
  function normTxt(s) {
    return String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  }
  /* Cocokkan sebagian judul tanpa menulis lengkap: tiap kata kunci cukup muncul
     sebagai potongan kata, atau sebagai singkatan huruf berurutan
     (mis. "bgs" cocok dengan "Bagaikan Langit"). */
  function fuzzyWord(word, hay, compact) {
    if (!word) return true;
    if (hay.indexOf(word) >= 0) return true;
    if (compact.indexOf(word) >= 0) return true;
    if (word.length >= 2) {
      var p = 0;
      for (var i = 0; i < hay.length && p < word.length; i++) if (hay[i] === word[p]) p++;
      if (p === word.length) return true;
    }
    return false;
  }
  function favMatch(x, q) {
    var words = normTxt(q).split(' ').filter(Boolean);
    if (!words.length) return true;
    var hay = normTxt((x && x.title || '') + ' ' + (x && x.channel || ''));
    var compact = hay.replace(/ /g, '');
    for (var i = 0; i < words.length; i++) if (!fuzzyWord(words[i], hay, compact)) return false;
    return true;
  }
  function favVisible() {
    var out = [];
    for (var i = 0; i < FAV.list.length; i++) if (favMatch(FAV.list[i], FAV.q)) out.push({ x: FAV.list[i], i: i });
    return out;
  }
  function favSet(list) {
    if (!FV) return;
    FAV.list = FV.active(list).slice().sort(favSort);
    paintFav();
    renderFav();
  }
  function favHas(id) {
    if (!id) return false;
    for (var i = 0; i < FAV.list.length; i++) if (FAV.list[i].id === id) return true;
    return false;
  }
  function paintFav() {
    var cur = currentItem(), on = !!(cur && favHas(cur.id));
    ['rbm-fav', 'rbm-minifav'].forEach(function (id) {
      var b = $(id); if (!b) return;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.setAttribute('aria-label', on ? 'Hapus lagu ini dari favorit' : 'Simpan lagu ini ke favorit');
      b.title = on ? 'Hapus dari favorit' : 'Simpan ke favorit';
      var s = b.querySelector('span');
      if (s) s.textContent = on ? '♥' : '♡';
    });
    var c = $('rbm-favcount');
    if (c) c.textContent = FAV.q ? favVisible().length + '/' + FAV.list.length : String(FAV.list.length);
  }
  function favLoad() {
    if (!FV) return Promise.resolve([]);
    var fs = favDb(), uid = favUid(), key = favKey(uid);
    /* Cache hanya berlaku untuk akun yang sama: sesi login bisa berubah setelah
       halaman dimuat, dan saat itu favorit tamu harus ikut dimigrasikan. */
    if (FAV.loaded && FAV.uid === uid && Date.now() - (FAV.t || 0) < 60000) { paintFav(); return Promise.resolve(FAV.list); }
    FAV.uid = uid;
    var list = favRead(key);
    if (uid) {
      /* favorit yang dibuat sebelum login ikut dipindahkan ke akun */
      var guest = favRead('rbmfav_tamu');
      if (guest.length) {
        list = FV.migrateGuest(guest, list, Date.now());
        favWrite(key, list);
        try { localStorage.removeItem('rbmfav_tamu'); } catch (e) { }
      }
    }
    favSet(list);
    FAV.loaded = true; FAV.t = Date.now();
    if (!fs || !uid) return Promise.resolve(FAV.list);

    return fs.collection('favorit').where('uid', '==', uid).limit(200).get().then(function (snap) {
      var server = snap.docs.map(function (d) {
        var x = d.data() || {};
        /* dokumen lama mungkin tidak menyimpan videoId; id dokumen = uid + '_' + videoId */
        var vid = x.videoId || String(d.id || '').split('_').pop();
        return {
          id: vid, title: x.title, channel: x.channel, thumb: x.thumb,
          deleted: x.deleted === true,
          at: x.updatedAt && x.updatedAt.toMillis ? x.updatedAt.toMillis() : 0
        };
      });
      list = FV.merge(list, server);
      favWrite(key, list);
      favSet(list);
      return favFlush(fs, uid, key);
    }, function (e) {
      FAV.err = String((e && e.message) || e);
      note('Favorit belum bisa dibaca dari database (' + esc(FAV.err) + '). Perubahan tetap tersimpan di perangkat ini dan dikirim saat tersambung lagi.');
      return favFlush(fs, uid, key);
    });
  }
  /* Kirim semua rekaman yang masih pending. Bila perubahan baru masuk saat
     pengiriman berjalan, jalankan sekali lagi (tanpa berputar tanpa henti). */
  function favFlush(fs, uid, key) {
    if (FAV.flushing) { FAV.dirty = true; return FAV.flushing; }
    var todo = FV.pending(favRead(key));
    if (!todo.length) return Promise.resolve(FAV.list);
    var job = Promise.all(todo.map(function (r) {
      var ref = fs.collection('favorit').doc(uid + '_' + r.id);
      return ref.set({
        uid: uid,
        videoId: r.id,
        title: r.title,
        channel: r.channel,
        thumb: r.thumb,
        deleted: !!r.deleted,
        updatedAt: window.firebase.firestore.FieldValue.serverTimestamp()
      }, { merge: true }).then(function () { return r.id; }, function () { return null; });
    })).then(function (ids) {
      var ok = ids.filter(Boolean);
      favWrite(key, FV.synced(favRead(key), ok));
      favSet(favRead(key));
      if (ok.length < todo.length) note('Sebagian favorit belum terkirim ke database; akan dicoba lagi nanti.');
      FAV.flushing = null;
      if (FAV.dirty) { FAV.dirty = false; return favFlush(fs, uid, key); }
      return FAV.list;
    });
    FAV.flushing = job;
    return job;
  }
  function favToggle(id, meta) {
    if (!FV) return;
    var key = favKey(favUid()), list = FV.toggle(favRead(key), id, meta, Date.now());
    favWrite(key, list);
    favSet(list);
    var fs = favDb(), uid = favUid();
    if (!fs || !uid) {
      note('Favorit tersimpan di perangkat ini. Setelah masuk, favorit ini otomatis diunggah ke akunmu.');
      return;
    }
    favFlush(fs, uid, key).then(function () {
      note(favHas(id) ? 'Disimpan ke favorit (tersimpan di akunmu).' : 'Dihapus dari favorit.');
    });
  }

  /* ---------- kerangka panel ---------- */
  function build() {
    if (RBM.panel) return;
    var viz = '';
    for (var bi = 0; bi < 12; bi++) viz += '<i style="animation-delay:' + (-bi * 0.1).toFixed(2) + 's"></i>';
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
            '<button type="button" class="rbm-ico play" id="rbm-headplay" onclick="rbMusicToggle()" aria-label="Putar atau jeda" title="Putar / jeda">▶</button>' +
            '<button type="button" class="rbm-ico fav" id="rbm-fav" onclick="rbMusicFav()" aria-label="Simpan lagu ini ke favorit" aria-pressed="false" title="Simpan ke favorit"><span>♡</span></button>' +
            '<button type="button" class="rbm-ico" onclick="rbMusicMin()" aria-label="Kecilkan" title="Kecilkan jadi bilah mini">—</button>' +
            '<button type="button" class="rbm-ico" id="rbm-cinemabtn" onclick="rbMusicCinema()" aria-pressed="false" aria-label="Mode bioskop" title="Mode bioskop">🎬</button>' +
            '<button type="button" class="rbm-ico" id="rbm-fsbtn" onclick="rbMusicFull()" aria-label="Layar penuh" title="Layar penuh">⛶</button>' +
            '<button type="button" class="rbm-ico danger" onclick="rbMusicClose()" aria-label="Tutup" title="Tutup">✕</button>' +
          '</div>' +
        '</header>' +
        '<div class="rbm-body">' +
          '<div class="rbm-player-zone" id="rbm-zone">' +
          '<div class="rbm-3d" id="rbm-3d" aria-hidden="true">' +
            '<div class="rbm-3d-aura"></div>' +
            '<div class="rbm-3d-notes"><i>♪</i><i>♫</i><i>♪</i><i>♬</i></div>' +
            '<div class="rbm-3d-ring"></div>' +
            '<div class="rbm-3d-disc"><div class="rbm-3d-art" id="rbm-3d-art"></div><span></span></div>' +
            '<div class="rbm-3d-eq"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>' +
          '</div>' +
          '<div class="rbm-stage">' +
            '<div class="rbm-frame"><div id="rbm-player"></div>' +
              '<div class="rbm-fshit" id="rbm-fshit" aria-hidden="true"></div>' +
              '<span class="rbm-qbadge" id="rbm-qnow" aria-hidden="true"></span>' +
              '<div class="rbm-skel" id="rbm-loading"><i class="rbm-spin"></i><em>Menyiapkan pemutar…</em></div>' +
            '</div>' +
          '</div>' +
          '<div class="rbm-progress">' +
            '<input id="rbm-seek" type="range" min="0" max="1000" value="0" step="1" aria-label="Posisi lagu">' +
            '<div class="rbm-times"><span id="rbm-cur">0:00</span><span id="rbm-dur">0:00</span></div>' +
          '</div>' +
          '<div class="rbm-vizwrap">' +
            '<div class="rbm-viz" id="rbm-viz" aria-hidden="true"><canvas id="rbm-canvas" class="rbm-canvas"></canvas><div class="rbm-bars">' + viz + '</div></div>' +
            '<button type="button" class="rbm-vizbtn" id="rbm-soundbtn" onclick="rbMusicSound()" aria-pressed="false" title="Aktifkan animasi yang mengikuti suara asli (browser minta izin berbagi audio tab ini)">🎚 Reaktif suara</button>' +
          '</div>' +
          '<div class="rbm-controls">' +
            '<div class="rbm-transport">' +
              '<button type="button" class="rbm-btn" onclick="rbMusicPrev()" aria-label="Lagu sebelumnya" title="Lagu sebelumnya">⏮</button>' +
              '<button type="button" class="rbm-btn rbm-skip" onclick="rbMusicSeek(-5)" aria-label="Mundur 5 detik" title="Mundur 5 detik (←)">-5s</button>' +
              '<button type="button" class="rbm-btn main" id="rbm-play" onclick="rbMusicToggle()" aria-label="Putar atau jeda" title="Putar / jeda">▶</button>' +
              '<button type="button" class="rbm-btn rbm-skip" onclick="rbMusicSeek(5)" aria-label="Maju 5 detik" title="Maju 5 detik (→)">+5s</button>' +
              '<button type="button" class="rbm-btn" onclick="rbMusicNext()" aria-label="Lagu berikutnya" title="Lagu berikutnya">⏭</button>' +
            '</div>' +
            '<div class="rbm-vol">' +
              '<button type="button" class="rbm-vol-ico" id="rbm-mute" onclick="rbMusicMute()" aria-label="Bisukan" title="Bisukan suara"> 🔊</button>' +
              '<input id="rbm-vol" type="range" min="0" max="100" value="70" aria-label="Volume">' +
            '</div>' +
          '</div>' +
          '<div class="rbm-modes" role="group" aria-label="Mode pemutaran">' +
            '<button type="button" class="rbm-mode" id="rbm-loopbtn" onclick="rbMusicLoop()" aria-label="Mode ulang" aria-pressed="true" title="Ulangi"><span class="rbm-mode-ic" id="rbm-loopic">🔁</span><span class="rbm-mode-tx" id="rbm-looptxt">Ulangi semua</span></button>' +
            '<button type="button" class="rbm-mode" id="rbm-shufbtn" onclick="rbMusicShuffle()" aria-label="Putar acak" aria-pressed="false" title="Putar acak"><span class="rbm-mode-ic">🔀</span><span class="rbm-mode-tx" id="rbm-shuftxt">Acak: mati</span></button>' +
            '<button type="button" class="rbm-mode" id="rbm-ratebtn" onclick="rbMusicRate()" aria-label="Kecepatan putar" title="Kecepatan putar"><span class="rbm-mode-ic">⏩</span><span class="rbm-mode-tx" id="rbm-ratetxt">Kecepatan 1×</span></button>' +
            '<label class="rbm-qwrap" title="Kualitas video (dibatasi YouTube sesuai koneksi dan ukuran pemutar)"><span class="rbm-mode-ic" aria-hidden="true">🎞</span><select id="rbm-quality" class="rbm-qsel" aria-label="Kualitas video" onchange="rbMusicQuality(this.value)"><option value="auto">Otomatis</option><option value="480">480p</option><option value="720">720p</option><option value="1080">1080p</option></select></label>' +
            '<button type="button" class="rbm-mode" id="rbm-autohide" onclick="rbMusicAutoHide()" aria-pressed="true" title="Di layar penuh, kontrol hilang sendiri setelah beberapa detik"><span class="rbm-mode-ic">👁</span><span class="rbm-mode-tx" id="rbm-autohidetx">Kontrol: otomatis</span></button>' +
          '</div>' +
          '<button type="button" class="rbm-fold" id="rbm-fold" onclick="rbMusicPlayer()" aria-expanded="true">Sembunyikan video</button>' +
          '</div>' +
          '<div class="rbm-library" id="rbm-library">' +
            '<section class="rbm-col rbm-col-search" aria-label="Pencarian lagu">' +
              '<div class="rbm-col-head"><h4>🔎 Cari lagu</h4><span class="rbm-col-count" id="rbm-rescount">0</span></div>' +
              '<form class="rbm-find" onsubmit="rbMusicSearch();return false">' +
                '<input id="rbm-q" type="search" autocomplete="off" spellcheck="false" placeholder="Cari lagu, artis, atau tempel tautan YouTube">' +
                '<button type="submit" class="rbm-go" aria-label="Cari lagu">Cari</button>' +
              '</form>' +
              '<div class="rbm-chips" id="rbm-chips"></div>' +
              '<div class="rbm-list" id="rbm-results" role="list" aria-label="Hasil pencarian, sampai 20 kandidat"></div>' +
            '</section>' +
            '<section class="rbm-col rbm-col-fav" aria-label="Lagu favorit">' +
              '<div class="rbm-col-head"><h4>♥ Favorit <small>A–Z</small></h4><div class="rbm-col-tools"><button type="button" class="rbm-colbtn" onclick="rbMusicFavPlayAll()" title="Putar semua lagu favorit">▶ Putar</button><span class="rbm-col-count" id="rbm-favcount">0</span></div></div>' +
              '<div class="rbm-favfind">' +
                '<input id="rbm-favq" type="search" autocomplete="off" spellcheck="false" placeholder="Cari favorit, cukup sebagian judul" aria-label="Cari di favorit" oninput="rbMusicFavFilter()">' +
                '<button type="button" class="rbm-clear" id="rbm-favclear" onclick="rbMusicFavClear()" aria-label="Bersihkan pencarian favorit" title="Bersihkan">✕</button>' +
              '</div>' +
              '<div class="rbm-list" id="rbm-favlist" role="list" aria-label="Daftar favorit urut A sampai Z"></div>' +
            '</section>' +
            '<section class="rbm-col rbm-col-queue" aria-label="Antrean lagu">' +
              '<div class="rbm-col-head"><h4>📋 Antrean</h4><div class="rbm-col-tools"><button type="button" class="rbm-colbtn" onclick="rbMusicQueueClear()" title="Kosongkan antrean">Bersihkan</button><span class="rbm-col-count" id="rbm-qcount">0</span></div></div>' +
              '<div class="rbm-list" id="rbm-queue" role="list" aria-label="Antrean"></div>' +
            '</section>' +
            '<div class="rbm-foot" id="rbm-note"></div>' +
          '</div>' +
        '</div>' +
      '</div>';
    document.body.appendChild(wrap);
    RBM.panel = wrap;
    /* Wadah video berubah ukuran (layar penuh, putar layar, ganti kualitas):
       skala iframe ikut dihitung ulang agar gambar selalu pas. */
    if (window.ResizeObserver) {
      try {
        var frmRO = wrap.querySelector('.rbm-frame');
        if (frmRO) new ResizeObserver(function () { if (RBM.panel && RBM.panel.classList.contains('on')) sizePlayerToFrame(); }).observe(frmRO);
      } catch (e) { }
    }
    /* Bilah mini adalah elemen MANDIRI di luar panel. Saat dikecilkan, panel
       dibuat transparan dan tidak menahan klik (.rbm.min; lihat setMini),
       sementara iframe pemutar tetap berada di viewport agar audio jalan. */
    var mini = document.createElement('div');
    mini.id = 'rbMusicMini';
    mini.className = 'rbm-mini';
    mini.setAttribute('role', 'region');
    mini.setAttribute('aria-label', 'Musik dikecilkan');
    mini.innerHTML =
      '<i class="rbm-mini-bar" aria-hidden="true"><i id="rbm-minibar"></i></i>' +
      '<img id="rbm-miniart" alt="" referrerpolicy="no-referrer">' +
      '<div class="rbm-mini-txt"><b id="rbm-minititle">Belum ada lagu</b><span id="rbm-minisub">Tekan cari untuk mulai</span></div>' +
      '<span class="rbm-eq" id="rbm-eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span>' +
      '<button type="button" class="rbm-btn main" id="rbm-miniplay2" onclick="rbMusicToggle()" aria-label="Putar atau jeda" title="Putar / jeda">▶</button>' +
      '<button type="button" class="rbm-btn tiny fav" id="rbm-minifav" onclick="rbMusicFav()" aria-pressed="false" aria-label="Simpan ke favorit" title="Simpan ke favorit"><span>♡</span></button>' +
      '<button type="button" class="rbm-btn tiny" onclick="rbMusicNext()" aria-label="Berikutnya" title="Berikutnya">⏭</button>' +
      '<button type="button" class="rbm-btn tiny" onclick="rbMusicMin()" aria-label="Besarkan" title="Besarkan">⤢</button>';
    document.body.appendChild(mini);
    RBM.mini = mini;
    /* Bilah mini meredup sendiri saat tidak disentuh beberapa lama supaya tidak
       menarik perhatian ketika sedang belajar; sentuhan/hover mengembalikannya. */
    ['pointerenter', 'pointerdown', 'focusin', 'touchstart'].forEach(function (ev) {
      mini.addEventListener(ev, miniIdleStart, { passive: true });
    });
    mediaHandlers();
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
        paintSeek(+this.value / 10);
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
    var rr = parseFloat(store('rate'));
    RBM.rate = RATES.indexOf(rr) >= 0 ? rr : 1;
    applyLoopUI(); applyShuffleUI();     applyRate();
    renderResults([]);
    paintNote();
    /* kualitas video, kontrol otomatis, kanvas visualizer, dan lapisan sentuh layar penuh */
    var cv0 = $('rbm-canvas');
    if (cv0 && cv0.getContext && cv0.getContext('2d')) { var vz0 = $('rbm-viz'); if (vz0) vz0.classList.add('has-cv'); }
    var q0 = String(store('quality') || 'auto');
    RBM.quality = (q0 === 'auto' || QUALITY_MAP[q0]) ? q0 : 'auto';
    paintQualitySelects();
    RBM.autoHide = store('fs_autohide') !== '0';
    applyAutoHideUI();
    paintSoundBtn();
    var hit = $('rbm-fshit');
    if (hit) {
      ['pointermove', 'pointerdown', 'touchstart'].forEach(function (ev) {
        hit.addEventListener(ev, fsReveal, { passive: true });
      });
      hit.addEventListener('dblclick', function () {
        if (RBM.full) window.rbMusicFull();
        else if (RBM.cinema) setCinema(false);
      });
    }
    ['pointermove', 'pointerdown', 'touchstart', 'keydown'].forEach(function (ev) {
      wrap.addEventListener(ev, fsReveal, { passive: true });
    });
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
          waited += 150;
          if (window.YT && window.YT.Player) { clearInterval(t); resolve(true); }
          else if (waited > 10000) { clearInterval(t); RBM.apiLoading = false; resolve(false); }
        }, 150);
      });
    }
    RBM.apiLoading = true;
    RBM.apiFailed = false;
    return new Promise(function (resolve) {
      var done = false;
      var finish = function (ok) {
        if (done) return;
        done = true;
        if (!ok) RBM.apiLoading = false;
        resolve(ok);
      };
      window.onYouTubeIframeAPIReady = function () { finish(true); };
      var s = document.createElement('script');
      s.id = 'rbm-ytapi';
      s.src = 'https://www.youtube.com/iframe_api';
      s.async = true;
      s.onerror = function () { RBM.apiFailed = true; finish(false); };
      document.head.appendChild(s);
      setTimeout(function () { finish(!!(window.YT && window.YT.Player)); }, 10000);
    });
  }

  function mount() {
    build();
    if (RBM.player) return Promise.resolve();
    /* Cegah dua pemutar dibuat bersamaan saat open() dan play() dipanggil
       berurutan sebelum API siap (dua iframe = audio dobel / macet). */
    if (RBM.mounting) return RBM.mounting;
    RBM.mounting = loadApi().then(function (ok) {
      RBM.mounting = null;
      if (RBM.player) return;
      if (!ok || !(window.YT && window.YT.Player)) {
        RBM.loading = false;
        showLoading('Pemutar YouTube tidak bisa dimuat. Periksa koneksi atau pemblokir iklan, lalu tekan tombol muat ulang.');
        note('Pemutar YouTube gagal dimuat. <button type="button" class="rbm-link" onclick="rbMusicReload()">Muat ulang pemutar</button> atau buka <a href="https://www.youtube.com" target="_blank" rel="noopener">youtube.com</a>.');
        return;
      }
      var host = $('rbm-player');
      if (!host) {
        var frame = document.querySelector('#rbMusicPanel .rbm-frame');
        if (frame) {
          host = document.createElement('div');
          host.id = 'rbm-player';
          frame.insertBefore(host, frame.firstChild);
        }
      }
      if (!host) { note('Wadah pemutar tidak ditemukan. Muat ulang halaman.'); return; }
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
              applyRate();
              applyQuality();
              var p = RBM.pending;
              RBM.pending = null;
              if (p) play(p.id, p.title);
              else hideLoading();
            },
            onStateChange: function (e) {
              var st = e.data;
              LOAD.lastState = st;
              /* 1 = diputar, 3 = buffering (tetap dihitung sedang jalan supaya
                 ikon jeda/putar tidak berkedip saat jaringan lambat). */
              RBM.playing = st === 1 || st === 3;
              if (st === 1 || st === 3) RBM.loading = false;
              paintPlay();
              if (st === 1 || st === 3) {
                GUARD.tries = 0; GUARD.warned = false;
                hideLoading(); syncMeta(); startTimer();
                if (st === 1) { flushResumeSeek(); applyQuality(); }
              }
              /* Jeda bisa datang dari browser (halaman disembunyikan), bukan dari
                 pengguna. Selama masih ingin diputar, lanjutkan lagi. */
              if (st === 2) { RBM.loading = false; stopTimer(); syncMeta(); if (RBM.wantPlay) resumeIfStopped(); }
              if (st === 0) { RBM.loading = false; stopTimer(); onEnded(); }
              if (st === 5) {
                /* 5 = video sudah siap tetapi belum diputar (masih memuat).
                   Jangan panggil playVideo di sini; pemutar akan mulai sendiri
                   setelah stream siap. Cukup tampilkan status memuat. */
                if (Date.now() - LOAD.at < LOAD_GRACE) showLoading('Memuat video…');
              }
            },
            onError: function (e) {
              hideLoading();
              stopTimer();
              RBM.loading = false;
              RBM.playing = false;
              paintPlay();
              /* Video tidak bisa diputar: hentikan penjaga agar tidak mencoba
                 memutar ulang tanpa henti. */
              RBM.wantPlay = false;
              guardStop();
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
        RBM.loading = false;
        note('Pemutar tidak bisa dibuat: ' + esc((e && e.message) || e));
      }
    });
    return RBM.mounting;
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
      'Spasi = putar/jeda · ← → = geser 5 detik · M = bisukan · L = mode ulang · F = layar penuh · C = bioskop.';
  }
  /* Bilah geser posisi: bagian yang sudah lewat diberi warna, sisanya tetap
     redup. Tanpa ini semua bilah selalu terlihat penuh sehingga posisi lagu
     tidak terbaca. */
  function paintSeek(pct) {
    var sk = $('rbm-seek');
    if (sk) sk.style.setProperty('--rbm-p', Math.max(0, Math.min(100, Number(pct) || 0)) + '%');
  }
  function paintPlay() {
    var label = RBM.playing ? '⏸' : '▶';
    /* Label status ikut keadaan sebenarnya supaya tidak tertulis "Sedang
       diputar" saat lagu dijeda atau baru siap diputar. */
    var curNow = currentItem() || {};
    var hasTrack = !!(curNow.id || store('lastId'));
    setText('rbm-badge', RBM.loading ? 'Memuat video…' : RBM.playing ? 'Sedang diputar' : hasTrack ? 'Siap diputar' : 'Musik Belajar');
    /* Ikon harus sama di header, bilah mini, dan tombol utama. Dulu tombol di
       bilah mini tidak punya id sehingga selalu menampilkan ▶ walau lagu jalan. */
    setText('rbm-play', label);
    setText('rbm-headplay', label);
    setText('rbm-miniplay2', label);
    ['rbm-play', 'rbm-headplay', 'rbm-miniplay2'].forEach(function (id) {
      var b = $(id);
      if (b) b.setAttribute('aria-label', RBM.playing ? 'Jeda' : 'Putar');
    });
    var disc = $('rbm-disc');
    if (disc) disc.classList.toggle('spin', !!RBM.playing);
    if (RBM.panel) RBM.panel.classList.toggle('playing', !!RBM.playing);
    if (RBM.mini) {
      RBM.mini.classList.toggle('playing', !!RBM.playing);
      if (!RBM.playing) RBM.mini.classList.remove('idle');
    }
    vizSync();
    syncMediaSession();
  }
  /* Selaraskan ikon dengan keadaan pemutar yang sebenarnya (bukan tebakan). */
  function syncPlaying() {
    try {
      if (RBM.player && RBM.player.getPlayerState) {
        var st = RBM.player.getPlayerState();
        if (st === 1 || st === 2 || st === 3 || st === 0 || st === 5) {
          /* 3 = buffering: tetap dihitung sedang berjalan agar ikon tidak berkedip */
          RBM.playing = st === 1 || st === 3;
          if (st === 1) RBM.loading = false;
          paintPlay();
        }
      }
    } catch (e) { }
  }
  function currentItem() { return RBM.queue[RBM.index] || null; }
  /* Visual 3D: sampul lagu yang sedang diputar menjadi piringan berputar.
     Hanya bergerak saat RBM.playing aktif (diatur kelas .playing di panel). */
  function sync3D() {
    var cur = currentItem() || {};
    var id = cur.id || store('lastId') || '';
    var art = $('rbm-3d-art');
    if (art && id) {
      var img = cur.thumb || ('https://i.ytimg.com/vi/' + id + '/hqdefault.jpg');
      art.style.backgroundImage = 'url("' + String(img).replace(/"/g, '') + '")';
    }
  }

  /* ---------- visualizer reaktif ----------
     Dua sumber data untuk batang musik:
     1. AnalyserNode dari suara tab ini (tombol "Reaktif suara"; browser meminta
        izin berbagi audio tab) → batang mengikuti frekuensi suara asli.
     2. Tanpa izin itu, pola ritmis disusun dari tempo, posisi lagu, dan
        kecepatan putar supaya animasi tetap bergerak seirama saat lagu
        diputar dan tenang saat dijeda.
     Tidak ada audio yang direkam, disimpan, atau dikirim ke mana pun. */
  var VIZ = {
    raf: 0, last: 0, n: 44, vals: [], tgt: [], seed: 7, bpm: 100, lastBeat: -1,
    beatAt: 0, beatT: 0, accent: '#3d8ef0', accent2: '#2b74d8', colorsAt: 0, live: false
  };
  var AUDIO = { on: false, ctx: null, ana: null, data: null, stream: null, src: null, bassAvg: 0 };
  function vizHash(s) {
    var h = 2166136261; s = String(s || '');
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = (h * 16777619) >>> 0; }
    return h >>> 0;
  }
  function vizSeed() {
    var cur = currentItem() || {};
    var h = vizHash(cur.id || store('lastId') || 'ruangbelajar');
    VIZ.seed = h % 997;
    VIZ.bpm = 82 + (h % 47);
    VIZ.lastBeat = -1;
  }
  function vizNoise(n) { var x = Math.sin(n * 12.9898 + VIZ.seed * 0.137) * 43758.5453; return x - Math.floor(x); }
  function vizReduced() {
    try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; }
  }
  function vizColors(now) {
    if (now - VIZ.colorsAt < 900) return;
    VIZ.colorsAt = now;
    try {
      var cs = getComputedStyle(document.documentElement);
      VIZ.accent = (cs.getPropertyValue('--accent') || '').trim() || '#3d8ef0';
      VIZ.accent2 = (cs.getPropertyValue('--accent2') || '').trim() || '#2b74d8';
    } catch (e) { }
  }
  function vizAnalyser() {
    if (!AUDIO.on || !AUDIO.ana || !RBM.playing) return false;
    try { AUDIO.ana.getByteFrequencyData(AUDIO.data); } catch (e) { return false; }
    var d = AUDIO.data, N = VIZ.n, maxBin = Math.min(d.length - 1, 170);
    for (var i = 0; i < N; i++) {
      var lo = Math.max(1, Math.round(Math.pow(maxBin, i / N)));
      var hi = Math.max(lo + 1, Math.round(Math.pow(maxBin, (i + 1) / N)));
      var sum = 0, c = 0;
      for (var j = lo; j < hi && j < d.length; j++) { sum += d[j]; c++; }
      var v = c ? (sum / c) / 255 : 0;
      v = Math.max(0, (v - 0.05) / 0.95);
      VIZ.tgt[i] = Math.min(1, Math.pow(v, 1.35) * (i / N < 0.3 ? 1.12 : 0.95));
    }
    var bass = 0, bc = 0;
    for (var b = 1; b < 12 && b < d.length; b++) { bass += d[b]; bc++; }
    bass = bc ? bass / bc / 255 : 0;
    AUDIO.bassAvg = AUDIO.bassAvg ? AUDIO.bassAvg * 0.88 + bass * 0.12 : bass;
    if (bass > Math.max(0.16, AUDIO.bassAvg * 1.35)) return 'beat';
    return true;
  }
  function vizSim() {
    var pt = pTime();
    /* Saat stream masih dimuat, waktu pemutar bisa tetap 0. Pakai jam cadangan
       supaya batang tetap bergerak seirama dan tidak membeku. */
    if (!(pt > 0)) { VIZ.fake = (VIZ.fake || 0) + 0.016; pt = VIZ.fake; } else VIZ.fake = 0;
    var t = pt * (RBM.rate || 1);
    var spb = 60 / (VIZ.bpm || 100);
    var pos = t / spb, idx = Math.floor(pos), ph = pos - idx;
    var kick = Math.exp(-ph * 5.2);
    var snare = (idx % 2 === 1) ? Math.exp(-ph * 9) : 0;
    var phrase = Math.floor(idx / 16), bar = idx % 16;
    var energy = 0.7 + 0.16 * Math.sin(phrase * 1.7 + VIZ.seed) + 0.1 * Math.sin(bar * 0.37 + VIZ.seed * 0.31);
    energy = Math.max(0.42, Math.min(0.95, energy));
    if (t < 5) energy *= 0.55 + 0.09 * t;
    var step = Math.floor(pos * 4), N = VIZ.n;
    for (var i = 0; i < N; i++) {
      var x = i / (N - 1);
      var shape = Math.sin(Math.PI * Math.pow(x, 0.8));
      var n1 = vizNoise(step * 131 + i * 17);
      var n2 = vizNoise(step * 57 + i * 29 + 11);
      var body = (i < N * 0.28 ? 0.34 : 0.26) * kick + 0.22 * snare + 0.2;
      var v = (0.16 + 0.58 * n1 * shape + body * shape) * energy;
      if (i < N * 0.3) v += 0.28 * kick * (1 - x) * energy;
      if (i > N * 0.78) v += 0.3 * snare * energy;
      if (n2 > 0.86) v *= 0.55;
      VIZ.tgt[i] = Math.max(0, Math.min(1, v));
    }
    if (idx !== VIZ.lastBeat) { VIZ.lastBeat = idx; return 'beat'; }
    return true;
  }
  function vizBeat(now) {
    if (now - VIZ.beatAt < 140 || !RBM.panel) return;
    VIZ.beatAt = now;
    RBM.panel.classList.add('beat');
    clearTimeout(VIZ.beatT);
    VIZ.beatT = setTimeout(function () { if (RBM.panel) RBM.panel.classList.remove('beat'); }, 150);
  }
  function vizPaint(now) {
    var cv = $('rbm-canvas');
    if (!cv || RBM.minimized) return;
    var rect = cv.getBoundingClientRect();
    if (rect.width < 2 || rect.height < 2) return;
    var c = cv.getContext && cv.getContext('2d');
    if (!c) return;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var W = Math.round(rect.width), H = Math.round(rect.height);
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    vizColors(now);
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, W, H);
    var N = VIZ.n, gap = W < 380 ? 2 : 3;
    var bw = Math.max(2, (W - gap * (N - 1)) / N);
    var grad = c.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, VIZ.accent); grad.addColorStop(1, VIZ.accent2);
    for (var i = 0; i < N; i++) {
      var v = Math.max(0, Math.min(1, VIZ.vals[i] || 0));
      var bh = Math.max(2, v * (H - 4));
      var x = i * (bw + gap), y = H - bh - 1;
      c.fillStyle = grad;
      if (c.roundRect) { c.beginPath(); c.roundRect(x, y, bw, bh, Math.min(bw / 2, 3)); c.fill(); }
      else c.fillRect(x, y, bw, bh);
      if (v > 0.72) { c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x, y, bw, 2); }
    }
    c.fillStyle = 'rgba(255,255,255,.08)';
    c.fillRect(0, H - 1, W, 1);
  }
  function vizDom() {
    var N = VIZ.n, v = VIZ.vals;
    var three = document.querySelectorAll('#rbMusicPanel .rbm-3d-eq i');
    for (var i = 0; i < three.length; i++) {
      var tv = v[Math.floor((i + 0.5) / three.length * (N - 1))] || 0;
      three[i].style.transform = 'scaleY(' + (0.18 + tv * 0.86).toFixed(2) + ')';
    }
    var mini = document.querySelectorAll('#rbMusicMini .rbm-eq i');
    for (var j = 0; j < mini.length; j++) {
      var mv = v[Math.floor((j + 0.5) / mini.length * (N - 1))] || 0;
      mini[j].style.transform = 'scaleY(' + (0.16 + mv * 0.88).toFixed(2) + ')';
    }
    if (RBM.panel) RBM.panel.classList.toggle('live-eq', !!RBM.playing);
    if (RBM.mini) RBM.mini.classList.toggle('live-eq', !!RBM.playing);
  }
  function vizFrame(ts) {
    VIZ.raf = 0;
    if (document.hidden || vizReduced()) { VIZ.live = false; return; }
    var now = ts || (window.performance && performance.now ? performance.now() : Date.now());
    var playing = !!RBM.playing;
    var res = playing ? (vizAnalyser() || vizSim()) : false;
    if (res === 'beat') vizBeat(now);
    var N = VIZ.n, quiet = true;
    for (var i = 0; i < N; i++) {
      var tgt = res ? VIZ.tgt[i] : 0;
      var cur = VIZ.vals[i] || 0;
      var next = cur + (tgt - cur) * (tgt > cur ? 0.5 : 0.14);
      if (next > 0.012) quiet = false;
      VIZ.vals[i] = next;
    }
    VIZ.last = now;
    if (RBM.minimized) { vizDom(); } else { vizPaint(now); vizDom(); }
    if (playing || !quiet) { VIZ.live = true; VIZ.raf = requestAnimationFrame(vizFrame); }
    else {
      VIZ.live = false;
      if (RBM.panel) RBM.panel.classList.remove('live-eq');
      if (RBM.mini) RBM.mini.classList.remove('live-eq');
    }
  }
  function vizStart() {
    if (VIZ.raf || vizReduced()) return;
    VIZ.raf = requestAnimationFrame(vizFrame);
  }
  function vizStop() {
    if (VIZ.raf) { cancelAnimationFrame(VIZ.raf); VIZ.raf = 0; }
    VIZ.live = false;
    clearTimeout(VIZ.beatT);
    for (var i = 0; i < VIZ.n; i++) { VIZ.vals[i] = 0; VIZ.tgt[i] = 0; }
    if (RBM.panel) RBM.panel.classList.remove('live-eq', 'beat');
    if (RBM.mini) RBM.mini.classList.remove('live-eq');
  }
  /* Untuk pengguna yang memilih "kurangi gerakan": gambar satu pola tenang
     saja supaya kotak visualizer tidak kosong. */
  function vizStill() {
    for (var i = 0; i < VIZ.n; i++) VIZ.vals[i] = 0.16 + 0.2 * Math.abs(Math.sin((i + 1) * 0.55 + (VIZ.seed % 7)));
    vizPaint(window.performance && performance.now ? performance.now() : Date.now());
  }
  /* Jalankan saat lagu berbunyi; saat dijeda biarkan batang turun dengan
     tenang lalu berhenti sendiri (hemat CPU/baterai). */
  function vizSync() {
    if (!RBM.panel || !RBM.panel.classList.contains('on')) { vizStop(); return; }
    if (vizReduced() || document.documentElement.classList.contains('rb-lite')) { vizStill(); return; }
    vizStart();
  }

  /* ---------- analisis suara tab (opsional, atas izin pengguna) ---------- */
  function paintSoundBtn() {
    var b = $('rbm-soundbtn');
    if (!b) return;
    b.classList.toggle('on', !!AUDIO.on);
    b.setAttribute('aria-pressed', String(!!AUDIO.on));
    b.textContent = AUDIO.on ? '🎚 Suara reaktif: aktif' : '🎚 Reaktif suara';
    b.title = AUDIO.on ? 'Matikan analisis suara tab' : 'Aktifkan animasi yang mengikuti suara asli (browser minta izin berbagi audio tab ini)';
  }
  function audioStop(msg) {
    AUDIO.on = false;
    try { if (AUDIO.stream) AUDIO.stream.getTracks().forEach(function (t) { try { t.stop(); } catch (e) { } }); } catch (e) { }
    try { if (AUDIO.src) AUDIO.src.disconnect(); } catch (e) { }
    try { if (AUDIO.ctx && AUDIO.ctx.state !== 'closed') AUDIO.ctx.close(); } catch (e) { }
    AUDIO.ctx = null; AUDIO.ana = null; AUDIO.data = null; AUDIO.stream = null; AUDIO.src = null; AUDIO.bassAvg = 0;
    paintSoundBtn();
    if (msg === true) note('Analisis suara tab dimatikan. Animasi kembali memakai pola ritmis.');
    else if (msg) note(msg);
  }
  function soundAttach(stream) {
    var ats = stream.getAudioTracks ? stream.getAudioTracks() : [];
    if (!ats.length) {
      try { stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) { }
      note('Audio tab tidak ikut terbagi. Pilih tab ini, lalu centang “Bagikan audio tab” saat diminta.');
      return;
    }
    try { stream.getVideoTracks().forEach(function (t) { t.stop(); }); } catch (e) { }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) {
      try { stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) { }
      note('Browser ini tidak mendukung analisis suara. Animasi tetap berjalan mengikuti irama lagu.');
      return;
    }
    try {
      var ctx = new AC();
      var src = ctx.createMediaStreamSource(new MediaStream(ats));
      var ana = ctx.createAnalyser();
      ana.fftSize = 512; ana.smoothingTimeConstant = 0.72; ana.minDecibels = -82; ana.maxDecibels = -12;
      src.connect(ana);
      AUDIO.ctx = ctx; AUDIO.src = src; AUDIO.ana = ana; AUDIO.data = new Uint8Array(ana.frequencyBinCount);
      AUDIO.stream = stream; AUDIO.on = true; AUDIO.bassAvg = 0;
      ats[0].addEventListener('ended', function () { if (AUDIO.on) audioStop('Berbagi audio tab berhenti. Animasi kembali memakai pola ritmis.'); });
      try { if (ctx.state === 'suspended' && ctx.resume) ctx.resume(); } catch (e) { }
      paintSoundBtn();
      note('Analisis suara tab aktif: batang musik mengikuti suara asli dari tab ini. Tidak ada audio yang direkam atau dikirim.');
      vizSync();
    } catch (e) {
      try { stream.getTracks().forEach(function (t) { t.stop(); }); } catch (x) { }
      note('Gagal membaca audio tab: ' + esc((e && e.message) || e));
    }
  }
  window.rbMusicSound = function () {
    if (AUDIO.on) { audioStop(true); return; }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
      note('Browser ini tidak mendukung analisis suara tab. Animasi tetap berjalan mengikuti irama lagu.');
      return;
    }
    var opts = { video: true, audio: true, preferCurrentTab: true, selfBrowserSurface: 'include', surfaceSwitching: 'exclude', systemAudio: 'exclude' };
    var ask = function (o) { return navigator.mediaDevices.getDisplayMedia(o); };
    ask(opts).catch(function (e) {
      /* sebagian browser menolak opsi tambahan; ulangi dengan permintaan sederhana,
         tetapi jangan ulangi bila pengguna sendiri yang membatalkan. */
      if (e && (e.name === 'TypeError' || e.name === 'OverconstrainedError' || e.name === 'NotSupportedError')) return ask({ video: true, audio: true });
      throw e;
    }).then(function (stream) {
      if (stream) soundAttach(stream);
    }).catch(function (e) {
      var denied = e && (e.name === 'NotAllowedError' || e.name === 'SecurityError' || /NotAllowed|Permission/i.test(String(e.message || '')));
      note(denied
        ? 'Izin berbagi audio ditolak. Animasi tetap berjalan mengikuti irama lagu.'
        : 'Analisis suara tab tidak tersedia di browser ini. Animasi tetap berjalan mengikuti irama lagu.');
    });
  };
  /* ---------- Media Session: kontrol pemutar di notifikasi/OS ----------
     Saat tab disembunyikan atau aplikasi lain dibuka, browser tetap boleh
     memutar audio dan kontrol putar/jeda/berikutnya muncul di panel media
     perangkat. (Audio tidak mungkin bertahan setelah browser ditutup penuh —
     itu batasan semua tab web.) */
  function syncMediaSession() {
    try {
      if (!('mediaSession' in navigator)) return;
      var cur = currentItem() || {}, d = {};
      try { d = (RBM.player && RBM.player.getVideoData && RBM.player.getVideoData()) || {}; } catch (e) { }
      var title = d.title || cur.title || store('lastTitle') || '', id = cur.id || store('lastId') || '';
      if (!title) return;
      var artist = d.author || cur.channel || 'Ruang Belajar';
      if (window.MediaMetadata) {
        navigator.mediaSession.metadata = new window.MediaMetadata({
          title: title, artist: artist, album: 'Ruang Belajar',
          artwork: id ? [{ src: 'https://i.ytimg.com/vi/' + id + '/mqdefault.jpg', sizes: '320x180', type: 'image/jpeg' }] : []
        });
      }
      navigator.mediaSession.playbackState = RBM.playing ? 'playing' : 'paused';
      /* Posisi yang akurat membuat kontrol di panel media/notifikasi perangkat
         menampilkan progres yang benar saat aplikasi lain dibuka. */
      if (navigator.mediaSession.setPositionState && RBM.player && RBM.player.getDuration) {
        var dur = RBM.player.getDuration() || 0, pos = RBM.player.getCurrentTime() || 0;
        if (dur > 0 && isFinite(dur) && pos >= 0 && pos <= dur) {
          navigator.mediaSession.setPositionState({ duration: dur, playbackRate: RBM.rate || 1, position: pos });
        }
      }
    } catch (e) { }
  }
  function mediaSeek(by) {
    try { if (RBM.player) RBM.player.seekTo(Math.max(0, (RBM.player.getCurrentTime() || 0) + by), true); } catch (e) { }
  }
  /* Lompat 5 detik ke depan/belakang (tombol -5s/+5s, panah kiri/kanan, dan
     kontrol media perangkat). */
  window.rbMusicSeek = function (by) {
    by = Number(by) || 0;
    if (!by) return;
    mediaSeek(by);
    if (RBM.player) setTimeout(function () { syncMediaSession(); }, 120);
  };
  function mediaHandlers() {
    try {
      if (!('mediaSession' in navigator)) return;
      var ms = navigator.mediaSession, set = function (a, fn) { try { ms.setActionHandler(a, fn); } catch (e) { } };
      set('play', function () { if (!RBM.playing) window.rbMusicToggle(); });
      set('pause', function () { if (RBM.playing) window.rbMusicToggle(); });
      set('previoustrack', function () { window.rbMusicPrev(); });
      set('nexttrack', function () { window.rbMusicNext(); });
      set('seekbackward', function () { mediaSeek(-5); });
      set('seekto', function (d) {
        try { if (RBM.player && d && typeof d.seekTime === 'number') RBM.player.seekTo(d.seekTime, true); } catch (e) { }
      });
      set('seekforward', function () { mediaSeek(5); });
      set('stop', function () { close(); });
    } catch (e) { }
  }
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
    sync3D();
    document.title = RBM.playing ? t + ' · Ruang Belajar' : 'Ruang Belajar';
    paintQueueCount();
    paintFav();
    syncMediaSession();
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
      if (RBM.minimized) {
        var curM = currentItem() || {};
        setText('rbm-minisub', (d ? fmtTime(c) + ' / ' + fmtTime(d) : fmtTime(c)) + (curM.channel ? ' · ' + curM.channel : ''));
      }
      var pct = d ? Math.max(0, Math.min(100, c / d * 100)) : 0;
      var mb = $('rbm-minibar');
      if (mb && d) mb.style.width = pct + '%';
      paintSeek(pct);
      /* Selaraskan ikon dengan keadaan pemutar yang sebenarnya, termasuk saat
         pemutaran dijeda/diblokir browser tanpa memicu onStateChange. */
      syncPlaying();
      if (!RBM.minimized) paintQualityNow();
      var sk = $('rbm-seek');
      if (sk && d && document.activeElement !== sk) sk.value = String(Math.round(pct * 10));
    }, 800);
  }
  function stopTimer() { if (RBM.timer) { clearInterval(RBM.timer); RBM.timer = 0; } }

  /* ---------- penjaga latar belakang ----------
     Lagu dulu mati begitu jendela browser dikecilkan atau tab ditinggal. Bukan
     karena kode ini menjeda (tidak ada yang menjeda), tetapi pemutar YouTube
     ikut berhenti ketika halaman dianggap tidak terlihat, dan browser boleh
     membekukan iframe yang tersembunyi.

     Penangkalnya tiga lapis:
     1. `wantPlay` = niat pengguna. Selama true, lagu harus berbunyi, jadi jeda
        yang tidak diminta dianggap kecelakaan dan dilanjutkan lagi.
     2. Detak 4 detik memeriksa keadaan pemutar; bila berhenti sendiri, lagu
        dilanjutkan kembali (dengan jeda bertahap agar tidak berputar tanpa
        henti kalau memang diblokir keras oleh browser).
     3. Saat halaman kembali terlihat/fokus, keadaan diperiksa dan dilanjutkan.
     Jeda yang benar-benar diminta (tombol ⏸, tutup, kontrol media) selalu
     menurunkan `wantPlay`, jadi tidak pernah dilawan. */
  var GUARD = { timer: 0, tries: 0, beat: 0, at: 0, warned: false, lastT: -1, stall: 0, recover: 0 };
  var LOAD_GRACE = 15000;
  var LOAD = { at: 0, lastState: -9 };
  var IDLE = { t: 0 };

  function pState() {
    try { if (RBM.player && RBM.player.getPlayerState) return RBM.player.getPlayerState(); } catch (e) { }
    return -9;
  }
  function pTime() {
    try { return RBM.player && RBM.player.getCurrentTime ? (RBM.player.getCurrentTime() || 0) : 0; } catch (e) { return 0; }
  }
  /* Selama video pertama kali dimuat (state -1/5), jangan kirim playVideo().
     Itulah akar bug "loading terus": playVideo() saat stream belum siap membuat
     YouTube memuat ulang dari awal, lalu penjaga mengulanginya lagi. */
  function loadGrace() {
    return RBM.loading && Date.now() - LOAD.at < LOAD_GRACE;
  }
  function flushResumeSeek() {
    if (!RBM.seekOnPlay) return;
    var at = RBM.seekOnPlay;
    RBM.seekOnPlay = 0;
    if (at > 2) { try { if (RBM.player && RBM.player.seekTo) RBM.player.seekTo(at, true); } catch (e) { } }
  }
  /* Muat ulang video yang macet (buffer diam terlalu lama), sekali saja. */
  function recoverLoad(t) {
    var cur = currentItem() || {};
    var id = cur.id || store('lastId');
    if (!id || !RBM.player) return;
    RBM.loading = true;
    LOAD.at = Date.now();
    GUARD.tries = 0; GUARD.stall = 0; GUARD.lastT = -1;
    try {
      var ro = { videoId: id, startSeconds: Math.max(0, Math.floor(t || 0)) };
      if (qualityValue()) ro.suggestedQuality = qualityValue();
      RBM.player.loadVideoById(ro);
    } catch (e) { }
  }
  function resumeIfStopped() {
    if (!RBM.wantPlay || !RBM.ready || !RBM.player) return;
    var st = pState();
    if (st === 1 || st === 3) { GUARD.tries = 0; return; }
    /* 0 = video selesai: serahkan ke onEnded supaya antrean tetap jalan. */
    if (st === 0) return;
    /* Masih memuat pertama kali: biarkan pemutar bekerja sendiri. */
    if (loadGrace() && (st === 5 || st === -1)) return;
    if (GUARD.tries >= 3) {
      if (!GUARD.warned) {
        GUARD.warned = true;
        note('Pemutar berhenti sendiri. Tekan ▶ sekali untuk melanjutkan.');
      }
      return;
    }
    GUARD.tries++;
    clearTimeout(GUARD.at);
    GUARD.at = setTimeout(function () {
      if (!RBM.wantPlay || !RBM.player) return;
      var s0 = pState();
      if (s0 === 1 || s0 === 3) return;
      try { RBM.player.playVideo(); } catch (e) { }
      setTimeout(function () {
        var s = pState();
        if (s === 1 || s === 3) { GUARD.tries = 0; GUARD.warned = false; }
      }, 1500);
    }, Math.min(3000, 600 * GUARD.tries));
  }
  function guardTick() {
    if (!RBM.wantPlay) { guardStop(); return; }
    var st = pState();
    if (st === 1 || st === 3) {
      GUARD.tries = 0; GUARD.warned = false;
      var t = pTime();
      /* Waktu berjalan = sehat. Waktu diam 5 detak (25 dtk) = stream macet. */
      if (GUARD.lastT >= 0 && Math.abs(t - GUARD.lastT) < 0.4) GUARD.stall++;
      else GUARD.stall = 0;
      GUARD.lastT = t;
      /* Macet benar-benar (state 1 atau 3 tanpa gerak): muat ulang sekali dari
         posisi terakhir. Ambang state 3 lebih panjang karena bisa jadi buffer
         jaringan lambat, bukan macet. */
      if ((st === 1 && GUARD.stall >= 6 && GUARD.recover < 2) ||
        (st === 3 && GUARD.stall >= 10 && GUARD.recover < 1)) {
        GUARD.recover++;
        GUARD.stall = 0;
        recoverLoad(t);
      }
    } else if (st === 2) {
      GUARD.lastT = -1;
      resumeIfStopped();
    } else if (st === 5 || st === -1) {
      GUARD.lastT = -1;
      /* Cued/unstarted hanya dilanjutkan bila sudah lewat masa muat awal. */
      if (!loadGrace()) resumeIfStopped();
    }
    GUARD.beat++;
    if (GUARD.beat % 2 === 0) sessSave();
  }
  function guardStart() {
    if (GUARD.timer) return;
    GUARD.timer = setInterval(guardTick, 5000);
  }
  function guardStop() {
    if (GUARD.timer) { clearInterval(GUARD.timer); GUARD.timer = 0; }
    clearTimeout(GUARD.at);
    GUARD.at = 0;
    GUARD.tries = 0; GUARD.stall = 0; GUARD.lastT = -1; GUARD.recover = 0;
  }
  /* Peredupan bilah mini: 30 detik tanpa sentuhan. */
  function miniIdleStart() {
    if (!RBM.mini) return;
    RBM.mini.classList.remove('idle');
    clearTimeout(IDLE.t);
    IDLE.t = setTimeout(function () {
      if (RBM.mini && RBM.mini.classList.contains('on') && RBM.playing) RBM.mini.classList.add('idle');
    }, 30000);
  }

  /* ---------- sesi terakhir (untuk memuat ulang halaman) ----------
     Ponsel kadang memuat ulang halaman saat browser ditinggal; tanpa catatan
     ini antrean dan posisi lagu hilang dan harus dicari dari awal. */
  function sessSave() {
    if (!RBM.queue.length) return;
    try {
      store('sess', JSON.stringify({
        q: RBM.queue.slice(0, 40), i: RBM.index, t: pTime(),
        at: Date.now(), play: !!RBM.wantPlay
      }));
    } catch (e) { }
  }
  function sessLoad() {
    try {
      var s = JSON.parse(store('sess') || 'null');
      if (!s || !Array.isArray(s.q) || !s.q.length) return null;
      if (Date.now() - (s.at || 0) > 8 * 3600 * 1000) return null;
      return s;
    } catch (e) { return null; }
  }

  /* Animasi ganti lagu: diputar ulang setiap kali lagu baru mulai. */
  var SWAP = { t: 0 };
  function swapAnim() {
    if (!RBM.panel) return;
    RBM.panel.classList.remove('swap');
    void RBM.panel.offsetWidth;
    RBM.panel.classList.add('swap');
    clearTimeout(SWAP.t);
    SWAP.t = setTimeout(function () { if (RBM.panel) RBM.panel.classList.remove('swap'); }, 760);
  }

  /* ---------- pemutaran ---------- */
  function play(id, title) {
    if (!id) return;
    build();
    /* Saat dikecilkan, jangan buka panel lagi (mis. lagu berganti otomatis):
       cukup perbarui bilah mini. */
    if (!RBM.minimized) open();
    RBM.wantPlay = true;
    if (!RBM.ready) {
      RBM.pending = { id: id, title: title };
      RBM.loading = true;
      LOAD.at = Date.now();
      showLoading('Menyiapkan ' + (title || 'video') + '…');
      mount();
      setText('rbm-title', title || 'Musik YouTube');
      setText('rbm-minititle', title || 'Musik YouTube');
      swapAnim();
      paintPlay();
      return;
    }
    RBM.loading = true;
    LOAD.at = Date.now();
    LOAD.lastState = -1;
    GUARD.tries = 0; GUARD.warned = false; GUARD.stall = 0; GUARD.lastT = -1; GUARD.recover = 0;
    RBM.playing = false;
    showLoading('Memuat ' + (title || 'video') + '…');
    setText('rbm-title', title || 'Musik YouTube');
    setText('rbm-sub', 'Menyiapkan…');
    setText('rbm-cur', '0:00');
    paintSeek(0);
    var mbNew = $('rbm-minibar'); if (mbNew) mbNew.style.width = '0%';
    try {
      /* loadVideoById sudah memulai pemutaran sendiri. Jangan tambahkan
         playVideo() sesudahnya: saat stream belum siap, panggilan itu membuat
         YouTube memuat ulang video dari nol sehingga panel terus "memuat". */
      var loadOpt = { videoId: id };
      if (qualityValue()) loadOpt.suggestedQuality = qualityValue();
      RBM.player.loadVideoById(loadOpt);
      setTimeout(applyRate, 350);
    } catch (e) {
      RBM.loading = false;
      note('Pemutar belum siap. Coba tekan putar lagi.');
      return;
    }
    store('lastId', id);
    store('lastTitle', title || '');
    vizSeed();
    sync3D();
    swapAnim();
    paintPlay();
    paintFav();
    renderQueue();
    guardStart();
    miniIdleStart();
    /* Lanjutkan dari posisi terakhir setelah halaman dimuat ulang; posisi
       diterapkan saat video benar-benar mulai (state 1), bukan ditebak. */
    if (RBM.resumeTo) {
      RBM.seekOnPlay = RBM.resumeTo;
      RBM.resumeTo = 0;
    }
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
      else {
        RBM.wantPlay = false;
        guardStop();
        note('Lagu selesai. Tekan putar untuk mengulang atau cari lagu lain.');
      }
      return;
    }
    window.rbMusicNext(true);
  }

  function open() {
    build();
    RBM.panel.classList.add('on');
    RBM.panel.classList.remove('min');
    RBM.panel.setAttribute('aria-modal', 'true');
    RBM.panel.removeAttribute('aria-hidden');
    try { RBM.panel.inert = false; RBM.panel.removeAttribute('inert'); } catch (e) { }
    if (RBM.mini) RBM.mini.classList.remove('on');
    RBM.minimized = false;
    document.documentElement.classList.remove('rbm-mini-on');
    document.documentElement.classList.add('rbm-open');
    document.body.classList.add('rbm-open');
    if (!RBM.openedOnce) { RBM.openedOnce = true; setPlayerOpen(store('player_open') !== '0'); }
    if (inFsMode()) { RBM.panel.classList.remove('fold'); fsReveal(); }
    /* Mode bioskop TIDAK ditutup di sini. open() juga dipanggil setiap kali
       lagu berganti (play() -> open()), jadi menutupnya di sini membuat mode
       bioskop mati sendiri begitu lagu berikutnya mulai. Bioskop hanya keluar
       lewat tombolnya, Esc, atau close(). */
    paintNote();
    paintQueueCount();
    paintFav();
    paintPlay();
    sync3D();
    favLoad();
    if (!RBM.player) mount();
    if (RBM.wantPlay) guardStart();
    miniIdleStart();
    vizSync();
    paintQualityNow();
    setTimeout(sizePlayerToFrame, 80);
    var q = $('rbm-q');
    if (q && !RBM.cinema && !RBM.results.length && !q.value) setTimeout(function () { try { q.focus({ preventScroll: true }); } catch (e) { } }, 220);
  }

  function close() {
    if (!RBM.panel) return;
    menuClose();
    document.title = 'Ruang Belajar';
    /* Tombol tutup = berhenti. Tanpa ini audio tetap berbunyi tanpa kontrol
       apa pun (bilah mini ikut disembunyikan).
       `wantPlay` dimatikan LEBIH DULU supaya penjaga latar belakang tidak
       menganggap jeda ini kecelakaan lalu memutarnya kembali. */
    var wasActive = RBM.wantPlay || RBM.playing || RBM.loading;
    RBM.wantPlay = false;
    RBM.loading = false;
    guardStop();
    clearTimeout(IDLE.t);
    if (RBM.mini) RBM.mini.classList.remove('idle');
    try { if (RBM.player && wasActive) RBM.player.pauseVideo(); } catch (e) { }
    RBM.playing = false;
    hideLoading();
    paintPlay();
    sessSave();
    RBM.panel.classList.remove('on', 'min');
    RBM.panel.removeAttribute('aria-hidden');
    try { RBM.panel.inert = false; RBM.panel.removeAttribute('inert'); } catch (e) { }
    if (RBM.mini) RBM.mini.classList.remove('on');
    document.documentElement.classList.remove('rbm-mini-on');
    RBM.minimized = false;
    document.documentElement.classList.remove('rbm-open');
    document.body.classList.remove('rbm-open');
    hideFsModes(true);
    audioStop();
    vizStop();
    paintQualityNow();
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
    menuClose();
    RBM.results = items || [];
    var rc = $('rbm-rescount');
    if (rc) rc.textContent = String(RBM.results.length);
    var box = $('rbm-results');
    if (!box) return;
    if (!RBM.results.length) {
      box.innerHTML = '<div class="rbm-empty"><b>Mulai dari sini</b><span>Ketik judul lagu, pilih pintasan di atas, atau tempel tautan YouTube. Setiap pencarian menampilkan sampai 20 kandidat.</span></div>';
      return;
    }
    /* Baris = wadah + tombol putar + tombol aksi. Tombol tidak bersarang di
       dalam tombol (dulu aksi ⋮ tidak mungkin ditambahkan). */
    box.innerHTML = RBM.results.map(function (x, i) {
      var cur = currentItem();
      var on = cur && cur.id === x.id;
      return '<div class="rbm-row' + (on ? ' on' : '') + '" data-i="' + i + '">' +
        '<button type="button" class="rbm-item" onclick="rbMusicPlayIdx(' + i + ')" title="' + esc(x.title) + '">' +
        '<span class="rbm-art"><img src="' + esc(x.thumb || ('https://i.ytimg.com/vi/' + x.id + '/mqdefault.jpg')) + '" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.style.visibility=\'hidden\'"><i aria-hidden="true">' + (on && RBM.playing ? '⏸' : '▶') + '</i></span>' +
        '<span class="rbm-item-txt"><b>' + esc(x.title) + '</b><small>' + esc(x.channel || 'YouTube') + (x.duration ? ' · ' + esc(x.duration) : '') + '</small></span>' +
        '</button>' +
        '<button type="button" class="rbm-more rbm-add" onclick="rbMusicQueueAdd(' + i + ')" aria-label="Tambah ' + esc(x.title) + ' ke antrean" title="Tambah ke antrean">＋</button>' +
        '<button type="button" class="rbm-more" onclick="rbMusicMenu(' + i + ',this)" aria-label="Aksi lain untuk ' + esc(x.title) + '" title="Aksi lain">⋮</button>' +
        '</div>';
    }).join('');
    RBM.kbIdx = -1;
    box.scrollTop = 0;
  }

  function renderQueue() {
    var box = $('rbm-queue');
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

  function renderFav() {
    var box = $('rbm-favlist');
    if (!box) return;
    if (!FAV.list.length) {
      box.innerHTML = '<div class="rbm-empty"><b>Belum ada lagu favorit</b><span>Putar lagu, lalu tekan hati ♡ di samping judul. Favorit diurutkan A–Z dan disimpan di akunmu.</span></div>';
      return;
    }
    var shown = favVisible();
    if (!shown.length) {
      box.innerHTML = '<div class="rbm-empty"><b>Tidak ada favorit yang cocok</b><span>Tidak ada judul yang cocok dengan “' + esc(FAV.q) + '”. Coba potongan kata lain atau tekan ✕.</span></div>';
      return;
    }
    var cur = currentItem();
    box.innerHTML = shown.map(function (o) {
      var x = o.x, i = o.i;
      var on = !!(cur && cur.id === x.id);
      return '<div class="rbm-item' + (on ? ' on' : '') + '">' +
        '<button type="button" class="rbm-art" onclick="rbMusicFavPlay(' + i + ')" aria-label="Putar ' + esc(x.title) + '">' +
        '<img src="' + esc(x.thumb || ('https://i.ytimg.com/vi/' + x.id + '/mqdefault.jpg')) + '" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.style.visibility=\'hidden\'"><i aria-hidden="true">' + (on && RBM.playing ? '⏸' : '▶') + '</i></button>' +
        '<button type="button" class="rbm-item-txt" onclick="rbMusicFavPlay(' + i + ')"><b>' + esc(x.title || 'Video YouTube') + '</b><small>' + esc(x.channel || 'YouTube') + (on ? ' · sedang diputar' : '') + '</small></button>' +
        '<button type="button" class="rbm-btn tiny fav on" onclick="rbMusicFavRemove(' + i + ')" aria-label="Hapus dari favorit" title="Hapus dari favorit">♥</button></div>';
    }).join('');
    var fc = $('rbm-favcount');
    if (fc) fc.textContent = FAV.q ? shown.length + '/' + FAV.list.length : String(FAV.list.length);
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

  /* ---------- susunan panel: pemutar bisa diciutkan ---------- */
  function setPlayerOpen(want) {
    RBM.playerOpen = !!want;
    if (RBM.panel) RBM.panel.classList.toggle('fold', !RBM.playerOpen);
    var b = $('rbm-fold');
    if (b) {
      b.textContent = RBM.playerOpen ? 'Sembunyikan video' : 'Tampilkan video';
      b.setAttribute('aria-expanded', String(RBM.playerOpen));
    }
    store('player_open', RBM.playerOpen ? '1' : '0');
  }
  window.rbMusicPlayer = function () { setPlayerOpen(!RBM.playerOpen); };

  /* ---------- mode bioskop & layar penuh: video satu layar, kontrol mengapung ----------
     Bioskop (🎬) dan layar penuh (⛶) sama-sama menampilkan video memenuhi
     layar tanpa kepala panel, kolom pustaka, atau bilah lain yang menutupi
     tontonan. Kontrol muncul saat layar disentuh atau kursor digerakkan lalu
     hilang sendiri (bisa diatur menjadi selalu tampil). Lapisan .rbm-fshit
     menangkap gerakan di atas iframe YouTube karena iframe lintas-domain tidak
     meneruskan event ke halaman induk. */
  var FSUI = { t: 0 };
  function inFsMode() { return !!(RBM.cinema || RBM.full); }
  function fsMode() { return RBM.full ? 'full' : RBM.cinema ? 'cinema' : ''; }
  function fsReveal() {
    if (!RBM.panel || !inFsMode()) return;
    RBM.panel.classList.remove('hideui');
    clearTimeout(FSUI.t);
    if (!RBM.autoHide) return;
    FSUI.t = setTimeout(function () {
      if (!RBM.panel || !inFsMode() || !RBM.autoHide) return;
      RBM.panel.classList.add('hideui');
    }, 3000);
  }
  function fsApplyFold() {
    if (!RBM.panel) return;
    if (inFsMode()) RBM.panel.classList.remove('fold');
    else setPlayerOpen(RBM.playerOpen);
  }
  function paintFsButtons() {
    var fb = $('rbm-fsbtn');
    if (fb) {
      fb.textContent = RBM.full ? '⤡' : '⛶';
      fb.setAttribute('aria-pressed', String(RBM.full));
      fb.setAttribute('aria-label', RBM.full ? 'Keluar layar penuh' : 'Layar penuh');
      fb.title = RBM.full ? 'Keluar layar penuh (Esc)' : 'Layar penuh';
    }
    var cb = $('rbm-cinemabtn');
    if (cb) {
      cb.setAttribute('aria-pressed', String(RBM.cinema));
      cb.setAttribute('aria-label', RBM.cinema ? 'Keluar mode bioskop' : 'Mode bioskop');
      cb.title = RBM.cinema ? 'Keluar mode bioskop (Esc)' : 'Mode bioskop';
    }
    document.documentElement.classList.toggle('rbm-cinema-on', inFsMode());
  }
  function requestBrowserFs() {
    try {
      if (RBM.panel && RBM.panel.requestFullscreen && document.fullscreenElement !== RBM.panel) {
        var rq = RBM.panel.requestFullscreen();
        if (rq && rq.catch) rq.catch(function () { });
      }
    } catch (e) { }
  }
  function exitBrowserFs() {
    try {
      if (document.fullscreenElement && document.fullscreenElement === RBM.panel && document.exitFullscreen) {
        var ex = document.exitFullscreen();
        if (ex && ex.catch) ex.catch(function () { });
      }
    } catch (e) { }
  }
  function fsEnter(kind) {
    if (!RBM.panel) return;
    /* Bioskop dan layar penuh tidak aktif bersamaan; saat berpindah mode,
       layar penuh browser dipertahankan agar tidak berkedip. */
    if (kind === 'cinema' && RBM.full) fsLeave('full', true);
    if (kind === 'full' && RBM.cinema) fsLeave('cinema', true);
    RBM.full = kind === 'full';
    RBM.cinema = kind === 'cinema';
    RBM.panel.classList.toggle('cinema', RBM.cinema);
    RBM.panel.classList.toggle('full', RBM.full);
    RBM.panel.classList.remove('hideui');
    document.documentElement.classList.add('rbm-cinema-on');
    fsApplyFold();
    paintFsButtons();
    requestBrowserFs();
    fsReveal();
    vizSync();
    paintPlay();
  }
  function fsLeave(kind, keepFs) {
    if (!RBM.panel) return;
    if (kind === 'cinema') RBM.cinema = false; else if (kind === 'full') RBM.full = false;
    if (RBM.cinema && RBM.full) RBM.cinema = false;
    RBM.panel.classList.toggle('cinema', RBM.cinema);
    RBM.panel.classList.toggle('full', RBM.full);
    clearTimeout(FSUI.t);
    if (!RBM.cinema && !RBM.full) {
      RBM.panel.classList.remove('hideui');
      document.documentElement.classList.remove('rbm-cinema-on');
      if (!keepFs) exitBrowserFs();
      fsApplyFold();
    }
    paintFsButtons();
    vizSync();
    paintPlay();
  }
  function hideFsModes(exitFs) {
    if (!RBM.panel) return;
    var was = inFsMode();
    RBM.cinema = false; RBM.full = false;
    RBM.panel.classList.remove('cinema', 'full', 'hideui');
    document.documentElement.classList.remove('rbm-cinema-on');
    clearTimeout(FSUI.t);
    if (exitFs) exitBrowserFs();
    if (was) { fsApplyFold(); paintFsButtons(); }
  }
  function setCinema(on) {
    on = !!on;
    if (!RBM.panel) return;
    if (on) { if (!RBM.cinema) fsEnter('cinema'); }
    else if (RBM.cinema) fsLeave('cinema', false);
  }
  window.rbMusicCinema = function () {
    if (!RBM.panel || RBM.minimized) return;
    setCinema(!RBM.cinema);
  };
  function applyAutoHideUI() {
    var b = $('rbm-autohide');
    if (b) {
      b.classList.toggle('on', !!RBM.autoHide);
      b.setAttribute('aria-pressed', String(!!RBM.autoHide));
    }
    setText('rbm-autohidetx', RBM.autoHide ? 'Kontrol: otomatis' : 'Kontrol: selalu tampil');
    if (!RBM.autoHide) {
      clearTimeout(FSUI.t);
      if (RBM.panel) RBM.panel.classList.remove('hideui');
    } else if (inFsMode()) fsReveal();
  }
  window.rbMusicAutoHide = function () {
    RBM.autoHide = !RBM.autoHide;
    store('fs_autohide', RBM.autoHide ? '1' : '0');
    applyAutoHideUI();
  };

  /* ---------- aksi cepat per baris hasil ---------- */
  function menuClose() {
    var m = $('rbm-menu');
    if (m && m.parentNode) m.parentNode.removeChild(m);
    document.removeEventListener('pointerdown', menuOutside, true);
    document.removeEventListener('keydown', menuKey, true);
    window.removeEventListener('scroll', menuClose, true);
    window.removeEventListener('resize', menuClose);
  }
  function menuOutside(e) {
    var m = $('rbm-menu');
    if (!m) { menuClose(); return; }
    if (m.contains(e.target)) return;
    menuClose();
  }
  function menuKey(e) {
    if (e.key !== 'Escape') return;
    e.preventDefault();
    e.stopPropagation();
    menuClose();
  }
  window.rbMusicMenuClose = menuClose;
  window.rbMusicMenu = function (i, btn) {
    var x = RBM.results[i];
    if (!x) return;
    menuClose();
    var m = document.createElement('div');
    m.id = 'rbm-menu';
    m.className = 'rbm-menu';
    m.setAttribute('role', 'menu');
    m.innerHTML =
      '<button type="button" role="menuitem" onclick="rbMusicPlayIdx(' + i + ');rbMusicMenuClose()">▶ Putar sekarang</button>' +
      '<button type="button" role="menuitem" onclick="rbMusicQueueAdd(' + i + ');rbMusicMenuClose()">＋ Tambah ke antrean</button>' +
      '<button type="button" role="menuitem" onclick="rbMusicFavIdx(' + i + ');rbMusicMenuClose()">♡ Simpan ke favorit</button>' +
      '<button type="button" role="menuitem" onclick="rbMusicCopyIdx(' + i + ');rbMusicMenuClose()">⧉ Salin tautan</button>';
    document.body.appendChild(m);
    var r = btn && btn.getBoundingClientRect ? btn.getBoundingClientRect() : null;
    var w = 200, h = 148;
    var left = r ? Math.min(window.innerWidth - w - 8, Math.max(8, r.right - w)) : (window.innerWidth - w) / 2;
    var top = r ? Math.min(window.innerHeight - h - 8, r.bottom + 4) : 80;
    m.style.left = left + 'px';
    m.style.top = top + 'px';
    /* Menu ini elemen lepas di body. Tanpa pendengar di bawah, menu tidak
       pernah hilang saat pengguna mengetuk di luar, menekan Esc, atau
       menggulir daftar — dan terus menutupi hasil pencarian. */
    document.addEventListener('pointerdown', menuOutside, true);
    document.addEventListener('keydown', menuKey, true);
    window.addEventListener('scroll', menuClose, true);
    window.addEventListener('resize', menuClose);
  };
  window.rbMusicQueueAdd = function (i) {
    var x = RBM.results[i];
    if (!x) return;
    if (!RBM.queue.some(function (y) { return y.id === x.id; })) {
      RBM.queue.push({ id: x.id, title: x.title, channel: x.channel, thumb: x.thumb, duration: x.duration });
      paintQueueCount();
      renderQueue();
    }
    note('Ditambahkan ke antrean: ' + (x.title || 'video'));
  };
  window.rbMusicFavIdx = function (i) {
    var x = RBM.results[i];
    if (x) favToggle(x.id, x);
  };
  window.rbMusicCopyIdx = function (i) {
    var x = RBM.results[i];
    if (!x) return;
    var url = 'https://www.youtube.com/watch?v=' + x.id;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(function () { note('Tautan disalin.'); }, function () { note(url); });
      } else note(url);
    } catch (e) { note(url); }
  };

  /* ---------- jendela ---------- */
  window.rbMusicOpen = function () { open(); };
  window.rbMusicClose = close;
  function setMini(want) {
    if (!RBM.panel) return;
    if (want && inFsMode()) hideFsModes(true);
    RBM.minimized = !!want;
    if (RBM.minimized) {
      /* Panel TIDAK diubah ke display:none dan TIDAK digeser keluar layar:
         iframe pemutar harus tetap berada di viewport supaya audio YouTube
         tidak dibekukan browser (terutama di ponsel). Panel dibuat transparan
         (opacity:0) + pointer-events:none, jadi halaman bisa diklik lagi
         sementara lagu tetap berbunyi di latar belakang. */
      RBM.panel.classList.add('on', 'min');
      RBM.panel.setAttribute('aria-modal', 'false');
      /* lepaskan fokus dari panel sebelum disembunyikan dari pembaca layar */
      try { if (document.activeElement && RBM.panel.contains(document.activeElement)) document.activeElement.blur(); } catch (e) { }
      RBM.panel.setAttribute('aria-hidden', 'true');
      /* inert: tombol di panel yang digeser keluar layar tidak lagi bisa
         dijangkau Tab maupun pembaca layar. Atribut ini tidak menghentikan
         audio (berbeda dari display:none). */
      try { RBM.panel.inert = true; RBM.panel.setAttribute('inert', ''); } catch (e) { }
      if (RBM.mini) RBM.mini.classList.add('on');
      document.documentElement.classList.add('rbm-mini-on');
      document.documentElement.classList.remove('rbm-open');
      document.body.classList.remove('rbm-open');
      syncPlaying();
      syncMeta();
      paintFav();
    } else {
      if (RBM.mini) RBM.mini.classList.remove('on');
      document.documentElement.classList.remove('rbm-mini-on');
      RBM.panel.classList.add('on');
      RBM.panel.classList.remove('min');
      RBM.panel.setAttribute('aria-modal', 'true');
      RBM.panel.removeAttribute('aria-hidden');
      try { RBM.panel.inert = false; RBM.panel.removeAttribute('inert'); } catch (e) { }
      document.documentElement.classList.add('rbm-open');
      document.body.classList.add('rbm-open');
      syncPlaying();
      syncMeta();
      paintFav();
    }
    /* Panel yang dikecilkan tetap butuh penjaga: selama lagu seharusnya
       berbunyi, pantau dan lanjutkan bila browser menghentikannya. */
    if (RBM.wantPlay) guardStart();
    miniIdleStart();
  }
  window.rbMusicMin = function () { setMini(!RBM.minimized); };
  window.rbMusicFav = function () {
    var x = currentItem();
    if (!x || !x.id) { note('Putar satu lagu dulu, lalu tekan hati untuk menyimpannya ke favorit.'); return; }
    favToggle(x.id, x);
  };
  window.rbMusicFavFilter = function () {
    var q = $('rbm-favq');
    FAV.q = q ? q.value : '';
    renderFav();
  };
  window.rbMusicFavClear = function () {
    FAV.q = '';
    var q = $('rbm-favq');
    if (q) { q.value = ''; try { q.focus({ preventScroll: true }); } catch (e) { q.focus(); } }
    renderFav();
  };
  window.rbMusicFavRemove = function (i) {
    var x = FAV.list[i];
    if (x) favToggle(x.id, x);
  };
  window.rbMusicFavPlay = function (i) {
    var x = FAV.list[i];
    if (!x) return;
    RBM.queue = FAV.list.map(function (y) { return { id: y.id, title: y.title, channel: y.channel, thumb: y.thumb }; });
    RBM.index = i;
    paintQueueCount();
    play(x.id, x.title);
    renderFav();
  };
  window.rbMusicFull = function () {
    if (!RBM.panel || !RBM.panel.classList.contains('on') || RBM.minimized) return;
    if (RBM.full) fsLeave('full', false);
    else fsEnter('full');
  };
  window.rbMusicReload = function () {
    try { if (RBM.player && RBM.player.destroy) RBM.player.destroy(); } catch (e) { }
    RBM.player = null; RBM.ready = false; RBM.loading = false; RBM.mounting = null;
    /* YT.Player mengganti div #rbm-player dengan iframe; setelah destroy,
       elemen itu ikut hilang. Buat ulang wadahnya supaya mount() tidak gagal. */
    var frame = document.querySelector('#rbMusicPanel .rbm-frame');
    if (frame) {
      var old = frame.querySelector('iframe');
      if (old && old.parentNode) old.parentNode.removeChild(old);
      var host = $('rbm-player');
      if (!host) {
        host = document.createElement('div');
        host.id = 'rbm-player';
        frame.insertBefore(host, frame.firstChild);
      } else host.innerHTML = '';
    }
    if (!(window.YT && window.YT.Player)) {
      RBM.apiLoading = false;
      var sc = document.getElementById('rbm-ytapi');
      if (sc && sc.parentNode) sc.parentNode.removeChild(sc);
    }
    var cur = currentItem();
    if (!cur || !cur.id) {
      var lid = store('lastId');
      if (lid && /^[A-Za-z0-9_-]{11}$/.test(lid)) cur = { id: lid, title: store('lastTitle') || 'Musik YouTube' };
    }
    if (cur && cur.id) { RBM.pending = cur; RBM.wantPlay = true; }
    vizStop();
    showLoading('Menyiapkan pemutar…');
    mount();
  };
  /* ---------- kontrol ---------- */
  window.rbMusicToggle = function () {
    /* Pemutar bisa sudah siap tetapi belum memuat video (state -1) — mis. panel
       baru dibuka. Dulu tombol ▶ hanya berubah ikon tanpa memutar apa pun. */
    if (RBM.player && RBM.ready && pState() === -1) {
      var pick = currentItem();
      if (!pick) {
        var lid = store('lastId');
        if (lid && /^[A-Za-z0-9_-]{11}$/.test(lid)) {
          pick = { id: lid, title: store('lastTitle') || 'Musik YouTube', channel: '' };
          RBM.queue = [pick]; RBM.index = 0; paintQueueCount();
        }
      }
      if (pick && pick.id) { play(pick.id, pick.title); return; }
    }
    if (!RBM.player || !RBM.ready) {
      /* Pemutar belum siap: jangan diam saja — siapkan lalu mainkan lagu terakhir. */
      build();
      var cur = currentItem();
      var lastId = store('lastId');
      if (!cur && lastId && /^[A-Za-z0-9_-]{11}$/.test(lastId)) cur = { id: lastId, title: store('lastTitle') || 'Musik YouTube' };
      if (cur && cur.id) {
        RBM.pending = cur; RBM.wantPlay = true;
        showLoading('Menyiapkan ' + (cur.title || 'video') + '…');
      } else note('Cari dan pilih satu lagu dulu, lalu tekan putar.');
      mount();
      return;
    }
    try {
      if (RBM.playing || (RBM.loading && RBM.wantPlay)) {
        /* Jeda yang diminta pengguna: penjaga berhenti dan tidak melawan. */
        RBM.wantPlay = false;
        RBM.loading = false;
        guardStop();
        RBM.player.pauseVideo();
        RBM.playing = false;
        hideLoading();
      } else {
        RBM.wantPlay = true;
        GUARD.tries = 0; GUARD.warned = false;
        RBM.player.playVideo();
        RBM.playing = true;
        guardStart();
        miniIdleStart();
      }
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
    paintSeek(0);
    var mb0 = $('rbm-minibar'); if (mb0) mb0.style.width = '0%';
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
    renderQueue();
  };
  window.rbMusicPrev = function () {
    if (!RBM.queue.length) { note('Antrean masih kosong. Cari lagu dulu.'); return; }
    if (RBM.queue.length === 1) { note('Antrean hanya berisi satu lagu.'); return; }
    RBM.index = (RBM.index - 1 + RBM.queue.length) % RBM.queue.length;
    var x = RBM.queue[RBM.index];
    play(x.id, x.title);
    renderQueue();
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
  /* Bersihkan antrean. Lagu yang sedang berbunyi tetap diputar dan tetap
     menjadi satu-satunya isi antrean agar tombol putar/berikutnya tidak buntu. */
  window.rbMusicQueueClear = function () {
    if (!RBM.queue.length) return;
    var cur = currentItem();
    if (cur && cur.id && RBM.playing) {
      RBM.queue = [{ id: cur.id, title: cur.title, channel: cur.channel, thumb: cur.thumb, duration: cur.duration }];
      RBM.index = 0;
      note('Antrean dibersihkan. Lagu yang sedang diputar tetap berbunyi.');
    } else {
      RBM.queue = []; RBM.index = -1;
      note('Antrean dikosongkan.');
    }
    paintQueueCount();
    renderQueue();
    renderResults(RBM.results);
    paintFav();
  };
  /* Putar semua favorit sebagai antrean, mulai dari lagu pertama. */
  window.rbMusicFavPlayAll = function () {
    if (!FAV.list.length) { note('Belum ada lagu favorit. Tekan hati ♡ saat memutar lagu untuk menyimpannya.'); return; }
    RBM.queue = FAV.list.map(function (y) { return { id: y.id, title: y.title, channel: y.channel, thumb: y.thumb }; });
    RBM.index = 0;
    paintQueueCount();
    renderQueue();
    play(RBM.queue[0].id, RBM.queue[0].title);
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
    var map = { all: ['🔁', 'Ulangi semua', 'Ulangi semua lagu di antrean', 'on'], one: ['🔂', 'Ulangi satu', 'Ulangi lagu ini terus', 'one'], off: ['➡', 'Tidak diulang', 'Tidak diulang', ''] };
    var v = map[RBM.loop] || map.all;
    setText('rbm-loopic', v[0]);
    setText('rbm-looptxt', v[1]);
    b.title = 'Ulangi: ' + v[2];
    b.setAttribute('aria-label', 'Ulangi: ' + v[2]);
    b.setAttribute('aria-pressed', String(RBM.loop !== 'off'));
    b.classList.toggle('on', RBM.loop !== 'off');
    b.classList.toggle('one', RBM.loop === 'one');
  }
  window.rbMusicShuffle = function () {
    RBM.shuffle = !RBM.shuffle;
    store('shuffle', RBM.shuffle ? '1' : '0');
    applyShuffleUI();
    note(RBM.shuffle ? 'Putar acak aktif: urutan antrean diacak.' : 'Putar acak nonaktif: urutan biasa.');
  };
  function applyShuffleUI() {
    var b = $('rbm-shufbtn');
    if (b) {
      b.classList.toggle('on', !!RBM.shuffle);
      b.setAttribute('aria-pressed', String(!!RBM.shuffle));
      setText('rbm-shuftxt', RBM.shuffle ? 'Acak: aktif' : 'Acak: mati');
    }
  }
  /* Kecepatan putar: 0,75× sampai 2×. Berlaku untuk lagu yang sedang dan
     akan diputar; pilihan disimpan agar tidak perlu diatur ulang. */
  var RATES = [0.75, 1, 1.25, 1.5, 1.75, 2];
  function applyRate() {
    var r = RATES.indexOf(RBM.rate) >= 0 ? RBM.rate : 1, ok = true;
    try {
      if (RBM.player && RBM.player.setPlaybackRate) {
        var av = (RBM.player.getAvailablePlaybackRates && RBM.player.getAvailablePlaybackRates()) || null;
        if (!av || av.indexOf(r) >= 0) RBM.player.setPlaybackRate(r);
        else if (av.length) { r = av[0]; RBM.player.setPlaybackRate(r); }
      }
    } catch (e) { ok = false; }
    var b = $('rbm-ratebtn');
    if (b) {
      b.classList.toggle('on', r !== 1);
      b.title = 'Kecepatan putar: ' + r + '×' + (ok ? '' : ' (belum didukung)');
      b.setAttribute('aria-label', 'Kecepatan putar ' + r + ' kali');
    }
    setText('rbm-ratetxt', 'Kecepatan ' + String(r).replace('.', ',') + '×');
  }
  window.rbMusicRate = function () {
    var i = RATES.indexOf(RBM.rate);
    RBM.rate = RATES[(i + 1) % RATES.length];
    store('rate', String(RBM.rate));
    applyRate();
    note('Kecepatan putar: ' + String(RBM.rate).replace('.', ',') + '×');
  };
  /* Kualitas video: Otomatis / 480p / 720p / 1080p. YouTube meminta nilai
     'large' (480p), 'hd720', 'hd1080'. Pilihan disimpan di perangkat dan
     dipakai saat memuat lagu berikutnya. Bila memungkinkan, video yang
     sedang diputar dimuat ulang di posisi yang sama agar kualitas langsung
     berubah. */
  function qualityValue() { return QUALITY_MAP[String(RBM.quality || 'auto')] || ''; }
  function paintQualitySelects() {
    var s = $('rbm-quality');
    if (s && s.value !== RBM.quality) s.value = RBM.quality;
    /* Ukuran pemutar ikut pilihan kualitas: YouTube membatasi kualitas
       berdasarkan ukuran pemutar, jadi 720p/1080p butuh wadah lebih besar. */
    if (RBM.panel) {
      RBM.panel.classList.toggle('q480', RBM.quality === '480');
      RBM.panel.classList.toggle('q720', RBM.quality === '720');
      RBM.panel.classList.toggle('q1080', RBM.quality === '1080');
    }
  }
  function paintQualityNow() {
    var b = $('rbm-qnow');
    if (!b) return;
    var q = '';
    try { q = RBM.player && RBM.player.getPlaybackQuality ? RBM.player.getPlaybackQuality() : ''; } catch (e) { }
    var label = QUALITY_LABEL[q] || '';
    b.textContent = label;
    b.style.display = label ? 'inline-flex' : 'none';
    b.title = label
      ? ('Kualitas tampil: ' + label + (RBM.quality !== 'auto' ? ' · diminta ' + RBM.quality + 'p' : ' · otomatis'))
      : (RBM.quality !== 'auto' ? 'Diminta ' + RBM.quality + 'p' : 'Kualitas otomatis');
  }
  var QTIMER = [];
  function qualityTimersClear() { QTIMER.forEach(clearTimeout); QTIMER = []; }
  /* Kualitas video: kanvas internal iframe diperbesar sesuai pilihan lalu
     diskalakan pas ke wadah. YouTube membatasi kualitas berdasarkan ukuran
     pemutar (pemutar kecil dikunci 480p), jadi 720p/1080p butuh kanvas internal
     1280x720 / 1920x1080 walau tampilannya tetap muat di panel. */
  var QUALITY_BOX = { '480': [854, 480], '720': [1280, 720], '1080': [1920, 1080] };
  function playerFrameEl() {
    try { if (RBM.player && RBM.player.getIframe) return RBM.player.getIframe(); } catch (e) { }
    var f = document.querySelector('#rbMusicPanel .rbm-frame');
    return f ? f.querySelector('iframe') : null;
  }
  function sizePlayerToFrame() {
    try {
      var f = document.querySelector('#rbMusicPanel .rbm-frame');
      var ifr = playerFrameEl();
      if (!f || !ifr) return;
      var r = f.getBoundingClientRect(), fw = r.width, fh = r.height;
      if (fw < 20 || fh < 20) return;
      var box = QUALITY_BOX[String(RBM.quality || 'auto')];
      if (!box) {
        ['width', 'height', 'position', 'left', 'top', 'transform', 'transform-origin', 'max-width', 'max-height'].forEach(function (k) { ifr.style.removeProperty(k); });
        if (RBM.player && RBM.player.setSize) RBM.player.setSize(Math.round(fw), Math.round(fh));
        return;
      }
      var iw = box[0], ih = box[1];
      var scale = Math.min(fw / iw, fh / ih);
      var ox = Math.round((fw - iw * scale) / 2), oy = Math.round((fh - ih * scale) / 2);
      ifr.style.setProperty('position', 'absolute', 'important');
      ifr.style.setProperty('left', '0', 'important');
      ifr.style.setProperty('top', '0', 'important');
      ifr.style.setProperty('width', iw + 'px', 'important');
      ifr.style.setProperty('height', ih + 'px', 'important');
      ifr.style.setProperty('max-width', 'none', 'important');
      ifr.style.setProperty('max-height', 'none', 'important');
      ifr.style.setProperty('transform-origin', '0 0', 'important');
      ifr.style.setProperty('transform', 'translate(' + ox + 'px,' + oy + 'px) scale(' + scale.toFixed(4) + ')', 'important');
    } catch (e) { }
  }
  function applyQuality() {
    paintQualitySelects();
    if (!RBM.player || !RBM.ready) return;
    var qv = qualityValue();
    qualityTimersClear();
    var run = function () {
      if (!RBM.player || !RBM.ready) return;
      sizePlayerToFrame();
      try {
        if (RBM.player.setPlaybackQualityRange) {
          if (qv) RBM.player.setPlaybackQualityRange(qv, qv);
          else RBM.player.setPlaybackQualityRange('default');
        }
      } catch (e) { }
      try {
        if (RBM.player.setPlaybackQuality) RBM.player.setPlaybackQuality(qv || 'default');
      } catch (e) { }
    };
    run();
    /* YouTube kadang menimpa pilihan kualitas setelah stream siap; ulangi
       beberapa kali tanpa mengganggu pemutaran. */
    [350, 1100, 2400, 4200].forEach(function (ms) { QTIMER.push(setTimeout(run, ms)); });
    QTIMER.push(setTimeout(paintQualityNow, 700));
    QTIMER.push(setTimeout(paintQualityNow, 5200));
  }
  function reloadForQuality() {
    if (!RBM.player || !RBM.ready) return;
    var cur = currentItem() || {};
    var id = cur.id || store('lastId');
    if (!id || !/^[A-Za-z0-9_-]{11}$/.test(id)) return;
    var qv = qualityValue();
    var at = Math.max(0, pTime() - 0.4);
    var wasPlaying = RBM.playing || RBM.wantPlay;
    LOAD.at = Date.now();
    RBM.loading = wasPlaying;
    sizePlayerToFrame();
    try {
      var ro = { videoId: id, startSeconds: at };
      if (qv) ro.suggestedQuality = qv;
      if (wasPlaying) RBM.player.loadVideoById(ro);
      else RBM.player.cueVideoById(ro);
    } catch (e) { }
  }
  window.rbMusicQuality = function (v) {
    v = String(v || 'auto');
    if (v !== 'auto' && !QUALITY_MAP[v]) v = 'auto';
    RBM.quality = v;
    store('quality', v);
    paintQualitySelects();
    applyQuality();
    /* Muat ulang setelah wadah dan kanvas internal selesai diubah ukurannya,
       supaya YouTube memilih stream sesuai kanvas baru (1920x1080 untuk 1080p). */
    qualityTimersClear();
    setTimeout(function () { sizePlayerToFrame(); reloadForQuality(); applyQuality(); }, 80);
    note(v === 'auto' ? 'Kualitas video: otomatis (disesuaikan YouTube).' : 'Kualitas video diminta: ' + v + 'p. Pemutar memakai kanvas ' + (QUALITY_BOX[v] ? QUALITY_BOX[v][0] + '×' + QUALITY_BOX[v][1] : '') + ' agar YouTube mengirim kualitas ini; bila koneksi lambat, YouTube dapat menurunkan sementara.');
  };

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
        ' · ' + res.j.items.length + ' kandidat lagu (sampai 20). Tekan salah satu untuk memutar.');
    }).catch(function (e) {
      RBM.searchBusy = false;
      var m = String((e && e.message) || e);
      if (/belum masuk/i.test(m)) searchError(q, m);
      else searchError(q, 'Pencarian gagal: ' + m);
    });
  };

  /* ---------- bertahan saat jendela/tab ditinggal ---------- */
  document.addEventListener('visibilitychange', function () {
    var hidden = document.visibilityState === 'hidden';
    /* Animasi CSS panel musik dijeda saat tab tidak terlihat (hemat CPU/baterai). */
    document.documentElement.classList.toggle('rbm-bg', hidden);
    if (hidden) {
      /* Pemutar YouTube kerap menjeda sendiri begitu halaman disembunyikan;
         nyatakan ulang niat memutar supaya lagu tidak mati. */
      if (RBM.wantPlay) resumeIfStopped();
      sessSave();
    } else {
      if (RBM.wantPlay) { GUARD.tries = 0; resumeIfStopped(); }
      vizSync();
    }
  });
  window.addEventListener('resize', function () { if (RBM.panel && RBM.panel.classList.contains('on') && !RBM.minimized) sizePlayerToFrame(); });
  window.addEventListener('focus', function () { if (RBM.wantPlay) resumeIfStopped(); });
  window.addEventListener('pageshow', function (e) { if (e && e.persisted && RBM.wantPlay) resumeIfStopped(); });
  window.addEventListener('pagehide', function () { sessSave(); });

  document.addEventListener('fullscreenchange', function () {
    /* Keluar dari layar penuh (Esc/tombol browser) juga mengakhiri mode
       bioskop/layar penuh supaya tidak tersisa lapisan gelap atau kontrol
       yang menutupi halaman. */
    if (document.fullscreenElement || !RBM.panel) return;
    if (RBM.cinema) fsLeave('cinema', true);
    if (RBM.full) fsLeave('full', true);
  });
  document.addEventListener('keydown', function (e) {
    /* Saat dikecilkan panel tetap punya kelas .on (agar iframe terus hidup),
       tetapi pintasannya tidak boleh lagi merebut Esc/Spasi milik halaman. */
    if (!RBM.panel || !RBM.panel.classList.contains('on') || RBM.minimized) return;
    var tag = (e.target && e.target.tagName || '').toLowerCase();
    var typing = tag === 'input' || tag === 'textarea' || tag === 'select';
    if (e.key === 'Escape') {
      if (RBM.cinema) { e.preventDefault(); setCinema(false); return; }
      if (RBM.full) { e.preventDefault(); window.rbMusicFull(); }
      else if (!typing) { e.preventDefault(); close(); }
      return;
    }
    /* Cari tanpa meninggalkan papan ketik. */
    if ((e.key === '/' && !typing) || ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K'))) {
      e.preventDefault();
      var f0 = $('rbm-q');
      if (f0) { f0.focus(); try { f0.select(); } catch (x) { } }
      return;
    }
    if (typing) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (!RBM.results.length) return;
      e.preventDefault();
      var step = e.key === 'ArrowDown' ? 1 : -1;
      RBM.kbIdx = (RBM.kbIdx + step + RBM.results.length) % RBM.results.length;
      var rows = document.querySelectorAll('#rbm-results .rbm-row');
      for (var ri = 0; ri < rows.length; ri++) rows[ri].classList.toggle('kb', ri === RBM.kbIdx);
      if (rows[RBM.kbIdx] && rows[RBM.kbIdx].scrollIntoView) rows[RBM.kbIdx].scrollIntoView({ block: 'nearest' });
      return;
    }
    if (e.key === 'Enter' && RBM.kbIdx >= 0 && tag !== 'button' && tag !== 'a') { e.preventDefault(); window.rbMusicPlayIdx(RBM.kbIdx); return; }
    if (e.code === 'Space' || e.key === ' ') {
      /* Spasi pada tombol/tautan yang sedang fokus harus menjalankan tombol itu,
         bukan memicu putar/jeda dua kali. */
      if (tag === 'button' || tag === 'a' || tag === 'label') return;
      e.preventDefault(); window.rbMusicToggle();
    }
    else if (e.key === 'ArrowRight' && RBM.player) { e.preventDefault(); mediaSeek(5); }
    else if (e.key === 'ArrowLeft' && RBM.player) { e.preventDefault(); mediaSeek(-5); }
    else if (e.key === 'm' || e.key === 'M') window.rbMusicMute();
    else if (e.key === 'l' || e.key === 'L') window.rbMusicLoop();
    else if (e.key === 'f' || e.key === 'F') window.rbMusicFull();
    else if (e.key === 'c' || e.key === 'C') { if (RBM.cinema) setCinema(false); else setCinema(true); }
  });

  document.addEventListener('DOMContentLoaded', function () {
    build();
    var ses = sessLoad();
    var last = store('lastId');
    if (ses) {
      /* Halaman dimuat ulang (biasa terjadi di ponsel setelah browser
         ditinggal): antrean dan menit terakhir lagu dipulihkan. Pemutaran
         tidak dipaksa otomatis — browser akan memblokir suara tanpa sentuhan —
         tetapi posisinya tetap, jadi satu tekan ▶ melanjutkan dari tempat
         terakhir. */
      RBM.queue = ses.q.map(function (y) {
        return { id: y.id, title: y.title, channel: y.channel, thumb: y.thumb, duration: y.duration };
      });
      RBM.index = Math.max(0, Math.min(ses.i || 0, RBM.queue.length - 1));
      RBM.resumeTo = ses.play ? (ses.t || 0) : 0;
      var cur0 = RBM.queue[RBM.index] || {};
      setText('rbm-title', cur0.title || 'Terakhir diputar');
      setText('rbm-sub', ses.play ? 'Lagu berhenti saat browser ditinggal · tekan ▶' : 'Tekan ▶ untuk melanjutkan');
      setText('rbm-minititle', cur0.title || 'Terakhir diputar');
      setText('rbm-minisub', ses.play ? 'Tekan ▶ untuk melanjutkan' : 'Siap diputar');
      paintQueueCount();
      if (cur0.id) {
        var art0 = $('rbm-miniart');
        if (art0) art0.src = cur0.thumb || ('https://i.ytimg.com/vi/' + cur0.id + '/mqdefault.jpg');
      }
      /* Tampilkan bilah mini hanya bila lagu memang sedang diputar saat
         halaman ditinggal, supaya tidak muncul tanpa diminta. */
      if (ses.play) setMini(true);
    } else if (last && /^[A-Za-z0-9_-]{11}$/.test(last)) {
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
    paintFav();
    favLoad();
    /* Sesi login biasanya terbaca setelah DOM siap. Saat itu favorit tamu harus
       ikut dipindahkan & diunggah tanpa menunggu panel musik dibuka. */
    try {
      if (window.firebase && window.firebase.auth) {
        window.firebase.auth().onAuthStateChanged(function (u) {
          if (!u || !FV) return;
          var key = favKey(u.uid);
          var perlu = favRead('rbmfav_tamu').length > 0 || FV.pending(favRead(key)).length > 0;
          if (perlu) favLoad();
        });
      }
    } catch (e) { }
  });
})();
