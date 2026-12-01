/* ==========================================================================
   RB — EVALUASI LATIHAN & TRYOUT
   - Layar periksa sebelum mengumpulkan: nomor terjawab/ragu/kosong + lompat.
   - Waktu per soal (S.spent) dicatat tanpa timer tambahan.
   - Ringkasan hasil: rata-rata waktu, soal terlama, tabel topik, 3 terlemah,
     dan rencana 15 menit dari topik terlemah.
   Semua keadaan disimpan di objek S / localStorage, bukan di DOM, karena
   show() merender ulang seluruh #app pada setiap jawaban.
   ========================================================================== */
(function (root) {
  'use strict';

  function answeredVal(v) {
    if (v == null) return false;
    if (Array.isArray(v)) return v.length > 0;
    return String(v).trim() !== '';
  }
  function okEntry(x) {
    if (!x) return false;
    var t = x.tipe || 'pg';
    if (t === 'essay') return +x.sc >= 60;
    if (t === 'multi') {
      var p = Array.isArray(x.pick) ? x.pick.slice().sort() : [];
      var a = Array.isArray(x.a) ? x.a.slice().sort() : [];
      return p.length === a.length && p.every(function (v, i) { return v === a[i]; });
    }
    return x.pick === x.a;
  }

  function reviewModel(o) {
    o = o || {};
    var qs = Array.isArray(o.qs) ? o.qs : [];
    var sel = Array.isArray(o.sel) ? o.sel : [];
    var flag = Array.isArray(o.flag) ? o.flag : [];
    var m = { total: qs.length, answered: 0, blank: 0, flagged: 0, nums: [] };
    for (var i = 0; i < qs.length; i++) {
      var done = answeredVal(sel[i]);
      if (done) m.answered++; else m.blank++;
      if (flag[i]) m.flagged++;
      m.nums.push({ i: i, state: flag[i] ? 'flagged' : done ? 'done' : 'blank' });
    }
    return m;
  }

  function summarize(o) {
    o = o || {};
    var ans = Array.isArray(o.ans) ? o.ans : [];
    var spent = Array.isArray(o.spent) ? o.spent : [];
    var n = ans.length;
    var totalMs = 0, slowest = null;
    for (var i = 0; i < n; i++) {
      var ms = Math.max(0, +spent[i] || 0);
      totalMs += ms;
      if (ms > 0 && (!slowest || ms > slowest.ms)) slowest = { i: i, ms: ms };
    }
    var map = {};
    ans.forEach(function (x) {
      var topic = String((x && x.sub) || (o.qs && o.qs[0] && o.qs[0].mapel) || 'Umum').trim() || 'Umum';
      var t = map[topic] || (map[topic] = { topic: topic, ok: 0, total: 0 });
      t.total++;
      if (okEntry(x)) t.ok++;
    });
    var topics = Object.keys(map).map(function (k) {
      var t = map[k];
      t.pct = t.total ? Math.round(t.ok / t.total * 100) : 0;
      return t;
    }).sort(function (a, b) { return b.total - a.total || a.pct - b.pct; });
    return {
      n: n,
      avg: n ? Math.round(totalMs / n / 1000) : 0,
      slowest: slowest ? { i: slowest.i, sec: Math.round(slowest.ms / 1000), q: String((ans[slowest.i] && ans[slowest.i].q) || '') } : null,
      topics: topics,
      weakest: topics.filter(function (t) { return t.pct < 100; }).slice(0, 3)
    };
  }

  var RBL = { reviewModel: reviewModel, summarize: summarize, okEntry: okEntry, answeredVal: answeredVal };

  if (typeof module !== 'undefined' && module.exports) module.exports = RBL;
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  window.RBL = RBL;

  function S() { return window.S || {}; }
  function esc(s) { return typeof window.rb26Safe === 'function' ? window.rb26Safe(s) : String(s == null ? '' : s); }
  function fmtSec(s) { s = Math.max(0, Math.round(+s || 0)); return (s >= 60 ? Math.floor(s / 60) + ' mnt ' : '') + (s % 60) + ' dtk'; }

  /* ---------- 1. waktu per soal ---------- */
  function hookShow() {
    if (typeof window.show !== 'function') return;
    var base = window.show;
    window.show = function () {
      var st = S(), now = Date.now();
      if (st._qat && st._qi != null) {
        var d = now - st._qat;
        /* Abaikan jeda tak wajar (tab ditinggal) supaya rata-rata tidak meledak. */
        if (d > 0 && d < 300000) {
          if (!Array.isArray(st.spent)) st.spent = [];
          st.spent[st._qi] = (+st.spent[st._qi] || 0) + d;
        }
      }
      st._qi = st.i;
      st._qat = now;
      return base.apply(this, arguments);
    };
  }

  /* ---------- 2. layar periksa sebelum kumpul ---------- */
  function closeReview() {
    var el = document.getElementById('rblReview');
    if (el && el.parentNode) el.parentNode.removeChild(el);
    document.documentElement.classList.remove('rbl-lock');
  }

  function openReview() {
    var st = S();
    if (!Array.isArray(st.qs) || !st.qs.length) return false;
    var m = reviewModel({ qs: st.qs, sel: st.sel, flag: st.flag });
    var old = document.getElementById('rblReview');
    if (old) old.parentNode.removeChild(old);
    var html = '<div class="rbl-modal" id="rblReview" role="dialog" aria-modal="true" aria-label="Periksa sebelum mengumpulkan">'
      + '<div class="rbl-box">'
      + '<div class="rbl-head"><div><b>Periksa dulu</b><span>' + esc(st.mapel || '') + ' · ' + m.total + ' soal</span></div>'
      + '<button type="button" class="x" onclick="RBL.closeReview()" aria-label="Tutup">Tutup</button></div>'
      + '<div class="rbl-sum">'
      + '<div><b>' + m.answered + '</b><span>terjawab</span></div>'
      + '<div><b>' + m.flagged + '</b><span>ditandai ragu</span></div>'
      + '<div><b>' + m.blank + '</b><span>kosong</span></div>'
      + '</div>'
      + '<div class="rbl-nums">' + m.nums.map(function (n) {
        return '<button type="button" class="rbl-n ' + n.state + '" onclick="RBL.jump(' + n.i + ')">' + (n.i + 1) + '</button>';
      }).join('') + '</div>'
      + '<p class="rbl-note">Yang kosong dihitung salah. Tekan nomor untuk memeriksa soal itu.</p>'
      + '<div class="rbl-acts"><button type="button" class="btn alt" onclick="RBL.closeReview()">Kembali mengerjakan</button>'
      + '<button type="button" class="btn" onclick="RBL.submit()">Kumpulkan ' + m.answered + '/' + m.total + '</button></div>'
      + '</div></div>';
    document.body.insertAdjacentHTML('beforeend', html);
    document.documentElement.classList.add('rbl-lock');
    return true;
  }

  function jump(i) {
    var st = S();
    if (!Array.isArray(st.qs) || i < 0 || i >= st.qs.length) return;
    closeReview();
    st.i = i;
    if (typeof window.show === 'function') window.show();
  }

  function submit() {
    var st = S();
    closeReview();
    st._qat = 0;
    /* S.finishing dijaga mesin utama (finish() V21): jangan pernah memanggil
       finish dua kali dari tombol dan timer sekaligus. */
    if (st.finishing) return;
    if (typeof window.finish === 'function') window.finish();
  }

  function hookConfirm() {
    if (typeof window.confirmFinish !== 'function') return;
    var base = window.confirmFinish;
    window.confirmFinish = function () {
      var st = S();
      if (!Array.isArray(st.qs) || !st.qs.length) return base.apply(this, arguments);
      return openReview();
    };
  }

  /* ---------- 3. ringkasan hasil ---------- */
  function summaryHtml() {
    var st = S();
    if (!Array.isArray(st.ans) || !st.ans.length) return '';
    var s = summarize({ ans: st.ans, qs: st.qs, spent: st.spent });
    if (!s.n) return '';
    var rows = s.topics.map(function (t) {
      return '<div class="rbl-topic"><span>' + esc(t.topic) + '</span>'
        + '<i><b style="width:' + t.pct + '%"></b></i>'
        + '<em>' + t.ok + '/' + t.total + '</em></div>';
    }).join('');
    var weak = s.weakest.length ? s.weakest : [];
    return '<div class="card rbl-summary" id="rblSummary">'
      + '<div class="rb-card-head"><h3>Analisis sesi</h3><span class="rb-pill">' + s.n + ' soal</span></div>'
      + '<div class="rbl-facts">'
      + '<div><b>' + fmtSec(s.avg) + '</b><span>rata-rata per soal</span></div>'
      + '<div><b>' + (s.slowest ? fmtSec(s.slowest.sec) : '—') + '</b><span>soal terlama</span></div>'
      + '<div><b>' + (s.weakest.length ? s.weakest[0].pct + '%' : '—') + '</b><span>topik terlemah</span></div>'
      + '</div>'
      + (s.slowest ? '<p class="rbl-note">Terlama: “' + esc(String(s.slowest.q).slice(0, 90)) + (String(s.slowest.q).length > 90 ? '…' : '') + '”.</p>' : '')
      + (rows ? '<div class="rbl-topics">' + rows + '</div>' : '')
      + (weak.length ? '<div class="rbl-plan"><b>Rencana 15 menit</b><ol>'
        + weak.map(function (t, i) {
          return '<li>10 soal <b>' + esc(t.topic) + '</b> (akurasi ' + t.pct + '%)' + (i === 0 ? ' — mulai dari sini.' : '.') + '</li>';
        }).join('')
        + '<li>Baca ulang pembahasan soal yang salah, lalu ulangi tanpa melihat kunci.</li>'
        + '</ol><button type="button" class="btn alt" onclick="RBL.plan()">Mulai rencana ini</button></div>' : '')
      + '<div class="rbl-actions">'
      + (Array.isArray(st.wrong) && st.wrong.length ? '<button type="button" class="btn" onclick="RBL.drill()">Latih ulang ' + st.wrong.length + ' soal salah</button>' : '')
      + '</div></div>';
  }

  function mountSummary() {
    var host = document.getElementById('app');
    if (!host) return;
    var old = document.getElementById('rblSummary');
    if (old) old.parentNode.removeChild(old);
    var html = summaryHtml();
    if (!html) return;
    var first = host.querySelector('.card');
    if (first) first.insertAdjacentHTML('afterend', html);
    else host.insertAdjacentHTML('afterbegin', html);
  }

  function hookFinish() {
    if (typeof window.finish !== 'function') return;
    var base = window.finish;
    window.finish = async function () {
      var r = await base.apply(this, arguments);
      try { mountSummary(); } catch (e) { console.warn('RBL ringkasan:', e && e.message); }
      return r;
    };
  }

  function plan() {
    var st = S();
    var s = summarize({ ans: st.ans, qs: st.qs, spent: st.spent });
    var topic = s.weakest.length ? s.weakest[0].topic : '';
    if (!topic || typeof window.rbSubStart !== 'function') return;
    window.rbSubStart(topic, 'latihan');
  }

  function drill() {
    var st = S();
    var wrong = Array.isArray(st.wrong) ? st.wrong : [];
    if (!wrong.length) return;
    /* S.retry membuat finish() tidak menulis riwayat kedua untuk sesi yang sama. */
    st.retry = true;
    st.drill = true;
    try { localStorage.setItem('rbl_drill', '1'); } catch (e) { }
    if (typeof window.retry === 'function') window.retry();
  }

  /* ---------- 4. mulai sesi baru: waktu tidak boleh terbawa ---------- */
  function hookInit() {
    if (typeof window.initRun !== 'function') return;
    var base = window.initRun;
    window.initRun = function () {
      var st = S();
      st.spent = [];
      st._qi = null;
      st._qat = 0;
      return base.apply(this, arguments);
    };
  }

  /* ---------- sambungkan ---------- */
  function hook() {
    RBL.openReview = openReview;
    RBL.closeReview = closeReview;
    RBL.jump = jump;
    RBL.submit = submit;
    RBL.plan = plan;
    RBL.drill = drill;
    RBL.mountSummary = mountSummary;
    hookShow();
    hookConfirm();
    hookFinish();
    hookInit();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hook);
  else hook();
})(typeof window !== 'undefined' ? window : globalThis);
