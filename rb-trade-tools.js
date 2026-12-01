/* ==========================================================================
   RB — STATISTIK JURNAL TRADING
   Membaca koleksi `jurnal` milik sendiri, lalu menampilkan statistik yang
   bisa ditindaklanjuti: winrate, total R, expectancy, profit factor, kurva
   ekuitas R (SVG tanpa library), filter, hapus, dan ekspor CSV.

   Fungsi statistik murni diekspor untuk node:test; bagian DOM hanya berjalan
   di browser dan tidak pernah menulis data kecuali saat pengguna menghapus.
   ========================================================================== */
(function (root) {
  'use strict';

  function closedOf(items) {
    return (items || []).filter(function (x) { return x && x.r != null && isFinite(+x.r); });
  }
  function byTime(a, b) { return (+a.waktu || 0) - (+b.waktu || 0); }
  function r2(v) { return Math.round((+v || 0) * 100) / 100; }

  function stats(items) {
    var all = items || [];
    var closed = closedOf(all).sort(byTime);
    var wins = 0, losses = 0, grossWin = 0, grossLoss = 0, totalR = 0, best = 0, worst = 0;
    closed.forEach(function (x) {
      var r = +x.r;
      totalR += r;
      if (r > 0) { wins++; grossWin += r; }
      else if (r < 0) { losses++; grossLoss += Math.abs(r); }
      if (r > best) best = r;
      if (r < worst) worst = r;
    });
    var nClosed = closed.length;
    return {
      n: all.length,
      closed: nClosed,
      open: all.length - nClosed,
      wins: wins,
      losses: losses,
      winrate: nClosed ? Math.round(wins / nClosed * 100) : 0,
      totalR: r2(totalR),
      avgR: nClosed ? r2(totalR / nClosed) : 0,
      profitFactor: grossLoss > 0 ? r2(grossWin / grossLoss) : (grossWin > 0 ? r2(grossWin) : 0),
      best: r2(best),
      worst: r2(worst)
    };
  }

  function equity(items) {
    var out = [], cum = 0;
    closedOf(items).sort(byTime).forEach(function (x) {
      cum += +x.r;
      out.push({ id: x.id, r: r2(cum), waktu: +x.waktu || 0 });
    });
    return out;
  }

  function polyline(series, w, h) {
    w = +w || 100; h = +h || 30;
    var pts = series || [];
    if (!pts.length) return '';
    var rs = pts.map(function (p) { return +p.r || 0; });
    var min = Math.min.apply(null, rs), max = Math.max.apply(null, rs);
    var span = max - min, pad = 2;
    return pts.map(function (p, i) {
      var x = pts.length === 1 ? 0 : i / (pts.length - 1) * w;
      var y = span === 0 ? h / 2 : pad + (max - (+p.r || 0)) / span * (h - pad * 2);
      return x.toFixed(1) + ',' + y.toFixed(1);
    }).join(' ');
  }

  function csvCell(v) {
    var s = String(v == null ? '' : v);
    return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  function iso(ms) {
    var d = new Date(+ms || 0);
    if (!isFinite(d.getTime())) return '';
    function p(n) { return String(n).padStart(2, '0'); }
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }
  function csv(items) {
    var head = ['waktu', 'pair', 'arah', 'setup', 'r', 'catatan'];
    var rows = (items || []).slice().sort(byTime).map(function (x) {
      return [iso(x.waktu), x.pair || '', x.arah || '', x.setup || '', x.r == null ? '' : x.r, x.catatan || ''].map(csvCell).join(',');
    });
    return [head.join(',')].concat(rows).join('\n');
  }

  function filter(items, kind) {
    var all = items || [];
    if (kind === 'menang') return all.filter(function (x) { return x.r != null && +x.r > 0; });
    if (kind === 'kalah') return all.filter(function (x) { return x.r != null && +x.r < 0; });
    if (kind === 'terbuka') return all.filter(function (x) { return x.r == null || x.r === ''; });
    return all;
  }

  var RTT = {
    stats: stats, equity: equity, polyline: polyline, csv: csv, filter: filter,
    items: [], at: 0, view: 'semua', busy: null
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = RTT;
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  window.RTT = RTT;

  function $(id) { return document.getElementById(id); }
  function esc(s) { return typeof window.rb26Safe === 'function' ? window.rb26Safe(s) : String(s == null ? '' : s); }
  function uidOf() { return (window.user && window.user.uid) || ''; }

  function load(force) {
    var uid = uidOf();
    if (!force && RTT.items.length && Date.now() - RTT.at < 60000) return Promise.resolve(RTT.items);
    if (RTT.busy) return RTT.busy;
    if (!uid || !window.db) return Promise.resolve(RTT.items);
    RTT.busy = window.db.collection('jurnal').where('uid', '==', uid).limit(300).get().then(function (s) {
      RTT.items = s.docs.map(function (d) {
        var x = d.data() || {};
        x.id = d.id;
        x.waktu = x.waktu && typeof x.waktu === 'object' && x.waktu.toDate ? x.waktu.toDate().getTime()
          : x.waktu && typeof x.waktu === 'object' && x.waktu.seconds ? x.waktu.seconds * 1000
            : (+x.waktu || 0);
        return x;
      }).sort(function (a, b) { return (b.waktu || 0) - (a.waktu || 0); });
      RTT.at = Date.now();
      return RTT.items;
    }).catch(function (e) {
      console.warn('RTT jurnal:', e && e.message);
      return RTT.items;
    }).then(function (x) { RTT.busy = null; return x; });
    return RTT.busy;
  }

  function render() {
    var box = $('jlist');
    if (!box) return;
    var all = RTT.items.slice();
    var s = stats(all);
    var list = filter(all, RTT.view);
    var eq = equity(all);
    var line = polyline(eq, 240, 46);
    var host = box.closest('.card');
    if (host && !$('rttStats')) {
      host.insertAdjacentHTML('beforebegin', '<div class="card rtt" id="rttStats"></div>');
      var head = host.querySelector('h3');
      if (head && !document.querySelector('.rtt-filter')) {
        head.insertAdjacentHTML('afterend', '<div class="rtt-filter" role="group" aria-label="Saring jurnal">'
          + [['semua', 'Semua'], ['menang', 'Menang'], ['kalah', 'Kalah'], ['terbuka', 'Belum ditutup']].map(function (f) {
            return '<button type="button" class="x' + (RTT.view === f[0] ? ' on' : '') + '" onclick="RTT.setView(\'' + f[0] + '\')">' + f[1] + '</button>';
          }).join('') + '</div>');
      }
    }
    /* Isi kartu ditulis ulang setiap render. Dulu kurva ekuitas hanya dibuat
       saat kartu pertama dipasang (data masih kosong), sehingga setelah jurnal
       termuat jumlah trade dan kurva tidak pernah ikut berubah. */
    var statBox = $('rttStats');
    if (statBox) {
      statBox.innerHTML = '<div class="rb-card-head"><h3>Statistik jurnal</h3><span class="rb-pill">' + s.n + ' trade</span></div>'
        + '<div class="rtt-facts">'
        + '<div><b>' + s.winrate + '%</b><span>winrate</span></div>'
        + '<div><b>' + (s.totalR > 0 ? '+' : '') + s.totalR + 'R</b><span>total R</span></div>'
        + '<div><b>' + (s.avgR > 0 ? '+' : '') + s.avgR + 'R</b><span>rata-rata</span></div>'
        + '<div><b>' + s.profitFactor + '</b><span>profit factor</span></div>'
        + '</div>'
        + (line ? '<div class="rtt-eq"><svg viewBox="0 0 240 46" preserveAspectRatio="none" aria-label="Kurva ekuitas R"><polyline points="' + line + '" fill="none" stroke="currentColor" stroke-width="1.6" vector-effect="non-scaling-stroke"></polyline></svg><span>kurva ekuitas R (' + s.closed + ' trade tertutup)</span></div>' : '<div class="rb-note">Tambahkan hasil R pada trade untuk melihat kurva ekuitas.</div>')
        + '<div class="rtt-tools"><button type="button" class="x" onclick="RTT.exportCsv()">Ekspor CSV</button>'
        + '<button type="button" class="x" onclick="RTT.load(true)">Muat ulang</button></div>';
    }
    if (!all.length) {
      box.innerHTML = '<div class="rb-muted-box">Belum ada trade. Catat satu trade (termasuk yang belum ditutup) agar statistik mulai terhitung.</div>';
      return;
    }
    if (!list.length) {
      box.innerHTML = '<div class="rb-muted-box">Tidak ada trade pada filter ini.</div>';
      return;
    }
    box.innerHTML = '<div class="rtt-rows">' + list.map(function (x) {
      var r = x.r == null ? null : +x.r;
      var date = '';
      try { date = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short' }).format(new Date(x.waktu)); } catch (e) { }
      return '<div class="rtt-row">'
        + '<div class="rtt-main"><b>' + esc(x.pair || '—') + ' <i>' + esc(x.arah || '') + '</i></b>'
        + '<small>' + esc(date) + (x.setup ? ' · ' + esc(x.setup) : '') + (x.catatan ? ' · ' + esc(String(x.catatan).slice(0, 70)) : '') + '</small></div>'
        + '<span class="rtt-r ' + (r == null ? 'open' : r > 0 ? 'win' : r < 0 ? 'loss' : '') + '">' + (r == null ? 'terbuka' : (r > 0 ? '+' : '') + r + 'R') + '</span>'
        + '<button type="button" class="x" onclick="RTT.remove(\'' + esc(x.id) + '\')" aria-label="Hapus trade">Hapus</button>'
        + '</div>';
    }).join('') + '</div>';
  }

  function setView(v) {
    RTT.view = ['semua', 'menang', 'kalah', 'terbuka'].indexOf(v) < 0 ? 'semua' : v;
    var btns = document.querySelectorAll('.rtt-filter .x');
    for (var i = 0; i < btns.length; i++) btns[i].classList.remove('on');
    var map = { semua: 0, menang: 1, kalah: 2, terbuka: 3 };
    if (btns[map[RTT.view]]) btns[map[RTT.view]].classList.add('on');
    render();
  }

  function remove(id) {
    if (!id || !confirm('Hapus trade ini dari jurnal? Tindakan ini tidak bisa dibatalkan.')) return;
    if (!window.db || !uidOf()) return;
    window.db.collection('jurnal').doc(id).delete().then(function () {
      RTT.items = RTT.items.filter(function (x) { return x.id !== id; });
      render();
    }).catch(function (e) { alert('Gagal menghapus: ' + (e.message || e)); });
  }

  function exportCsv() {
    var text = csv(RTT.items);
    try {
      var blob = new Blob([text], { type: 'text/csv;charset=utf-8' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'jurnal-trading.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
    } catch (e) {
      alert('Ekspor gagal: ' + (e.message || e));
    }
  }

  RTT.load = load;
  RTT.render = render;
  RTT.setView = setView;
  RTT.remove = remove;
  RTT.exportCsv = exportCsv;

  /* ---------- sambungkan ke halaman Jurnal ---------- */
  function attach() {
    if (typeof window.pJurnal === 'function') {
      var base = window.pJurnal;
      var mounted = false;
      window.pJurnal = function () {
        var r = base.apply(this, arguments);
        mounted = true;
        render();
        load().then(function () { if (mounted && $('jlist')) render(); });
        return r;
      };
    }
    if (typeof window.xJSave === 'function') {
      var save = window.xJSave;
      window.xJSave = async function () {
        var r = await save.apply(this, arguments);
        RTT.at = 0;
        await load(true);
        render();
        return r;
      };
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', attach);
  else attach();
})(typeof window !== 'undefined' ? window : globalThis);
