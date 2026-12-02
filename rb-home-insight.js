/* ==========================================================================
   RB — ANALITIK BERANDA (lapisan data)
   Satu sumber data untuk Beranda: riwayat `hasil` dari Firestore (cache 60
   detik), rincian sesi per tanggal, topik terlemah, ritme jam belajar, dan
   status sesi pasar dunia.

   Prinsip:
   - Query hanya milik sendiri: where('uid','==',uid) + limit(120). Tanpa
     orderBy gabungan supaya tidak butuh indeks komposit.
   - Saat jaringan/Firestore gagal, cache lokal dipakai dan UI menandai
     "data terbatas" — Beranda tidak boleh kosong karena satu permintaan.
   - Fungsi agregat murni (tanpa DOM) supaya bisa diuji dengan node:test.
   ========================================================================== */
(function (root) {
  'use strict';

  var CACHE_MS = 60000;
  var LIMIT = 120;

  /* ---------- util murni ---------- */
  function pad(n) { return String(n).padStart(2, '0'); }
  function dayKey(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  function keyOf(ms) {
    var d = new Date(+ms || 0);
    if (!isFinite(d.getTime())) return '';
    return dayKey(d);
  }
  function num(n) { return new Intl.NumberFormat('id-ID').format(Number(n) || 0); }
  function pct(a, b) { return b > 0 ? Math.round(a / b * 100) : 0; }
  function okEntry(x) {
    if (!x) return false;
    var t = x.tipe || 'pg';
    if (t === 'essay') return (x.sc != null ? +x.sc >= 60 : false);
    if (t === 'multi') {
      var pick = Array.isArray(x.pick) ? x.pick.slice().sort() : [];
      var ans = Array.isArray(x.a) ? x.a.slice().sort() : [];
      return pick.length === ans.length && pick.every(function (v, i) { return v === ans[i]; });
    }
    return x.pick === x.a;
  }
  function answered(x) {
    if (!x) return false;
    if (Array.isArray(x.pick)) return x.pick.length > 0;
    return x.pick != null && String(x.pick).trim() !== '';
  }
  function jam(ms) {
    try {
      return new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(+ms));
    } catch (e) { return '--.--'; }
  }
  function normDoc(d) {
    d = d || {};
    var w = d.waktu;
    var ms = w && typeof w === 'object' && w.toDate ? w.toDate().getTime()
      : w && typeof w === 'object' && w.seconds ? w.seconds * 1000
        : (typeof w === 'number' ? w : (w ? Date.parse(w) : 0));
    return {
      id: d.id || '',
      mapel: String(d.mapel || ''),
      kategori: String(d.kategori || ''),
      mode: d.mode === 'ujian' ? 'ujian' : 'latihan',
      skor: Math.max(0, Math.round(+d.skor || 0)),
      total: Math.max(0, Math.round(+d.total || 0)),
      waktu: isFinite(ms) ? ms : 0,
      detail: Array.isArray(d.detail) ? d.detail : []
    };
  }
  function sortDesc(a, b) { return (b.waktu || 0) - (a.waktu || 0); }

  function daySessions(items, key) {
    return (items || [])
      .filter(function (x) { return x && keyOf(x.waktu) === key; })
      .sort(function (a, b) { return (a.waktu || 0) - (b.waktu || 0); })
      .map(function (x) {
        var detail = x.detail || [];
        return {
          id: x.id, mapel: x.mapel, mode: x.mode,
          skor: x.skor, total: x.total, pct: pct(x.skor, x.total),
          jam: jam(x.waktu),
          salah: detail.filter(function (d) { return answered(d) && !okEntry(d); }).length,
          kosong: detail.filter(function (d) { return !answered(d); }).length,
          detail: detail
        };
      });
  }

  function weakTopics(items, limit) {
    var map = {};
    (items || []).forEach(function (it) {
      (it.detail || []).forEach(function (d) {
        if (!answered(d)) return;
        var topic = String(d.sub || it.mapel || '').trim();
        if (!topic) return;
        var m = map[topic] || (map[topic] = { topic: topic, salah: 0, total: 0, mapel: it.mapel || '' });
        m.total++;
        if (!okEntry(d)) m.salah++;
      });
    });
    return Object.keys(map).map(function (k) {
      var m = map[k];
      m.akurasi = pct(m.total - m.salah, m.total);
      return m;
    }).sort(function (a, b) {
      return b.salah - a.salah || a.akurasi - b.akurasi || b.total - a.total;
    }).slice(0, limit || 3);
  }

  function hourBuckets(items) {
    var out = [];
    for (var h = 0; h < 24; h++) out.push({ h: h, n: 0, ok: 0 });
    (items || []).forEach(function (it) {
      var d = new Date(+it.waktu || 0);
      if (!isFinite(d.getTime())) return;
      out[d.getHours()].n++;
      out[d.getHours()].ok += (+it.skor || 0);
    });
    return out;
  }

  function bestWindow(buckets, width) {
    width = Math.max(1, Math.min(6, width || 2));
    if (!buckets || !buckets.length) return null;
    var best = null, i, j, sum;
    for (i = 0; i < 24; i++) {
      sum = 0;
      for (j = 0; j < width; j++) sum += (buckets[(i + j) % 24].n || 0);
      /* Seri dimenangkan jam yang lebih malam supaya jendela tidak mundur
         satu jam dari jam belajar sebenarnya. */
      if (sum > 0 && (!best || sum >= best.n)) best = { from: i, to: (i + width - 1) % 24, n: sum };
    }
    return best;
  }

  function streakRisk(days, target, now) {
    days = days || {};
    var key = dayKey(now || new Date());
    var today = days[key] || { n: 0, ok: 0 };
    var left = Math.max(0, (+target || 20) - (+today.n || 0));
    var hour = (now || new Date()).getHours();
    return {
      today: +today.n || 0, left: left, done: left === 0,
      late: left > 0 && hour >= 20,
      hoursLeft: Math.max(0, 23 - hour),
      label: left === 0 ? 'Target hari ini selesai' : (hour >= 20 ? 'Waktu tersisa sedikit' : 'Masih ada waktu hari ini')
    };
  }

  /* ---------- sesi pasar dunia ---------- */
  var ZONES = [
    { name: 'Sydney', tz: 'Australia/Sydney', from: 7, to: 16 },
    { name: 'Tokyo', tz: 'Asia/Tokyo', from: 9, to: 18 },
    { name: 'London', tz: 'Europe/London', from: 8, to: 17 },
    { name: 'New York', tz: 'America/New_York', from: 8, to: 17 }
  ];
  function hourIn(tz, d) {
    try {
      return +new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hour12: false, timeZone: tz }).format(d) % 24;
    } catch (e) { return d.getHours(); }
  }
  function marketState(now) {
    now = now || new Date();
    var wd = '';
    try { wd = new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: 'America/New_York' }).format(now); } catch (e) { wd = ''; }
    /* Pasar valas tutup Jumat 17:00 New York dan buka lagi Minggu 17:00
       New York — bukan seluruh hari Minggu. Tanpa ini, Beranda menulis
       “tutup” padahal sesi Sydney sudah berjalan Minggu malam. */
    var nyHour = hourIn('America/New_York', now);
    var closed = wd === 'Sat'
      || (wd === 'Fri' && nyHour >= 17)
      || (wd === 'Sun' && nyHour < 17);
    var zones = ZONES.map(function (z) {
      var h = hourIn(z.tz, now);
      return { name: z.name, tz: z.tz, hour: h, from: z.from, to: z.to, open: !closed && h >= z.from && h < z.to };
    });
    return {
      closed: closed,
      open: closed ? [] : zones.filter(function (z) { return z.open; }).map(function (z) { return z.name; }),
      zones: zones,
      wd: wd
    };
  }

  /* ---------- model rincian tanggal ---------- */
  function detailModel(o) {
    o = o || {};
    var sessions = daySessions(o.items || [], o.key);
    if (sessions.length) {
      var n = 0, total = 0, wrong = 0;
      sessions.forEach(function (s) { n += s.skor; total += s.total; wrong += s.salah; });
      return {
        key: o.key, source: 'firestore', sessions: sessions, empty: false,
        wrong: wrong, pct: pct(n, total),
        total: { n: n, total: total, pct: pct(n, total), wrong: wrong }
      };
    }
    var agg = o.aggregate || { n: 0, ok: 0 };
    if (+agg.n > 0) {
      return {
        key: o.key, source: 'lokal', sessions: [], empty: false,
        wrong: 0, pct: pct(+agg.ok || 0, +agg.n || 0),
        total: { n: +agg.ok || 0, total: +agg.n || 0, pct: pct(+agg.ok || 0, +agg.n || 0), wrong: 0 }
      };
    }
    return { key: o.key, source: 'kosong', sessions: [], empty: true, wrong: 0, pct: 0, total: { n: 0, total: 0, pct: 0, wrong: 0 } };
  }

  var RBH = {
    dayKey: dayKey, keyOf: keyOf, normDoc: normDoc, daySessions: daySessions,
    weakTopics: weakTopics, hourBuckets: hourBuckets, bestWindow: bestWindow,
    streakRisk: streakRisk, marketState: marketState, detailModel: detailModel,
    okEntry: okEntry, answered: answered, pct: pct, num: num, enc: enc,
    cache: null, at: 0, offline: false, busy: null
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = RBH;
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  window.RBH = RBH;

  function safe(s) { return typeof window.rb26Safe === 'function' ? window.rb26Safe(s) : String(s == null ? '' : s); }
  /* Nilai untuk atribut onclick yang memakai string berkutip tunggal.
     encodeURIComponent TIDAK mengubah ' ( ) — apostrof dari topik hasil AI
     akan menutup string JS, mematahkan tombol, dan membuka celah HTML/JS
     injection. Semua karakter itu dienkode di sini. */
  function enc(s) {
    return encodeURIComponent(String(s == null ? '' : s))
      .replace(/'/g, '%27').replace(/\(/g, '%28').replace(/\)/g, '%29');
  }
  function uidOf() { return (window.user && window.user.uid) || ''; }
  function storeKey(u) { return 'rbh_hasil_' + (u || 'tamu'); }
  function readLocal(u) {
    try {
      var raw = localStorage.getItem(storeKey(u));
      if (!raw) return null;
      var x = JSON.parse(raw);
      if (!x || !Array.isArray(x.items)) return null;
      return x.items.map(code =>
        typeof code === 'object' ? normDoc(code) : null).filter(Boolean);
    } catch (e) { return null; }
  }
  function writeLocal(u, items) {
    try {
      localStorage.setItem(storeKey(u), JSON.stringify({
        at: Date.now(),
        items: items.slice(0, LIMIT).map(function (x) {
          return { id: x.id, mapel: x.mapel, kategori: x.kategori, mode: x.mode, skor: x.skor, total: x.total, waktu: x.waktu };
        })
      }));
    } catch (e) { }
  }

  function load(force) {
    var uid = uidOf();
    if (!force && RBH.cache && Date.now() - RBH.at < CACHE_MS) return Promise.resolve(RBH.cache);
    if (RBH.busy) return RBH.busy;
    var fallback = readLocal(uid);
    if (!uid || !window.db) {
      RBH.cache = fallback || [];
      RBH.offline = true;
      return Promise.resolve(RBH.cache);
    }
    var snap = window.db.collection('hasil').where('uid', '==', uid).limit(LIMIT).get();
    var timeout = new Promise(function (_, reject) { setTimeout(function () { reject(new Error('timeout')); }, 9000); });
    RBH.busy = Promise.race([snap, timeout]).then(function (s) {
      var items = s.docs.map(function (d) {
        var data = d.data() || {};
        data.id = d.id;
        return normDoc(data);
      }).sort(sortDesc);
      RBH.cache = items;
      RBH.at = Date.now();
      RBH.offline = false;
      writeLocal(uid, items);
      return items;
    }).catch(function (e) {
      RBH.offline = true;
      RBH.cache = fallback || [];
      console.warn('RBH hasil:', e && e.message);
      return RBH.cache;
    }).then(function (x) { RBH.busy = null; return x; });
    return RBH.busy;
  }

  function aggregateDays() {
    try {
      var a = typeof window.rb26Act === 'function' ? window.rb26Act() : { days: {} };
      return (a && a.days) || {};
    } catch (e) { return {}; }
  }

  /* ---------- kartu insight di Beranda ---------- */
  function card(icon, title, body, action) {
    return '<div class="rbh-card">'
      + '<div class="rbh-card-top"><span class="rbh-ic" aria-hidden="true">' + icon + '</span><b>' + safe(title) + '</b></div>'
      + '<div class="rbh-card-body">' + body + '</div>'
      + (action || '') + '</div>';
  }

  function insightHtml(items) {
    var weak = weakTopics(items, 3);
    var best = bestWindow(hourBuckets(items), 2);
    var risk = streakRisk(aggregateDays(), (typeof window.v21Target === 'function' ? window.v21Target() : 20));
    var last = (items || []).filter(function (x) { return x.detail && x.detail.length; })[0];
    var limited = !items.length || RBH.offline;
    var html = '<div class="rbh" id="rbh-insight">'
      + '<div class="rbh-head"><b>Yang perlu dikerjakan</b>'
      + (limited ? '<span class="rbh-tag">data terbatas</span>' : '<span class="rbh-tag ok">dari riwayatmu</span>')
      + '</div><div class="rbh-grid">';

    html += card('◎', 'Fokus berikutnya', weak.length
      ? '<p>Topik dengan salah terbanyak: <b>' + safe(weak[0].topic) + '</b> (' + weak[0].salah + ' dari ' + weak[0].total + ' salah).</p>'
        + '<div class="rbh-btns"><button type="button" class="btn alt" onclick="RBH.practice(\'' + enc(weak[0].topic) + '\')">Latih topik ini</button></div>'
      : '<p>Belum ada jawaban salah yang tercatat. Kerjakan satu sesi agar analisis mulai bekerja.</p>');

    html += card('◔', 'Ritme belajar', best
      ? '<p>Kamu paling sering belajar sekitar <b>' + String(best.from).padStart(2, '0') + ':00–' + String(best.to).padStart(2, '0') + ':00</b> (' + best.n + ' sesi).</p>'
      : '<p>Belum cukup riwayat untuk membaca ritme. Tiga sesi sudah cukup.</p>',
      '<div class="rbh-btns"><span class="rbh-meta">' + risk.label + ' · ' + risk.today + ' soal hari ini</span></div>');

    if (last) {
      var wrong = (last.detail || []).filter(function (d) { return answered(d) && !okEntry(d); }).length;
      html += card('↺', 'Ulangi yang salah', '<p>' + safe(last.mapel || 'Sesi terakhir') + ' · ' + last.skor + '/' + last.total
        + (wrong ? ' · ' + wrong + ' soal salah' : ' · tidak ada yang salah') + '</p>'
        + '<div class="rbh-btns">' + (wrong
          ? '<button type="button" class="btn alt" onclick="RBH.redo(\'' + enc(last.id) + '\')">Ulangi ' + wrong + ' soal</button>'
          : '<span class="rbh-meta">Sesi ini bersih.</span>') + '</div>');
    } else {
      html += card('↺', 'Ulangi yang salah', '<p>Belum ada sesi dengan rincian jawaban. Sesi baru menyimpan rincian otomatis.</p>');
    }

    var recent = (items || []).slice(0, 3);
    html += card('▪', 'Aktivitas terakhir', recent.length
      ? '<ul class="rbh-list">' + recent.map(function (x) {
        return '<li><span>' + safe(x.mapel || 'Latihan') + '</span><b>' + x.skor + '/' + x.total + '</b><em>' + jam(x.waktu) + '</em></li>';
      }).join('') + '</ul>'
      : '<p>Selesaikan latihan pertama; riwayat akan muncul di sini.</p>');

    return html + '</div></div>';
  }

  function mount() {
    var hero = document.querySelector('#pane .rb-hero');
    if (!hero) return;
    var old = document.getElementById('rbh-insight');
    if (old) old.parentNode.removeChild(old);
    hero.insertAdjacentHTML('afterend', insightHtml(RBH.cache || []));
    if (RBH.cache === null) {
      load().then(function () {
        if (document.getElementById('rbh-insight')) mount();
      });
    }
  }

  function practice(topic) {
    var t = topic;
    try { t = decodeURIComponent(topic); } catch (e) { }
    if (typeof window.rbSubStart === 'function') window.rbSubStart(t, 'latihan');
  }

  function redo(id) {
    try { id = decodeURIComponent(id); } catch (e) { }
    var it = (RBH.cache || []).find(function (x) { return x.id === id; });
    if (!it) return;
    var wrong = (it.detail || []).filter(function (d) { return answered(d) && !okEntry(d); });
    if (!wrong.length) {
      if (typeof window.v21Toast === 'function') window.v21Toast('Tidak ada soal salah di sesi ini');
      return;
    }
    var S = window.S;
    if (!S) return;
    S.sec = it.kategori || S.sec;
    S.mapel = it.mapel || S.mapel;
    S.wrong = wrong;
    if (typeof window.retry === 'function') window.retry();
  }

  /* ---------- rincian tanggal di kalender ---------- */
  function calDetailHtml() {
    var key = (window.RB26 && window.RB26.calSel) || '';
    if (!key) return 'Ketuk tanggal untuk melihat rincian belajar hari itu.';
    var days = aggregateDays();
    var model = detailModel({ key: key, items: RBH.cache || [], aggregate: days[key] || { n: 0, ok: 0 } });
    var label = key;
    try {
      var p = key.split('-').map(Number);
      label = new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(p[0], p[1] - 1, p[2]));
    } catch (e) { }

    if (RBH.cache === null && uidOf()) {
      load().then(function () {
        var box = document.getElementById('rbcaldetail');
        if (box && window.RB26 && window.RB26.calSel === key) box.innerHTML = calDetailHtml();
      });
    }

    if (model.empty) {
      return '<b>' + safe(label) + '</b><br>Belum ada latihan tercatat. Mulai 5 soal hari ini untuk menjaga rantai belajar.'
        + (RBH.offline && uidOf() ? '<div class="rbh-note">Data Firestore belum terbaca; rincian mungkin belum lengkap.</div>' : '');
    }
    if (!model.sessions.length) {
      return '<b>' + safe(label) + '</b><br>' + model.total.total + ' soal dikerjakan • ' + model.total.n + ' benar • ' + model.total.pct + '% akurasi'
        + '<div class="rbh-note">Rincian per sesi belum tersimpan untuk tanggal ini (riwayat lama).</div>';
    }
    return '<b>' + safe(label) + '</b><div class="rbh-sumb">'
      + '<span><b>' + model.total.total + '</b> soal</span>'
      + '<span><b>' + model.total.n + '</b> benar</span>'
      + '<span><b>' + model.total.pct + '%</b> akurasi</span></div>'
      + '<ul class="rbh-sesi">' + model.sessions.map(function (s) {
        return '<li><div><b>' + safe(s.mapel || 'Latihan') + '</b><small>' + s.jam + ' · ' + (s.mode === 'ujian' ? 'tryout' : 'latihan')
          + (s.salah ? ' · ' + s.salah + ' salah' : '') + '</small></div>'
          + '<span class="rbh-score">' + s.skor + '/' + s.total + '</span>'
          + (s.salah ? '<button type="button" class="x" onclick="RBH.redo(\'' + enc(s.id) + '\')">Ulangi</button>' : '')
          + '</li>';
      }).join('') + '</ul>';
  }

  /* ---------- jam dunia + sesi pasar ---------- */
  var CLOCKS = [
    ['Jakarta', 'Asia/Jakarta', ''],
    ['Singapura', 'Asia/Singapore', ''],
    ['Tokyo', 'Asia/Tokyo', 'Tokyo'],
    ['Dubai', 'Asia/Dubai', ''],
    ['London', 'Europe/London', 'London'],
    ['New York', 'America/New_York', 'New York'],
    ['Sydney', 'Australia/Sydney', 'Sydney']
  ];
  function clocksHtml() {
    var st = marketState(new Date());
    var pill = st.closed
      ? '<span class="rbh-mkt closed">Pasar tutup · akhir pekan</span>'
      : '<span class="rbh-mkt' + (st.open.length ? ' live' : '') + '">' + (st.open.length ? 'Sesi aktif: ' + st.open.join(' · ') : 'Jeda antar sesi') + '</span>';
    return '<div class="rbh-mktrow">' + pill + '<span class="rbh-note">jam lokal perangkat</span></div>'
      + '<div class="rb-clocks">' + CLOCKS.map(function (z) {
        var zs = st.zones.find(function (x) { return x.name === z[2]; });
        var open = !!(zs && zs.open);
        return '<div class="rb-clock' + (open ? ' on' : '') + '"' + (zs ? ' data-rbzone="' + z[2] + '"' : '') + '>'
          + '<span>' + z[0] + ' <em data-rbzday="' + z[1] + '"></em></span>'
          + '<b data-rbz="' + z[1] + '">--:--:--</b>'
          + (zs ? '<u>' + (open ? 'buka' : 'tutup') + '</u>' : '')
          + '</div>';
      }).join('') + '</div>';
  }

  /* Timer disimpan di modul ini, bukan hanya di window.RB26: bila RB26 tidak
     terbaca (mis. skrip dimuat ulang sebagian), jam tetap berdetak. */
  var clockTimer = 0;
  function startClocks() {
    clearInterval(clockTimer);
    clockTimer = 0;
    function parseKey(k) { var p = String(k).split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); }
    var tick = function () {
      var els = document.querySelectorAll('[data-rbz]');
      if (!els.length) { clearInterval(clockTimer); clockTimer = 0; return; }
      var now = new Date(), localKey = dayKey(now);
      var st = marketState(now);
      els.forEach(function (el) {
        var tz = el.getAttribute('data-rbz');
        try {
          el.textContent = new Intl.DateTimeFormat('id-ID', { timeZone: tz, hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).format(now);
          var dayEl = document.querySelector('[data-rbzday="' + tz + '"]');
          if (dayEl) {
            var zk = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
            var diff = Math.round((parseKey(zk) - parseKey(localKey)) / 86400000);
            dayEl.textContent = diff === 0 ? 'hari ini' : diff > 0 ? '+' + diff + ' hari' : diff + ' hari';
          }
        } catch (e) { el.textContent = '—'; }
      });
      st.zones.forEach(function (z) {
        var box = document.querySelector('[data-rbzone="' + z.name + '"]');
        if (!box) return;
        box.classList.toggle('on', z.open);
        var u = box.querySelector('u');
        if (u) u.textContent = z.open ? 'buka' : 'tutup';
      });
      var pill = document.querySelector('.rbh-mkt');
      if (pill) {
        pill.className = 'rbh-mkt' + (st.closed ? ' closed' : st.open.length ? ' live' : '');
        pill.textContent = st.closed ? 'Pasar tutup · akhir pekan' : (st.open.length ? 'Sesi aktif: ' + st.open.join(' · ') : 'Jeda antar sesi');
      }
    };
    tick();
    clockTimer = setInterval(tick, 1000);
    if (window.RB26) window.RB26.clockTimer = clockTimer;
  }

  /* ---------- sambungkan tanpa mengubah mesin latihan ---------- */
  function hook() {
    if (typeof window.rb26CalDetailHtml === 'function') window.rb26CalDetailHtml = calDetailHtml;
    if (typeof window.rb26CalPick === 'function') {
      var pick = window.rb26CalPick;
      window.rb26CalPick = function (k) {
        pick(k);
        if (RBH.cache === null) load().then(function () {
          var box = document.getElementById('rbcaldetail');
          if (box) box.innerHTML = calDetailHtml();
        });
      };
    }
    if (typeof window.rb26ClocksHtml === 'function') window.rb26ClocksHtml = clocksHtml;
    if (typeof window.rb26StartClocks === 'function') window.rb26StartClocks = startClocks;
    if (typeof window.pBeranda === 'function') {
      var base = window.pBeranda;
      window.pBeranda = function () {
        var r = base.apply(this, arguments);
        try { mount(); } catch (e) { console.warn('RBH kartu:', e && e.message); }
        return r;
      };
    }
    RBH.mount = mount;
    RBH.practice = practice;
    RBH.redo = redo;
    RBH.calDetailHtml = calDetailHtml;
    RBH.clocksHtml = clocksHtml;
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hook);
  else hook();
})(typeof window !== 'undefined' ? window : globalThis);
