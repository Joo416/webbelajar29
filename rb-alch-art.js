/* ==========================================================================
   RUANG BELAJAR — gambar contoh akurat per istilah Alchemist
   Setiap istilah punya satu gambar anatomi sendiri yang digambar ulang dari
   definisinya (bukan chart generik yang sama untuk banyak istilah).
   Gambar berupa vektor SVG: tetap tajam saat di-zoom HD dan ringan di HP.
   Sumber definisi: BabyPips School of Pipsology, Investopedia, CFTC,
   World Gold Council, TradingView, CME Group.
   ========================================================================== */
(function () {
  'use strict';
  var W = 640, H = 350, L = 26, RT = 456, T = 42, B = 276;
  var COL = {
    up: '#34d399', dn: '#f87171', entry: '#8fb3ff', sl: '#fb7185', tp: '#34d399',
    zone: '#2dd4bf', warn: '#fbbf24', mut: '#b9c9dd', tx: '#f1f5fb', sub: '#b3c5db',
    blue: '#7dd3fc', purple: '#c4b5fd', gold: '#fbbf24'
  };
  var FONT = 'ui-sans-serif,system-ui,"Segoe UI",Roboto,Arial,sans-serif';

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function t(x, y, txt, size, fill, weight, anchor) {
    return '<text x="' + x + '" y="' + y + '" fill="' + (fill || COL.tx) + '" font-size="' + (size || 13) + '" font-weight="' + (weight || 600) + '" font-family=\'' + FONT + '\'' + (anchor ? ' text-anchor="' + anchor + '"' : '') + '>' + esc(txt) + '</text>';
  }
  function rect(x, y, w, h, fill, stroke, rx, op) {
    return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + (rx == null ? 8 : rx) + '" fill="' + (fill || 'none') + '"' + (stroke ? ' stroke="' + stroke + '" stroke-width="1.2"' : '') + (op != null ? ' fill-opacity="' + op + '"' : '') + '/>';
  }
  function line(x1, y1, x2, y2, col, w, dash) {
    return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + col + '" stroke-width="' + (w || 1.4) + '"' + (dash ? ' stroke-dasharray="' + dash + '"' : '') + ' stroke-linecap="round"/>';
  }
  function arrow(x1, y1, x2, y2, col) {
    var a = Math.atan2(y2 - y1, x2 - x1), s = 7;
    var p1 = (x2 - s * Math.cos(a - 0.42)).toFixed(1) + ',' + (y2 - s * Math.sin(a - 0.42)).toFixed(1);
    var p2 = (x2 - s * Math.cos(a + 0.42)).toFixed(1) + ',' + (y2 - s * Math.sin(a + 0.42)).toFixed(1);
    return line(x1, y1, x2, y2, col || COL.blue, 2, '5 4') + '<polygon points="' + x2.toFixed(1) + ',' + y2.toFixed(1) + ' ' + p1 + ' ' + p2 + '" fill="' + (col || COL.blue) + '"/>';
  }
  function badge(x, y, n, col) {
    return '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="10" fill="' + (col || COL.blue) + '"/>'
      + t(x, y + 4, String(n), 12, '#081220', 800, 'middle');
  }
  function svgOpen(title, aria) {
    return '<svg class="rb-chart rb-term-art-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(aria || title) + '">'
      + '<rect x="0" y="0" width="' + W + '" height="' + H + '" rx="14" fill="#0b1526"/>'
      + t(L, 26, title, 17, COL.tx, 700);
  }
  function legend(list) {
    var l = (list || []).filter(Boolean).slice(0, 4);
    var out = line(L, 286, W - L, 286, '#1e3550', 1);
    if (!l.length) return out;
    var cut = function (s) {
      s = String(s);
      if (s.length <= 46) return s;
      var c = s.slice(0, 45);
      var sp = c.lastIndexOf(' ');
      return (sp > 24 ? c.slice(0, sp) : c).replace(/[\s,;:.]+$/, '') + '…';
    };
    l.forEach(function (s, i) {
      var col = i % 2, row = Math.floor(i / 2);
      var x = col ? 328 : L, y = 308 + row * 21;
      out += '<circle cx="' + (x + 4) + '" cy="' + (y - 4) + '" r="3" fill="' + (row ? COL.zone : COL.entry) + '"/>'
        + t(x + 14, y, cut(s), 12.5, COL.sub, 500);
    });
    return out;
  }
  function svgEnd(notes) { return legend(notes) + '</svg>'; }

  /* rows helper: closes -> OHLC */
  function mk(closes, wick) {
    wick = wick == null ? 1.1 : wick;
    var out = [];
    for (var i = 0; i < closes.length; i++) {
      var c = closes[i], o = i ? closes[i - 1] : c - 0.4;
      out.push({ o: o, c: c, h: Math.max(o, c) + wick, l: Math.min(o, c) - wick });
    }
    return out;
  }
  function wick(rows, list) {
    (list || []).forEach(function (w) {
      var r = rows[w.i]; if (!r) return;
      if (w.h != null) r.h = w.h;
      if (w.l != null) r.l = w.l;
      if (w.o != null) r.o = w.o;
      if (w.c != null) r.c = w.c;
    });
    return rows;
  }
  function R(list) { return list.map(function (r) { return { o: r[0], c: r[1], h: r[2], l: r[3] }; }); }

  /* chart candle + anotasi kolom kanan */
  function chart(cfg) {
    var rows = cfg.rows || [];
    var n = rows.length;
    var hi = -Infinity, lo = Infinity, k;
    rows.forEach(function (r) { if (r.h > hi) hi = r.h; if (r.l < lo) lo = r.l; });
    (cfg.lines || []).forEach(function (l) { hi = Math.max(hi, l.p); lo = Math.min(lo, l.p); });
    (cfg.zones || []).forEach(function (z) { hi = Math.max(hi, z.a, z.b); lo = Math.min(lo, z.a, z.b); });
    (cfg.marks || []).forEach(function (m) { hi = Math.max(hi, m.p); lo = Math.min(lo, m.p); });
    if (!isFinite(hi) || !isFinite(lo)) { hi = 100; lo = 0; }
    var pad = (hi - lo || 1) * 0.09; hi += pad; lo -= pad;
    var y = function (p) { return T + (hi - p) / (hi - lo) * (B - T); };
    var step = (RT - L) / Math.max(1, n);
    var x = function (i) { return L + (i + 0.5) * step; };
    var xe = function (i) { return L + Math.max(0, Math.min(n, i)) * step; };
    var out = svgOpen(cfg.title, cfg.aria);
    out += '<rect x="' + L + '" y="' + T + '" width="' + (RT - L) + '" height="' + (B - T) + '" rx="8" fill="#091322" stroke="#1c314b"/>';
    for (k = 1; k < 5; k++) {
      var gy = T + k * (B - T) / 5;
      out += line(L, gy.toFixed(1), RT, gy.toFixed(1), 'rgba(148,180,220,.10)', 1);
    }
    var annos = [];
    (cfg.zones || []).forEach(function (z) {
      var x1 = xe(z.i0 == null ? 0 : z.i0);
      var x2 = z.i1 == null ? RT : xe(Math.min(n, z.i1 + 1));
      var ya = y(Math.max(z.a, z.b)), yb = y(Math.min(z.a, z.b));
      var col = z.color || COL.zone;
      out += rect(x1, ya.toFixed(1), Math.max(4, x2 - x1).toFixed(1), Math.max(4, yb - ya).toFixed(1), col, col, 4, 0.13);
      out += '<rect x="' + x1.toFixed(1) + '" y="' + ya.toFixed(1) + '" width="' + Math.max(4, x2 - x1).toFixed(1) + '" height="' + Math.max(4, yb - ya).toFixed(1) + '" rx="4" fill="none" stroke="' + col + '" stroke-opacity=".7" stroke-dasharray="4 4"/>';
      if (z.label) annos.push({ y: (ya + yb) / 2 + 4, py: y((z.a + z.b) / 2), text: z.label, color: col });
    });
    (cfg.lines || []).forEach(function (l) {
      var yy = y(l.p), col = l.color || COL.entry;
      var x1 = l.from == null ? L : xe(l.from), x2 = l.to == null ? RT : xe(l.to + 1);
      out += line(x1.toFixed(1), yy.toFixed(1), x2.toFixed(1), yy.toFixed(1), col, l.w || 1.6, l.dash === false ? '' : (l.dash || '6 4'));
      if (l.label !== false) annos.push({ y: yy + 4, py: yy, text: l.label, color: col });
    });
    rows.forEach(function (r, i) {
      var up = r.c >= r.o, col = up ? COL.up : COL.dn, xx = x(i);
      out += line(xx.toFixed(1), y(r.h).toFixed(1), xx.toFixed(1), y(r.l).toFixed(1), col, 1.3);
      var yo = y(r.o), yc = y(r.c);
      out += rect((xx - step * 0.29).toFixed(1), Math.min(yo, yc).toFixed(1), Math.max(3, step * 0.58).toFixed(1), Math.max(2, Math.abs(yc - yo)).toFixed(1), col, '', 1.2);
    });
    (cfg.arrows || []).forEach(function (a) {
      out += arrow(x(a.from[0]), y(a.from[1]), x(a.to[0]), y(a.to[1]), a.color || COL.blue);
    });
    (cfg.tags || []).forEach(function (g) {
      var px = x(g.i) + (g.dx || 0), py = y(g.p) + (g.dy || 0);
      out += t(px, py, g.text, g.size || 12.5, g.color || COL.sub, 700, g.anchor || 'middle');
    });
    (cfg.marks || []).forEach(function (m) {
      var px = x(m.i), py = y(m.p);
      if (m.n != null) out += badge(px, py, m.n, m.color);
      else out += '<circle cx="' + px.toFixed(1) + '" cy="' + py.toFixed(1) + '" r="5" fill="' + (m.color || COL.blue) + '" stroke="#0b1526" stroke-width="1.5"/>';
    });
    /* kolom kanan: label ditumpuk agar tidak bertabrakan */
    annos.sort(function (a, b) { return a.y - b.y; });
    var GAP = 22, MINY = T + 15, MAXY = B - 2;
    annos.forEach(function (a) { a.y = Math.max(MINY, Math.min(MAXY, a.y)); });
    for (k = 1; k < annos.length; k++) if (annos[k].y - annos[k - 1].y < GAP) annos[k].y = annos[k - 1].y + GAP;
    for (k = annos.length - 1; k >= 0; k--) {
      var maxY = k === annos.length - 1 ? MAXY : annos[k + 1].y - GAP;
      if (annos[k].y > maxY) annos[k].y = maxY;
    }
    if (annos.length && annos[0].y < MINY) {
      var d = MINY - annos[0].y;
      annos.forEach(function (a) { a.y += d; });
    }
    annos.forEach(function (a) {
      var txt = String(a.text).slice(0, 25);
      var w = Math.min(170, Math.round(txt.length * 6.9) + 12);
      out += line(RT + 2, a.py.toFixed(1), 462, (a.y - 4).toFixed(1), a.color, 1, '');
      out += rect(463, (a.y - 16).toFixed(1), w, 21, '#0c1a2e', '#1e3550', 5);
      out += t(469, a.y, txt, 12.5, a.color, 700);
    });
    return out + svgEnd(cfg.notes);
  }

  /* ---------- panel info (istilah non-pola) ---------- */
  function infoBody(parts, notes) {
    var out = svgOpen(parts.title || '', parts.aria);
    out += parts.body;
    return out + svgEnd(notes || parts.notes);
  }
  function card(x, y, w, h, title, lines, col) {
    col = col || COL.entry;
    var out = rect(x, y, w, h, '#0a1628', '#1e3550', 10);
    out += '<rect x="' + x + '" y="' + y + '" width="4" height="' + h + '" rx="2" fill="' + col + '"/>';
    if (title) out += t(x + 14, y + 24, title, 14, col, 700);
    (lines || []).forEach(function (ln, i) {
      out += t(x + 14, y + 46 + i * 20, ln, 12.5, COL.sub, 500);
    });
    return out;
  }
  function tagChip(x, y, txt, col, w) {
    w = w || Math.round(txt.length * 7.2) + 20;
    return rect(x, y, w, 28, '#0e2138', '#274565', 8) + t(x + w / 2, y + 18.5, txt, 12.5, col || COL.blue, 700, 'middle');
  }
  function timeline(x, y, w, h, marks, col) {
    col = col || COL.line || '#274565';
    var out = rect(x, y, w, h, '#091322', '#274565', 10);
    (marks || []).forEach(function (m) {
      var px = x + m.x * w;
      out += line(px, y, px, y + h, m.col || col, 1.4, '4 4');
      out += t(px, y + h + 18, m.t, 11.5, m.col || COL.sub, 600, 'middle');
    });
    return out;
  }

  /* ======================================================================
     GENERATOR GRAFIK CANDLE (satu istilah = satu anatomi)
     ====================================================================== */
  var G = {};

  G.bos = function () {
    var rows = mk([70, 72, 74, 76, 78, 80, 78, 76, 78, 82, 84, 86, 84, 80.4, 82, 86, 90, 94, 98]);
    return chart({
      title: 'BOS bullish — close menembus swing high', rows: rows,
      lines: [{ p: 80.5, label: 'swing high 80,5', color: COL.warn }],
      zones: [{ i0: 11, i1: 16, a: 80.5, b: 83.6, label: 'zona retest', color: COL.zone }],
      marks: [{ i: 9, p: 83.2, n: 1, color: COL.entry }, { i: 13, p: 79.4, n: 2, color: COL.zone }],
      notes: ['1 Close di atas swing high → BOS (tren lanjut)', '2 Retest level = area entry; SL di bawah swing', 'BOS bukan reversal; failed break = close balik ke bawah']
    });
  };
  G.choch = function () {
    var rows = mk([60, 64, 68, 66, 70, 74, 72, 76, 80, 78, 76, 74, 72, 70, 72, 74, 71, 66, 61, 57], 1.2);
    return chart({
      title: 'CHoCH bearish — perubahan karakter tren', rows: rows,
      lines: [{ p: 72.2, label: 'swing low terakhir 72,2', color: COL.warn }],
      marks: [{ i: 17, p: 66.2, n: 1, color: COL.sl }],
      tags: [{ i: 2, p: 70.5, text: 'HH / HL (tren naik)', color: COL.up, dx: 6, dy: -8, anchor: 'start' }],
      notes: ['1 Close menembus swing low + body besar (displacement)', 'Tren naik HH/HL berubah → peringatan awal pembalikan', 'CHoCH butuh konfirmasi MSS/displacement sebelum entry']
    });
  };
  G.mss = function () {
    var rows = wick(mk([60, 64, 68, 66, 70, 74, 72, 76, 79, 78, 76, 74, 72, 70, 72, 73, 70, 64, 60, 56], 1.1), [{ i: 8, h: 83 }]);
    return chart({
      title: 'MSS bearish — sweep lalu struktur pecah', rows: rows,
      lines: [{ p: 72.2, label: 'swing low 72,2', color: COL.warn }],
      marks: [{ i: 8, p: 83, n: 1, color: COL.purple }, { i: 17, p: 64, n: 2, color: COL.sl }],
      notes: ['1 Sweep high di atas 80 lalu close kembali di bawah', '2 Close menembus swing low dengan displacement = MSS', 'MSS bearish → cari entry di FVG/OB hasil impuls']
    });
  };
  G.sweep = function () {
    var rows = wick(mk([92, 90, 88, 86, 84, 82, 80, 78, 76, 75, 76, 80, 84, 86, 84, 83, 85, 89, 93, 97], 1.1), [{ i: 9, l: 72.4 }]);
    return chart({
      title: 'Sweep — likuiditas di bawah low disapu', rows: rows,
      lines: [{ p: 75, label: 'low 20 candle = 75', color: COL.warn }],
      marks: [{ i: 9, p: 72.4, n: 1, color: COL.purple }, { i: 11, p: 80, n: 2, color: COL.entry }],
      notes: ['1 Wick menembus low 75 (stop trader terambil)', '2 Close kembali di atas 75 → sweep, bukan breakdown', 'Entry menunggu konfirmasi (MSS/FVG), bukan di wick sweep']
    });
  };
  G['turtle-soup'] = function () {
    var rows = wick(mk([82, 80, 78, 76, 74, 72.5, 74, 76, 75, 73, 75, 80, 84, 88, 92, 96], 1.1), [{ i: 9, l: 68.4 }]);
    return chart({
      title: 'Turtle soup — low lama disapu lalu balik', rows: rows,
      lines: [{ p: 72.5, label: 'low lama 72,5', color: COL.warn }],
      marks: [{ i: 9, p: 68.4, n: 1, color: COL.purple }],
      notes: ['1 Low lama ditembus wick (false breakdown)', 'Close kembali di atas low lama = breakout gagal', 'Reversal butuh MSS/CHoCH; SL di luar ekstrem sapuan']
    });
  };
  G.crt = function () {
    var rows = wick(mk([93, 91, 89, 88, 90, 88, 86, 85, 84, 83, 84, 82, 80, 78, 79, 83, 86, 84, 86, 89, 92, 95, 97, 96], 1.1), [{ i: 13, l: 74.2 }]);
    return chart({
      title: 'CRT — sapuan range candle acuan', rows: rows,
      zones: [{ i0: 0, i1: 22, a: 77.5, b: 94.5, label: 'range acuan 77,5–94,5', color: COL.warn }],
      marks: [{ i: 13, p: 74.2, n: 1, color: COL.purple }, { i: 16, p: 86, n: 2, color: COL.entry }],
      notes: ['1 Sisi low range disapu (wick 74,2) lalu close balik', '2 MSS M15 + FVG → entry menuju sisi high range', 'Close bertahan di luar range = CRT batal']
    });
  };
  G.fvg = function () {
    var rows = mk([72, 70, 68, 70, 72, 74, 76, 78, 80, 82, 84, 88, 94, 96, 94, 92.6], 1.0);
    return chart({
      title: 'FVG bullish — celah tiga candle', rows: rows,
      zones: [{ i0: 11, i1: 15, a: 89.2, b: 95.0, label: 'FVG 89,2–95,0', color: COL.zone }],
      lines: [{ p: 92.1, label: 'entry CE 50% = 92,1', color: COL.entry }],
      marks: [{ i: 12, p: 94, n: 1, color: COL.up }, { i: 15, p: 91.6, n: 2, color: COL.zone }],
      notes: ['1 Candle displacement: low candle ke-3 > high candle ke-1', '2 Harga retest FVG; entry limit di CE 50%', 'FVG terisi penuh (close di bawah) = batal']
    });
  };
  G.ce = function () {
    var rows = mk([72, 70, 68, 70, 72, 74, 76, 78, 80, 82, 84, 88, 94, 96, 94, 92.6], 1.0);
    return chart({
      title: 'Consequent encroachment (CE 50%)', rows: rows,
      zones: [{ i0: 11, i1: 15, a: 89.2, b: 95.0, label: 'FVG 89,2–95,0', color: COL.zone }],
      lines: [{ p: 92.1, label: 'CE 50% = 92,1 (limit)', color: COL.entry }],
      marks: [{ i: 15, p: 91.6, n: 1, color: COL.entry }],
      notes: ['1 CE = titik tengah FVG (high c1 + low c3) ÷ 2', 'Limit entry di CE memberi harga lebih baik', 'SL lebih ketat: di bawah tepi jauh FVG']
    });
  };
  G.ob = function () {
    var rows = mk([92, 90, 88, 86, 84, 82, 80, 78, 76, 74, 84, 86, 84, 82, 80, 78.4, 80, 84, 88, 92], 1.1);
    return chart({
      title: 'Order block bullish — candle bearish terakhir', rows: rows,
      zones: [{ i0: 9, i1: 15, a: 72.8, b: 77.2, label: 'OB 72,8–77,2', color: COL.zone }],
      lines: [{ p: 75, label: 'entry 50% OB = 75', color: COL.entry }],
      marks: [{ i: 10, p: 84, n: 1, color: COL.up }, { i: 15, p: 77.2, n: 2, color: COL.zone }],
      notes: ['1 Candle bearish terakhir sebelum impuls besar = OB', '2 Impuls menembus OB; harga retest ke zona', 'Entry limit di 50% OB, SL di bawah tepi OB']
    });
  };
  G.breaker = function () {
    var rows = mk([94, 92, 90, 88, 86, 84, 82, 79, 77, 79, 83, 87, 89, 86, 82.5, 80.6, 84, 88, 92], 1.1);
    return chart({
      title: 'Breaker block — OB gagal, dipakai terbalik', rows: rows,
      zones: [{ i0: 8, i1: 15, a: 76.8, b: 80.2, label: 'breaker 76,8–80,2', color: COL.zone }],
      lines: [{ p: 80.2, label: 'retest dari atas = entry', color: COL.entry }],
      marks: [{ i: 11, p: 87, n: 1, color: COL.up }, { i: 15, p: 80.2, n: 2, color: COL.zone }],
      notes: ['1 OB bearish gagal: close menembus ke atas zona', '2 Zona yang sama dipakai ulang dari sisi atas', 'Retest = entry long, SL di bawah breaker']
    });
  };
  G.mitigation = function () {
    var rows = mk([70, 72, 74, 76, 78, 80, 82, 84, 86, 88, 86, 84, 82, 80, 82, 84, 86, 88, 90, 94], 1.1);
    return chart({
      title: 'Mitigation block — retest sebelum lanjut', rows: rows,
      zones: [{ i0: 8, i1: 14, a: 79.2, b: 82.2, label: 'mitigation 79,2–82,2', color: COL.zone }],
      lines: [{ p: 80.7, label: 'entry retest 80,7', color: COL.entry }],
      marks: [{ i: 13, p: 79.2, n: 1, color: COL.zone }],
      notes: ['1 Zona tempat posisi lama ditutup (mitigasi)', 'Harga kembali ke zona untuk retest', 'Setelah reaksi, tren lanjut searah storyline']
    });
  };
  G.void = function () {
    var rows = mk([70, 72, 74, 76, 78, 80, 92, 94, 92, 90, 86, 84, 86, 88, 92], 1.0);
    return chart({
      title: 'Liquidity void — area tipis yang diisi ulang', rows: rows,
      zones: [{ i0: 5, i1: 13, a: 81, b: 91, label: 'void 81–91', color: COL.zone }],
      marks: [{ i: 6, p: 92, n: 1, color: COL.warn }, { i: 11, p: 84, n: 2, color: COL.zone }],
      notes: ['1 Harga naik terlalu cepat: area 81–91 sedikit transaksi', '2 Harga kembali mengisi (rebalance) void', 'Void bisa jadi target antara, bukan entry utama']
    });
  };
  G.displacement = function () {
    var rows = mk([76, 74, 72, 70, 72, 74, 76, 78, 80, 92, 94, 96, 94, 92, 90, 92, 96], 1.0);
    return chart({
      title: 'Displacement — impuls kuat + FVG', rows: rows,
      zones: [{ i0: 8, i1: 10, a: 81.2, b: 90.8, label: 'FVG dari impuls', color: COL.zone }],
      marks: [{ i: 9, p: 92, n: 1, color: COL.up }],
      notes: ['1 Satu candle body besar (beberapa kali ATR)', 'Menembus struktur dan meninggalkan FVG', 'Bukti niat institusional, bukan koreksi biasa']
    });
  };
  G.idm = function () {
    var rows = mk([88, 86, 84, 82, 80, 78, 76, 74, 76, 78, 76, 74, 71.5, 73, 76, 80, 84, 88, 92], 1.0);
    return chart({
      title: 'Inducement — jebakan sebelum POI utama', rows: rows,
      zones: [{ i0: 11, i1: 13, a: 69.6, b: 72.4, label: 'OB utama 69,6–72,4', color: COL.zone }],
      lines: [{ p: 74.2, label: 'inducement (low kecil) 74,2', color: COL.warn }],
      marks: [{ i: 12, p: 71.5, n: 1, color: COL.purple }],
      notes: ['1 Level kecil di depan POI = inducement', 'Harga menyapu inducement lalu masuk OB utama', 'Entry hanya setelah inducement diambil']
    });
  };
  G.eqh = function () {
    var rows = wick(mk([74, 76, 78, 80, 78, 76, 78, 80, 78, 76, 78, 81.5, 79, 77, 75, 73], 1.0), [{ i: 11, h: 84 }]);
    return chart({
      title: 'Equal highs — likuiditas sejajar disapu', rows: rows,
      lines: [{ p: 80, label: 'EQH 80 (dua high sejajar)', color: COL.warn }],
      marks: [{ i: 11, p: 84, n: 1, color: COL.purple }],
      notes: ['1 Dua high sejajar = stop trader berkumpul', 'Harga menyapu high lalu close kembali di bawah', 'Setelah sweep, tunggu MSS untuk entry']
    });
  };
  G['internal-liq'] = function () {
    var rows = mk([80, 84, 82, 79, 83, 86, 82, 80, 84, 88, 84, 82, 86, 90, 86, 84, 88, 92], 1.0);
    return chart({
      title: 'Internal liquidity — likuiditas dalam range', rows: rows,
      zones: [{ i0: 0, i1: 17, a: 78, b: 92, label: 'range 78–92', color: COL.warn }],
      lines: [{ p: 86, label: 'target antara 86', color: COL.entry, dash: '4 4' }, { p: 82, label: 'target antara 82', color: COL.entry, dash: '4 4' }],
      notes: ['Likuiditas di dalam range: high/low minor', 'Contoh: 82 dan 86 sebelum high/low utama', 'Dipakai sebagai target antara (partial), bukan target akhir']
    });
  };
  G['external-liq'] = function () {
    var rows = mk([80, 84, 82, 79, 83, 86, 82, 80, 84, 88, 86, 84, 88, 92, 90, 92, 96, 100], 1.0);
    return chart({
      title: 'External liquidity — high/low terluar range', rows: rows,
      zones: [{ i0: 0, i1: 12, a: 78, b: 92, label: 'range awal 78–92', color: COL.warn }],
      lines: [{ p: 92, label: 'external liquidity 92', color: COL.tp }],
      marks: [{ i: 16, p: 96, n: 1, color: COL.tp }],
      notes: ['1 High/low terluar dari sebuah range', 'Setelah range ditembus, target berikutnya level luar', 'Target akhir yang wajar; partial di internal liquidity']
    });
  };

  G.premdisc = function (v) {
    var rows = mk([70, 74, 78, 82, 86, 90, 94, 98, 102, 106, 108, 104, 100, 96, 92, 88, 84, 80, 76, 72, 84, 88, 92, 96, 100, 104], 1.0);
    var deal = v && v.kind === 'dealing';
    return chart({
      title: deal ? 'Dealing range — range kerja swing' : 'Premium / discount — range & EQ 50%', rows: rows,
      zones: [
        { i0: 0, i1: 25, a: 90, b: 110, label: 'PREMIUM (>50%)', color: COL.sl },
        { i0: 0, i1: 25, a: 70, b: 90, label: 'DISCOUNT (<50%)', color: COL.up }
      ],
      lines: [{ p: 90, label: 'EQ 50% = 90', color: COL.warn }],
      marks: [{ i: 5, p: 86, n: 1, color: COL.up }, { i: 9, p: 102, n: 2, color: COL.sl }],
      notes: ['Range = high 110 ke low 70; EQ 50% = 90', '1 Discount (<90): fokus BELI', '2 Premium (>90): fokus JUAL', 'Searah storyline; jangan melawan bias HTF']
    });
  };
  G.pdarray = function () {
    var rows = mk([70, 74, 78, 82, 86, 90, 94, 98, 102, 106, 108, 104, 100, 96, 92, 88, 86, 90, 94, 98], 1.0);
    return chart({
      title: 'PD array — kumpulan zona POI', rows: rows,
      zones: [
        { i0: 0, i1: 19, a: 90, b: 110, label: 'premium: OB / FVG jual', color: COL.sl },
        { i0: 0, i1: 19, a: 70, b: 90, label: 'discount: OB / FVG beli', color: COL.up },
        { i0: 6, i1: 13, a: 94, b: 98, label: 'OB H1 94–98', color: COL.zone }
      ],
      lines: [{ p: 90, label: 'EQ 50%', color: COL.warn }, { p: 84, label: 'FVG M15 83–85', color: COL.zone }],
      notes: ['PD array = OB, FVG, breaker, mitigation, liquidity', 'Pilih POI yang logis sesuai premium/discount', 'Semua zona bukan otomatis entry; butuh konfluensi']
    });
  };
  G.ote = function () {
    var rows = mk([70, 72, 74, 76, 80, 84, 88, 92, 96, 100, 104, 108, 104, 100, 96, 92, 88, 84, 80, 78.5, 82, 86, 90, 94], 1.0);
    return chart({
      title: 'OTE — retracement 62–79% leg impuls', rows: rows,
      zones: [{ i0: 11, i1: 23, a: 78, b: 84.4, label: 'OTE 62–79%: 78–84,4', color: COL.zone }],
      lines: [{ p: 81, label: 'limit entry ~70,5% = 81', color: COL.entry }, { p: 70, label: '100% leg = 70 (SL)', color: COL.sl }],
      notes: ['Leg impuls 70 → 108', 'Fibo retracement 62–79% = zona OTE', 'Entry limit di OTE; SL di luar awal leg']
    });
  };
  G['break-internal'] = function () {
    var rows = mk([78, 80, 82, 84, 86, 84, 82, 84, 86, 88, 90, 92, 94], 1.0);
    return chart({
      title: 'Breakout internal — level minor ditembus', rows: rows,
      lines: [{ p: 86, label: 'high minor 86', color: COL.warn }],
      marks: [{ i: 9, p: 88, n: 1, color: COL.up }],
      notes: ['1 High minor terbentuk setelah rejection', 'Close menembus 86 = breakout internal', 'Konfirmasi storyline lebih cepat; tetap butuh entry di POI']
    });
  };
  G['break-external'] = function () {
    var rows = mk([70, 74, 78, 82, 86, 90, 92, 88, 84, 86, 90, 94, 98], 1.0);
    return chart({
      title: 'Breakout external — high utama ditembus', rows: rows,
      lines: [{ p: 92, label: 'high utama sebelumnya 92', color: COL.warn }],
      marks: [{ i: 12, p: 98, n: 1, color: COL.up }],
      notes: ['1 High utama yang sudah ada sebelumnya', 'Close menembus 92 = breakout external', 'Konfirmasi storyline lebih kuat; entry di retest']
    });
  };
  G.sbr = function () {
    var rows = mk([90, 88, 86, 85, 84, 83, 84, 81, 78, 80, 82, 84.6, 83, 80, 77, 74], 1.0);
    return chart({
      title: 'SBR — support ditembus menjadi resistance', rows: rows,
      zones: [{ i0: 7, i1: 14, a: 83.8, b: 85.2, label: 'SBR: resistance 84–85,2', color: COL.zone }],
      lines: [{ p: 84, label: 'support awal 84', color: COL.warn }],
      marks: [{ i: 8, p: 78, n: 1, color: COL.sl }, { i: 11, p: 84.6, n: 2, color: COL.zone }],
      notes: ['1 Support ditembus close ke bawah', '2 Retest dari bawah ditolak → entry SHORT', 'Level yang sama berubah peran menjadi resistance']
    });
  };
  G.rbs = function () {
    var rows = mk([76, 78, 80, 82, 84, 86, 87, 86, 84, 86, 88, 90, 88, 86.8, 88, 91, 94, 97], 1.0);
    return chart({
      title: 'RBS — resistance ditembus menjadi support', rows: rows,
      zones: [{ i0: 5, i1: 15, a: 85.8, b: 87.2, label: 'RBS: support 85,8–87,2', color: COL.zone }],
      lines: [{ p: 86, label: 'resistance awal 86', color: COL.warn }],
      marks: [{ i: 6, p: 87, n: 1, color: COL.up }, { i: 13, p: 86.8, n: 2, color: COL.zone }],
      notes: ['1 Resistance ditembus close ke atas', '2 Retest dari atas ditahan → entry LONG', 'Level yang sama berubah peran menjadi support']
    });
  };
  G.roadblock = function () {
    var rows = mk([70, 72, 74, 76, 78, 80, 78, 76, 80, 84, 88, 92, 88, 86, 88, 90, 92.5, 96], 1.0);
    return chart({
      title: 'Roadblock — level melawan storyline', rows: rows,
      lines: [{ p: 92, label: 'roadblock 92', color: COL.sl }, { p: 100, label: 'target 100', color: COL.tp }],
      marks: [{ i: 11, p: 92, n: 1, color: COL.warn }],
      notes: ['1 Roadblock = level berlawanan arah storyline', 'Pullback wajar berhenti di sini', 'Bukan sinyal reversal otomatis; jangan entry melawannya']
    });
  };
  G.rejection = function () {
    var rows = wick(mk([78, 80, 82, 84, 86, 87, 86, 84, 85, 84, 82, 80, 78, 76], 1.0), [{ i: 9, h: 92 }]);
    return chart({
      title: 'Rejection — wick menembus lalu close balik', rows: rows,
      lines: [{ p: 87, label: 'resistance 87', color: COL.warn }],
      marks: [{ i: 9, p: 92, n: 1, color: COL.purple }],
      notes: ['1 Wick menembus resistance sampai 92', 'Close kembali di bawah 87 = rejection', 'Langkah pertama storyline; tunggu konfirmasi lanjutan']
    });
  };
  G.mnsr = function (v) {
    var term = v && v.term;
    var rows = R([
      [72, 74, 75, 71], [74, 76, 77, 73], [76, 78, 79, 75], [78, 80, 81, 77],
      [80, 82, 83, 79], [82, 84, 85, 81], [84, 84.2, 85.2, 82.8], [86, 88, 89, 85],
      [88, 86, 89, 85], [86, 84, 87, 83], [84, 81, 84.4, 79.5], [81, 83, 84, 79.5],
      [83, 84.6, 85.4, 82.8], [86, 88, 89, 85], [88, 90, 91, 87], [90, 92, 93, 89]
    ]);
    var title = term === 'OCL' ? 'OCL — level/gap close–open candle'
      : term === 'Band level' ? 'Band level — area level, bukan garis tipis'
      : 'MSNR — level close–open candle';
    var notes = term === 'OCL'
      ? ['OCL = level atau gap antara close dan open berikutnya', 'Dipakai sebagai level utama sekaligus zona entry', 'Retest pertama yang fresh paling layak ditradingkan']
      : term === 'Band level'
      ? ['Level bukan garis tipis: ada tepi dekat dan tepi jauh', 'Sentuhan di salah satu tepi band masih sah', 'Break baru sah bila close melewati tepi jauh band']
      : ['Level = pertemuan close candle dan open candle berikutnya', 'Wick diabaikan; jarak close–open disebut gap/OCL', 'Sentuhan sah di dalam band; break sah bila close lewat tepi jauh'];
    return chart({
      title: title, rows: rows,
      zones: [{ i0: 5, i1: 14, a: 84, b: 86, label: 'band OCL 84–86', color: COL.zone }],
      lines: [{ p: 84, label: 'close candle = 84', color: COL.entry }, { p: 86, label: 'open berikutnya = 86', color: COL.blue }],
      marks: [{ i: 12, p: 84.6, n: 1, color: COL.zone }],
      notes: notes
    });
  };
  G.touch = function (v) {
    var rows = wick(mk([82, 80, 82, 84, 82, 80, 82, 84, 82, 80, 82, 86, 90, 94, 98], 1.0), [{ i: 1, l: 79.6 }, { i: 5, l: 79.7 }, { i: 9, l: 79.5 }]);
    var third = v && v.kind === 'third';
    var marks = third
      ? [{ i: 1, p: 79.6, color: COL.mut }, { i: 5, p: 79.7, color: COL.mut }, { i: 9, p: 79.5, n: 1, color: COL.zone }]
      : [{ i: 1, p: 79.6, n: 1, color: COL.blue }, { i: 5, p: 79.7, n: 2, color: COL.blue }, { i: 9, p: 79.5, n: 3, color: COL.zone }];
    return chart({
      title: third ? 'Third touch — entry di sentuhan ketiga' : 'Touch — harga menguji level', rows: rows,
      zones: [{ i0: 0, i1: 14, a: 79, b: 80.6, label: 'band level 79–80,6', color: COL.zone }],
      lines: [{ p: 80, label: 'level support 80', color: COL.warn }, { p: 82.6, label: 'entry setelah reaksi = 82,6', color: COL.entry }, { p: 78, label: 'SL 78 (di luar band)', color: COL.sl }],
      marks: marks,
      notes: third
        ? ['1 Sentuhan ketiga + candle reaksi = entry', 'Level masih fresh, searah storyline, berkonfluensi POI HTF', 'SL di luar band; TP ke external liquidity']
        : ['Sentuhan 1 dan 2 menambah bobot level', 'Sentuhan ke-3 searah storyline = kandidat entry', 'Entry setelah candle reaksi, SL di luar band']
    });
  };
  G['break-retest'] = function () {
    var rows = mk([72, 74, 76, 78, 80, 78, 82, 86, 88, 86, 84, 85, 88, 92, 96], 1.0);
    return chart({
      title: 'Break & retest — tembus lalu uji ulang', rows: rows,
      zones: [{ i0: 7, i1: 12, a: 84.8, b: 86.2, label: 'retest 84,8–86,2', color: COL.zone }],
      lines: [{ p: 85, label: 'level ditembus 85', color: COL.warn }],
      marks: [{ i: 7, p: 86, n: 1, color: COL.up }, { i: 11, p: 84, n: 2, color: COL.zone }],
      notes: ['1 Close menembus level (bukan wick)', '2 Retest level ditahan → entry di retest', 'SL di sisi lain level; failed break = batal']
    });
  };
  G.confluence = function () {
    var rows = mk([86, 84, 82, 80, 78, 76, 77, 78.5, 77, 80, 84, 86, 84, 82, 80.5, 82, 86, 90, 94], 1.0);
    return chart({
      title: 'Confluence — beberapa alasan di satu area', rows: rows,
      zones: [
        { i0: 0, i1: 18, a: 78.5, b: 81, label: 'FVG + OTE 78,5–81', color: COL.zone },
        { i0: 0, i1: 18, a: 80.5, b: 82, label: 'level HTF 81–82', color: COL.blue }
      ],
      marks: [{ i: 4, p: 76, n: 1, color: COL.purple }, { i: 14, p: 80.5, n: 2, color: COL.entry }],
      notes: ['1 Sweep low di 76 + MSS', '2 Level HTF + FVG + OTE bertemu di 80–82', 'Semakin banyak konfluensi independen, semakin layak setup']
    });
  };
  G.poi = function () {
    var rows = mk([90, 88, 86, 84, 82, 84, 86, 88, 86, 84, 82, 80.5, 82, 86, 90, 94], 1.0);
    return chart({
      title: 'POI — area yang diperkirakan memicu reaksi', rows: rows,
      zones: [{ i0: 3, i1: 13, a: 80, b: 84, label: 'POI (OB + FVG) 80–84', color: COL.zone }],
      marks: [{ i: 11, p: 80.5, n: 1, color: COL.entry }],
      notes: ['POI = level, OCL, FVG, OB, atau QML', '1 Harga masuk POI lalu memberi reaksi', 'Tanpa POI, sentuhan level bukan trade']
    });
  };
  G['htf-ltf'] = function () {
    var rows = mk([66, 70, 68, 72, 76, 74, 78, 82, 80, 84, 88, 86, 90, 94], 1.0);
    return chart({
      title: 'HTF / LTF — arah dari HTF, entry dari LTF', rows: rows,
      lines: [{ p: 76.5, label: 'level HTF (POI) 76,5', color: COL.blue }],
      marks: [{ i: 5, p: 74, n: 1, color: COL.zone }],
      notes: ['D1/W1/MN menentukan arah storyline (bullish di sini)', '1 M15/M5 mempertajam entry di POI level HTF', 'Arah dari HTF; waktu entry dari LTF']
    });
  };
  G.storyline = function () {
    var rows = mk([66, 70, 74, 72, 76, 80, 78, 82, 86, 84, 88, 92, 90, 94, 98], 1.0);
    return chart({
      title: 'Storyline bullish — HH & HL dari level HTF', rows: rows,
      tags: [
        { i: 5, p: 83.4, text: 'HH', color: COL.up, dx: 0, dy: -6 },
        { i: 6, p: 74.8, text: 'HL', color: COL.zone, dx: 0, dy: 16 },
        { i: 11, p: 95.4, text: 'HH', color: COL.up, dx: 0, dy: -6 },
        { i: 12, p: 86.6, text: 'HL', color: COL.zone, dx: 0, dy: 16 }
      ],
      lines: [{ p: 78, label: 'level yang harus bertahan', color: COL.warn }],
      notes: ['Arah utama: bullish (higher high & higher low)', 'Menentukan level yang layak vs roadblock', 'Storyline berubah bila level kunci ditembus close']
    });
  };

  /* ======================================================================
     GENERATOR INFO (manajemen risiko, eksekusi, makro)
     ====================================================================== */
  function infoCharts() {
    var I = {};
    I.aplus = function () {
      var checks = ['Arah HTF jelas (D1/H4)', 'POI fresh + searah storyline', 'Sweep / inducement sudah diambil', 'MSS/CHoCH + displacement', 'Entry di 50% FVG / OB', 'SL 30 pip di luar struktur', 'TP2 ≥200 pip & RR ≥1:2', 'Risiko ≤1% & bukan jam berita'];
      var body = rect(L, 42, 588, 238, '#091322', '#1c314b', 10);
      checks.forEach(function (c, i) {
        var cx = L + 16 + (i % 2) * 292, cy = 62 + Math.floor(i / 2) * 54;
        body += rect(cx, cy, 276, 44, '#0c1c31', '#1f3a59', 8);
        body += '<circle cx="' + (cx + 22) + '" cy="' + (cy + 22) + '" r="11" fill="' + COL.up + '"/>' + t(cx + 22, cy + 26.5, '✓', 13, '#062014', 800, 'middle');
        body += t(cx + 42, cy + 26.5, c, 12.5, COL.tx, 600);
      });
      return infoBody({ title: 'A+ setup — semua syarat checklist terpenuhi', body: body }, ['Semua 8 syarat terpenuhi = A+ setup', 'Kurang satu syarat = lewati, tunggu setup lain', 'A+ bukan arah benar saja, tetapi proses lengkap']);
    };
    I.risk = function (v) {
      var title = v && v.term === 'Risk per trade' ? 'Risk per trade — risiko per transaksi' : 'Position sizing — ukuran lot dari risiko';
      var body = '';
      body += card(L, 44, 276, 106, '1. Ekuitas & batas risiko', ['Ekuitas akun: $10.000', 'Risiko 1% = $100 per trade', 'Batas harian: 2 trade / −2%'], COL.blue);
      body += card(328, 44, 282, 106, '2. Jarak stop loss', ['SL 30 pip = 3,00 harga XAU', 'Nilai 30 pip = $3 per oz', '1 lot emas = 100 oz → $300/lot'], COL.warn);
      body += rect(L, 166, 588, 88, '#0a1c2f', '#25506b', 10);
      body += t(L + 16, 194, '3. Lot = risiko $ ÷ (SL pip × nilai pip per lot)', 14, COL.zone, 700);
      body += t(L + 16, 222, '$100 ÷ (30 × $10) = $100 ÷ $300 = 0,33 lot', 16, COL.tx, 700);
      body += t(L + 16, 244, 'Lot dihitung dari SL, bukan dari keinginan untung.', 12.5, COL.sub, 500);
      return infoBody({ title: title, body: body }, ['Risiko per trade 0,5–1% ekuitas', 'Contoh: ekuitas $10.000 → risiko $100', 'Lot = risiko $ ÷ (30 pip × $10 per lot) = 0,33']);
    };
    I.rmult = function () {
      var body = rect(L, 48, 588, 82, '#091322', '#1c314b', 10);
      var x0 = 74, x1 = 566, y0 = 90;
      body += line(x0, y0, x1, y0, '#3a5574', 3);
      var pts = [[0, '-1R (SL 30 pip)', COL.sl], [1, '0R entry', COL.entry], [4, '+3R', COL.zone], [6.67, '+6,67R (TP2 200 pip)', COL.tp]];
      var maxR = 7;
      pts.forEach(function (p) {
        var px = x0 + p[0] / maxR * (x1 - x0);
        body += '<circle cx="' + px.toFixed(1) + '" cy="' + y0 + '" r="7" fill="' + p[2] + '"/>';
        body += t(px.toFixed(1), y0 - 18, p[1], 12, p[2], 700, 'middle');
      });
      body += t(L + 16, 168, 'SL = 1R = 30 pip · TP2 = 200 pip = 6,67R', 15, COL.tx, 700);
      body += card(L, 186, 588, 68, 'Kenapa pakai R?', ['Hasil diukur dalam kelipatan risiko, bukan nominal uang.', '1R = risiko awal; 0,5 lot atau 1 lot hasilnya sama dalam R.'], COL.zone);
      return infoBody({ title: 'R multiple — kelipatan risiko', body: body }, ['1R = risiko awal (30 pip pada XAUUSD)', 'TP2 200 pip = 200 ÷ 30 = 6,67R', 'Evaluasi sistem dengan R, bukan nominal uang']);
    };
    I.expectancy = function () {
      var body = rect(L, 44, 588, 92, '#091322', '#1c314b', 10);
      body += t(L + 18, 76, 'Expectancy = (Win rate × rata-rata menang) − (Loss rate × rata-rata kalah)', 13.5, COL.tx, 700);
      body += t(L + 18, 112, '(45% × 2R) − (55% × 1R) = 0,90R − 0,55R = +0,35R per trade', 15, COL.zone, 700);
      body += card(L, 150, 280, 106, 'Rata-rata per trade', ['+0,35R per trade', '100 trade ≈ +35R (sebelum biaya)', 'Positif = sistem layak dijalankan'], COL.tp);
      body += card(326, 150, 284, 106, 'Jika negatif?', ['Contoh: 40% × 1,5R − 60% × 1R = 0R', 'Tidak ada edge → jangan dipakai', 'Perbaiki RR, seleksi setup, atau biaya'], COL.warn);
      return infoBody({ title: 'Expectancy — ekspektasi sistem', body: body }, ['Expectancy = rata-rata hasil per trade dalam R', 'Contoh: menang 45% × 2R, kalah 55% × 1R → +0,35R', 'Negatif berarti sistem belum layak dijalankan']);
    };
    I.drawdown = function () {
      var body = rect(L, 44, 588, 218, '#091322', '#1c314b', 10);
      var pts = [[40, 220], [90, 190], [140, 160], [190, 130], [240, 100], [290, 78], [330, 96], [370, 128], [410, 150], [450, 132], [500, 104], [556, 82]];
      var d = ''; pts.forEach(function (p, i) { d += (i ? 'L' : 'M') + p[0] + ' ' + p[1] + ' '; });
      body += '<path d="' + d + '" fill="none" stroke="' + COL.entry + '" stroke-width="2.6"/>';
      body += line(290, 78, 410, 78, COL.sl, 1.4, '4 4');
      body += line(410, 150, 410, 78, COL.sl, 1.4, '4 4');
      body += t(350, 68, 'drawdown puncak → lembah', 12.5, COL.sl, 700, 'middle');
      body += t(350, 168, 'puncak $12.000 → $9.840 = −18%', 12.5, COL.sub, 600, 'middle');
      body += t(540, 72, 'pulih', 12.5, COL.tp, 700, 'right');
      return infoBody({ title: 'Drawdown — penurunan dari puncak ekuitas', body: body }, ['Drawdown = turunnya ekuitas dari puncak tertinggi', 'Contoh: $12.000 → $9.840 = −18%', 'Dibatasi lewat lot kecil, SL tetap, dan batas rugi harian']);
    };
    I.spread = function () {
      var body = rect(L, 44, 588, 212, '#091322', '#1c314b', 10);
      body += t(320, 82, 'ASK 3500,0 (harga beli)', 15, COL.sl, 700, 'middle');
      body += t(320, 130, 'BID 3499,5 (harga jual)', 15, COL.tp, 700, 'middle');
      body += line(90, 90, 550, 90, COL.sl, 1.6, '6 4');
      body += line(90, 138, 550, 138, COL.tp, 1.6, '6 4');
      body += '<rect x="90" y="90" width="460" height="48" fill="' + COL.warn + '" fill-opacity=".10"/>';
      body += line(590, 90, 590, 138, COL.warn, 2);
      body += t(320, 114, 'spread = 0,5 = 5 pip', 14, COL.warn, 700, 'middle');
      body += t(320, 182, 'Slippage: order beli diminta 3500,0 → tereksekusi 3500,4', 13, COL.purple, 700, 'middle');
      body += t(320, 210, 'Biaya = spread + slippage + komisi; hitung sebelum entry', 12.5, COL.sub, 600, 'middle');
      body += t(320, 236, 'Saat berita spread bisa melebar beberapa kali lipat', 12.5, COL.sub, 600, 'middle');
      return infoBody({ title: 'Spread & slippage — biaya transaksi', body: body }, ['Bid = harga jual, ask = harga beli', 'Spread = ask − bid; biaya masuk setiap posisi', 'Slippage = selisih harga diminta vs dieksekusi']);
    };
    I.partialbe = function (v) {
      var rows = mk([3494, 3496, 3498, 3500, 3503, 3507, 3511, 3515, 3512, 3508, 3504, 3501, 3504, 3509, 3514, 3519, 3523], 1.2);
      var kind = v && v.kind;
      return chart({
        title: kind === 'be' ? 'Break even (BE) — stop dipindah ke entry' : kind === 'partial' ? 'Partial close — tutup sebagian di TP1' : 'Partial close & BE — kunci risiko', rows: rows,
        lines: [
          { p: 3500, label: 'entry 3500 · SL → BE', color: COL.entry },
          { p: 3515, label: 'TP1 3515 (partial 50%)', color: COL.tp },
          { p: 3520, label: 'TP2 3520 (+200 pip)', color: COL.tp },
          { p: 3497, label: 'SL awal 3497 (30 pip)', color: COL.sl }
        ],
        marks: [{ i: 7, p: 3515, n: 1, color: COL.tp }, { i: 11, p: 3501, n: 2, color: COL.entry }],
        notes: ['1 Tutup sebagian (misal 50%) di TP1 3515', '2 Pindahkan SL ke titik entry 3500 (BE)', 'Sisa posisi menuju TP2 520; risiko awal sudah terkunci']
      });
    };
    I.lotpip = function () {
      var body = '';
      body += card(L, 44, 286, 104, '1 lot standar', ['Emas (XAU): 100 oz', 'Forex: 100.000 unit', 'Mini 0,10 · Micro 0,01'], COL.blue);
      body += card(326, 44, 284, 104, '1 pip', ['XAUUSD: 0,10 harga', 'EURUSD: 0,0001', '1 point = 0,01 (1 pip = 10 point)'], COL.zone);
      body += card(L, 162, 588, 94, 'Nilai 1 pip emas per lot', ['1 pip = $0,10 per oz × 100 oz = $10 per 1,00 lot', '30 pip SL = $300 per 1,00 lot · 0,33 lot ≈ $100', 'Nilai pip cek di spesifikasi broker sebelum hitung lot'], COL.warn);
      return infoBody({ title: 'Lot & pip — satuan transaksi', body: body }, ['Lot = ukuran kontrak; pip = satuan gerak harga', 'XAUUSD 1 pip = 0,10; EURUSD 1 pip = 0,0001', 'Nilai pip menentukan lot untuk risiko yang benar']);
    };
    I.pip = function () {
      var body = rect(L, 44, 588, 216, '#091322', '#1c314b', 10);
      body += t(L + 18, 76, 'XAUUSD: 1 pip = 0,10 harga', 15, COL.blue, 700);
      var vals = ['3499,8', '3499,9', '3500,0', '3500,1', '3500,2'];
      vals.forEach(function (v, i) {
        var x = L + 26 + i * 108;
        body += rect(x, 92, 96, 40, '#0c1f36', '#274565', 8) + t(x + 48, 118, v, 14, i === 3 ? COL.tp : COL.tx, 700, 'middle');
      });
      body += line(L + 22, 146, L + 566, 146, COL.tp, 2) + t(L + 294, 168, 'selisih 3500,0 → 3500,1 = 1 pip', 13, COL.tp, 700, 'middle');
      body += t(L + 18, 204, 'EURUSD: 1,1000 → 1,1001 = 1 pip (0,0001)', 14, COL.zone, 700);
      body += t(L + 18, 234, 'Pip dipakai untuk SL, TP, dan ukuran lot.', 13, COL.sub, 500);
      return infoBody({ title: 'Pip — satuan pergerakan harga', body: body }, ['XAUUSD 1 pip = 0,10; EURUSD 1 pip = 0,0001', 'SL 30 pip XAU = 3,00 harga; TP 200 pip = 20,00', 'Cek spesifikasi broker bila 1 pip berbeda']);
    };
    I.point = function () {
      var body = rect(L, 44, 588, 216, '#091322', '#1c314b', 10);
      body += t(L + 18, 80, '1 pip = 10 point', 20, COL.blue, 800);
      body += t(L + 18, 114, 'Banyak broker menampilkan harga dengan 1 digit tambahan (point).', 13.5, COL.sub, 500);
      body += t(L + 18, 146, 'Contoh XAUUSD: 1 pip = 0,10 · 1 point = 0,01', 15, COL.tx, 700);
      body += t(L + 18, 178, '10 point = 0,10 = 1 pip; 30 pip = 300 point', 14, COL.zone, 700);
      body += t(L + 18, 220, 'Cek spesifikasi broker sebelum menghitung lot.', 13, COL.sub, 500);
      return infoBody({ title: 'Point — satuan terkecil harga', body: body }, ['1 point = digit terkecil pada harga yang ditampilkan', 'Umumnya 1 pip = 10 point', 'Selalu cek spesifikasi broker sebelum menghitung']);
    };
    I.lot = function () {
      var body = '';
      body += card(L, 44, 184, 196, 'Standar', ['1,00 lot', 'Emas: 100 oz', 'Forex: 100.000', 'Nilai 1 pip XAU: $10'], COL.blue);
      body += card(228, 44, 184, 196, 'Mini', ['0,10 lot', 'Emas: 10 oz', 'Forex: 10.000', 'Nilai 1 pip XAU: $1'], COL.zone);
      body += card(432, 44, 182, 196, 'Micro', ['0,01 lot', 'Emas: 1 oz', 'Forex: 1.000', 'Nilai 1 pip XAU: $0,10'], COL.purple);
      return infoBody({ title: 'Lot — ukuran kontrak', body: body }, ['Lot menentukan nilai per pip', 'Emas 1 lot = 100 oz; mini 0,1; micro 0,01', 'Pilih lot dari risiko, bukan dari target']);
    };
    I.leverage = function () {
      var body = rect(L, 44, 588, 216, '#091322', '#1c314b', 10);
      body += card(L + 18, 68, 168, 152, 'Modal / margin', ['$100', 'dana yang disetor', 'sebagai jaminan'], COL.blue);
      body += t(320, 134, '× leverage 1:100', 16, COL.warn, 800, 'middle') + t(320, 158, '→', 22, COL.warn, 800, 'middle');
      body += card(434, 68, 168, 152, 'Posisi dikendalikan', ['$10.000', '100 × margin', 'untung & rugi dari sini'], COL.tp);
      body += t(320, 240, 'Leverage memperbesar notional, bukan izin risiko besar.', 13, COL.sub, 600, 'middle');
      return infoBody({ title: 'Leverage — daya ungkit posisi', body: body }, ['Leverage 1:100: margin $100 mengendalikan posisi $10.000', 'Memperbesar untung dan rugi', 'Risiko per trade tetap dari SL, bukan leverage']);
    };
    I.margin = function () {
      var body = rect(L, 44, 588, 216, '#091322', '#1c314b', 10);
      body += t(L + 18, 84, 'Margin = Notional ÷ Leverage', 20, COL.blue, 800);
      body += t(L + 18, 126, '0,10 lot XAU ($3.500) × 1:100 = margin $3,50 (contoh)', 14, COL.tx, 700);
      body += t(L + 18, 166, 'Margin adalah dana yang dikunci broker untuk membuka posisi.', 13.5, COL.sub, 500);
      body += t(L + 18, 198, 'Margin habis bukan sama dengan kena stop loss.', 13.5, COL.warn, 700);
      body += t(L + 18, 234, 'Pakai lot kecil + SL agar ekuitas aman.', 13, COL.sub, 500);
      return infoBody({ title: 'Margin — jaminan posisi', body: body }, ['Margin = notional ÷ leverage', 'Dana dikunci broker selama posisi terbuka', 'Margin call bukan stop loss; jaga lot dan SL']);
    };
    I.margincall = function () {
      var body = rect(L, 44, 588, 216, '#091322', '#1c314b', 10);
      body += t(L + 18, 78, 'Margin level = ekuitas ÷ margin terpakai × 100%', 15, COL.tx, 700);
      body += rect(L + 20, 100, 548, 30, '#0d2238', '#274565', 8);
      body += rect(L + 20, 100, 380, 30, COL.warn, '', 8, 0.75);
      body += line(L + 400, 92, L + 400, 138, COL.sl, 2.5);
      body += t(L + 400, 88, 'batas 100% = margin call', 12.5, COL.sl, 700, 'middle');
      body += t(L + 30, 120, 'ekuitas < margin → broker menutup paksa', 12.5, '#0b1a2a', 800);
      body += t(L + 18, 180, 'Contoh: ekuitas $80, margin terpakai $100 → level 80%', 14, COL.tx, 700);
      body += t(L + 18, 212, 'Broker dapat menutup posisi otomatis (stop out) sebelum SL kena.', 13, COL.sub, 500);
      body += t(L + 18, 240, 'Cegah: lot kecil, SL di luar struktur, jangan melawan tren.', 13, COL.zone, 600);
      return infoBody({ title: 'Margin call — peringatan ekuitas', body: body }, ['Margin level = ekuitas ÷ margin × 100%', 'Di bawah 100% (atau batas broker) = margin call', 'Hindari dengan lot kecil, SL, dan tanpa melawan tren']);
    };
    I.swap = function () {
      var body = rect(L, 44, 588, 216, '#091322', '#1c314b', 10);
      body += t(L + 18, 78, 'Posisi menginap melewati rollover → swap', 15, COL.tx, 700);
      ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat'].forEach(function (d, i) {
        var x = L + 26 + i * 110;
        body += rect(x, 100, 98, 76, '#0c1f36', '#274565', 8);
        body += t(x + 49, 124, d, 13, COL.tx, 700, 'middle');
        body += t(x + 49, 148, i === 4 ? '-3×' : '-1×', 13, i === 4 ? COL.sl : COL.warn, 700, 'middle');
        body += t(x + 49, 168, 'swap malam', 11, COL.sub, 500, 'middle');
      });
      body += t(L + 18, 208, 'Jumat malam sering dihitung 3 hari (weekend).', 13.5, COL.warn, 700);
      body += t(L + 18, 238, 'Penting untuk swing trading; intraday biasanya tidak kena swap.', 13, COL.sub, 500);
      return infoBody({ title: 'Swap — bunga inap posisi', body: body }, ['Swap dikenakan saat posisi melewati rollover malam', 'Jumat/akhir pekan bisa dihitung beberapa malam', 'Penting untuk swing, bukan untuk intraday']);
    };
    I.bidask = function () {
      var body = rect(L, 44, 588, 216, '#091322', '#1c314b', 10);
      body += rect(L + 18, 66, 270, 170, '#0c2037', COL.tp, 12) + t(L + 153, 106, 'BID', 18, COL.tp, 800, 'middle') + t(L + 153, 154, '3499,5', 28, COL.tx, 800, 'middle') + t(L + 153, 196, 'harga yang ditawarkan pembeli', 12, COL.sub, 500, 'middle') + t(L + 153, 220, '(Anda jual di sini)', 12, COL.sub, 500, 'middle');
      body += rect(L + 300, 66, 270, 170, '#0c2037', COL.sl, 12) + t(L + 435, 106, 'ASK', 18, COL.sl, 800, 'middle') + t(L + 435, 154, '3500,0', 28, COL.tx, 800, 'middle') + t(L + 435, 196, 'harga yang ditawarkan penjual', 12, COL.sub, 500, 'middle') + t(L + 435, 220, '(Anda beli di sini)', 12, COL.sub, 500, 'middle');
      return infoBody({ title: 'Bid / Ask — harga beli & jual', body: body }, ['Bid = harga yang ditawarkan pembeli (Anda jual)', 'Ask = harga yang ditawarkan penjual (Anda beli)', 'Selisih bid–ask = spread = biaya transaksi']);
    };
    function orderArt(kind) {
      var rows = mk([78, 80, 82, 80, 82, 84, 83, 82, 84, 86, 88, 86, 88, 90, 92], 1.0);
      var cfg = { title: '', rows: rows, notes: [] };
      if (kind === 'market') {
        cfg.title = 'Market order — eksekusi harga sekarang';
        cfg.lines = [{ p: 88, label: 'harga pasar 88 · beli sekarang', color: COL.entry }];
        cfg.marks = [{ i: 10, p: 88, n: 1, color: COL.entry }];
        cfg.notes = ['1 Order pasar langsung tereksekusi di harga terbaik saat itu', 'Cepat, tetapi bisa slippage saat berita', 'Untuk entry di POI, limit order lebih terkendali'];
      } else if (kind === 'limit') {
        cfg.title = 'Limit order — beli hanya di harga yang diminta';
        cfg.lines = [{ p: 80, label: 'limit buy 80 (di bawah harga)', color: COL.zone }];
        cfg.marks = [{ i: 3, p: 80, n: 1, color: COL.zone }];
        cfg.notes = ['1 Order hanya aktif bila harga turun menyentuh 80', 'Harga 80 belum tersentuh → order masih menunggu', 'Cocok untuk entry di POI/FVG; tidak mengejar harga'];
      } else {
        cfg.title = 'Stop order — aktif setelah level ditembus';
        cfg.lines = [{ p: 86, label: 'stop buy 86 (di atas harga)', color: COL.warn }];
        cfg.marks = [{ i: 9, p: 86, n: 1, color: COL.warn }];
        cfg.notes = ['1 Order baru aktif setelah harga menembus 86', 'Dipakai untuk breakout, bukan retest', 'Waspada slippage saat breakout'];
      }
      return chart(cfg);
    }
    I.marketorder = function () { return orderArt('market'); };
    I.limitorder = function () { return orderArt('limit'); };
    I.stoporder = function () { return orderArt('stop'); };
    I.trailing = function () {
      var rows = mk([76, 78, 80, 82, 80, 82, 84, 86, 88, 86, 88, 90, 92, 94], 1.0);
      return chart({
        title: 'Trailing stop — stop mengikuti harga', rows: rows,
        lines: [
          { p: 74, label: 'SL awal 74', color: COL.mut, dash: '4 4' },
          { p: 79.5, label: 'SL naik ke 79,5', color: COL.entry },
          { p: 84.5, label: 'SL naik ke 84,5', color: COL.entry },
          { p: 89.5, label: 'SL naik ke 89,5', color: COL.tp }
        ],
        notes: ['Stop mengikuti harga saat posisi untung', 'Mengunci profit, tetapi bisa keluar terlalu cepat', 'SL awal tetap logis di luar struktur']
      });
    };
    I.timestop = function () {
      var rows = mk([84, 85, 83.5, 85.5, 84.2, 85, 84, 84.6, 85.2, 84.1, 84.8, 84.4, 85, 84.5], 0.9);
      return chart({
        title: 'Time stop — batas waktu posisi', rows: rows,
        zones: [{ i0: 0, i1: 13, a: 82.5, b: 86, label: 'harga sideways (tidak progres)', color: COL.warn }],
        lines: [{ p: 84.5, label: 'entry 84,5', color: COL.entry }],
        marks: [{ i: 13, p: 84.5, n: 1, color: COL.warn }],
        notes: ['1 Setup tidak bergerak dalam jumlah candle yang direncanakan', 'Tutup posisi (time stop), bukan menunggu tanpa batas', 'Mencegah modal tertahan di ide yang salah']
      });
    };
    I.tpladder = function () {
      var rows = mk([3494, 3498, 3500, 3504, 3508, 3512, 3516, 3512, 3516, 3520, 3524, 3528, 3532, 3536], 1.2);
      return chart({
        title: 'TP ladder — target berjenjang', rows: rows,
        lines: [
          { p: 3500, label: 'entry 3500', color: COL.entry },
          { p: 3512, label: 'TP1 3512 · tutup 30%', color: COL.tp },
          { p: 3520, label: 'TP2 3520 (+200 pip) · 50%', color: COL.tp },
          { p: 3534, label: 'TPmax 3534 · runner', color: COL.zone }
        ],
        marks: [{ i: 6, p: 3516, n: 1, color: COL.tp }, { i: 9, p: 3520, n: 2, color: COL.tp }],
        notes: ['1 Tutup sebagian di TP1, kunci profit', '2 TP2 tetap minimal 200 pip', 'Runner ke likuiditas nyata; SL mengikuti struktur']
      });
    };
    I.revenge = function () {
      var body = rect(L, 44, 588, 218, '#091322', '#1c314b', 10);
      var pts = [[40, 90], [100, 104], [140, 130], [180, 170], [220, 190], [260, 220], [300, 236], [340, 250], [400, 236], [470, 214], [540, 190], [556, 184]];
      var d = ''; pts.forEach(function (p, i) { d += (i ? 'L' : 'M') + p[0] + ' ' + p[1] + ' '; });
      body += '<path d="' + d + '" fill="none" stroke="' + COL.sl + '" stroke-width="2.8"/>';
      body += line(110, 90, 110, 260, COL.warn, 1.2, '4 4');
      body += t(118, 268, 'rugi pertama', 12, COL.warn, 600);
      body += t(300, 214, 'entry impulsif (balas dendam) → drawdown makin dalam', 12.5, COL.sl, 700, 'middle');
      body += t(470, 164, 'berhenti & ikuti rencana', 12.5, COL.tp, 700, 'middle');
      return infoBody({ title: 'Revenge trading — balas dendam pasar', body: body }, ['Entry impulsif setelah rugi untuk cepat balik modal', 'Penyebab utama drawdown besar', 'Berhenti sejenak dan ikuti rencana setelah rugi']);
    };
    I.fomo = function () {
      var rows = mk([78, 80, 82, 80, 82, 84, 86, 90, 96, 98, 96, 92, 88, 86], 1.0);
      return chart({
        title: 'FOMO — entry setelah harga jauh bergerak', rows: rows,
        zones: [{ i0: 0, i1: 10, a: 79, b: 84, label: 'POI 79–84 (terlewat)', color: COL.zone }],
        lines: [{ p: 97, label: 'entry FOMO 97 (jauh dari POI)', color: COL.sl }, { p: 79, label: 'SL logis di bawah POI 79', color: COL.warn }],
        marks: [{ i: 9, p: 98, n: 1, color: COL.sl }],
        notes: ['1 Entry setelah harga melambung karena takut ketinggalan', 'Jarak ke invalidasi (79) sangat jauh → RR jelek', 'Tidak ada setup/retest = tidak entry; tunggu peluang berikutnya']
      });
    };
    I.confirmbias = function () {
      var body = rect(L, 44, 588, 218, '#091322', '#1c314b', 10);
      body += card(L + 18, 62, 264, 182, 'Bias konfirmasi', ['Hanya mencari bukti yang mendukung', 'Mengabaikan sinyal berlawanan', 'Contoh: "pasti naik" tanpa cek invalidasi'], COL.sl);
      body += card(L + 304, 62, 266, 182, 'Cara melawannya', ['Tulis alasan SELL & level invalidasi', 'Cek checklist sebelum entry', 'Minta bukti dari sudut berlawanan'], COL.tp);
      body += t(L + 18, 262, 'Pertanyaan: "Apa bukti yang membuat ide saya SALAH?"', 12.5, COL.warn, 700);
      return infoBody({ title: 'Confirmation bias — bias konfirmasi', body: body }, ['Hanya mencari bukti yang mendukung pendapat sendiri', 'Lawan dengan checklist, bukti berlawanan, dan invalidasi tertulis', 'Trading berbasis aturan, bukan keyakinan']);
    };
    I.winrate = function () {
      var body = rect(L, 44, 588, 218, '#091322', '#1c314b', 10);
      body += t(L + 18, 76, 'Win rate 40% dengan RR 1:2 tetap profit', 15, COL.tx, 700);
      for (var i = 0; i < 10; i++) {
        var win = [1, 2, 3, 4].indexOf(i) >= 0;
        var x = L + 24 + i * 55;
        body += rect(x, 96, 44, 54, win ? '#0c3a2d' : '#3a1620', win ? COL.tp : COL.sl, 8);
        body += t(x + 22, 120, win ? '+2R' : '−1R', 13, win ? COL.tp : COL.sl, 800, 'middle');
        body += t(x + 22, 140, win ? 'menang' : 'kalah', 10.5, COL.sub, 500, 'middle');
      }
      body += t(L + 18, 188, '4 menang × 2R = +8R; 6 kalah × 1R = −6R; hasil = +2R', 14, COL.zone, 700);
      body += t(L + 18, 220, 'Win rate tinggi dengan RR kecil bisa tetap rugi.', 13, COL.sub, 500);
      body += t(L + 18, 246, 'Nilai win rate bersama RR dan expectancy.', 13, COL.sub, 500);
      return infoBody({ title: 'Win rate — persentase trade menang', body: body }, ['Win rate = jumlah menang ÷ total trade', 'Contoh: 40% menang @2R vs 60% kalah @1R = +2R', 'Tidak berarti tanpa RR dan expectancy']);
    };
    I.profitfactor = function () {
      var body = rect(L, 44, 588, 218, '#091322', '#1c314b', 10);
      body += t(L + 18, 76, 'Profit factor = total untung ÷ total rugi', 15, COL.tx, 700);
      body += t(L + 18, 112, 'Gross profit $12.000', 13.5, COL.tp, 700);
      body += rect(L + 18, 122, 430, 26, COL.tp, '', 6, 0.8);
      body += t(L + 18, 172, 'Gross loss $7.500', 13.5, COL.sl, 700);
      body += rect(L + 18, 182, 268, 26, COL.sl, '', 6, 0.8);
      body += t(L + 500, 140, '1,6', 26, COL.zone, 800, 'middle') + t(L + 500, 164, 'profit factor', 11.5, COL.sub, 600, 'middle');
      body += t(L + 18, 240, 'Di atas 1,3 mulai sehat untuk sistem sederhana.', 13, COL.sub, 500);
      return infoBody({ title: 'Profit factor — rasio untung/rugi', body: body }, ['Profit factor = total untung ÷ total rugi', 'Di atas 1,3 mulai sehat untuk sistem sederhana', 'Lihat bersama win rate, RR, dan expectancy']);
    };
    I.ruin = function () {
      var body = rect(L, 44, 588, 218, '#091322', '#1c314b', 10);
      var d = 'M50 240 C 170 232, 260 190, 340 148 S 480 62, 556 52';
      body += '<path d="' + d + '" fill="none" stroke="' + COL.sl + '" stroke-width="2.8"/>';
      body += line(50, 250, 566, 250, '#3a5574', 1.5) + line(50, 60, 50, 252, '#3a5574', 1.5);
      body += t(310, 270, 'risiko per trade (%) →', 12, COL.sub, 600, 'middle') + t(34, 154, 'risiko', 11.5, COL.sub, 600, 'middle') + t(34, 168, 'bangkrut', 11.5, COL.sub, 600, 'middle');
      [[70, '0,5%', COL.tp], [150, '2%', COL.warn], [300, '5%', COL.sl]].forEach(function (p) {
        body += '<circle cx="' + p[0] + '" cy="234" r="6" fill="' + p[2] + '"/>' + t(p[0], 220, p[1], 12, p[2], 700, 'middle');
      });
      body += t(L + 18, 92, 'Risiko kecil = peluang bangkrut sangat kecil', 13.5, COL.zone, 700);
      return infoBody({ title: 'Risk of ruin — risiko kehilangan modal', body: body }, ['Peluang kehilangan modal karena risiko terlalu besar', 'Risiko 0,5–1% per trade menekan risiko bangkrut drastis', 'Bukan jaminan untung; hanya menjaga tetap bertahan']);
    };
    I.overtrading = function () {
      var body = rect(L, 44, 588, 218, '#091322', '#1c314b', 10);
      body += card(L + 18, 64, 260, 178, 'Rencana: 2 trade', ['Hanya setup A+', 'Risiko 1% per trade', 'Evaluasi setelah sesi'], COL.tp);
      body += card(L + 306, 64, 264, 178, 'Kenyataan: 8 trade', ['Bosan, balas dendam, FOMO', 'Biaya spread × 8', 'Risiko menumpuk & keputusan buruk'], COL.sl);
      body += t(L + 18, 262, 'Lebih banyak entry bukan berarti lebih banyak untung.', 12.5, COL.warn, 700);
      return infoBody({ title: 'Over-trading — terlalu banyak entry', body: body }, ['Entry melebihi rencana karena bosan atau balas dendam', 'Musuh utama konsistensi; perbesar biaya & risiko', 'Batasi jumlah trade per sesi dan tunggu setup A+']);
    };
    I.backtest = function () {
      var body = rect(L, 44, 588, 218, '#091322', '#1c314b', 10);
      body += t(L + 18, 76, 'Backtest sample — minimal 100 trade satu model', 15, COL.tx, 700);
      var wins = 0;
      for (var i = 0; i < 100; i++) {
        var col = i % 3 === 0 ? COL.tp : COL.sl; if (i % 3 === 0) wins++;
        body += '<rect x="' + (L + 18 + (i % 25) * 22) + '" y="' + (96 + Math.floor(i / 25) * 24) + '" width="16" height="16" rx="4" fill="' + col + '" fill-opacity=".8"/>';
      }
      body += t(L + 18, 220, 'Catat: win rate, RR, expectancy, drawdown, jumlah sampel', 13, COL.zone, 700);
      body += t(L + 18, 246, 'Satu model, aturan sama; sampel kecil = statistik belum valid.', 12.5, COL.sub, 500);
      return infoBody({ title: 'Backtest sample — sampel uji', body: body }, ['Minimal 100 trade satu model agar statistik valid', 'Ukur win rate, RR, expectancy, dan drawdown maksimal', 'Bukti edge sebelum memakai uang riil']);
    };
    return I;
  }
  var INFO = infoCharts();

  /* ---------- dua panel (HTF vs LTF, SMT, DXY, yield, korelasi) ---------- */
  function pairPanel(title, aTitle, aCol, aPts, bTitle, bCol, bPts, notes, opts) {
    opts = opts || {};
    var body = '';
    var all = aPts.concat(bPts);
    var mn = Math.min.apply(null, all), mx = Math.max.apply(null, all);
    var span = (mx - mn) || 1;
    [[34, aTitle, aCol, aPts], [158, bTitle, bCol, bPts]].forEach(function (p) {
      var y0 = p[0];
      body += rect(L, y0, 588, 112, '#091322', '#1c314b', 10);
      body += t(L + 14, y0 + 22, p[1], 13.5, p[2], 700);
      var d = '';
      p[3].forEach(function (q, i) {
        var px = L + 34 + i * 70, py = y0 + 98 - ((q - mn) / span) * 58;
        d += (i ? 'L' : 'M') + px + ' ' + py.toFixed(1) + ' ';
      });
      body += '<path d="' + d + '" fill="none" stroke="' + p[2] + '" stroke-width="2.6" stroke-linejoin="round"/>';
    });
    if (opts.mid) body += t(W / 2, 150, opts.mid, 12.5, COL.warn, 700, 'middle');
    return svgOpen(title) + body + svgEnd(notes);
  }
  var P = {};
  P['htf-ltf'] = function () {
    return pairPanel('HTF / LTF — arah HTF, entry LTF',
      'D1 (HTF): storyline bullish — HH & HL', COL.up, [20, 26, 24, 30, 36, 34, 40, 46, 44, 50],
      'M15 (LTF): entry di POI level HTF', COL.zone, [30, 34, 30, 26, 22, 24, 28, 34, 40, 46],
      ['Arah dari timeframe tinggi (D1/W1/MN)', 'Timeframe rendah (H1/M15/M5) hanya mempertajam entry', 'Jangan melawan bias HTF dengan sinyal LTF'], { mid: '↑ bias naik diteruskan ke LTF' });
  };
  P.smt = function () {
    return pairPanel('SMT divergence — XAUUSD vs DXY',
      'XAUUSD: membuat HIGH baru', COL.up, [26, 34, 30, 42, 38, 50, 58],
      'DXY: gagal membuat high baru', COL.sl, [58, 50, 54, 42, 46, 38, 30],
      ['XAUUSD membuat high baru, DXY/pembanding tidak', 'Divergensi = petunjuk kelemahan gerakan', 'Entry tetap menunggu MSS + FVG/OB; bukan sinyal otomatis']);
  };
  P.dxy = function () {
    return pairPanel('DXY — indeks dolar AS (korelasi terbalik emas)',
      'XAUUSD: naik', COL.up, [26, 32, 30, 38, 44, 42, 50, 56],
      'DXY: turun (kebalikan)', COL.sl, [58, 52, 54, 46, 40, 42, 34, 28],
      ['DXY = kekuatan USD terhadap sekeranjang mata uang', 'Umumnya berkorelasi terbalik dengan emas', 'Konteks makro, bukan sinyal timing entry']);
  };
  P.realyield = function () {
    return pairPanel('Real yield — yield riil (lawan utama emas)',
      'XAUUSD: naik', COL.up, [26, 32, 30, 38, 44, 42, 50, 56],
      'Real yield: turun', COL.sl, [58, 52, 54, 46, 40, 42, 34, 28],
      ['Real yield = yield nominal − inflasi', 'Biaya peluang memegang emas; naik = tekanan untuk emas', 'Konteks D1/W1; bukan sinyal entry intraday']);
  };
  P.korelasi = function () {
    return pairPanel('Korelasi — hubungan dua instrumen',
      'Searah (+): naik bersama', COL.up, [26, 32, 30, 38, 44, 42, 50, 56],
      'Berlawanan (−): naik vs turun', COL.zone, [26, 32, 30, 38, 44, 42, 50, 56].reverse().map(function (v) { return v - 2; }),
      ['Dua pair bergerak searah atau berlawanan', 'Jangan menumpuk risiko pada posisi yang sama arahnya', 'Korelasi bisa berubah saat kondisi pasar berubah']);
  };
  P.cot = function () {
    var bars = [22, 30, 26, 38, 34, 46, 40, 52, 48, 58, 50, 62];
    var body = rect(L, 40, 588, 226, '#091322', '#1c314b', 10);
    body += t(L + 16, 66, 'Posisi managed money emas (mingguan, skematis)', 13.5, COL.sub, 600);
    bars.forEach(function (v, i) {
      var x = L + 26 + i * 45, h = v * 2.2;
      body += rect(x, 236 - h, 28, h, i > 8 ? COL.tp : COL.blue, '', 5, 0.8);
      body += t(x + 14, 252, 'W' + (i + 1), 10.5, COL.sub, 500, 'middle');
    });
    body += line(L + 16, 236, L + 572, 236, '#3a5574', 1.4);
    body += t(L + 16, 274, 'Data resmi: CFTC Commitments of Traders (rilis Jumat)', 12, COL.sub, 500);
    return svgOpen('COT report — posisi spekulan emas') + body + svgEnd(['Laporan CFTC: posisi managed money pada emas', 'Dirilis mingguan; untuk konteks W1', 'Bukan sinyal timing entry']);
  };

  function timelineArt(id) {
    var body = rect(L, 42, 588, 228, '#091322', '#1c314b', 10), notes = [], title = '';
    if (id === 'killzone') {
      title = 'Killzone — jam aktif likuiditas tinggi';
      body += t(L + 16, 70, 'Waktu Indonesia Barat (WIB) · sesi utama', 13, COL.sub, 600);
      var rows = [['Sydney', 4, 13, COL.blue], ['Tokyo', 6, 15, COL.mut], ['London', 14, 23, COL.tp], ['New York', 19, 24, COL.purple]];
      rows.forEach(function (r, i) {
        var y = 88 + i * 34, x = L + 96 + r[1] / 24 * 440, w = (r[2] - r[1]) / 24 * 440;
        body += t(L + 16, y + 18, r[0], 12.5, r[3], 700);
        body += rect(x, y, w, 24, r[3], '', 6, 0.35);
      });
      body += rect(L + 96 + 14 / 24 * 440, 156, 3 / 24 * 440, 24, COL.warn, COL.warn, 5, 0.55);
      body += rect(L + 96 + 19 / 24 * 440, 190, 3 / 24 * 440, 24, COL.warn, COL.warn, 5, 0.55);
      body += t(L + 16, 252, 'Killzone: London 14–17 WIB · New York 19–22 WIB', 12.5, COL.warn, 700);
      notes = ['London killzone 14.00–17.00 WIB', 'New York killzone 19.00–22.00 WIB', 'Di luar jam aktif likuiditas biasanya tipis'];
    } else if (id === 'silver') {
      title = 'Silver bullet — jendela waktu M5';
      body += t(L + 16, 70, 'UTC · dua jendela 1 jam', 13, COL.sub, 600);
      for (var h = 0; h < 24; h++) {
        body += t(L + 34 + h * 22, 102, String(h).padStart(2, '0'), 10.5, COL.mut, 500, 'middle');
        body += line(L + 34 + h * 22, 112, L + 34 + h * 22, 120, '#2a4462', 1);
      }
      body += rect(L + 34 + 10 * 22 - 11, 126, 22, 30, COL.tp, '', 5, 0.45);
      body += rect(L + 34 + 14 * 22 - 11, 126, 22, 30, COL.tp, '', 5, 0.45);
      body += t(L + 34 + 10 * 22, 176, '10–11', 12.5, COL.tp, 700, 'middle');
      body += t(L + 34 + 14 * 22, 176, '14–15', 12.5, COL.tp, 700, 'middle');
      body += card(L + 16, 190, 556, 62, 'Isi jendela: sapuan kecil + displacement + FVG M5', ['Entry di FVG M5 pertama searah displacement.'], COL.zone);
      notes = ['Jendela waktu: 10.00–11.00 dan 14.00–15.00 UTC', 'Cari sapuan kecil + displacement + FVG M5', 'Bukan sinyal otomatis; tetap butuh aturan entry'];
    } else if (id === 'news') {
      title = 'News blackout — zona larangan berita';
      body += t(L + 16, 70, 'Rilis High impact (CPI / NFP / PPI / FOMC)', 13, COL.sub, 600);
      body += line(L + 30, 130, L + 570, 130, '#3a5574', 2);
      body += rect(L + 30 + (19 / 24) * 540 - 34, 106, 68, 48, COL.sl, COL.sl, 8, 0.22);
      body += line(L + 30 + (19.5 / 24) * 540, 86, L + 30 + (19.5 / 24) * 540, 166, COL.warn, 2);
      body += t(L + 30 + (19.5 / 24) * 540, 80, 'rilis 19.30 WIB', 12, COL.warn, 700, 'middle');
      body += t(L + 30 + (19 / 24) * 540, 184, '±30 menit dilarang entry', 12.5, COL.sl, 700, 'middle');
      body += card(L + 16, 204, 556, 52, 'Kenapa?', ['Spread melebar dan slippage tinggi di sekitar rilis High impact.'], COL.warn);
      notes = ['Jangan entry 30 menit sebelum & sesudah rilis High impact', 'Spread melebar dan slippage tinggi di sekitar rilis', 'Tunggu pasar tenang dan struktur terbentuk lagi'];
    } else {
      title = 'Session liquidity — likuiditas per sesi';
      var ss = [['Asia (Tokyo)', 30, COL.mut], ['London', 85, COL.tp], ['New York', 95, COL.purple]];
      body += t(L + 16, 70, 'Volume / likuiditas relatif (skematis)', 13, COL.sub, 600);
      ss.forEach(function (s, i) {
        var y = 98 + i * 54;
        body += t(L + 16, y + 18, s[0], 13, COL.tx, 700);
        body += rect(L + 144, y, 380, 26, '#0d2238', '#274565', 6);
        body += rect(L + 144, y, 380 * s[1] / 100, 26, s[2], '', 6, 0.7);
        body += t(L + 540, y + 19, s[1] + '%', 12.5, s[2], 700);
      });
      body += t(L + 16, 258, 'Target realistis lebih besar di sesi London / New York.', 12.5, COL.zone, 600);
      notes = ['Likuiditas tiap sesi berbeda: Asia tipis, London & NY tebal', 'Target realistis lebih besar di sesi aktif', 'Sesi sepi: spread lebar, gerakan sempit'];
    }
    return svgOpen(title) + body + svgEnd(notes);
  }

  /* ---------- daftar generator semua art id ---------- */
  var ART = {};
  Object.keys(G).forEach(function (k) { ART[k] = G[k]; });
  Object.keys(INFO).forEach(function (k) { ART[k] = INFO[k]; });
  Object.keys(P).forEach(function (k) { ART[k] = P[k]; });
  ['killzone', 'silver', 'news', 'sesliq'].forEach(function (k) { ART[k] = function () { return timelineArt(k === 'news' ? 'news' : k); }; });
  ART.premdisc = G.premdisc;
  ART.dealingrange = function () { return G.premdisc({ kind: 'dealing' }); };
  ART.third = function () { return G.touch({ kind: 'third' }); };
  ART['partial'] = I_partial('partial');
  ART['be'] = I_partial('be');
  function I_partial(kind) { return function () { return INFO.partialbe({ kind: kind }); }; }

  /* ---------- sumber tepercaya ---------- */
  var SRC = {
    bp: { label: 'BabyPips School of Pipsology', url: 'https://www.babypips.com/learn/forex' },
    inv: { label: 'Investopedia', url: 'https://www.investopedia.com/terms/' },
    tv: { label: 'TradingView XAUUSD', url: 'https://www.tradingview.com/chart/?symbol=OANDA%3AXAUUSD' },
    cftc: { label: 'CFTC Commitments of Traders', url: 'https://www.cftc.gov/MarketReports/CommitmentsofTraders/index.htm' },
    gold: { label: 'World Gold Council', url: 'https://www.gold.org/goldhub/research' },
    cme: { label: 'CME Group Education', url: 'https://www.cmegroup.com/education.html' }
  };
  function src(l, url) { return { label: l, url: url }; }

  /* ---------- peta istilah -> art id + sumber ---------- */
  var TERM_ART = {
    'MSNR': { id: 'mnsr', src: src('BabyPips', 'https://www.babypips.com/learn/forex') },
    'Storyline': { id: 'storyline', src: SRC.bp },
    'HTF / LTF': { id: 'htf-ltf', src: SRC.bp },
    'POI': { id: 'poi', src: SRC.bp },
    'OCL': { id: 'mnsr', term: 'OCL', src: SRC.bp },
    'Band level': { id: 'mnsr', term: 'Band level', src: SRC.bp },
    'Touch': { id: 'touch', src: SRC.bp },
    'Miss': { id: 'miss', src: SRC.bp },
    'Fresh': { id: 'fresh', src: SRC.bp },
    'Unfresh': { id: 'unfresh', src: SRC.bp },
    'SBR': { id: 'sbr', src: src('BabyPips', 'https://www.babypips.com/learn/forex/support-and-resistance') },
    'RBS': { id: 'rbs', src: src('BabyPips', 'https://www.babypips.com/learn/forex/support-and-resistance') },
    'Roadblock': { id: 'roadblock', src: SRC.bp },
    'Rejection': { id: 'rejection', src: SRC.bp },
    'Breakout internal': { id: 'break-internal', src: SRC.bp },
    'Breakout external': { id: 'break-external', src: SRC.bp },
    'CRT': { id: 'crt', src: SRC.bp },
    'Sweep': { id: 'sweep', src: SRC.bp },
    'Internal liquidity': { id: 'internal-liq', src: SRC.bp },
    'External liquidity': { id: 'external-liq', src: SRC.bp },
    'MSS': { id: 'mss', src: SRC.bp },
    'CHoCH': { id: 'choch', src: SRC.bp },
    'BOS': { id: 'bos', src: SRC.bp },
    'Engulfing zone': { id: 'engulfing', src: SRC.bp },
    'Order block': { id: 'ob', src: SRC.bp },
    'FVG': { id: 'fvg', src: SRC.bp },
    'QM / QML': { id: 'qm', src: SRC.bp },
    'Apex': { id: 'apex', src: SRC.bp },
    'Third touch': { id: 'third', src: SRC.bp },
    'Break & retest': { id: 'break-retest', src: SRC.bp },
    'Confluence': { id: 'confluence', src: SRC.bp },
    'Killzone': { id: 'killzone', src: SRC.bp },
    'A+ setup': { id: 'aplus', src: SRC.bp },
    'Risk per trade': { id: 'risk', term: 'Risk per trade', src: src('Investopedia', 'https://www.investopedia.com/terms/r/riskmanagement.asp') },
    'R multiple': { id: 'rmult', src: SRC.inv },
    'Expectancy': { id: 'expectancy', src: SRC.inv },
    'Drawdown': { id: 'drawdown', src: src('Investopedia', 'https://www.investopedia.com/terms/d/drawdown.asp') },
    'Lot & pip': { id: 'lotpip', src: SRC.inv },
    'Spread & slippage': { id: 'spread', src: src('Investopedia', 'https://www.investopedia.com/terms/s/slippage.asp') },
    'Partial & BE': { id: 'partialbe', src: SRC.bp },
    'Revenge trading': { id: 'revenge', src: SRC.bp },
    'Confirmation bias': { id: 'confirmbias', src: SRC.inv },
    'Bid / Ask': { id: 'bidask', src: src('Investopedia', 'https://www.investopedia.com/terms/b/bid-askspread.asp') },
    'Pip': { id: 'pip', src: src('Investopedia', 'https://www.investopedia.com/terms/p/pip.asp') },
    'Point': { id: 'point', src: src('Investopedia', 'https://www.investopedia.com/terms/p/pip.asp') },
    'Lot': { id: 'lot', src: src('Investopedia', 'https://www.investopedia.com/terms/l/lot.asp') },
    'Leverage': { id: 'leverage', src: src('Investopedia', 'https://www.investopedia.com/terms/l/leverage.asp') },
    'Margin': { id: 'margin', src: src('Investopedia', 'https://www.investopedia.com/terms/m/margin.asp') },
    'Margin call': { id: 'margincall', src: src('Investopedia', 'https://www.investopedia.com/terms/m/margincall.asp') },
    'Swap': { id: 'swap', src: src('Investopedia', 'https://www.investopedia.com/terms/s/swap.asp') },
    'Market order': { id: 'marketorder', src: src('Investopedia', 'https://www.investopedia.com/terms/m/marketorder.asp') },
    'Limit order': { id: 'limitorder', src: src('Investopedia', 'https://www.investopedia.com/terms/l/limitorder.asp') },
    'Stop order': { id: 'stoporder', src: src('Investopedia', 'https://www.investopedia.com/terms/s/stoporder.asp') },
    'Trailing stop': { id: 'trailing', src: src('Investopedia', 'https://www.investopedia.com/terms/t/trailingstop.asp') },
    'Partial close': { id: 'partial', src: SRC.bp },
    'Break even (BE)': { id: 'be', src: SRC.bp },
    'Time stop': { id: 'timestop', src: SRC.bp },
    'Position sizing': { id: 'risk', src: src('Investopedia', 'https://www.investopedia.com/terms/r/riskmanagement.asp') },
    'Premium / discount': { id: 'premdisc', src: SRC.bp },
    'PD array': { id: 'pdarray', src: SRC.bp },
    'Inducement': { id: 'idm', src: SRC.bp },
    'Displacement': { id: 'displacement', src: SRC.bp },
    'Breaker block': { id: 'breaker', src: SRC.bp },
    'Mitigation block': { id: 'mitigation', src: SRC.bp },
    'Equal highs / lows': { id: 'eqh', src: SRC.bp },
    'Asian range': { id: 'asianrange', src: SRC.bp },
    'Judas swing': { id: 'judas', src: SRC.bp },
    'SMT divergence': { id: 'smt', src: SRC.bp },
    'DXY': { id: 'dxy', src: SRC.tv },
    'Korelasi': { id: 'korelasi', src: SRC.bp },
    'Profit factor': { id: 'profitfactor', src: SRC.inv },
    'Risk of ruin': { id: 'ruin', src: SRC.inv },
    'Win rate': { id: 'winrate', src: SRC.inv },
    'Over-trading': { id: 'overtrading', src: SRC.inv },
    'FOMO': { id: 'fomo', src: SRC.inv },
    'Turtle soup': { id: 'turtle-soup', src: SRC.bp },
    'Power of Three': { id: 'amd', src: SRC.bp },
    'IPDA': { id: 'ipda', src: SRC.bp },
    'Draw on liquidity': { id: 'dol', src: SRC.bp },
    'Dealing range': { id: 'dealingrange', src: SRC.bp },
    'Break of Structure': { id: 'bos', src: SRC.bp },
    'Market Structure Shift': { id: 'mss', src: SRC.bp },
    'Change of Character': { id: 'choch', src: SRC.bp },
    'Fair Value Gap': { id: 'fvg', src: SRC.bp },
    'Consequent encroachment': { id: 'ce', src: SRC.bp },
    'Liquidity void': { id: 'void', src: SRC.bp },
    'Optimal Trade Entry': { id: 'ote', src: SRC.bp },
    'Silver bullet': { id: 'silver', src: SRC.bp },
    'Real yield': { id: 'realyield', src: SRC.gold },
    'COT report': { id: 'cot', src: SRC.cftc },
    'News blackout': { id: 'news', src: SRC.bp },
    'TP ladder': { id: 'tpladder', src: SRC.bp },
    'Backtest sample': { id: 'backtest', src: SRC.inv },
    'Session liquidity': { id: 'sesliq', src: SRC.bp }
  };

  /* generator tambahan yang belum ada di G */
  G.engulfing = function () {
    var rows = mk([90, 88, 86, 84, 82, 80, 78, 78.6, 84, 86, 84, 82, 79.8, 82, 86, 90, 94, 98], 1.0);
    return chart({
      title: 'Engulfing zone — candle menelan candle sebelumnya', rows: rows,
      zones: [{ i0: 7, i1: 13, a: 78.4, b: 84.2, label: 'engulfing zone 78,4–84,2', color: COL.zone }],
      lines: [{ p: 81.3, label: 'entry 50% = 81,3', color: COL.entry }],
      marks: [{ i: 8, p: 84, n: 1, color: COL.up }, { i: 12, p: 79.8, n: 2, color: COL.zone }],
      notes: ['1 Candle bullish menelan body candle bearish sebelumnya', '2 Retest 50% candle engulfing = entry', 'Dua kali gagal di zona = buang zona']
    });
  };
  G.qm = function () {
    var rows = mk([92, 90, 88, 86, 84, 82, 80, 82, 86, 88, 84, 80, 76.8, 82, 86, 90, 86, 82, 80, 84, 88, 92, 96, 100], 1.0);
    return chart({
      title: 'Quasimodo (QM) — left shoulder, head, return', rows: rows,
      lines: [{ p: 88, label: 'neckline / break 88', color: COL.warn }, { p: 80, label: 'QML (left shoulder) 80', color: COL.zone }, { p: 76.5, label: 'head / apex 76,8', color: COL.sl }],
      marks: [{ i: 6, p: 80, n: 1, color: COL.entry }, { i: 12, p: 76.8, n: 2, color: COL.sl }, { i: 18, p: 80, n: 3, color: COL.zone }],
      notes: ['1 Left shoulder 80 → 2 Head lebih rendah 76,8', '3 Setelah break neckline, harga kembali ke QML 80', 'Entry di QML; SL di bawah head/apex']
    });
  };
  G.apex = function () {
    var rows = mk([92, 90, 88, 86, 84, 82, 80, 82, 86, 88, 84, 80, 76.8, 82, 86, 90, 86, 82, 80, 84, 88, 92, 96, 100], 1.0);
    return chart({
      title: 'Apex — titik swing tertinggi/terendah pola QM', rows: rows,
      lines: [{ p: 76.5, label: 'apex / invalidasi 76,8', color: COL.sl }, { p: 88, label: 'neckline 88', color: COL.warn }],
      marks: [{ i: 12, p: 76.8, n: 1, color: COL.sl }],
      notes: ['1 Apex = titik swing tertinggi/terendah pola QM', 'High/low baru melewati apex = pola batal', 'SL QM diletakkan di luar apex']
    });
  };
  G.miss = function () {
    var rows = mk([92, 90, 88, 86, 84, 82, 81.4, 82, 84, 86, 88, 90, 92, 94], 1.0);
    return chart({
      title: 'Miss — berbalik sebelum menyentuh level', rows: rows,
      lines: [{ p: 80, label: 'level support 80', color: COL.warn }],
      marks: [{ i: 6, p: 80.6, n: 1, color: COL.purple }],
      notes: ['1 Harga mendekat lalu berbalik sebelum menyentuh 80', 'Miss = likuiditas di level belum terambil', 'Level tetap fresh/kuat; tunggu sentuhan berikutnya']
    });
  };
  G.fresh = function () {
    var rows = mk([92, 90, 88, 86, 84, 82.4, 83, 85, 88, 92, 96], 1.0);
    return chart({
      title: 'Fresh — zona belum pernah diuji', rows: rows,
      zones: [{ i0: 1, i1: 10, a: 80, b: 82, label: 'zona fresh 80–82', color: COL.zone }],
      marks: [{ i: 5, p: 81.4, n: 1, color: COL.zone }],
      notes: ['1 Zona belum diuji sejak terbentuk = fresh', 'Sentuhan pertama paling layak ditradingkan', 'Setelah diuji menjadi unfresh; kekuatan menurun']
    });
  };
  G.unfresh = function () {
    var rows = mk([92, 90, 88, 86, 84, 80.5, 83, 86, 84, 80.8, 83, 86, 84, 79, 76, 74], 1.0);
    return chart({
      title: 'Unfresh — zona sudah dipakai / ditembus', rows: rows,
      zones: [{ i0: 1, i1: 12, a: 80, b: 84, label: 'zona diuji 2× (unfresh)', color: COL.warn }],
      marks: [{ i: 5, p: 80.5, n: 1, color: COL.warn }, { i: 9, p: 80.8, n: 2, color: COL.warn }, { i: 13, p: 78.4, n: 3, color: COL.sl }],
      notes: ['1–2 Zona sudah pernah diuji atau ditembus', '3 Close menembus zona: kekuatan menurun', 'Jangan dijadikan entry utama lagi']
    });
  };
  G.judas = function () {
    var rows = wick(mk([82, 83, 81, 83, 82, 83, 81, 82, 83, 84, 82, 80, 78, 76, 74], 1.0), [{ i: 9, h: 87.4 }]);
    return chart({
      title: 'Judas swing — sapuan palsu awal sesi', rows: rows,
      zones: [{ i0: 0, i1: 8, a: 80.5, b: 84, label: 'range Asia 80,5–84', color: COL.warn }],
      marks: [{ i: 9, p: 87.4, n: 1, color: COL.purple }],
      notes: ['1 Push palsu di atas high Asia 84 (wick 87,4)', 'Gerakan awal sesi menjebak breakout trader', 'Entry setelah MSS; SL di luar ekstrem sapuan']
    });
  };
  G.amd = function () {
    var rows = wick(mk([80, 82, 79, 83, 80, 82, 79, 83, 79, 78, 80, 84, 88, 92, 96, 100], 1.0), [{ i: 9, l: 72.4 }]);
    return chart({
      title: 'Power of Three (AMD) — akumulasi, manipulasi, distribusi', rows: rows,
      zones: [
        { i0: 0, i1: 7, a: 78, b: 84, label: '1 Accumulation (range)', color: COL.blue },
        { i0: 10, i1: 15, a: 84, b: 100, label: '3 Distribution (arah)', color: COL.up }
      ],
      marks: [{ i: 9, p: 72.4, n: 2, color: COL.purple }],
      notes: ['1 Accumulation: harga sideways, institusi mengumpulkan posisi', '2 Manipulation: sapuan/Judas swing mengambil stop', '3 Distribution: gerakan sebenarnya; entry setelah ini + MSS/FVG']
    });
  };
  G.ipda = function () {
    var rows = mk([88, 86, 84, 82, 84, 82, 80, 82, 80, 78, 80, 84, 88, 92, 96], 1.0);
    return chart({
      title: 'IPDA — pengiriman harga antarbank & DOL', rows: rows,
      lines: [{ p: 98, label: 'likuiditas atas (target) 98', color: COL.tp }, { p: 74, label: 'likuiditas bawah 74', color: COL.warn }],
      arrows: [{ from: [13, 90], to: [14, 97.5], color: COL.tp }],
      notes: ['IPDA = kerangka pengiriman harga antarbank', 'Siklus waktu umum 20 / 40 / 60 hari untuk likuiditas', 'Tentukan DOL: level likuiditas yang sedang dituju harga']
    });
  };
  G.dol = function () {
    var rows = mk([80, 82, 84, 82, 84, 86, 84, 86, 88, 86, 88, 90, 92, 94, 96], 1.0);
    return chart({
      title: 'Draw on liquidity (DOL) — target likuiditas', rows: rows,
      lines: [{ p: 96, label: 'DOL: PDH 96 (likuiditas atas)', color: COL.tp }, { p: 76, label: 'PDL 76 (likuiditas bawah)', color: COL.warn }],
      marks: [{ i: 12, p: 92, n: 1, color: COL.entry }],
      notes: ['1 DOL = level likuiditas yang sedang dituju harga', 'Contoh: PDH 96 di atas range', 'Menentukan arah storyline dan target TPmax']
    });
  };

  G.asianrange = function () {
    var rows = wick(mk([82, 83, 81, 83, 82, 83, 81, 82, 81, 78, 82, 86, 90, 94], 1.0), [{ i: 9, l: 76.4 }]);
    return chart({
      title: 'Asian range — acuan sapuan sesi London', rows: rows,
      zones: [{ i0: 0, i1: 7, a: 80.5, b: 84, label: 'range Asia 80,5–84', color: COL.warn }],
      marks: [{ i: 9, p: 76.4, n: 1, color: COL.purple }],
      notes: ['Range Asia terbentuk di sesi Tokyo (likuiditas tipis)', '1 London menyapu low Asia (wick 76,4) lalu close balik', 'Setelah sapuan + MSS, cari entry ke arah sebenarnya']
    });
  };
  /* masukkan generator tambahan ke ART */
  Object.keys(G).forEach(function (k) { ART[k] = G[k]; });

  G.__missing = function (entry) {
    return chart({
      title: String(entry || 'Contoh istilah').slice(0, 40), rows: mk([80, 82, 84, 86, 88, 90]),
      notes: ['Contoh gambar belum tersedia untuk istilah ini.']
    });
  };

  function artFor(name) {
    var e = TERM_ART[name] || {};
    var id = e.id || '';
    var fn = ART[id] || G.__missing;
    var body = fn(e);
    var source = e.src || SRC.bp;
    return { svg: body, source: source };
  }

  window.alchTermArtHtml = function (name) {
    try { return artFor(name).svg; } catch (err) {
      return chart({ title: String(name || 'Istilah'), rows: mk([80, 82, 84, 86]), notes: ['Gambar gagal dimuat.'] });
    }
  };
  window.alchTermArtMeta = function (name) {
    var e = TERM_ART[name] || {};
    var source = e.src || SRC.bp;
    return { sourceLabel: source.label, sourceUrl: source.url, mapped: !!e.id };
  };
  window.__alchArtTest = { termArt: TERM_ART, artIds: Object.keys(ART) };
})();
