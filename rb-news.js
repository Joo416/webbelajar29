/* ==========================================================================
   RUANG BELAJAR — ANALISIS NEWS XAUUSD (NFP, CPI, PPI, FOMC)
   Tab Trading. Data resmi: BLS, Federal Reserve, US Treasury, Forex Factory,
   TradingView; CME FedWatch & Investing.com sebagai tautan/pemeriksaan manual.
   Mesin deterministik di server (lib/news-engine.js) + AI dengan data yang sama.
   ========================================================================== */
(function () {
  'use strict';
  var css = ''
    + '.na-grid{display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));margin-top:8px}'
    + '.na-tile{padding:10px 12px;border-radius:13px;border:1px solid var(--line);background:var(--field);min-width:0}'
    + '.na-tile span{display:block;font-size:.68rem;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:var(--mut)}'
    + '.na-tile b{display:block;font-family:"Sora",sans-serif;font-size:1.04rem;margin-top:3px;letter-spacing:-.02em;font-variant-numeric:tabular-nums}'
    + '.na-tile em{display:block;font-style:normal;font-size:.72rem;margin-top:3px;color:var(--tx)}'
    + '.na-tile em.up{color:var(--ok)}.na-tile em.down{color:var(--no)}'
    + '.na-pill{display:inline-block;padding:2px 8px;border-radius:999px;font-size:.68rem;font-weight:700;border:1px solid var(--line);background:var(--card2);color:var(--tx)}'
    + '.na-pill.ok{background:var(--ok-soft);border-color:var(--ok);color:var(--tx)}'
    + '.na-pill.no{background:var(--no-soft);border-color:var(--no);color:var(--tx)}'
    + '.na-pill.man{background:var(--warn-soft);border-color:var(--warn-line);color:var(--tx)}'
    + '.na-src{display:grid;gap:6px;margin-top:8px}'
    + '.na-src-row{display:flex;gap:8px;align-items:flex-start;justify-content:space-between;flex-wrap:wrap;padding:8px 10px;border-radius:11px;border:1px solid var(--line);background:var(--field);font-size:.8rem;line-height:1.5}'
    + '.na-src-row a{font-weight:700}'
    + '.na-form-grid{display:grid;gap:9px;grid-template-columns:1fr;margin-top:8px}'
    + '.na-tri{display:grid;gap:6px;grid-template-columns:repeat(3,minmax(0,1fr))}'
    + '.na-fld{min-width:0}'
    + '.na-fld label{display:block;font-size:.7rem;font-weight:700;color:var(--mut);margin:0 0 3px}'
    + '.na-fld input,.na-fld select,.na-fld textarea{width:100%;min-height:40px;padding:8px 10px;font:inherit;font-size:.84rem;border-radius:11px;border:1px solid var(--line);background:var(--field);color:var(--tx)}'
    + '.na-fld textarea{min-height:76px;resize:vertical}'
    + '.na-row{display:grid;gap:9px;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));margin-top:8px}'
    + '.na-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}'
    + '.na-actions .btn{margin-top:0;flex:1 1 160px;min-height:44px}'
    + '.na-final{padding:13px 14px;border-radius:15px;border:2px solid var(--line);background:var(--field);margin-bottom:10px}'
    + '.na-final.bull{border-color:var(--ok);background:var(--ok-soft)}'
    + '.na-final.bear{border-color:var(--no);background:var(--no-soft)}'
    + '.na-final.wait{border-color:var(--warn-line);background:var(--warn-soft)}'
    + '.na-final > b{display:block;font-family:"Sora",sans-serif;font-size:1.16rem;letter-spacing:-.02em}'
    + '.na-final p{margin:5px 0 0;font-size:.86rem;line-height:1.55;color:var(--tx)}'
    + '.na-final p b{display:inline;font-family:inherit;font-size:inherit;letter-spacing:inherit}'
    + '.na-ai{padding:12px 13px;border-radius:14px;border:1px solid var(--line);background:var(--field);white-space:pre-wrap;font-size:.86rem;line-height:1.65;overflow-wrap:anywhere}'
    + '.na-check{display:flex;gap:10px;align-items:flex-start;padding:9px 11px;border-radius:11px;border:1px solid var(--line);background:var(--field);font-size:.84rem;line-height:1.5;cursor:pointer;margin-bottom:6px}'
    + '.na-check input{width:18px;height:18px;margin-top:2px;flex:0 0 auto;accent-color:var(--accent)}'
    + '.na-check.on{border-color:var(--ok);background:var(--ok-soft)}'
    + '.na-bar{height:8px;border-radius:99px;background:var(--card2);border:1px solid var(--line);overflow:hidden;margin:8px 0 10px}'
    + '.na-bar i{display:block;height:100%;background:var(--accent)}'
    + '.na-steps{counter-reset:nas;display:grid;gap:8px}'
    + '.na-step{position:relative;padding:11px 12px 11px 42px;border:1px solid var(--line);border-radius:13px;background:var(--field);font-size:.84rem;line-height:1.6}'
    + '.na-step:before{counter-increment:nas;content:counter(nas);position:absolute;left:11px;top:11px;width:23px;height:23px;border-radius:8px;display:grid;place-items:center;font-size:.72rem;font-weight:800;background:var(--accent-soft);color:var(--accent);border:1px solid var(--line)}'
    + '.na-step b{display:block;margin-bottom:2px}'
    + '.na-hist-item{padding:10px 12px;border-radius:12px;border:1px solid var(--line);background:var(--field);margin-bottom:7px;font-size:.82rem;line-height:1.5}'
    + '@media(max-width:520px){.na-tri{grid-template-columns:1fr} .na-tile b{font-size:.98rem}}'
    + '@media(prefers-reduced-motion:reduce){.na-bar i{transition:none}}';
  document.head.insertAdjacentHTML('beforeend', '<style id="rbNewsCss">' + css + '</style>');

  var TYPES = ['NFP', 'CPI', 'PPI', 'FOMC'];
  var LINKS = {
    bls: 'https://www.bls.gov/data/', blsNfp: 'https://www.bls.gov/news.release/empsit.nr0.htm', blsCpi: 'https://www.bls.gov/news.release/cpi.nr0.htm', blsPpi: 'https://www.bls.gov/news.release/ppi.nr0.htm', blsSchedule: 'https://www.bls.gov/schedule/news_release/',
    fed: 'https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm', fedStatement: 'https://www.federalreserve.gov/monetarypolicy/fomc.htm', fedSep: 'https://www.federalreserve.gov/monetarypolicy/fomcprojtabl20261209.htm', fedMinutes: 'https://www.federalreserve.gov/monetarypolicy/fomcminutes.htm',
    cme: 'https://www.cmegroup.com/markets/interest-rates/cme-fedwatch-tool.html',
    treasury: 'https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_real_yield_curve', treasuryNominal: 'https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_yield_curve',
    ff: 'https://www.forexfactory.com/calendar', investing: 'https://www.investing.com/economic-calendar/',
    tvXau: 'https://www.tradingview.com/chart/?symbol=OANDA%3AXAUUSD', tvDxy: 'https://www.tradingview.com/chart/?symbol=TVC%3ADXY', tvUs02y: 'https://www.tradingview.com/chart/?symbol=TVC%3AUS02Y', tvUs10y: 'https://www.tradingview.com/chart/?symbol=TVC%3AUS10Y'
  };
  var NA = {
    sub: 'analisis', type: 'NFP', form: {}, inter: {}, tech: {}, meta: {}, notes: '',
    live: null, liveAt: '', liveErr: '', loadingData: false, running: false, result: null, hist: [], check: {}
  };
  function loadJSON(k, def) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? def : v; } catch (e) { return def; } }
  function saveJSON(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  function initState() {
    NA.form = loadJSON('rb_news_form', {});
    NA.inter = loadJSON('rb_news_inter', {});
    NA.tech = loadJSON('rb_news_tech', {});
    NA.meta = loadJSON('rb_news_meta', {});
    NA.hist = loadJSON('rb_news_hist', []);
    NA.check = loadJSON('rb_news_check', {});
    if (!NA.meta.forecastSource) NA.meta.forecastSource = 'Forex Factory';
    try { NA.notes = localStorage.getItem('rb_news_notes') || ''; } catch (e) { }
    if (NA.hist && !Array.isArray(NA.hist)) NA.hist = [];
  }
  initState();
  function esc(s) { return (typeof window.rb26Safe === 'function') ? window.rb26Safe(s) : String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]); }); }
  function num(v) { var x = Number(String(v == null ? '' : v).replace(/[,%\s]/g, '').replace(/K$/i, '')); return isFinite(x) && String(v != null ? v : '').trim() !== '' ? x : null; }
  function f2(v, dp) { if (v == null || !isFinite(v)) return '—'; return Number(v).toFixed(dp == null ? 2 : dp); }
  function sign(v) { return v == null ? '' : (v > 0 ? '+' : '') + v; }
  function dirClass(v) { return v == null ? '' : v > 0 ? 'up' : v < 0 ? 'down' : ''; }
  function toast(t) { try { if (typeof v21Toast === 'function') v21Toast(t); } catch (e) { } }

  /* ---------- state setter ---------- */
  function naSet(k, v) { NA.form[k] = v; saveJSON('rb_news_form', NA.form); }
  function naSetInter(k, v) { NA.inter[k] = v; saveJSON('rb_news_inter', NA.inter); }
  function naSetTech(k, v) { NA.tech[k] = v; saveJSON('rb_news_tech', NA.tech); }
  function naSetMeta(k, v) { NA.meta[k] = v; saveJSON('rb_news_meta', NA.meta); }
  function naSetNotes(v) { NA.notes = v; try { localStorage.setItem('rb_news_notes', v); } catch (e) { } }
  function naType(t) { NA.type = t; NA.result = null; render(); }
  function naSub(s) { NA.sub = s; render(); }

  /* ---------- server calls ---------- */
  function naCall(body) {
    if (typeof window.tcall !== 'function') return Promise.reject(new Error('Fungsi data belum siap. Muat ulang halaman.'));
    return window.tcall(body);
  }
  function naLoadData(force) {
    if (NA.loadingData) return;
    if (!force && NA.live && Date.now() - NA.liveAt < 90000) return;
    NA.loadingData = true; NA.liveErr = '';
    render();
    naCall({ action: 'newsData' }).then(function (j) {
      NA.live = j; NA.liveAt = Date.now(); NA.loadingData = false; render();
    }).catch(function (e) {
      NA.loadingData = false; NA.liveErr = (e && e.message) || 'Gagal mengambil data'; render();
    });
  }

  /* ---------- render helpers ---------- */
  function val(k) { return NA.form[k] == null ? '' : String(NA.form[k]); }
  function inp(k, label, ph, step) {
    return '<div class="na-fld"><label>' + esc(label) + '</label><input type="number" step="' + (step || 'any') + '" inputmode="decimal" value="' + esc(val(k)) + '" placeholder="' + esc(ph || '') + '" oninput="naSet(\'' + k + '\',this.value)"></div>';
  }
  function tri(prefix, label, unit) {
    var u = unit ? ' (' + unit + ')' : '';
    return '<div class="na-fld"><label>' + esc(label + u) + '</label><div class="na-tri">'
      + inp(prefix + '_actual', 'Actual', 'actual') + inp(prefix + '_forecast', 'Forecast', 'forecast') + inp(prefix + '_previous', 'Previous', 'previous')
      + '</div></div>';
  }
  function sel(map, obj, k, label, opts, setter) {
    var cur = obj[k] || '';
    return '<div class="na-fld"><label>' + esc(label) + '</label><select onchange="' + setter + '(\'' + k + '\',this.value)">'
      + opts.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (cur === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('')
      + '</select></div>';
  }
  function pill(text, cls) { return '<span class="na-pill ' + (cls || '') + '">' + esc(text) + '</span>'; }
  function srcBadge(s) {
    if (s.ok) return pill('live OK', 'ok');
    if (s.manual) return pill('manual / tautan', 'man');
    return pill('gagal', 'no');
  }

  /* ---------- live data cards ---------- */
  function liveHtml() {
    var L = NA.live;
    if (NA.loadingData && !L) return '<div class="card"><h3>📡 Data resmi & pasar</h3><div class="rb-muted-box">Mengambil data dari BLS, Federal Reserve, U.S. Treasury, Forex Factory, dan TradingView…</div></div>';
    if (!L) {
      return '<div class="card"><div class="rb-card-head"><h3>📡 Data resmi & pasar</h3><button class="x" type="button" onclick="naLoadData(true)">Coba lagi</button></div>'
        + '<div class="rb-callout warn">' + esc(NA.liveErr || 'Data live belum diambil.') + '</div></div>';
    }
    var src = L.sources || [];
    var srcHtml = src.map(function (s) {
      return '<div class="na-src-row"><div style="min-width:0"><b>' + esc(s.name) + '</b> ' + srcBadge(s) + '<div class="small mut" style="margin-top:3px;color:var(--tx)">' + esc(s.detail || '') + '</div></div>'
        + '<a class="x" href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer">Buka sumber ↗</a></div>';
    }).join('');
    /* pasar */
    var m = L.market || {}, tr = L.treasury || {}, real = tr.real || null, nom = tr.nominal || null;
    function tile(name, last, chg, unit, srcName, dp) {
      var cls = dirClass(chg);
      return '<div class="na-tile"><span>' + esc(name) + '</span><b>' + (last == null ? '—' : f2(last, dp == null ? 2 : dp) + (unit || '')) + '</b>'
        + '<em class="' + cls + '">' + (chg == null ? 'perubahan tidak tersedia' : (chg > 0 ? '▲ ' : chg < 0 ? '▼ ' : '• ') + sign(chg) + (unit || '')) + '</em>'
        + '<div class="small mut" style="color:var(--tx);margin-top:2px">' + esc(srcName || '') + '</div></div>';
    }
    var dxy = m.DXY || {}, y2 = m.US02Y || {}, y10 = m.US10Y || {}, xau = m.XAUUSD || {};
    var marketHtml = '<div class="na-grid">'
      + tile('XAUUSD', xau.ok ? xau.last : null, xau.ok ? xau.chg1 : null, '', xau.ok ? (xau.source + ' · ' + xau.asOf) : 'tidak tersedia', 2)
      + tile('DXY', dxy.ok ? dxy.last : null, dxy.ok ? dxy.chg1 : null, '', dxy.ok ? (dxy.source + ' · ' + dxy.asOf) : 'tidak tersedia', 3)
      + tile('US02Y', y2.ok ? y2.last : (nom ? nom.y2 : null), y2.ok ? y2.chg1 : null, '%', y2.ok ? (y2.source + ' · ' + y2.asOf) : (nom ? 'Treasury ' + nom.date : 'tidak tersedia'), 3)
      + tile('US10Y', y10.ok ? y10.last : (nom ? nom.y10 : null), y10.ok ? y10.chg1 : null, '%', y10.ok ? (y10.source + ' · ' + y10.asOf) : (nom ? 'Treasury ' + nom.date : 'tidak tersedia'), 3)
      + tile('US10Y Real Yield', real ? real.y10 : null, real ? Math.round((real.y10 - real.prev) * 100) / 100 : null, '%', real ? (real.source + ' · ' + real.date) : 'tidak tersedia', 3)
      + '</div>';
    /* jadwal & kalender */
    var sched = (L.schedule && L.schedule.next) || {};
    var nextHtml = TYPES.map(function (t) {
      var s = sched[t];
      return '<div class="na-tile"><span>' + t + ' berikutnya</span><b>' + (s ? esc(s.date) : '—') + '</b><em>' + (s ? esc((s.time || '') + ' · ' + (s.source || '')) : 'jadwal belum terbaca') + '</em></div>';
    }).join('');
    var evs = (L.calendar && L.calendar.events) || [];
    var evHtml = evs.length ? '<div class="rb-scroll"><table class="rb-table"><thead><tr><th>Tanggal</th><th>News</th><th>Tag</th><th>Impact</th><th>Actual</th><th>Forecast</th><th>Previous</th></tr></thead><tbody>'
      + evs.slice(0, 16).map(function (e) {
        return '<tr><td>' + esc(String(e.date).slice(0, 16).replace('T', ' ')) + ' UTC</td><td>' + esc(e.title) + '</td><td>' + esc(e.tag) + '</td><td>' + esc(e.impact) + '</td><td><b>' + esc(e.actual || '—') + '</b></td><td>' + esc(e.forecast || '—') + '</td><td>' + esc(e.previous || '—') + '</td></tr>';
      }).join('') + '</tbody></table></div>' : '<div class="rb-muted-box">Tidak ada event USD NFP/CPI/PPI/FOMC pada jendela kalender minggu ini. Untuk rilis yang sudah lewat, gunakan angka resmi BLS di bawah dan isi Forecast dari Forex Factory / Investing.com.</div>';
    /* BLS */
    var b = L.bls || {};
    function blsRow(label, v, unit) { var rv = (typeof v === 'number' && isFinite(v)) ? Math.round(v * 100) / 100 : v; return '<div class="na-tile"><span>' + esc(label) + '</span><b>' + (rv == null ? '—' : esc(rv) + (unit || '')) + '</b></div>'; }
    var blsHtml = L.bls ? '<div class="na-grid">'
      + blsRow('NFP perubahan', b.nfp ? b.nfp.change : null, 'K') + blsRow('Unemployment', b.ur ? b.ur.value : null, '%')
      + blsRow('AHE MoM', b.ahe ? b.ahe.mom : null, '%') + blsRow('AHE YoY', b.ahe ? b.ahe.yoy : null, '%')
      + blsRow('Participation', b.participation ? b.participation.value : null, '%') + blsRow('Weekly Hours', b.hours ? b.hours.value : null, ' jam')
      + blsRow('CPI MoM', b.cpi ? b.cpi.mom : null, '%') + blsRow('CPI YoY', b.cpi ? b.cpi.yoy : null, '%')
      + blsRow('Core CPI MoM', b.core ? b.core.mom : null, '%') + blsRow('Core CPI YoY', b.core ? b.core.yoy : null, '%')
      + blsRow('Shelter MoM', b.shelter ? b.shelter.mom : null, '%') + blsRow('Services ex-energy MoM', b.services ? b.services.mom : null, '%')
      + blsRow('PPI Final Demand MoM', b.ppi ? b.ppi.mom : null, '%') + blsRow('PPI Final Demand YoY', b.ppi ? b.ppi.yoy : null, '%')
      + blsRow('PPI Goods MoM', b.ppiGoods ? b.ppiGoods.mom : null, '%') + blsRow('PPI Services MoM', b.ppiServices ? b.ppiServices.mom : null, '%')
      + blsRow('PPI Less Food & Energy', b.ppiLessFE ? b.ppiLessFE.mom : null, '%') + blsRow('PPI Less Food/Energy/Trade', b.ppiLessFET ? b.ppiLessFET.mom : null, '%')
      + '</div><div class="small mut" style="margin-top:7px;color:var(--tx)">Sumber: ' + esc((b.meta && b.meta.src) || 'BLS') + (b.nfp ? ' · periode terbaru ' + esc(b.nfp.period) : '') + '. Angka resmi dapat direvisi.</div>'
      : '<div class="rb-callout warn">Data BLS tidak terbaca: ' + esc(L.blsError || '') + '</div>';
    /* Fed */
    var fd = L.fed || {}, st = fd.statement || null, pj = fd.projection || null, df = L.fomcDiff || null;
    var fedHtml = '';
    if (st && !st.error) {
      fedHtml += '<div class="rb-callout"><b>FOMC Statement terbaru:</b> ' + esc(st.date) + ' · target range ' + (st.rateLow != null ? esc(st.rateLow) + '–' + esc(st.rateHigh) + '%' : 'tidak terbaca') + (st.action ? ' · keputusan: ' + esc(st.action) + (st.changeBp ? ' (' + esc(st.changeBp) + ' bp)' : '') : '') + ' · <a href="' + esc(st.uri) + '" target="_blank" rel="noopener noreferrer">buka resmi ↗</a></div>';
    }
    if (df) {
      fedHtml += '<div class="rb-callout"><b>Perubahan teks statement:</b> skor ' + esc(df.score) + ' (' + (df.score > 0 ? 'hawkish' : df.score < 0 ? 'dovish' : 'netral') + '), ' + esc(df.n) + ' kalimat berubah.'
        + (df.added && df.added.length ? '<div class="small" style="margin-top:5px"><b>Ditambahkan:</b> ' + df.added.map(esc).join(' · ') + '</div>' : '')
        + (df.removed && df.removed.length ? '<div class="small" style="margin-top:3px"><b>Dihapus:</b> ' + df.removed.map(esc).join(' · ') + '</div>' : '') + '</div>';
    }
    if (pj) {
      var yrs = pj.years && pj.years.length ? pj.years : ['Tahun 1', 'Tahun 2', 'Tahun 3', 'Tahun 4', 'Longer run'];
      var rows = [['gdp', 'Real GDP'], ['ur', 'Unemployment'], ['pce', 'PCE Inflation'], ['core', 'Core PCE'], ['fed', 'Federal Funds Rate']];
      fedHtml += '<div class="rb-scroll"><table class="rb-table"><thead><tr><th>SEP median (' + esc(pj.date) + ')</th>' + yrs.map(function (y) { return '<th>' + esc(y) + '</th>'; }).join('') + '</tr></thead><tbody>'
        + rows.map(function (r) {
          var cur = (pj.medians && pj.medians[r[0]]) || [], prev = (pj.previous && pj.previous[r[0]]) || [];
          return '<tr><td>' + esc(r[1]) + '</td>' + yrs.map(function (_, i) {
            var a = cur[i], p = prev[i];
            var d = (a != null && p != null) ? (a - p) : null;
            return '<td>' + (a == null ? '—' : esc(a) + '%') + (d ? ' <span class="small">(' + (d > 0 ? '+' : '') + esc(Math.round(d * 100) / 100) + ')</span>' : '') + '</td>';
          }).join('') + '</tr>';
        }).join('') + '</tbody></table></div><div class="small mut" style="margin-top:6px;color:var(--tx)">Angka dalam tanda kurung = selisih terhadap proyeksi sebelumnya. Dot Plot = median Federal Funds Rate. <a href="' + esc(pj.uri) + '" target="_blank" rel="noopener noreferrer">Projection Materials resmi ↗</a></div>';
    } else if (fd.projectionErr) fedHtml += '<div class="rb-muted-box">SEP/dot plot belum terbaca: ' + esc(fd.projectionErr) + '</div>';
    if (fd.minutes) fedHtml += '<div class="rb-callout"><b>Minutes terbaru:</b> ' + esc(fd.minutes.date) + ' · <a href="' + esc(fd.minutes.uri) + '" target="_blank" rel="noopener noreferrer">buka resmi ↗</a> (dirilis ±3 minggu setelah rapat).</div>';
    if (fd.pressConference) fedHtml += '<div class="rb-callout"><b>Press Conference:</b> ' + esc(fd.pressConference.date) + ' · <a href="' + esc(fd.pressConference.uri) + '" target="_blank" rel="noopener noreferrer">buka resmi ↗</a></div>';
    if (L.effr) fedHtml += '<div class="small mut" style="margin-top:6px;color:var(--tx)">EFFR NY Fed: ' + esc(L.effr.rate) + '% per ' + esc(L.effr.date) + ' · target ' + esc(L.effr.from) + '–' + esc(L.effr.to) + '%</div>';
    if (!fedHtml) fedHtml = '<div class="rb-callout warn">Dokumen The Fed belum terbaca: ' + esc(L.fedError || '') + '</div>';
    /* tautan */
    var links = L.links || LINKS;
    var linksHtml = '<div class="rb-src">'
      + '<a href="' + esc(links.blsNfp) + '" target="_blank" rel="noopener noreferrer">BLS — Employment Situation (NFP)</a>'
      + '<a href="' + esc(links.blsCpi) + '" target="_blank" rel="noopener noreferrer">BLS — CPI</a>'
      + '<a href="' + esc(links.blsPpi) + '" target="_blank" rel="noopener noreferrer">BLS — PPI</a>'
      + '<a href="' + esc(links.fed) + '" target="_blank" rel="noopener noreferrer">Federal Reserve — FOMC calendar, statements, SEP, minutes</a>'
      + '<a href="' + esc(links.cme) + '" target="_blank" rel="noopener noreferrer">CME FedWatch Tool</a>'
      + '<a href="' + esc(links.treasury) + '" target="_blank" rel="noopener noreferrer">U.S. Treasury — real yield curve (TIPS)</a>'
      + '<a href="' + esc(links.treasuryNominal) + '" target="_blank" rel="noopener noreferrer">U.S. Treasury — nominal yield curve</a>'
      + '<a href="' + esc(links.ff) + '" target="_blank" rel="noopener noreferrer">Forex Factory — calendar</a>'
      + '<a href="' + esc(links.investing) + '" target="_blank" rel="noopener noreferrer">Investing.com — economic calendar</a>'
      + '<a href="' + esc(links.tvXau) + '" target="_blank" rel="noopener noreferrer">TradingView — XAUUSD</a> · <a href="' + esc(links.tvDxy) + '" target="_blank" rel="noopener noreferrer">DXY</a> · <a href="' + esc(links.tvUs02y) + '" target="_blank" rel="noopener noreferrer">US02Y</a> · <a href="' + esc(links.tvUs10y) + '" target="_blank" rel="noopener noreferrer">US10Y</a>'
      + '</div>';
    return '<div class="card"><div class="rb-card-head"><h3>📡 Data resmi & pasar</h3><div style="display:flex;gap:6px;flex-wrap:wrap"><span class="na-pill">' + esc(String(L.fetchedAt || '').slice(0, 16).replace('T', ' ') + ' UTC') + '</span><button class="x" type="button" onclick="naLoadData(true)">' + (NA.loadingData ? 'Memuat…' : '🔄 Muat ulang') + '</button></div></div>'
      + '<div class="na-src">' + srcHtml + '</div>'
      + '<h3 style="margin-top:14px">Harga & yield live (TradingView + Treasury)</h3>' + marketHtml
      + '<h3 style="margin-top:14px">Jadwal rilis resmi berikutnya</h3><div class="na-grid">' + nextHtml + '</div>'
      + '<h3 style="margin-top:14px">Kalender Forex Factory — NFP / CPI / PPI / FOMC</h3>' + evHtml
      + '<h3 style="margin-top:14px">Angka resmi BLS terbaru</h3>' + blsHtml
      + '<h3 style="margin-top:14px">Dokumen resmi Federal Reserve</h3>' + fedHtml
      + '<h3 style="margin-top:14px">Tautan sumber resmi</h3>' + linksHtml + '</div>';
  }

  /* ---------- form fields per type ---------- */
  function formHtml() {
    var f = '';
    if (NA.type === 'NFP') {
      f += tri('nfp', 'Nonfarm Payrolls', 'ribu / K');
      f += tri('ur', 'Unemployment Rate', '%');
      f += tri('ahe_mom', 'Average Hourly Earnings MoM', '%');
      f += tri('ahe_yoy', 'Average Hourly Earnings YoY', '%');
      f += tri('hours', 'Average Weekly Hours', 'jam');
      f += tri('participation', 'Labor Force Participation Rate', '%');
      f += '<div class="na-row">' + inp('revision', 'Revisi 2 bulan sebelumnya (ribu / K, negatif = turun)', 'contoh: -50') + '</div>';
      f += '<div class="na-fld"><label>Sektor tenaga kerja (catatan: Manufacturing, Construction, Government, Professional & Business Services, Health Care, Leisure & Hospitality, Transportation & Warehousing)</label><textarea placeholder="Tulis sektor yang menonjol / tersebar" oninput="naSet(\'sectors\',this.value)">' + esc(val('sectors')) + '</textarea></div>';
    } else if (NA.type === 'CPI') {
      f += tri('cpi_mom', 'Headline CPI MoM', '%');
      f += tri('cpi_yoy', 'Headline CPI YoY', '%');
      f += tri('core_mom', 'Core CPI MoM (fokus utama)', '%');
      f += tri('core_yoy', 'Core CPI YoY', '%');
      f += tri('shelter', 'Shelter MoM', '%');
      f += tri('services', 'Services less energy MoM', '%');
      f += '<div class="rb-callout">Ingat: target The Fed 2% memakai indeks PCE, bukan CPI. CPI tetap indikator inflasi utama bulanan. Periksa juga tabel BLS: All Items, All Items Less Food & Energy, Commodities Less Food & Energy, Services Less Energy Services, Shelter, Transportation Services, Medical Care Services.</div>';
    } else if (NA.type === 'PPI') {
      f += tri('ppi_mom', 'Final Demand PPI MoM', '%');
      f += tri('ppi_yoy', 'Final Demand PPI YoY', '%');
      f += tri('goods', 'Final Demand Goods MoM', '%');
      f += tri('services', 'Final Demand Services MoM', '%');
      f += tri('lessfe', 'Final Demand Less Foods & Energy MoM', '%');
      f += tri('lessfet', 'Final Demand Less Foods, Energy & Trade Services MoM', '%');
      f += '<div class="na-row">' + inp('revision', 'Revisi laporan sebelumnya (pp; negatif = data lama turun)', 'contoh: -0.2') + '</div>';
      f += '<div class="rb-callout">PPI bukan Core CPI atau Core PCE. Perhatikan bahwa indeks trade services BLS mengukur perubahan margin perdagangan, bukan semata harga jual barang.</div>';
    } else {
      f += '<div class="na-row">'
        + sel({}, NA.form, 'decision', 'Keputusan Federal Funds Rate (Actual)', [['', 'belum diisi'], ['hike', 'Rate hike (naik)'], ['hold', 'Rate hold (tetap)'], ['cut', 'Rate cut (turun)']], 'naSet')
        + sel({}, NA.form, 'expected', 'Ekspektasi pasar terhadap keputusan', [['', 'belum diisi'], ['hike', 'Hike'], ['hold', 'Hold'], ['cut', 'Cut']], 'naSet')
        + '</div>';
      f += '<div class="na-row">'
        + inp('statement_score', 'Skor perubahan statement (hawkish + / dovish −)', 'mis. 2 atau -2')
        + sel({}, NA.form, 'statement_tone', 'Nada statement & forward guidance', [['', 'belum diisi'], ['hawkish', 'Hawkish'], ['dovish', 'Dovish'], ['neutral', 'Netral']], 'naSet')
        + inp('dot_change', 'Dot Plot: perubahan median tahun depan (pp)', 'mis. +0.5 atau -0.5')
        + '</div>';
      f += '<div class="na-row">'
        + sel({}, NA.form, 'press_tone', 'Nada FOMC Press Conference', [['', 'belum diisi'], ['hawkish', 'Hawkish'], ['dovish', 'Dovish'], ['neutral', 'Netral']], 'naSet')
        + sel({}, NA.form, 'minutes_tone', 'Nada FOMC Minutes', [['', 'belum diisi'], ['hawkish', 'Hawkish'], ['dovish', 'Dovish'], ['neutral', 'Netral']], 'naSet')
        + '</div>';
      f += '<div class="na-fld"><label>Perubahan proyeksi SEP vs rilis sebelumnya (pp; isi + jika naik, − jika turun)</label><div class="na-tri">'
        + inp('sep_gdp', 'Real GDP', '±pp') + inp('sep_ur', 'Unemployment', '±pp') + inp('sep_pce', 'PCE Inflation', '±pp') + '</div></div>';
      f += '<div class="na-fld"><label>&nbsp;</label><div class="na-tri">' + inp('sep_core', 'Core PCE', '±pp') + inp('sep_rate', 'Federal Funds Rate', '±pp') + '<div class="na-fld"><label>CME FedWatch (manual)</label><input type="number" step="any" value="' + esc(val('fedwatch_before')) + '" placeholder="sebelum: peluang cut %" oninput="naSet(\'fedwatch_before\',this.value)"></div></div></div>';
      f += '<div class="na-row">' + inp('fedwatch_after', 'CME FedWatch sesudah rilis: peluang rate cut (%)', 'mis. 60') + '</div>';
      f += '<div class="rb-callout">FedWatch: catat probabilitas 7 hari sebelum rapat, 3 hari sebelum, sehari sebelum, lalu bandingkan dengan keputusan aktual dan pricing rapat berikutnya. Perubahan probabilitas dari waktu ke waktu lebih informatif daripada satu angka.</div>';
    }
    return f;
  }

  function interHtml() {
    var opts = [['', 'belum diperiksa'], ['up', 'naik'], ['down', 'turun'], ['sideways', 'sideways']];
    return '<div class="na-row">'
      + sel({}, NA.inter, 'dxy', 'DXY', opts, 'naSetInter')
      + sel({}, NA.inter, 'us02y', 'US02Y', opts, 'naSetInter')
      + sel({}, NA.inter, 'us10y', 'US10Y (nominal)', opts, 'naSetInter')
      + sel({}, NA.inter, 'real10', 'US10Y Real Yield', opts, 'naSetInter')
      + sel({}, NA.inter, 'xauusd', 'Reaksi XAUUSD', opts, 'naSetInter')
      + '</div><div class="small mut" style="margin-top:6px;color:var(--tx)">Isi reaksi <b>setelah rilis</b>. Tombol di bawah mengisi dari perubahan 1 hari terakhir (hanya bantuan awal).</div>'
      + '<div class="na-actions"><button class="btn alt" type="button" onclick="naAutoInter()">📈 Isi arah dari data live (1 hari)</button></div>';
  }

  function techHtml() {
    var biasOpts = [['', 'belum diperiksa'], ['bullish', 'bullish'], ['bearish', 'bearish'], ['none', 'tidak ada']];
    return '<div class="na-row">'
      + sel({}, NA.tech, 'sweep', 'Liquidity Sweep', [['', 'belum diperiksa'], ['sell', 'Sweep sell-side liquidity (bullish)'], ['buy', 'Sweep buy-side liquidity (bearish)'], ['none', 'tidak ada sweep']], 'naSetTech')
      + sel({}, NA.tech, 'displacement', 'Displacement', biasOpts, 'naSetTech')
      + sel({}, NA.tech, 'choch', 'CHoCH', biasOpts, 'naSetTech')
      + sel({}, NA.tech, 'bos', 'BOS', biasOpts, 'naSetTech')
      + sel({}, NA.tech, 'fvg', 'FVG', biasOpts, 'naSetTech')
      + sel({}, NA.tech, 'ob', 'Order Block', biasOpts, 'naSetTech')
      + sel({}, NA.tech, 'htf', 'Tren D1/H4/H1', [['', 'belum diperiksa'], ['bullish', 'bullish'], ['bearish', 'bearish'], ['range', 'range / sideways']], 'naSetTech')
      + '</div>';
  }

  /* ---------- prefill from live data ---------- */
  function calEvent(tag, re) {
    var L = NA.live, evs = (L && L.calendar && L.calendar.events) || [];
    var list = evs.filter(function (e) { return e.tag === tag && (!re || re.test(e.title)); });
    return list.length ? list[list.length - 1] : null;
  }
  function prefill() {
    var L = NA.live; if (!L) { toast('Ambil data live dulu'); return; }
    var b = L.bls || {}, fd = L.fed || {}, pj = fd.projection || null, n = 0;
    function set(k, v) { if (v != null && isFinite(v)) { NA.form[k] = String(v); n++; } }
    function setFromCal(tag, re, mapping) {
      var e = calEvent(tag, re); if (!e) return;
      Object.keys(mapping).forEach(function (mk) {
        var raw = e[mk]; if (raw == null || raw === '') return;
        var v = num(raw); if (v != null) { NA.form[mapping[mk]] = String(v); n++; }
      });
    }
    if (NA.type === 'NFP') {
      if (b.nfp) { set('nfp_actual', b.nfp.change); set('nfp_previous', b.nfp.prevChange); }
      if (b.ur) { set('ur_actual', b.ur.value); set('ur_previous', b.ur.prev); }
      if (b.ahe) { set('ahe_mom_actual', b.ahe.mom); set('ahe_mom_previous', b.ahe.prevMom); set('ahe_yoy_actual', b.ahe.yoy); }
      if (b.participation) { set('participation_actual', b.participation.value); set('participation_previous', b.participation.prev); }
      if (b.hours) { set('hours_actual', b.hours.value); set('hours_previous', b.hours.prev); }
      setFromCal('NFP', /non-?farm employment change/i, { forecast: 'nfp_forecast', previous: 'nfp_previous' });
      if (calEvent('NFP', /unemployment rate/i)) setFromCal('NFP', /unemployment rate/i, { forecast: 'ur_forecast', previous: 'ur_previous' });
      if (calEvent('NFP', /average hourly earnings m\/m/i)) setFromCal('NFP', /average hourly earnings m\/m/i, { forecast: 'ahe_mom_forecast', previous: 'ahe_mom_previous' });
      if (calEvent('NFP', /average hourly earnings y\/y/i)) setFromCal('NFP', /average hourly earnings y\/y/i, { forecast: 'ahe_yoy_forecast', previous: 'ahe_yoy_previous' });
      NA.meta.actualSource = 'BLS Employment Situation (' + ((b.nfp && b.nfp.period) || 'resmi') + ')';
    } else if (NA.type === 'CPI') {
      if (b.cpi) { set('cpi_mom_actual', b.cpi.mom); set('cpi_mom_previous', b.cpi.prevMom); set('cpi_yoy_actual', b.cpi.yoy); }
      if (b.core) { set('core_mom_actual', b.core.mom); set('core_mom_previous', b.core.prevMom); set('core_yoy_actual', b.core.yoy); }
      if (b.shelter) { set('shelter_actual', b.shelter.mom); set('shelter_previous', b.shelter.prevMom); }
      if (b.services) { set('services_actual', b.services.mom); set('services_previous', b.services.prevMom); }
      setFromCal('CPI', /^cpi m\/m/i, { forecast: 'cpi_mom_forecast', previous: 'cpi_mom_previous' });
      setFromCal('CPI', /^cpi y\/y/i, { forecast: 'cpi_yoy_forecast', previous: 'cpi_yoy_previous' });
      setFromCal('CPI', /^core cpi m\/m/i, { forecast: 'core_mom_forecast', previous: 'core_mom_previous' });
      setFromCal('CPI', /^core cpi y\/y/i, { forecast: 'core_yoy_forecast', previous: 'core_yoy_previous' });
      NA.meta.actualSource = 'BLS CPI (' + ((b.cpi && b.cpi.period) || 'resmi') + ')';
    } else if (NA.type === 'PPI') {
      if (b.ppi) { set('ppi_mom_actual', b.ppi.mom); set('ppi_mom_previous', b.ppi.prevMom); set('ppi_yoy_actual', b.ppi.yoy); }
      if (b.ppiGoods) { set('goods_actual', b.ppiGoods.mom); set('goods_previous', b.ppiGoods.prevMom); }
      if (b.ppiServices) { set('services_actual', b.ppiServices.mom); set('services_previous', b.ppiServices.prevMom); }
      if (b.ppiLessFE) { set('lessfe_actual', b.ppiLessFE.mom); set('lessfe_previous', b.ppiLessFE.prevMom); }
      if (b.ppiLessFET) { set('lessfet_actual', b.ppiLessFET.mom); set('lessfet_previous', b.ppiLessFET.prevMom); }
      setFromCal('PPI', /^ppi m\/m/i, { forecast: 'ppi_mom_forecast', previous: 'ppi_mom_previous' });
      setFromCal('PPI', /^ppi y\/y/i, { forecast: 'ppi_yoy_forecast', previous: 'ppi_yoy_previous' });
      NA.meta.actualSource = 'BLS PPI (' + ((b.ppi && b.ppi.period) || 'resmi') + ')';
    } else {
      var st = fd.statement || {};
      if (st.action) { NA.form.decision = st.action; n++; }
      if (L.fomcDiff && L.fomcDiff.score != null) { set('statement_score', L.fomcDiff.score); }
      if (pj && pj.medians && pj.previous) {
        var delta = function (k, idx) { var c = (pj.medians[k] || [])[idx], p = (pj.previous[k] || [])[idx]; if (c == null || p == null) return null; return Math.round((c - p) * 100) / 100; };
        set('dot_change', delta('fed', 1));
        set('sep_gdp', delta('gdp', 1)); set('sep_ur', delta('ur', 1)); set('sep_pce', delta('pce', 1));
        var dc = delta('core', 1); if (dc == null) dc = delta('core', 0); set('sep_core', dc);
        set('sep_rate', delta('fed', 1));
      }
      if (L.fomcDiff && L.fomcDiff.score != null) {
        var sc = Number(L.fomcDiff.score);
        NA.form.statement_tone = sc > 0 ? 'hawkish' : sc < 0 ? 'dovish' : 'neutral';
      }
      NA.meta.actualSource = 'Federal Reserve FOMC statement & Projection Materials (' + (st.date || 'resmi') + ')';
    }
    NA.meta.forecastSource = NA.meta.forecastSource || 'Forex Factory (utama) + Investing.com (pembanding)';
    NA.meta.forecastTime = new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC';
    saveJSON('rb_news_form', NA.form); saveJSON('rb_news_meta', NA.meta);
    toast('Form diisi dari data resmi (' + n + ' angka). Periksa kembali sebelum analisis.');
    render();
  }
  function autoInter() {
    var L = NA.live, m = (L && L.market) || {}, tr = (L && L.treasury) || {};
    function dir(chg) { return chg == null ? '' : chg > 0 ? 'up' : chg < 0 ? 'down' : 'sideways'; }
    if (m.DXY && m.DXY.ok) NA.inter.dxy = dir(m.DXY.chg1);
    if (m.US02Y && m.US02Y.ok) NA.inter.us02y = dir(m.US02Y.chg1);
    if (m.US10Y && m.US10Y.ok) NA.inter.us10y = dir(m.US10Y.chg1);
    if (tr.real) NA.inter.real10 = dir(tr.real.y10 - tr.real.prev);
    if (m.XAUUSD && m.XAUUSD.ok) NA.inter.xauusd = dir(m.XAUUSD.chg1);
    saveJSON('rb_news_inter', NA.inter); toast('Arah intermarket diisi dari perubahan 1 hari terakhir.'); render();
  }

  /* ---------- run analysis ---------- */
  function naRun() {
    if (NA.running) return;
    NA.running = true; NA.result = null; render();
    var data = {};
    Object.keys(NA.form).forEach(function (k) { data[k] = NA.form[k]; });
    if (NA.type === 'FOMC') {
      data.decision = NA.form.decision || ''; data.expected = NA.form.expected || '';
      data.statement_tone = NA.form.statement_tone || ''; data.press_tone = NA.form.press_tone || ''; data.minutes_tone = NA.form.minutes_tone || '';
    }
    if (NA.meta.forecastSource === 'Forex Factory') NA.meta.forecastSource = 'Forex Factory';
    naCall({
      action: 'newsAnalyze', type: NA.type, period: NA.form.period || '', data: data,
      intermarket: NA.inter, technical: NA.tech,
      meta: { actualSource: NA.meta.actualSource || '', forecastSource: NA.meta.forecastSource || '', forecastTime: NA.meta.forecastTime || '' },
      notes: (NA.notes || '') + (NA.type === 'NFP' && NA.form.sectors ? '\nSektor: ' + NA.form.sectors : '')
    }).then(function (j) {
      NA.running = false; NA.result = j; render();
      try { var el = document.getElementById('naOut'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) { }
    }).catch(function (e) {
      NA.running = false; NA.result = { ok: false, error: (e && e.message) || 'Analisis gagal' }; render();
    });
  }
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text).then(function () { toast('Disalin ke clipboard'); }, function () { fallbackCopy(text); });
    fallbackCopy(text);
  }
  function fallbackCopy(text) {
    try {
      var ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.left = '-9999px';
      document.body.appendChild(ta); ta.select(); document.execCommand('copy'); document.body.removeChild(ta); toast('Disalin ke clipboard');
    } catch (e) { toast('Gagal menyalin; pilih teks secara manual.'); }
  }
  function naCopy() {
    var r = NA.result; if (!r || !r.engine) return;
    copyText(r.engine.reportText + (r.ai && r.ai.text ? '\n\n=== CATATAN LANJUTAN ===\n' + r.ai.text : ''));
  }
  function naSaveHist() {
    var r = NA.result; if (!r || !r.engine) { toast('Jalankan analisis dulu'); return; }
    var snap = {};
    Object.keys(NA.form).forEach(function (k) { if (NA.form[k] !== '' && NA.form[k] != null) snap[k] = NA.form[k]; });
    var mk = (NA.live && NA.live.market) || {}, tr = (NA.live && NA.live.treasury) || {};
    var entry = {
      at: new Date().toISOString(), type: NA.type, period: NA.form.period || '',
      data: snap, intermarket: JSON.parse(JSON.stringify(NA.inter)), technical: JSON.parse(JSON.stringify(NA.tech)),
      meta: JSON.parse(JSON.stringify(NA.meta)), notes: NA.notes || '',
      marketBeforeAfter: {
        XAUUSD: mk.XAUUSD ? { last: mk.XAUUSD.last, chg1: mk.XAUUSD.chg1, asOf: mk.XAUUSD.asOf } : null,
        DXY: mk.DXY ? { last: mk.DXY.last, chg1: mk.DXY.chg1, asOf: mk.DXY.asOf } : null,
        US02Y: mk.US02Y ? { last: mk.US02Y.last, chg1: mk.US02Y.chg1, asOf: mk.US02Y.asOf } : null,
        US10Y: mk.US10Y ? { last: mk.US10Y.last, chg1: mk.US10Y.chg1, asOf: mk.US10Y.asOf } : null,
        real10: tr.real ? { y10: tr.real.y10, prev: tr.real.prev, date: tr.real.date } : null
      },
      result: { fundamental: r.engine.fundamental, intermarket: r.engine.intermarket, technical: r.engine.technical, final: r.engine.final, warnings: r.engine.warnings, score: r.engine.fundamental.score },
      aiText: r.ai && r.ai.text ? r.ai.text : '', reportText: r.engine.reportText
    };
    NA.hist.unshift(entry); if (NA.hist.length > 80) NA.hist.length = 80;
    saveJSON('rb_news_hist', NA.hist);
    toast('Tersimpan ke Riset & Riwayat (' + NA.hist.length + ' catatan).'); render();
  }
  function naDelHist(i) { NA.hist.splice(i, 1); saveJSON('rb_news_hist', NA.hist); render(); }
  function naClearHist() { if (!confirm('Hapus semua riwayat analisis news?')) return; NA.hist = []; saveJSON('rb_news_hist', NA.hist); render(); }
  function naExportHist() {
    if (!NA.hist.length) { toast('Belum ada riwayat'); return; }
    copyText(JSON.stringify(NA.hist, null, 2));
  }
  function naResetForm() {
    if (!confirm('Kosongkan formulir analisis news? (Checklist dan riwayat tidak dihapus)')) return;
    NA.form = {}; NA.inter = {}; NA.tech = {}; NA.meta = {}; NA.notes = '';
    NA.result = null;
    saveJSON('rb_news_form', {}); saveJSON('rb_news_inter', {}); saveJSON('rb_news_tech', {}); saveJSON('rb_news_meta', {});
    try { localStorage.removeItem('rb_news_notes'); } catch (e) { }
    render();
  }

  /* ---------- result ---------- */
  function componentTable(e) {
    return '<div class="rb-scroll"><table class="rb-table"><thead><tr><th>Komponen</th><th>Actual</th><th>Forecast</th><th>Previous</th><th>Surprise</th><th>Arah</th><th>Bobot</th></tr></thead><tbody>'
      + e.components.map(function (c) {
        var dir = c.direction === 'dovish' ? pill('dovish / dukung Gold', 'ok') : c.direction === 'hawkish' ? pill('hawkish / tekan Gold', 'no') : c.direction === 'netral' ? pill('netral') : pill('belum diisi', 'man');
        return '<tr><td><b>' + esc(c.label) + '</b>' + (c.note ? '<div class="small mut" style="color:var(--tx);margin-top:2px">' + esc(c.note) + '</div>' : '') + '</td>'
          + '<td>' + (c.actual == null ? '—' : esc(c.actual) + esc(c.unit || '')) + '</td><td>' + (c.forecast == null ? '—' : esc(c.forecast) + esc(c.unit || '')) + '</td>'
          + '<td>' + (c.previous == null ? '—' : esc(c.previous) + esc(c.unit || '')) + '</td>'
          + '<td>' + (c.surprise == null ? '—' : (c.surprise > 0 ? '+' : '') + esc(c.surprise) + esc(c.unit || '')) + '</td>'
          + '<td>' + dir + '</td><td>' + esc(c.weight) + '</td></tr>';
      }).join('') + '</tbody></table></div>' + (e.sepTotal ? '<div class="rb-callout" style="margin-top:8px"><b>SEP keseluruhan:</b> ' + esc(e.sepTotal.note) + '</div>' : '');
  }
  function resultHtml() {
    var r = NA.result;
    if (NA.running) return '<div class="card" id="naOut"><h3>🧠 Hasil analisis</h3><div class="rb-muted-box">Mesin menghitung skor komponen, intermarket, dan teknikal, lalu AI menyusun analisis dari data yang sama…</div></div>';
    if (!r) return '';
    if (r.ok === false) return '<div class="card" id="naOut"><h3>🧠 Hasil analisis</h3><div class="rb-callout warn">' + esc(r.error || 'Analisis gagal') + '</div></div>';
    var e = r.engine, f = e.final, fb = e.fundamental, im = e.intermarket, tc = e.technical;
    var cls = (f.bias === 'BULLISH') ? 'bull' : f.bias === 'BEARISH' ? 'bear' : 'wait';
    var html = '<div class="card" id="naOut"><div class="rb-card-head"><h3>🧠 Hasil analisis — ' + esc(e.type) + (e.period ? ' · ' + esc(e.period) : '') + '</h3><span class="na-pill">' + esc(String(r.generatedAt || '').slice(0, 16).replace('T', ' ') + ' UTC') + '</span></div>';
    html += '<div class="na-final ' + cls + '"><b>Bias akhir: ' + esc(f.bias) + ' — ' + esc(f.status) + '</b>'
      + '<p><b>Tindakan:</b> ' + esc(f.action) + '</p>'
      + '<p><b>Keyakinan:</b> ' + esc(f.confidence) + ' · <b>Bias fundamental:</b> ' + esc(fb.bias) + ' (skor ' + (fb.score == null ? 'n/a' : esc(fb.score)) + ', cakupan ' + Math.round((fb.coverage || 0) * 100) + '%)</p>'
      + '<p><b>Intermarket:</b> ' + esc(im.regime) + ' [' + esc(im.bias) + '] · <b>Teknikal:</b> ' + esc(tc.bias) + (tc.complete ? ' (pola ICT/SMC lengkap)' : ' (pola belum lengkap)') + '</p></div>';
    if (e.warnings && e.warnings.length) html += '<div class="rb-callout warn"><b>Catatan penting:</b><ul style="margin:6px 0 0;padding-left:18px">' + e.warnings.map(function (w) { return '<li>' + esc(w) + '</li>'; }).join('') + '</ul></div>';
    html += '<details class="rb-accordion" open><summary>1. Data & komponen (' + esc(e.type) + ')</summary><div class="rb-acc-body">' + componentTable(e) + '</div></details>';
    html += '<details class="rb-accordion" open><summary>2. Konfirmasi intermarket</summary><div class="rb-acc-body"><div class="rb-scroll"><table class="rb-table"><thead><tr><th>Instrumen</th><th>Reaksi</th><th>Dampak ke XAUUSD</th><th>Catatan</th></tr></thead><tbody>'
      + im.rows.map(function (x) { return '<tr><td><b>' + esc(x.label) + '</b></td><td>' + esc(x.reaction) + '</td><td>' + (x.score > 0 ? '+1 (bullish)' : x.score < 0 ? '−1 (bearish)' : '0') + '</td><td>' + esc(x.note) + '</td></tr>'; }).join('')
      + '</tbody></table></div><div class="rb-callout" style="margin-top:8px"><b>Kondisi:</b> ' + esc(im.regime) + '<br><b>Skor intermarket:</b> ' + (im.score == null ? 'n/a' : esc(im.score)) + ' · <b>Konfirmasi terhadap fundamental:</b> ' + esc(im.confirm || 'belum') + '</div></div></details>';
    html += '<details class="rb-accordion" open><summary>3. Konfirmasi teknikal (ICT / SMC)</summary><div class="rb-acc-body"><div class="na-grid">'
      + tc.checklist.map(function (c) {
        var p = c.state === 'bullish' ? pill('bullish', 'ok') : c.state === 'bearish' ? pill('bearish', 'no') : c.state === 'netral' ? pill('netral') : pill('belum diperiksa', 'man');
        return '<div class="na-tile"><span>' + esc(c.label) + '</span><b>' + p + '</b><em>' + esc(c.note || '') + '</em></div>';
      }).join('') + '</div><div class="rb-callout" style="margin-top:8px"><b>Skor teknikal:</b> ' + (tc.score == null ? 'n/a' : esc(tc.score)) + ' · <b>Konfirmasi:</b> ' + esc(tc.confirm || 'belum') + ' · <b>Pola lengkap (sweep + CHoCH/BOS + FVG/OB):</b> ' + (tc.complete ? 'ya' : 'belum') + '</div></div></details>';
    html += '<details class="rb-accordion" open><summary>4. Catatan analisis lanjutan</summary><div class="rb-acc-body">'
      + (r.ai && r.ai.text ? '<div class="na-ai">' + esc(r.ai.text) + '</div><div class="small mut" style="margin-top:6px;color:var(--tx)">Penyedia: ' + esc(r.ai.provider) + (r.ai.model ? ' · model ' + esc(r.ai.model) : '') + '</div>' : '<div class="rb-muted-box">' + esc(r.aiNote || 'Catatan lanjutan belum tersedia. Hasil mesin deterministik di atas tetap lengkap.') + '</div>')
      + '</div></details>';
    html += '<div class="na-actions"><button class="btn" type="button" onclick="naCopy()">📋 Salin laporan</button><button class="btn alt" type="button" onclick="naSaveHist()">💾 Simpan ke Riset & Riwayat</button></div>';
    html += '<div class="small mut" style="margin-top:8px;color:var(--tx)">' + esc(e.disclaimer || '') + '</div></div>';
    return html;
  }

  /* ---------- checklist ---------- */
  var CHECKS = [
    ['src', 'Actual diambil dari sumber primer (BLS untuk NFP/CPI/PPI, Federal Reserve untuk FOMC). Forecast dicatat sumbernya (Forex Factory utama, Investing.com pembanding) dan waktu pengambilannya.'],
    ['rev', 'Previous dan revisi sudah dicatat; angka revisi tidak dicampur dengan angka lama tanpa keterangan.'],
    ['unit', 'Satuan dan periode sama (MoM vs YoY, ribuan vs persen, PPI Final Demand vs less food/energy/trade) dan tidak tertukar.'],
    ['comp', 'Semua komponen wajib news ini sudah dibaca: NFP 7 komponen / CPI 5 komponen / PPI 7 komponen / FOMC 7 hal + FedWatch.'],
    ['surp', 'Surprise Actual vs Forecast sudah dihitung, termasuk arah dan besarnya, bukan hanya membaca kata "naik/turun".'],
    ['econ', 'Interpretasi ekonomi dan ekspektasi The Fed (hawkish/dovish) sudah ditulis; data campuran tidak dipaksa satu arah.'],
    ['inter', 'Intermarket sudah dicek setelah rilis: DXY, US02Y, US10Y real yield, dan reaksi XAUUSD. DXY tidak dijadikan satu-satunya penentu.'],
    ['tech', 'Konfirmasi teknikal real time: arah D1/H4/H1, resistance/previous high/low/liquidity pool, sweep, displacement, CHoCH/BOS, FVG/OB.'],
    ['entry', 'Entry direncanakan setelah konfirmasi; Stop Loss di luar invalidasi struktur; Take Profit ke liquidity target berikutnya; RR dihitung sebelum eksekusi.'],
    ['risk', 'Ukuran risiko dibatasi, tidak entry saat sinyal campuran, dan siap dengan slippage/volatilitas news.'],
    ['save', 'Data disimpan untuk backtesting: Forecast, Actual, Previous/revisi, komponen, DXY/yield/XAUUSD sebelum & sesudah rilis.']
  ];
  function checkHtml() {
    var done = CHECKS.filter(function (c) { return NA.check[c[0]]; }).length;
    var pct = Math.round(done / CHECKS.length * 100);
    return '<div class="card"><div class="rb-card-head"><h3>✅ News Trading Checklist</h3><span class="na-pill' + (done === CHECKS.length ? ' ok' : '') + '">' + done + '/' + CHECKS.length + ' selesai</span></div>'
      + '<div class="rb-note">Periksa seluruh checklist sebelum membuka posisi saat NFP, CPI, PPI, atau FOMC. Checklist bukan jaminan profit.</div>'
      + '<div class="na-bar"><i style="width:' + pct + '%"></i></div>'
      + CHECKS.map(function (c) {
        var on = !!NA.check[c[0]];
        return '<label class="na-check' + (on ? ' on' : '') + '"><input type="checkbox"' + (on ? ' checked' : '') + ' onchange="naCheck(\'' + c[0] + '\',this.checked)"><span>' + esc(c[1]) + '</span></label>';
      }).join('')
      + '<div class="na-actions"><button class="btn alt" type="button" onclick="naResetCheck()">Reset checklist</button></div></div>';
  }
  function naCheck(id, on) { if (on) NA.check[id] = true; else delete NA.check[id]; saveJSON('rb_news_check', NA.check); render(); }
  function naResetCheck() { NA.check = {}; saveJSON('rb_news_check', NA.check); render(); }

  /* ---------- research & history ---------- */
  function histHtml() {
    var h = NA.hist || [];
    var list = h.length ? h.map(function (x, i) {
      var r = x.result || {}, f = r.final || {}, fb = r.fundamental || {};
      return '<div class="na-hist-item"><div class="rb-card-head" style="margin-bottom:4px"><b>' + esc(x.type) + (x.period ? ' · ' + esc(x.period) : '') + '</b><span class="na-pill' + (f.bias === 'BULLISH' ? ' ok' : f.bias === 'BEARISH' ? ' no' : ' man') + '">' + esc(f.bias || '?') + '</span></div>'
        + '<div class="small" style="color:var(--tx)">' + esc(String(x.at || '').slice(0, 16).replace('T', ' ') + ' UTC') + ' · skor fundamental ' + (fb.score == null ? 'n/a' : esc(fb.score)) + ' · keyakinan ' + esc(fb.confidence || '—') + ' · akhir: ' + esc(f.status || '—') + '</div>'
        + '<div class="small mut" style="color:var(--tx);margin-top:3px">' + esc((r.intermarket && r.intermarket.regime) || '') + '</div>'
        + '<div class="na-actions" style="margin-top:7px"><button class="x" type="button" onclick="naCopyHist(' + i + ')">Salin laporan</button><button class="x" type="button" onclick="naDelHist(' + i + ')">Hapus</button></div></div>';
    }).join('') : '<div class="rb-muted-box">Belum ada riwayat. Jalankan analisis lalu tekan "Simpan ke Riset & Riwayat". Setiap catatan menyimpan Forecast, Actual, Previous, komponen, reaksi intermarket, teknikal, skor, dan snapshot harga untuk backtesting.</div>';
    return '<div class="card"><div class="rb-card-head"><h3>🗂️ Riset & Riwayat (untuk backtesting)</h3><span class="na-pill">' + h.length + ' catatan</span></div>'
      + '<div class="rb-note">Data tersimpan di perangkat ini (localStorage). Ekspor JSON untuk arsip/backtest. Jangan mencampur konsensus tanpa mencatat asalnya.</div>'
      + '<div class="na-actions"><button class="btn alt" type="button" onclick="naExportHist()">📋 Salin JSON riwayat</button><button class="btn red" type="button" onclick="naClearHist()">Hapus semua</button></div>'
      + '<div style="margin-top:10px">' + list + '</div></div>';
  }
  function naCopyHist(i) { var x = NA.hist[i]; if (x) copyText(x.reportText || ''); }

  /* ---------- guide (doctrine) ---------- */
  function sec(title, open, body) {
    return '<details class="rb-accordion"' + (open ? ' open' : '') + '><summary>' + title + '</summary><div class="rb-acc-body">' + body + '</div></details>';
  }
  function guideHtml() {
    var flow = '<div class="na-steps">'
      + '<div class="na-step"><b>Data ekonomi</b>NFP / CPI / PPI / FOMC. Ambil Actual dari sumber primer (BLS / Federal Reserve).</div>'
      + '<div class="na-step"><b>Data surprise</b>Actual dibandingkan Forecast dan Previous. Catat selisih dan sumber forecast.</div>'
      + '<div class="na-step"><b>Interpretasi ekonomi</b>Inflasi, tenaga kerja, pertumbuhan ekonomi.</div>'
      + '<div class="na-step"><b>Ekspektasi The Fed</b>Hawkish atau dovish — bandingkan dengan yang sudah dipricing pasar.</div>'
      + '<div class="na-step"><b>Konfirmasi intermarket</b>US02Y, US10Y, real yield, DXY (dan reaksi XAUUSD).</div>'
      + '<div class="na-step"><b>Bias XAUUSD</b>Bullish / Bearish / Neutral / Campuran.</div>'
      + '<div class="na-step"><b>Konfirmasi teknikal real time</b>Liquidity sweep, CHoCH, BOS, FVG, OB. Entry hanya setelah konfirmasi; SL di luar invalidasi; TP ke liquidity berikutnya; RR dihitung sebelum eksekusi.</div></div>';
    var inst = '<div class="rb-scroll"><table class="rb-table"><thead><tr><th>Kondisi pasar</th><th>Implikasi awal XAUUSD</th></tr></thead><tbody>'
      + '<tr><td>DXY turun, US02Y turun, real yield turun</td><td>Cenderung bullish</td></tr>'
      + '<tr><td>DXY naik, US02Y naik, real yield naik</td><td>Cenderung bearish</td></tr>'
      + '<tr><td>DXY turun, tetapi real yield naik</td><td>Sinyal campuran</td></tr>'
      + '<tr><td>DXY naik, tetapi real yield turun</td><td>Sinyal campuran</td></tr>'
      + '<tr><td>Gold naik bersama USD</td><td>Bisa terjadi saat safe haven atau faktor khusus Gold</td></tr></tbody></table></div>'
      + '<ul><li><b>XAUUSD</b> — instrumen utama: perubahan harga, struktur market, momentum, respons Gold terhadap berita.</li>'
      + '<li><b>DXY</b> — kekuatan dolar AS. Naik sering menekan XAUUSD, turun sering mendukung. Jangan jadikan satu-satunya penentu; Gold dan USD bisa menguat bersamaan saat ketidakpastian.</li>'
      + '<li><b>US02Y</b> — ekspektasi suku bunga; membantu membaca perubahan ekspektasi pasar terhadap jalur kebijakan The Fed.</li>'
      + '<li><b>US10Y Real Yield</b> — imbal hasil riil; indikator penting biaya peluang memegang Gold.</li></ul>';
    var nfp = '<p>NFP mengukur perubahan jumlah pekerjaan sektor nonpertanian AS (BLS, Employment Situation). Berasal dari establishment survey (CES); pengangguran berasal dari household survey (CPS), jadi keduanya bisa berbeda arah. Ini perubahan jumlah payroll, bukan jumlah individu (satu orang bisa dihitung lebih dari sekali).</p>'
      + '<p><b>Tujuh komponen wajib:</b></p><ol>'
      + '<li><b>Nonfarm Payrolls</b> — angka utama. Actual &lt; Forecast = penciptaan kerja lebih lemah, permintaan tenaga kerja melambat, Fed punya ruang lebih longgar (dovish).</li>'
      + '<li><b>Unemployment Rate</b> — persentase angkatan kerja tanpa pekerjaan yang aktif mencari kerja. Lebih tinggi dari forecast = pasar kerja melemah, cenderung dovish. Periksa apakah naik karena kehilangan pekerjaan atau karena lebih banyak orang masuk angkatan kerja.</li>'
      + '<li><b>Average Hourly Earnings (AHE)</b> — MoM dan YoY. Upah naik lebih cepat = daya beli meningkat, biaya tenaga kerja menekan harga jasa, risiko inflasi persisten, Fed bisa ketat lebih lama (bias awal bearish Gold). NFP rendah tidak selalu bullish bila upah kuat.</li>'
      + '<li><b>Labor Force Participation Rate</b> — persentase penduduk usia kerja yang bekerja atau mencari kerja. Dinilai bersama pengangguran: pengangguran naik + partisipasi naik = lebih banyak orang masuk pasar kerja (sinyal dovish melemah); pengangguran naik + partisipasi turun = pelemahan lebih nyata.</li>'
      + '<li><b>Average Weekly Hours</b> — jam kerja rata-rata seminggu. Turun (mis. 34,4 → 34,2) saat payroll masih naik bisa jadi sinyal perusahaan mengurangi kebutuhan tenaga kerja sebelum PHK.</li>'
      + '<li><b>Previous Revisions</b> — BLS merevisi dua bulan sebelumnya. Revisi negatif memperkuat gambaran pelemahan; negatif + NFP baru lemah + yield/DXY turun memperkuat bias bullish.</li>'
      + '<li><b>Sektor tenaga kerja</b> — Manufacturing, Construction, Government, Professional &amp; Business Services, Health Care, Leisure &amp; Hospitality, Transportation &amp; Warehousing. Kenaikan yang terkonsentrasi satu sektor berbeda karakternya dengan pertumbuhan merata.</li></ol>'
      + '<div class="rb-scroll"><table class="rb-table"><thead><tr><th>Komponen</th><th>Dovish untuk Gold</th><th>Hawkish untuk Gold</th></tr></thead><tbody>'
      + '<tr><td>NFP</td><td>Lebih rendah dari Forecast</td><td>Lebih tinggi dari Forecast</td></tr><tr><td>Unemployment</td><td>Lebih tinggi</td><td>Lebih rendah</td></tr>'
      + '<tr><td>AHE MoM / YoY</td><td>Melambat</td><td>Meningkat</td></tr><tr><td>Participation</td><td>Dinilai bersama pengangguran</td><td>Dinilai bersama pengangguran</td></tr>'
      + '<tr><td>Weekly Hours</td><td>Menurun</td><td>Meningkat</td></tr><tr><td>Revisions</td><td>Negatif</td><td>Positif</td></tr></tbody></table></div>'
      + '<p><b>Jangan menghitung semua komponen sebagai suara yang sama.</b> Arah akhir bergantung pada besarnya surprise, kondisi awal ekonomi, dan bagaimana pasar memperkirakan respons The Fed. Contoh: NFP +70K vs forecast +150K, pengangguran 4,3% vs 4,1%, AHE melambat, revisi −50K → kombinasi dovish. Bila US02Y, real yield, DXY turun dan XAUUSD menguat, bias bullish makin kuat. Contoh campuran: payroll lemah (+90K vs +150K) tetapi pengangguran turun dan upah naik (0,5% MoM, 4,0% YoY) → pasar bisa lebih fokus pada tekanan inflasi upah; jangan langsung dovish.</p>'
      + '<p><b>Sumber:</b> BLS Employment Situation (actual), Forex Factory (forecast/previous), Investing.com (pembanding konsensus). Forecast adalah estimasi konsensus, bukan angka pemerintah.</p>';
    var cpi = '<p>CPI mengukur perubahan harga barang dan jasa yang dibayar konsumen (BLS). Inflasi tinggi dapat mendorong kebijakan lebih ketat → USD berpotensi menguat, Gold tertekan. Ingat: target inflasi The Fed 2% memakai indeks <b>PCE</b>, bukan CPI; CPI tetap indikator inflasi utama bulanan.</p>'
      + '<p><b>Lima komponen wajib:</b></p><ol>'
      + '<li><b>Headline CPI MoM</b> — perubahan harga seluruh komponen vs bulan sebelumnya. Lebih tinggi dari forecast = tekanan harga meningkat, pasar bisa memperkirakan Fed lebih hati-hati menurunkan suku bunga (bias awal bearish XAUUSD).</li>'
      + '<li><b>Headline CPI YoY</b> — perubahan 12 bulan; dipengaruhi base effect. YoY turun belum tentu momentum bulan terakhir melemah; periksa MoM.</li>'
      + '<li><b>Core CPI MoM</b> (fokus utama) — CPI tanpa makanan &amp; energi karena keduanya berfluktuasi akibat pasokan, cuaca, konflik. Core lebih tinggi = tekanan harga mendasar kuat, US02Y berpotensi naik, Gold berpotensi turun.</li>'
      + '<li><b>Core CPI YoY</b> — inflasi inti tahunan. Lebih rendah dari forecast mendukung Gold bila didukung Core MoM turun, jasa melambat, dan ekspektasi yield turun.</li>'
      + '<li><b>Shelter dan Services Inflation</b> — baca laporan resmi. Shelter mencakup rent dan owners\' equivalent rent; services less energy services membaca harga jasa. Headline bisa terlihat rendah tetapi jasa/shelter masih tinggi → jangan langsung simpulkan CPI dovish kuat.</li></ol>'
      + '<div class="rb-scroll"><table class="rb-table"><thead><tr><th>Komponen</th><th>Dovish untuk Gold</th><th>Hawkish untuk Gold</th></tr></thead><tbody>'
      + '<tr><td>Headline MoM</td><td>Lebih rendah</td><td>Lebih tinggi</td></tr><tr><td>Headline YoY</td><td>Melambat</td><td>Meningkat</td></tr><tr><td>Core MoM</td><td>Lebih rendah</td><td>Lebih tinggi</td></tr><tr><td>Core YoY</td><td>Melambat</td><td>Meningkat</td></tr><tr><td>Shelter</td><td>Melambat</td><td>Meningkat</td></tr><tr><td>Services</td><td>Melambat</td><td>Meningkat</td></tr></tbody></table></div>'
      + '<p><b>Tabel BLS yang harus dibaca:</b> All Items; All Items Less Food and Energy; Commodities Less Food and Energy Commodities; Services Less Energy Services; Shelter; Transportation Services; Medical Care Services. Bedakan kolom perubahan 1 bulan dan 12 bulan.</p>'
      + '<p><b>Contoh:</b> (1) Headline 0,1% vs 0,3%, Core 0,2% vs 0,3%, Shelter 0,2% vs 0,3% → tekanan inflasi lebih lemah, cenderung dovish; bila US02Y, real yield, DXY ikut turun, peluang bullish XAUUSD lebih kuat. (2) Headline 0,1% vs 0,3% tetapi Core 0,5% vs 0,3% dan Core YoY 3,0% vs 2,9% → sinyal campuran; jangan langsung BUY, periksa sumber penurunan headline dan tunggu reaksi. (3) CPI lebih rendah tetapi DXY hanya turun sedikit, US02Y justru naik, real yield naik, XAUUSD gagal menembus resistance → pasar mungkin sudah pricing inflasi rendah, komponen lain lebih hawkish, yield bergerak karena faktor lain, take profit, atau ada arus risiko lain. Data ekonomi dan reaksi harga dianalisis terpisah.</p>'
      + '<p><b>Sumber:</b> BLS CPI (actual &amp; komponen), Forex Factory (forecast), Investing.com (pembanding).</p>';
    var ppi = '<p>PPI mengukur perubahan harga jual yang diterima produsen domestik atas barang dan jasa yang dihasilkan (BLS). CPI = perspektif konsumen; PPI = perspektif produsen. PPI naik tidak otomatis berarti CPI naik: produsen bisa menyerap biaya lewat margin, menunda perubahan harga, atau meneruskan sebagian.</p>'
      + '<p><b>Komponen:</b> Final Demand PPI MoM &amp; YoY; Final Demand Goods (Energy, Food, Goods less food &amp; energy); Final Demand Services (Trade services, Transportation &amp; warehousing, Other services — ingat trade services mengukur perubahan margin perdagangan, bukan semata harga jual barang); Final Demand less Foods and Energy; Final Demand less Foods, Energy, and Trade Services; Previous Revisions.</p>'
      + '<div class="rb-scroll"><table class="rb-table"><thead><tr><th>Kondisi</th><th>Interpretasi</th></tr></thead><tbody>'
      + '<tr><td>Headline tinggi + komponen inti tinggi</td><td>Cenderung hawkish</td></tr><tr><td>Headline rendah + komponen inti rendah</td><td>Cenderung dovish</td></tr>'
      + '<tr><td>Headline tinggi karena energi</td><td>Perlu pemeriksaan komponen</td></tr><tr><td>Headline rendah tetapi services kuat</td><td>Berpotensi campuran</td></tr><tr><td>PPI sesuai Forecast</td><td>Perhatikan tren dan pricing pasar</td></tr></tbody></table></div>'
      + '<p><b>Contoh:</b> Headline MoM 0,5% vs 0,2%, YoY 3,5% vs 3,0%, less food &amp; energy 0,4% vs 0,2%, less food/energy/trade 0,4% vs 0,2%, services 0,5% vs 0,2% → tekanan harga tidak hanya dari makanan/energi, jasa meningkat, risiko inflasi persisten naik. Bila ekspektasi suku bunga, US02Y, dan real yield naik, bias Gold bearish. Sebaliknya bila headline naik hanya karena energi dan ukuran inti sesuai forecast, jangan langsung menyimpulkan tekanan luas. Revisi juga dibaca: mis. PPI bulan lalu +0,3% direvisi jadi +0,1% harus diperhitungkan bersama data terbaru.</p>'
      + '<p><b>Jangan menyebut less food/energy/trade sebagai Core CPI atau menyamakannya dengan Core PCE.</b> Urutan perhatian praktis: CPI → FOMC → NFP → PPI (urutan riset, bukan urutan dampak pasar yang selalu sama).</p>';
    var fomc = '<p>FOMC adalah tempat membaca penilaian bank sentral dan keputusan kebijakan moneter AS (Federal Reserve). Yang penting: apakah hasilnya lebih hawkish atau dovish daripada yang sudah diharapkan pasar — bukan sekadar rate hold/cut/hike.</p>'
      + '<p><b>Tujuh hal wajib:</b></p><ol>'
      + '<li><b>Federal Funds Rate Decision</b> — hike / hold / cut. Keputusan yang sudah dipricing hampir seluruh pasar memberi informasi baru kecil. Pasar memperkirakan cut tetapi Fed hold = hawkish relatif → XAUUSD berpotensi turun; pasar memperkirakan hold, Fed hold tetapi sinyal pelonggaran lebih kuat = dovish untuk Gold.</li>'
      + '<li><b>FOMC Statement</b> — bandingkan dengan pernyataan rapat sebelumnya. Perhatikan perubahan kalimat Economic Activity, Labor Market, Inflation, Risks, Policy. Kunci: perubahan kata, bukan hanya kata yang muncul. Mis. "Inflation remains elevated" → "Inflation has continued to make progress toward the Committee\'s objective" = penilaian inflasi lebih positif, tetapi baca seluruh dokumen untuk perubahan pengimbang.</li>'
      + '<li><b>Hawkish / Dovish Forward Guidance</b> — hawkish: inflasi masih terlalu tinggi, kebijakan perlu tetap restriktif, perkembangan inflasi belum meyakinkan, risiko kenaikan inflasi besar. Dovish: inflasi terus maju, pasar tenaga kerja melemah, risiko perlambatan meningkat, kebijakan dapat disesuaikan saat data mendukung. Jangan artikan satu kata terpisah; periksa konteks dan perbandingan.</li>'
      + '<li><b>Dot Plot</b> — penilaian individual peserta FOMC atas suku bunga yang dianggap tepat di masa depan. Buka dot plot terbaru, lihat median tahun berjalan dan tahun berikutnya, bandingkan dengan rapat sebelumnya, cek apakah titik berkumpul lebih tinggi/rendah. Median tahun depan naik (mis. 3,75% → 4,25%) = indikasi hawkish. Bukan prediksi pasti atau janji keputusan.</li>'
      + '<li><b>Summary of Economic Projections (SEP)</b> — Real GDP, Unemployment Rate, PCE Inflation, Core PCE, Federal Funds Rate. GDP naik + pengangguran turun + PCE/Core PCE naik + Fed Funds naik = ekonomi dan tekanan inflasi lebih kuat, kebijakan ketat lebih lama (hawkish). Melemahnya pertumbuhan, pengangguran naik, inflasi turun = mendukung dovish. SEP terbit empat kali setahun.</li>'
      + '<li><b>FOMC Press Conference</b> — jawaban tanya jawab Ketua The Fed memberi konteks tambahan. Dengarkan soal inflasi, pengangguran, pertumbuhan, kebijakan moneter, prospek suku bunga, risiko yang belum terlihat. Pertanyaan kunci: Apakah inflasi cukup terkendali? Apakah kebijakan sudah cukup restriktif? Apa yang diperlukan untuk mulai menurunkan suku bunga? Apakah Fed lebih khawatir inflasi atau tenaga kerja? Nilai dari keseluruhan konteks, bukan mencari kata cut/hold.</li>'
      + '<li><b>FOMC Minutes</b> — catatan pembahasan, biasanya terbit ±3 minggu setelah keputusan. Perhatikan kekhawatiran inflasi, perbedaan pendapat, dukungan kebijakan lebih ketat, risiko perlambatan. Minutes memperbarui pemahaman atas rapat yang sudah terjadi, bukan data baru setara keputusan FOMC berikutnya.</li></ol>'
      + '<div class="rb-scroll"><table class="rb-table"><thead><tr><th>Kondisi</th><th>Bias fundamental awal</th></tr></thead><tbody>'
      + '<tr><td>Rate naik lebih tinggi dari ekspektasi</td><td>Cenderung bearish Gold</td></tr><tr><td>Rate turun lebih besar dari ekspektasi</td><td>Cenderung bullish Gold</td></tr>'
      + '<tr><td>Rate tetap sesuai ekspektasi, statement hawkish</td><td>Cenderung bearish Gold</td></tr><tr><td>Rate tetap sesuai ekspektasi, statement dovish</td><td>Cenderung bullish Gold</td></tr>'
      + '<tr><td>Dot Plot lebih tinggi</td><td>Cenderung bearish Gold</td></tr><tr><td>Dot Plot lebih rendah</td><td>Cenderung bullish Gold</td></tr>'
      + '<tr><td>Press conference dovish</td><td>Cenderung bullish Gold</td></tr><tr><td>Press conference hawkish</td><td>Cenderung bearish Gold</td></tr></tbody></table></div>'
      + '<p><b>CME FedWatch:</b> dihitung dari harga kontrak 30-Day Fed Funds Futures. Catat probabilitas 7 hari sebelum rapat, 3 hari sebelum, sehari sebelum, bandingkan dengan keputusan aktual, lalu amati apakah statement mengubah pricing rapat berikutnya. Perubahan probabilitas dari waktu ke waktu sering lebih informatif daripada satu angka. Contoh: hold 65%/cut 30%/hike 5% berubah menjadi hold 35%/cut 60%/hike 5% = ekspektasi bergerak dovish → yield berpotensi turun, USD melemah, Gold mendapat dukungan.</p>'
      + '<p><b>Contoh hawkish:</b> pasar memperkirakan hold, Fed hold, dot plot proyeksi suku bunga lebih tinggi, statement menyebut tekanan inflasi masih tinggi, Ketua Fed menyatakan pelonggaran belum dapat dipastikan → ekspektasi suku bunga naik, US02Y &amp; real yield naik, DXY menguat, XAUUSD berpotensi turun. <b>Contoh dovish:</b> rate hold sesuai ekspektasi, proyeksi inflasi turun, proyeksi pengangguran naik, dot plot lebih rendah, Ketua Fed lebih mengkhawatirkan pelemahan tenaga kerja → ekspektasi pelonggaran naik, yield turun, USD melemah, XAUUSD berpotensi menguat.</p>'
      + '<p><b>Sumber:</b> Federal Reserve (statement, SEP, dot plot, press conference, minutes), CME FedWatch, Forex Factory &amp; Investing.com (forecast).</p>';
    var confirm = '<p>Gunakan tiga tingkat konfirmasi:</p><div class="rb-scroll"><table class="rb-table"><thead><tr><th>Tingkat</th><th>Pertanyaan</th></tr></thead><tbody>'
      + '<tr><td>Fundamental</td><td>Apakah data cenderung hawkish atau dovish?</td></tr><tr><td>Intermarket</td><td>Apakah yield dan DXY mendukung kesimpulan?</td></tr><tr><td>Technical</td><td>Apakah struktur XAUUSD mengonfirmasi arah?</td></tr></tbody></table></div>'
      + '<p><b>Skenario A — Bullish XAUUSD (potensi BUY).</b> Contoh: Headline CPI &amp; Core CPI lebih rendah, Shelter &amp; Services melambat; US02Y turun, real yield turun, DXY melemah. Konfirmasi ICT + SMC: periksa arah D1, H4, H1; tandai resistance, previous high/low, liquidity pool; tunggu sweep sell-side liquidity; amati bullish displacement; tunggu bullish CHoCH atau BOS; identifikasi bullish FVG atau Order Block; tunggu retracement ke area entry dan tentukan invalidasi. Entry setelah konfirmasi bullish, SL di luar invalidasi struktur, TP ke liquidity target berikutnya, RR dihitung sebelum eksekusi.</p>'
      + '<p><b>Skenario B — Bearish XAUUSD (potensi SELL).</b> Contoh: NFP payroll lebih tinggi dari forecast, pengangguran lebih rendah, AHE meningkat, revisi positif; US02Y naik, real yield naik, DXY menguat. Teknikal: periksa tren D1/H4/H1; tandai buy-side liquidity; tunggu sweep buy-side liquidity; amati bearish displacement; tunggu bearish CHoCH atau BOS; cari bearish FVG atau Order Block; tunggu retracement untuk entry; SL di luar invalidasi struktur, target liquidity di bawah harga.</p>'
      + '<div class="rb-callout warn"><b>Aturan akhir:</b> Bullish bila data melemah/inflasi mereda, ekspektasi Fed dovish, yield &amp; real yield melemah, DXY melemah, struktur Gold mengonfirmasi bullish. Bearish bila data/inflasi lebih kuat dari perkiraan, ekspektasi Fed hawkish, yield &amp; real yield menguat, DXY menguat, struktur Gold mengonfirmasi bearish. Bila salah satu bertentangan, tunggu — jangan paksa entry.</div>';
    var valid = '<p><b>Tujuh sumber acuan:</b> BLS (data ekonomi primer NFP/CPI/PPI), Federal Reserve (kebijakan moneter), CME FedWatch (ekspektasi suku bunga), U.S. Treasury (yield &amp; real yield TIPS), Forex Factory (kalender, forecast, previous, actual), Investing.com (konsensus pembanding), TradingView (harga &amp; intermarket XAUUSD, DXY, US02Y, US10Y).</p>'
      + '<div class="na-steps">'
      + '<div class="na-step"><b>Jangan mencampur konsensus tanpa mencatat asalnya</b>Forex Factory forecast 150K dan Investing.com 145K bisa berbeda karena komposisi/waktu pembaruan. Pilih satu acuan utama, sumber lain untuk pemeriksaan silang.</div>'
      + '<div class="na-step"><b>Catat waktu pengambilan forecast</b>Forecast 3 hari sebelum rilis bisa berbeda dengan forecast tepat sebelum publikasi. Simpan nama sumber, waktu, forecast, previous, actual.</div>'
      + '<div class="na-step"><b>Actual dari sumber primer</b>NFP/CPI/PPI buka publikasi BLS; FOMC buka dokumen Federal Reserve. Jangan jadikan ringkasan media pengganti laporan asli.</div>'
      + '<div class="na-step"><b>Bedakan angka revisi dan belum direvisi</b>Jangan bandingkan actual terbaru dengan previous lama yang sudah diperbarui tanpa mencatat revisinya.</div>'
      + '<div class="na-step"><b>Pastikan satuan dan periode sama</b>Jangan bandingkan CPI MoM dengan YoY, PPI Final Demand dengan ukuran tanpa makanan/energi, pengangguran dengan perubahan jumlah pengangguran, atau membaca US02Y sebagai persentase harga.</div>'
      + '<div class="na-step"><b>Simpan data historis untuk backtesting</b>Minimal: forecast, actual, previous &amp; revisi, komponen berita, DXY/yield/XAUUSD sebelum &amp; sesudah rilis.</div></div>'
      + '<p><b>Catatan akses otomatis:</b> BLS, Federal Reserve, U.S. Treasury, Forex Factory, dan TradingView diambil server secara live. CME memblokir akses otomatis sehingga probabilitas FedWatch diisi manual dari situs resminya; Investing.com tidak punya API publik yang diizinkan sehingga dipakai sebagai pemeriksaan silang manual. Tidak ada angka yang dikarang: data yang tidak tersedia ditandai "belum diisi".</p>'
      + '<p><b>Ringkasan prioritas:</b> NFP — payroll, AHE, unemployment, revisions (kekuatan tenaga kerja &amp; tekanan upah). CPI — Core MoM, Headline MoM, shelter, services (momentum inflasi konsumen). PPI — Final Demand, services, less food/energy/trade (tekanan harga produsen). FOMC — rate decision, statement, SEP, Dot Plot, press conference (jalur kebijakan suku bunga).</p>';
    return '<div class="card rb-hero-alch"><div class="rb-eyebrow">Trading · panduan</div><h2>📰 Cara menganalisis NFP, CPI, PPI, FOMC untuk XAUUSD</h2>'
      + '<div class="rb-note">Kerangka lengkap: empat instrumen, alur berpikir 7 langkah, komponen wajib tiap news, tabel dovish/hawkish, konfirmasi intermarket &amp; teknikal ICT/SMC, serta aturan pengambilan data yang valid.</div>'
      + '<div class="rb-pill-row"><span class="rb-pill y">Edukasi</span><span class="rb-pill">XAUUSD</span><span class="rb-pill">DXY</span><span class="rb-pill">US02Y</span><span class="rb-pill">Real Yield</span></div></div>'
      + sec('Empat instrumen yang selalu dipantau', true, inst)
      + sec('Alur berpikir setiap news (7 langkah)', true, flow)
      + sec('1. NFP — data tenaga kerja AS (BLS)', false, nfp)
      + sec('2. CPI — inflasi konsumen AS (BLS)', false, cpi)
      + sec('3. PPI — inflasi produsen AS (BLS)', false, ppi)
      + sec('4. FOMC — keputusan kebijakan moneter AS (Federal Reserve)', false, fomc)
      + sec('Menggabungkan semuanya: 3 tingkat konfirmasi & skenario ICT/SMC', false, confirm)
      + sec('Sumber resmi & cara mengambil data supaya valid', false, valid)
      + '<div class="card"><h3>⚠️ Batas &amp; etika</h3><div class="rb-note">Semua materi dan hasil analisis adalah edukasi, bukan sinyal atau saran finansial. Checklist bukan jaminan profit. Data resmi dapat direvisi. Uji di akun demo dan batasi risiko per trade.</div></div>';
  }

  /* ---------- main page ---------- */
  function analysisHtml() {
    var typeBtns = TYPES.map(function (t) { return '<button type="button" class="' + (NA.type === t ? 'on' : '') + '" onclick="naType(\'' + t + '\')">' + t + '</button>'; }).join('');
    var srcOpts = [['Forex Factory', 'Forex Factory (utama)'], ['Investing.com', 'Investing.com (pembanding)'], ['Forex Factory + Investing.com', 'Forex Factory + Investing.com'], ['Lainnya', 'Lainnya']];
    var metaHtml = '<div class="na-row">'
      + '<div class="na-fld"><label>Periode / tanggal rilis</label><input type="text" value="' + esc(val('period')) + '" placeholder="contoh: November 2026" oninput="naSet(\'period\',this.value)"></div>'
      + '<div class="na-fld"><label>Sumber Forecast</label><select onchange="naSetMeta(\'forecastSource\',this.value)">' + srcOpts.map(function (o) { return '<option value="' + esc(o[0]) + '"' + ((NA.meta.forecastSource || '') === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select></div>'
      + '<div class="na-fld"><label>Waktu pengambilan Forecast</label><input type="text" value="' + esc(NA.meta.forecastTime || '') + '" placeholder="contoh: 2026-12-20 10:00 UTC" oninput="naSetMeta(\'forecastTime\',this.value)"></div>'
      + '</div>'
      + '<div class="na-row"><div class="na-fld"><label>Sumber Actual (utama: BLS untuk NFP/CPI/PPI, Federal Reserve untuk FOMC)</label><input type="text" value="' + esc(NA.meta.actualSource || '') + '" placeholder="BLS Employment Situation / Federal Reserve FOMC statement" oninput="naSetMeta(\'actualSource\',this.value)"></div></div>';
    return '<div class="card rb-hero-alch"><div class="rb-hero-main"><div class="rb-hero-copy"><div class="rb-eyebrow">Trading · analisis news</div>'
      + '<h2>📰 Analisis News XAUUSD</h2>'
      + '<div class="rb-note">Analisis mendalam NFP, CPI, PPI, dan FOMC dengan urutan: data → surprise → interpretasi ekonomi → ekspektasi The Fed → konfirmasi intermarket (DXY, US02Y, US10Y real yield) → bias XAUUSD → konfirmasi teknikal (liquidity sweep, CHoCH, BOS, FVG, OB).</div>'
      + '<div class="rb-pill-row"><span class="rb-pill y">Edukasi</span><span class="rb-pill">BLS</span><span class="rb-pill">Federal Reserve</span><span class="rb-pill">U.S. Treasury</span><span class="rb-pill">Forex Factory</span><span class="rb-pill">TradingView</span></div>'
      + '</div><div class="ring" style="--p:100"><div class="ring-in"><b>4</b><span>news</span></div></div></div>'
      + '<div class="na-actions"><button class="btn" type="button" onclick="naLoadData(true)">' + (NA.loadingData ? 'Memuat data…' : '🔄 Ambil / muat ulang data resmi & pasar') + '</button><button class="btn alt" type="button" onclick="naPrefill()">🪄 Isi form dari data resmi terbaru</button></div></div>'
      + liveHtml()
      + '<div class="card"><div class="rb-card-head"><h3>📝 Formulir analisis</h3><span class="na-pill">' + esc(NA.type) + '</span></div>'
      + '<div class="rb-note">Pilih jenis news, lalu isi Actual, Forecast, Previous, dan komponen dari laporan resmi. Tombol "Isi form dari data resmi" membantu mengisi angka BLS/Fed terbaru; Forecast/Previous dari kalender diisi bila tersedia, sisanya isi manual dari Forex Factory / Investing.com.</div>'
      + '<div class="stabs" style="margin:10px 0 4px">' + typeBtns + '</div>'
      + metaHtml
      + '<h3 style="margin-top:14px">Komponen ' + esc(NA.type) + '</h3>'
      + '<div class="na-form-grid">' + formHtml() + '</div>'
      + '<h3 style="margin-top:16px">Konfirmasi intermarket (reaksi setelah rilis)</h3>' + interHtml()
      + '<h3 style="margin-top:16px">Konfirmasi teknikal (chart real time)</h3>' + techHtml()
      + '<div class="na-fld" style="margin-top:10px"><label>Catatan analisis tambahan (kondisi market, perubahan pricing, informasi lain)</label><textarea placeholder="Tulis konteks tambahan…" oninput="naSetNotes(this.value)">' + esc(NA.notes) + '</textarea></div>'
      + '<div class="na-actions"><button class="btn" type="button" onclick="naRun()">' + (NA.running ? '⏳ Menganalisis…' : '🧠 Jalankan analisis (mesin + AI)') + '</button><button class="btn alt" type="button" onclick="naResetForm()">🧹 Reset form</button></div>'
      + '</div>'
      + resultHtml();
  }

  function render() {
    var box = document.getElementById('pane');
    if (!box) return;
    var tabs = [['analisis', '📝 Analisis & Data'], ['panduan', '📚 Panduan 4 News'], ['check', '✅ Checklist'], ['riset', '🗂️ Riset & Riwayat']];
    var nav = tabs.map(function (t) { return '<button type="button" class="' + (NA.sub === t[0] ? 'on' : '') + '" onclick="naSub(\'' + t[0] + '\')">' + t[1] + '</button>'; }).join('');
    var body = NA.sub === 'panduan' ? guideHtml() : NA.sub === 'check' ? checkHtml() : NA.sub === 'riset' ? histHtml() : analysisHtml();
    box.innerHTML = '<div class="stabs" style="margin-bottom:12px">' + nav + '</div>' + body;
  }

  window.NA = NA;
  window.pNewsAnalisis = function () {
    if (!document.getElementById('pane')) return;
    render();
    if (NA.sub === 'analisis' && !NA.live && !NA.loadingData) setTimeout(function () { naLoadData(false); }, 0);
  };
  window.naSub = naSub; window.naType = naType; window.naSet = naSet; window.naSetInter = naSetInter; window.naSetTech = naSetTech; window.naSetMeta = naSetMeta; window.naSetNotes = naSetNotes;
  window.naLoadData = naLoadData; window.naPrefill = prefill; window.naAutoInter = autoInter; window.naRun = naRun; window.naCopy = naCopy; window.naSaveHist = naSaveHist;
  window.naDelHist = naDelHist; window.naClearHist = naClearHist; window.naExportHist = naExportHist; window.naCopyHist = naCopyHist; window.naResetForm = naResetForm;
  window.naCheck = naCheck; window.naResetCheck = naResetCheck;
})();
