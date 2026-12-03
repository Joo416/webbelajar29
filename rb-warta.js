/* ==========================================================================
   RB — NEWS WARTAECONOMI (tab Trading)
   Menampilkan berita terbaru wartaeconomi.co.id lalu meminta AI menjelaskan
   mengapa berita itu dapat memengaruhi XAUUSD. Sumber berita diambil lewat
   /api/news (feed resmi situs), jadi tidak ada judul karangan di klien.
   ========================================================================== */
(function (root) {
  'use strict';

  var CACHE = { at: 0, data: null, error: '' };
  var IMPACT = { at: 0, data: null, busy: null };
  var FILTER = 'all';
  var busy = {};

  var RELEVAN = ['emas', 'gold', 'xau', 'the fed', 'federal reserve', 'fomc', 'suku bunga', 'interest rate',
    'inflasi', 'inflation', 'cpi', 'ppi', 'nfp', 'nonfarm', 'payroll', 'dolar', 'dollar', 'yield', 'obligasi',
    'resesi', 'geopolitik', 'timur tengah', 'tarif', 'trump', 'tensi', 'perang', 'safe haven', 'bank sentral'];

  function E(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function F(s) {
    var h = E(s);
    if (typeof root.rbMathFmt === 'function') h = root.rbMathFmt(h);
    return h.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>');
  }
  function $(id) { return root.document.getElementById(id); }
  function when(v) {
    var d = new Date(v);
    if (!v || isNaN(d.getTime())) return '';
    try {
      return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(d);
    } catch (e) { return ''; }
  }
  function relevant(it) {
    var hay = (it.title + ' ' + it.excerpt + ' ' + (it.cats || []).join(' ')).toLowerCase();
    return RELEVAN.some(function (k) { return hay.indexOf(k) >= 0; });
  }
  function rows() {
    var all = (CACHE.data && CACHE.data.items) || [];
    return FILTER === 'rel' ? all.filter(relevant) : all;
  }

  /* Snapshot pasar untuk dampak terukur. Satu permintaan, cache 5 menit di
     server; bila gagal, panel menulis tidak tersedia — tidak diisi angka. */
  function loadImpact(force) {
    if (!force && IMPACT.data && Date.now() - IMPACT.at < 5 * 60000) return Promise.resolve(IMPACT.data);
    if (IMPACT.busy) return IMPACT.busy;
    var h = { Accept: 'application/json' };
    IMPACT.busy = fetch('/api/news?impact=1', { headers: h })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (j && j.ok) { IMPACT = { at: Date.now(), data: j, busy: null }; return j; }
        IMPACT.busy = null;
        return null;
      })
      .catch(function () { IMPACT.busy = null; return null; });
    return IMPACT.busy;
  }

  function impactHtml() {
    var s = IMPACT.data;
    if (!s) return '<div class="rb-muted-box" id="wartaImpact">Snapshot pasar belum termuat; AI tetap bisa menjelaskan berita tanpa angka pasar.</div>';
    if (s.ok === false) return '<div class="rb-muted-box" id="wartaImpact">Snapshot pasar tidak tersedia (' + E(s.error || 'feed gagal') + ').</div>';
    var fx = s.fx || {};
    var n = function (v, suf) { return v == null ? '—' : (v > 0 ? '+' : '') + v + (suf || ''); };
    return '<div class="exp" id="wartaImpact" style="color:var(--tx)"><b>📊 Dampak terukur — snapshot saat ini</b>'
      + '<div class="small" style="margin-top:4px">Harga XAUUSD <b>' + E(s.price == null ? '—' : s.price) + '</b> <span class="mut">(' + E(s.priceSource || '') + ')</span>'
      + ' · DXY 1 jam <b>' + E(n(fx.dxy1h, '%')) + '</b>'
      + ' · Yield 10Y 1 jam <b>' + E(n(fx.yield10_1h, ' pp')) + '</b>'
      + ' · Emas 1 jam <b>' + E(n(fx.gold1hPips, ' pip')) + '</b></div>'
      + ((s.macro || []).length ? (s.macro || []).map(function (x) {
        return '<div class="small mut" style="margin-top:2px">' + E(x.label) + ': <b>' + E(x.value) + E(x.unit || '') + '</b>'
          + (x.chg5 == null ? '' : ' · 5 observasi ' + (x.chg5 > 0 ? '+' : '') + x.chg5 + E(x.unit || '')) + ' · ' + E(x.date) + ' · ' + E(x.source) + '</div>';
      }).join('') : '')
      + ((s.events || []).length ? '<div class="small" style="margin-top:4px;color:var(--warn)"><b>Rilis USD terdekat:</b> ' + (s.events || []).map(function (e) {
        return E(e.title) + ' (' + (e.minutes >= 0 ? e.minutes + ' mnt lagi' : Math.abs(e.minutes) + ' mnt lalu') + (e.forecast ? ', konsensus ' + E(e.forecast) : '') + ')';
      }).join(' · ') + '</div>' : '<div class="small mut" style="margin-top:4px">Tidak ada rilis USD high-impact dalam 12 jam.</div>')
      + '<div class="small mut" style="margin-top:4px">' + E(s.note || '') + ' Angka ini dikirim ke AI bersama berita supaya dampaknya terukur.</div></div>';
  }

  function impactText() {
    var s = IMPACT.data;
    if (!s || s.ok === false) return 'Snapshot pasar tidak tersedia. Sebutkan keterbatasan ini; jangan mengarang harga atau yield.';
    var fx = s.fx || {};
    var out = ['Harga XAUUSD: ' + (s.price == null ? 'tidak tersedia' : s.price + ' (' + (s.priceSource || '') + ')'),
      'DXY 1 jam: ' + (fx.dxy1h == null ? 'tidak tersedia' : fx.dxy1h + '%'),
      'Yield 10Y 1 jam: ' + (fx.yield10_1h == null ? 'tidak tersedia' : fx.yield10_1h + ' pp'),
      'Emas 1 jam: ' + (fx.gold1hPips == null ? 'tidak tersedia' : fx.gold1hPips + ' pip')];
    (s.macro || []).forEach(function (x) { out.push(x.label + ': ' + x.value + (x.unit || '') + ' (' + x.date + ', ' + x.source + ')'); });
    (s.events || []).forEach(function (e) { out.push('Rilis USD: ' + e.title + ' dalam ' + e.minutes + ' menit' + (e.forecast ? ', konsensus ' + e.forecast : '')); });
    return out.join('\n');
  }

  async function load(force) {
    if (!force && CACHE.data && Date.now() - CACHE.at < 5 * 60000) return CACHE.data;
    var msg = $('wartaMsg');
    if (msg) msg.textContent = '⏳ Mengambil berita dari wartaeconomi.co.id...';
    try {
      var h = { Accept: 'application/json' };
      try {
        if (typeof user !== 'undefined' && user && user.getIdToken) h.Authorization = 'Bearer ' + await user.getIdToken();
      } catch (e) { }
      var r = await fetch('/api/news', { headers: h });
      var j = await r.json().catch(function () { return null; });
      if (!r.ok || !j || j.ok === false) throw new Error((j && j.error) || ('server membalas ' + r.status));
      CACHE = { at: Date.now(), data: j, error: '' };
      if (msg) msg.textContent = '';
      return j;
    } catch (e) {
      CACHE.error = (e && e.message) || String(e);
      if (msg) msg.textContent = '⚠️ ' + CACHE.error + ' Buka langsung wartaeconomi.co.id lewat tombol di bawah.';
      return null;
    }
  }

  function itemHtml(it, i) {
    var id = 'w' + i;
    return '<div class="item warta-item">'
      + '<div class="warta-head"><a class="warta-title" href="' + E(it.link) + '" target="_blank" rel="noopener noreferrer">' + E(it.title) + '</a>'
      + (it.date ? '<span class="rb-pill">' + E(when(it.date)) + '</span>' : '') + '</div>'
      + (it.excerpt ? '<div class="small mut">' + E(it.excerpt) + '</div>' : '')
      + (relevant(it) ? '<div class="warta-flag">relevan untuk XAUUSD</div>' : '')
      + '<div class="rb-toolbar" style="margin:8px 0 0"><button type="button" class="btn alt" onclick="wartaAsk(\'' + id + '\')">🤖 Kenapa memengaruhi XAUUSD?</button>'
      + '<a class="x" href="' + E(it.link) + '" target="_blank" rel="noopener noreferrer">Buka ↗</a></div>'
      + '<div id="warta-ai-' + id + '"></div></div>';
  }

  function render() {
    var box = $('wartaList');
    if (!box) return;
    if (!CACHE.data) {
      box.innerHTML = '<div class="rb-muted-box">Berita belum termuat.</div>';
      return;
    }
    var list = rows();
    if (!list.length) {
      box.innerHTML = '<div class="rb-muted-box">Tidak ada berita pada filter ini. Pilih “Semua”.</div>';
      return;
    }
    box.innerHTML = list.map(itemHtml).join('');
  }

  function page() {
    var data = CACHE.data;
    return '<div class="card"><div class="rb-card-head"><h3>📰 News Wartaeconomi</h3>'
      + '<span class="rb-pill">' + (data ? E(rows().length + ' berita') : 'belum termuat') + '</span></div>'
      + '<div class="rb-note">Berita ekonomi terbaru langsung dari <a href="https://wartaekonomi.co.id/" target="_blank" rel="noopener noreferrer" style="color:var(--b)">Warta Ekonomi (wartaekonomi.co.id)</a>. '
      + 'Setiap berita bisa dijelaskan AI: kanal pengaruhnya ke XAUUSD (dolar AS, yield riil, suku bunga The Fed, inflasi, risiko geopolitik), arah potensial, dan syarat yang membatalkannya. '
      + 'Penjelasan bersifat edukasi, bukan sinyal atau saran finansial.</div>'
      + '<div class="rbf-presets"><button type="button" class="x" onclick="wartaFilter(\'all\')">Semua</button>'
      + '<button type="button" class="x" onclick="wartaFilter(\'rel\')">Relevan XAUUSD</button>'
      + '<button type="button" class="x" onclick="wartaRefresh()">🔄 Muat ulang</button></div>'
      + '<div class="small mut" id="wartaMsg" style="margin-top:8px">' + (CACHE.error ? '⚠️ ' + E(CACHE.error) : '') + '</div>'
      + impactHtml()
      + '<div class="warta-list" id="wartaList">' + (data
        ? rows().map(itemHtml).join('')
        : CACHE.error
          ? '<div class="rb-muted-box">Berita belum bisa dimuat. Tekan “Muat ulang”, atau buka <a href="https://wartaekonomi.co.id/" target="_blank" rel="noopener noreferrer" style="color:var(--b)">wartaekonomi.co.id</a> langsung.</div>'
          : '<div class="rb-muted-box">Memuat berita...</div>') + '</div>'
      + '<div class="small mut" style="margin-top:10px">Sumber: ' + E((data && data.source) || 'wartaekonomi.co.id') + (data && data.fetchedAt ? ' · diambil ' + E(when(data.fetchedAt)) : '') + '</div>'
      + '</div>';
  }

  root.pWarta = function () {
    var pane = $('pane');
    if (!pane) return '';
    pane.innerHTML = page();
    loadImpact().then(function () { if ($('pane') && $('wartaImpact')) $('pane').innerHTML = page(); });
    if (!CACHE.data) load().then(function () { if ($('wartaList')) { $('pane').innerHTML = page(); } });
    return pane.innerHTML;
  };

  root.wartaFilter = function (k) {
    FILTER = k === 'rel' ? 'rel' : 'all';
    render();
    var pill = root.document.querySelector('#pane .rb-card-head .rb-pill');
    if (pill) pill.textContent = rows().length + ' berita';
  };
  root.wartaRefresh = function () {
    CACHE = { at: 0, data: null, error: '' };
    if ($('pane')) $('pane').innerHTML = page();
    load(true).then(function () { if ($('pane')) $('pane').innerHTML = page(); });
  };

  root.wartaAsk = async function (id) {
    var box = $('warta-ai-' + id);
    if (!box || busy[id]) return;
    var idx = +String(id).replace(/^w/, '');
    var it = rows()[idx];
    if (!it) return;
    busy[id] = true;
    box.innerHTML = '<div class="exp" style="margin-top:8px">⏳ AI menyusun analisis dampak ke XAUUSD...</div>';
    if (!IMPACT.data) await loadImpact();
    var prompt = 'Berita dari Warta Ekonomi (wartaekonomi.co.id):\n'
      + 'Judul: ' + it.title + '\n'
      + (it.date ? 'Tanggal: ' + it.date + '\n' : '')
      + (it.excerpt ? 'Ringkasan: ' + it.excerpt + '\n' : '')
      + 'Tautan: ' + it.link + '\n\n'
      + 'DATA PASAR TERBARU (snapshot, pakai angkanya; jangan mengarang bila kosong):\n' + impactText() + '\n\n'
      + 'Jelaskan untuk trader XAUUSD, dengan struktur: (1) Fakta inti berita dan apa yang benar-benar diketahui; '
      + '(2) Kanal pengaruh ke XAUUSD satu per satu (dolar AS/DXY, yield riil & obligasi, ekspektasi suku bunga The Fed, inflasi, risiko geopolitik/safe haven, permintaan fisik); '
      + '(3) Arah potensial XAUUSD beserta alasan dan syarat yang membatalkannya; '
      + '(4) Yang belum diketahui atau perlu dikonfirmasi. '
      + 'Sebutkan secara eksplisit angka snapshot yang kamu pakai (harga, DXY, yield, FRED) dan kanal mana yang paling relevan untuk berita ini. '
      + 'Jangan mengarang angka, tanggal, atau kutipan yang tidak ada di berita maupun snapshot; sebut bila datanya belum tersedia. '
      + 'Tulis dalam bahasa Indonesia, ringkas, dan akhiri dengan penegasan bahwa ini edukasi, bukan saran finansial.';
    try {
      if (typeof user === 'undefined' || !user) throw new Error('Masuk dulu untuk memakai AI.');
      var r = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + await user.getIdToken()
        },
        body: JSON.stringify({
          action: 'tutor', mapel: 'Trading', level: 'Umum', mode: 'chat', verify: true,
          messages: [{ role: 'user', content: prompt }]
        })
      });
      var j = await r.json().catch(function () { return null; });
      if (!r.ok || !j || !j.text) throw new Error((j && j.error) || ('server membalas ' + r.status));
      box.innerHTML = '<div class="exp" style="margin-top:8px">' + F(j.text) + '</div>';
    } catch (e) {
      box.innerHTML = '<div class="exp" style="margin-top:8px">⚠️ ' + E((e && e.message) || e) + '</div>';
    } finally {
      busy[id] = false;
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
