/* =====================================================================
   SMC / ICT / AMD ENGINE — deterministik, tanpa angka karangan.
   Menggabungkan materi yang diminta:
   1. AMD (Accumulation – Manipulation – Distribution) per sesi.
   2. Struktur: BOS (boleh body/wick) dan CHoCH (body wajib tembus area
      candle sebelumnya) + Higher High/Higher Low.
   3. Fair Value Gap 3-candle (celah wick candle 1 ke wick candle 3),
      BISI/SIBI, unmitigated vs mitigated.
   4. Order Block: candle berlawanan terakhir sebelum displacement,
      unmitigated, IDM (inducement) sudah disapu atau belum.
   5. Likuiditas: EQH/EQL, BSL/SSL, liquidity sweep + rejection.
   6. Premium/Discount 50%, dealing range, OTE 61.8–78.6 (sweet spot 70.5).
   7. Kill zone London 14.00–17.00 WIB, New York 19.00–22.00 WIB.
   8. Displacement (body panjang + FVG).
   9. Fib golden ratio + candle momentum H1/H4 → refine M5 → SL di
      liquidity sweep HTF.
   Semua level berasal dari candle nyata. Tidak ada AI di modul ini.
   ===================================================================== */
'use strict';
const C = require('./xau-core');

const PIP = 0.1;
const r2 = C.r2;

/* Satu doktrin teknikal untuk semua AI dan mesin. Teks ini tidak mengubah
   level; ia hanya aturan tafsir agar News, Signal, Radar, dan pembelajaran
   memakai urutan yang sama. */
const DOCTRINE = `DOKTRIN TEKNIKAL WAJIB (AMD/SMC/ICT + Fibonacci + candle momentum):
1. AMD: Akumulasi = sideways/range Asia; Manipulasi = sweep/Judas swing menembus high/low lama lalu close balik; Distribusi = displacement searah setelah likuiditas diambil. Entry hanya setelah manipulasi selesai dan distribusi terkonfirmasi.
2. Struktur: bullish = HH/HL, bearish = LH/LL. BOS = tembus swing terdekat (body atau wick, area candle sebelumnya); CHoCH = body candle wajib menembus body/wick candle terdekat dan mengubah arah. MSS = CHoCH/BOS lower timeframe tepat di POI, harus disertai displacement/FVG.
3. FVG 3-candle: gap wick candle 1 ke wick candle 3. Bullish = BISI, bearish = SIBI. Hanya FVG unmitigated yang layak; jika sudah ditembus penuh dan di-retest dari sisi lain, itu IFVG (fungsi berbalik). BPR = dua FVG berlawanan yang bertumpuk; tunggu retest, jangan entry di tengah.
4. Order Block = candle berlawanan terakhir sebelum displacement. Valid bila unmitigated dan IDM di depannya sudah disapu. Breaker/Mitigation = OB gagal yang tertembus; setelah retest fungsinya berbalik. Rejection block = wick panjang di swing; entry pada retest 50% wick, bukan mengejar candle.
5. Likuiditas: BSL di atas high/EQH, SSL di bawah low/EQL. Sweep harus menembus level lalu close kembali ke dalam range; tanpa reclaim itu breakout, bukan sweep. Target TP di likuiditas berikutnya (IRL ke ERL).
6. Dealing range: Swing High–Low aktif. Di bawah 50% = discount (hanya BUY), di atas 50% = premium (hanya SELL), 50% = equilibrium/tunggu. OTE = 61.8%–78.6%, sweet spot 70.5%.
7. Kill zone: London 14.00–17.00 WIB (07–10 UTC), New York 19.00–22.00 WIB (12–15 UTC). Sinyal M5/M15 di luar kill zone tidak boleh berstatus siap.
8. Fibonacci: tarik di SATU candle terpanjang H1/H4 terbaru; ambil golden 61.8–78.6; cari SND/OB/FVG M5 terdekat, beri buffer 10–20 pip; tarik garis ke liquidity sweep H1/H4; SL di balik sweep ditambah buffer ATR (minimal 1,2×ATR M5); entry limit di tepi zona M5, bukan chase.
9. SMT: bandingkan emas dengan DXY/yield; emas HH tetapi DXY gagal LL (atau sebaliknya) = divergence, konfirmasi tambahan, bukan arah tunggal.
10. Urutan entry multi-TF: 1D–4H = direction + liquidity + supply/demand; 1H–15m = trend + breakout + reversal + OB/FVG + liquidity; 5m–1m = confirmation + entry. Setelah itu premium/discount 50% → POI refined M5 → sweep BSL/SSL + IDM → CHoCH/BOS/MSS M5 + displacement/engulfing → kill zone → fib + momentum → limit M5, SL di luar struktur + buffer ATR, TP2 minimal 2× SL. Batal jika M5 close di luar zona, sweep dilanggar, atau harga sudah jauh dari POI.
11. ISTILAH WAJIB SMC/LIT/PRICE ACTION (pakai aturan entry ini untuk setiap istilah): BOS = body close melewati high/low terakhir setelah pullback/Inducement + HL/LH baru; entry retest level/POI searah, SL di balik HL/LH. CHoCH/MSS = body close menembus struktur lawan (MSS lebih awal dengan displacement, CHoCH swing dominan); entry setelah retest FVG/OB, SL di balik swing. Strong/Weak High-Low = SH mendorong BOS turun dan terlindungi, WL gagal buat puncak baru dan mudah ditembus; SL terlindungi, WH target tembus. Internal vs External = external arah tren HTF, internal hanya koreksi; entry setelah internal break searah external. Order Block = candle berlawanan terakhir sebelum displacement yang memecahkan struktur; valid bila unmitigated + IDM disapu; entry LIMIT retest tepi zona, SL di balik zona. Mitigation Block = OB gagal tanpa puncak/lembah baru; Breaker Block = OB gagal setelah sweep/puncak baru (lebih kuat); entry retest zona setelah tembus. FVG = celah wick candle 1 ke 3; IFVG = FVG ditembus body close lalu berbalik fungsi; entry retest searah. Liquidity Void = gerakan satu arah ekstrem tanpa koreksi; tunggu pengisian 50-70% + konfirmasi. Premium/Discount 50% = BUY hanya di bawah 50%, SELL hanya di atas 50%, OTE 61.8-78.6% (sweet spot 70.5%). LIT = BSL di atas high/EQH, SSL di bawah low/EQL; sweep wajib reclaim; IDM di depan POI wajib disapu; siklus ERL-IRL-ERL. Supply/Demand = leg-in, base 1-5 candle, leg-out; DBR/RBR demand, RBD/DBD supply; entry proximal, SL distal + buffer ATR; zona tembus jadi Flip Zone. SnR = support/resistance horizontal/trendline; entry reaksi di area segar + konfluensi. Breakout = body close penuh di luar SnR + momentum; entry close/retest. Retest = uji ulang level tembus (RBS/SBR); entry LIMIT di retest, lebih aman dari chase. Fakeout = tembus tipis lalu close kembali ke range; entry berlawanan arah fakeout, SL di balik wick. Pin Bar = hammer (BUY di dasar), shooting star (SELL di puncak), hanging man (peringatan di puncak); wick minimal 2x badan; entry close konfirmasi/retest 50% wick, SL di balik wick. Engulfing = badan candle kedua menelan badan pertama; entry saat close/retest 50%, SL di balik wick pola. Doji = open-close hampir sama, tunggu candle konfirmasi; Inside Bar = range di dalam Mother Bar, entry setelah breakout batas Mother Bar. Chart Patterns = Double Top/Bottom, Head & Shoulders, Wedge (reversal); Flag, Pennant, Triangle (continuation); entry breakout + retest, SL di balik pola, target proyeksi pola/likuiditas.\nAI dan pembelajaran hanya boleh menilai keyakinan/kualitas bukti; AI tidak boleh mengubah arah, entry, SL, atau TP yang dihitung mesin. News memprioritaskan aktual vs konsensus dan reaksi terukur; Signal memprioritaskan trigger M5 dan struktur teknikal.`;
/* Playbook gabungan semua materi: AMD + SMC/ICT + Fibonacci candle momentum.
   Urutan ini yang dipakai entrySteps, AI, dan UI supaya News, Signal, dan
   pembelajaran menjelaskan cara entry dengan bahasa yang sama. */
const PLAYBOOK = [
  '1. Peta TF wajib: 1D–4H = direction + liquidity + supply/demand; 1H–15m = trend + breakout + reversal + OB/FVG + liquidity; 5m–1m = confirmation + entry. HTF memberi arah, LTF hanya konfirmasi; jangan entry bila tiga lapisan belum sepakat.',
  '2. AMD/PO3: akumulasi = sideways range Asia; manipulasi = sweep/Judas menembus high/low lalu close balik; distribusi = displacement searah. Entry hanya setelah manipulasi selesai dan distribusi terlihat.',
  '3. Likuiditas: BSL di atas EQH/swing high, SSL di bawah EQL/swing low, PDH/PDL, swing H1/H4. Sweep wajib reclaim; tanpa reclaim itu breakout.',
  '4. Dealing range: BUY hanya di discount (<50%), SELL hanya di premium (>50%), equilibrium = tunggu. OTE 61.8–78.6% (sweet spot 70.5%).',
  '5. POI: OB unmitigated + FVG (BISI bullish / SIBI bearish); breaker, IFVG, BPR, rejection block sebagai konfluensi. Perkecil POI H1/H4 ke OB/FVG M5 (refine) agar SL tetap di luar struktur.',
  '6. IDM: tunggu inducement/liquidity kecil di depan POI disapu dulu. Setelah itu MSS/CHoCH M5 (body tembus area candle terdekat) + displacement/engulfing. Tanpa displacement = risiko fakeout.',
  '7. Fibonacci candle momentum: tarik di 1 candle terpanjang H1/H4, ambil golden 61.8–78.6, turun M5 cari SND/OB/FVG terdekat, buffer 10–20 pip, garis ke liquidity sweep HTF. Di Fib setting: limit 70, SL 100, TP -15.',
  '8. Kill zone: London 14.00–17.00 WIB / New York 19.00–22.00 WIB. Di luar itu hanya boleh bila setup fib OTE lengkap.',
  '9. Eksekusi LIMIT (bukan market chase): 50% FVG atau pucuk wick M5 yang sudah close. SL di balik sweep/struktur ditambah buffer ATR; TP2 minimal 2× SL dan tidak di bawah 200 pip ke likuiditas berikutnya (IRL→ERL), TPmax di likuiditas HTF.',
  '10. Batal bila M5 close di luar zona, sweep dilanggar, atau harga sudah >3 ATR dari POI. Pattern ABC / market flip dan liquidity grab adalah konfirmasi tambahan, bukan arah baru.',
  '11. Cocokkan setiap entry ke istilah pengguna: BOS (body close + HL/LH), CHoCH/MSS (body close struktur lawan), Strong/Weak High-Low, Internal vs External, OB (unmitigated + IDM), Mitigation vs Breaker, FVG/IFVG, Liquidity Void, Premium/Discount 50%, LIT (BSL/SSL, EQH/EQL, sweep, IDM, ERL/IRL), SnD (DBR/RBR/RBD/DBD, proximal/distal), SnR, Breakout, Retest, Fakeout, Pin Bar/Hammer/Shooting Star, Engulfing, Doji/Inside Bar, Chart Patterns. Pakai aturan entry masing-masing; jangan campur istilah tanpa konfirmasi close.'
];
const iso = (t) => (t == null || !isFinite(t) ? null : new Date(t).toISOString());
const bodyOf = (r) => Math.abs(r.c - r.o);
const rangeOf = (r) => r.h - r.l;
const signOf = (r) => (r.c > r.o ? 1 : r.c < r.o ? -1 : 0);
const pipsOf = (a, b) => (a == null || b == null || !isFinite(a) || !isFinite(b) ? null : Math.round(Math.abs(a - b) / PIP));

/* ---------------- 1. Kill zone (WIB = UTC+7, tanpa DST) ---------------- */
const KILL_ZONES = [
  { key: 'london', name: 'London Kill Zone', fromUTC: 7, toUTC: 10, wib: '14.00–17.00 WIB', utc: '07.00–10.00 UTC' },
  { key: 'newyork', name: 'New York Kill Zone', fromUTC: 12, toUTC: 15, wib: '19.00–22.00 WIB', utc: '12.00–15.00 UTC' }
];
function killZone(now) {
  const t = now == null ? Date.now() : Number(now);
  const d = new Date(t);
  const h = d.getUTCHours() + d.getUTCMinutes() / 60;
  const day = d.getUTCDay();
  const weekend = day === 6 || (day === 5 && h >= 21) || (day === 0 && h < 22);
  const active = weekend ? null : (KILL_ZONES.find(z => h >= z.fromUTC && h < z.toUTC) || null);
  const next = (() => {
    if (weekend) return null;
    const cand = KILL_ZONES.map(z => ({ ...z, inMin: Math.round(((z.fromUTC - h + 24) % 24) * 60) }))
      .filter(z => z.inMin > 0).sort((a, b) => a.inMin - b.inMin)[0];
    return cand || null;
  })();
  return {
    active: !!active,
    name: active ? active.name : 'Di luar kill zone',
    wib: active ? active.wib : 'London 14.00–17.00 WIB · New York 19.00–22.00 WIB',
    utc: active ? active.utc : '07.00–10.00 / 12.00–15.00 UTC',
    weekend,
    next: next ? { name: next.name, wib: next.wib, inMin: next.inMin } : null,
    note: weekend
      ? 'Pasar tutup akhir pekan; sinyal eksekusi tidak valid sampai sesi dibuka.'
      : active
        ? active.name + ' aktif (' + active.wib + '). Volume institusi sedang tinggi.'
        : 'Di luar kill zone. Sinyal M15 hanya valid di London/New York kill zone; tunggu jendela berikutnya.'
  };
}

/* ---------------- 2. Struktur: BOS / CHoCH / HH-HL-LH-LL ---------------- */
function priorTrend(swHi, swLo, idx) {
  const hs = swHi.filter(x => x.i < idx).slice(-2);
  const ls = swLo.filter(x => x.i < idx).slice(-2);
  if (hs.length < 2 || ls.length < 2) return 'RANGE';
  if (hs[1].p > hs[0].p && ls[1].p > ls[0].p) return 'BULLISH';
  if (hs[1].p < hs[0].p && ls[1].p < ls[0].p) return 'BEARISH';
  return 'RANGE';
}
function structureFlow(rows, atrV, k) {
  if (!Array.isArray(rows) || rows.length < 12) return { ok: false, trend: 'RANGE', bias: 0, events: [], choch: null, bos: null, hi: [], lo: [], note: 'candle tidak cukup' };
  const sw = C.swing(rows, k || 2);
  const events = [];
  const seen = new Set();
  const start = Math.max(4, rows.length - 90);
  for (let i = start; i < rows.length; i++) {
    const r = rows[i];
    const hh = sw.hi.filter(x => x.i <= i - 2 && x.i >= i - 70).slice(-1)[0];
    const ll = sw.lo.filter(x => x.i <= i - 2 && x.i >= i - 70).slice(-1)[0];
    const prev = rows[i - 1];
    if (!prev) continue;
    if (hh && r.h > hh.p) {
      const closeBreak = r.c > hh.p;
      const strict = r.c > prev.h;
      const trend = priorTrend(sw.hi, sw.lo, hh.i);
      const kind = trend === 'BEARISH' ? 'CHoCH' : 'BOS';
      const key = kind + ':up:' + hh.p.toFixed(2);
      if (!seen.has(key)) {
        seen.add(key);
        events.push({
          kind, dir: 'BULLISH', level: r2(hh.p), at: iso(r.t), t: r.t, i,
          body: closeBreak, wick: true, strict,
          valid: kind === 'CHoCH' ? (closeBreak && strict) : true,
          note: kind === 'CHoCH'
            ? 'CHoCH bullish: body close ' + (closeBreak ? 'menembus' : 'belum menembus') + ' swing high ' + r2(hh.p) + (strict ? ' dan candle sebelumnya' : ' (butuh body tembus area candle terdekat)') + '.'
            : 'BOS bullish: ' + (closeBreak ? 'body' : 'wick') + ' menembus swing high ' + r2(hh.p) + ' — tren naik berlanjut.'
        });
      }
    }
    if (ll && r.l < ll.p) {
      const closeBreak = r.c < ll.p;
      const strict = r.c < prev.l;
      const trend = priorTrend(sw.hi, sw.lo, ll.i);
      const kind = trend === 'BULLISH' ? 'CHoCH' : 'BOS';
      const key = kind + ':down:' + ll.p.toFixed(2);
      if (!seen.has(key)) {
        seen.add(key);
        events.push({
          kind, dir: 'BEARISH', level: r2(ll.p), at: iso(r.t), t: r.t, i,
          body: closeBreak, wick: true, strict,
          valid: kind === 'CHoCH' ? (closeBreak && strict) : true,
          note: kind === 'CHoCH'
            ? 'CHoCH bearish: body close ' + (closeBreak ? 'menembus' : 'belum menembus') + ' swing low ' + r2(ll.p) + (strict ? ' dan candle sebelumnya' : ' (butuh body tembus area candle terdekat)') + '.'
            : 'BOS bearish: ' + (closeBreak ? 'body' : 'wick') + ' menembus swing low ' + r2(ll.p) + ' — tren turun berlanjut.'
        });
      }
    }
  }
  const valid = events.filter(x => x.valid);
  const last = valid.slice(-1)[0] || null;
  const choch = valid.filter(x => x.kind === 'CHoCH').slice(-1)[0] || null;
  const bos = valid.filter(x => x.kind === 'BOS').slice(-1)[0] || null;
  const hi = sw.hi.slice(-5).map(x => x.p);
  const lo = sw.lo.slice(-5).map(x => x.p);
  const labels = (() => {
    const hs = sw.hi.slice(-4), ls = sw.lo.slice(-4);
    const lab = [];
    for (let i = 1; i < hs.length; i++) lab.push(hs[i].p > hs[i - 1].p ? 'HH' : hs[i].p < hs[i - 1].p ? 'LH' : 'EQH');
    for (let i = 1; i < ls.length; i++) lab.push(ls[i].p > ls[i - 1].p ? 'HL' : ls[i].p < ls[i - 1].p ? 'LL' : 'EQL');
    return lab;
  })();
  const trend = (() => {
    const hs = sw.hi.slice(-2), ls = sw.lo.slice(-2);
    if (hs.length < 2 || ls.length < 2) return 'RANGE';
    return hs[1].p > hs[0].p && ls[1].p > ls[0].p ? 'BULLISH' : hs[1].p < hs[0].p && ls[1].p < ls[0].p ? 'BEARISH' : 'RANGE';
  })();
  const bias = last && rows.length - 1 - last.i <= 12 ? (last.dir === 'BULLISH' ? 1 : -1) : (trend === 'BULLISH' ? 0.6 : trend === 'BEARISH' ? -0.6 : 0);
  return {
    ok: true, trend, bias, labels,
    last, choch, bos, events: valid.slice(-6),
    lastHi: hi.length ? r2(hi[hi.length - 1]) : null,
    lastLo: lo.length ? r2(lo[lo.length - 1]) : null,
    lastHiAt: sw.hi.length ? iso(sw.hi[sw.hi.length - 1].t) : null,
    lastLoAt: sw.lo.length ? iso(sw.lo[sw.lo.length - 1].t) : null,
    hi: hi.map(r2), lo: lo.map(r2),
    note: 'Struktur ' + trend + ' · label ' + (labels.join('/') || '—') + (last ? ' · ' + last.kind + ' ' + last.dir + ' @ ' + last.level : '')
  };
}

/* ---------------- 3. Fair Value Gap 3-candle ---------------- */
function fairValueGaps(rows, atrV) {
  if (!Array.isArray(rows) || rows.length < 3) return [];
  const a = atrV || 1;
  const out = [];
  for (let i = Math.max(2, rows.length - 140); i < rows.length; i++) {
    const c1 = rows[i - 2], c3 = rows[i];
    const gap = c3.l - c1.h;
    if (gap > 0) {
      const later = rows.slice(i + 1);
      const touched = later.some(r => r.l <= c3.l);
      const filled = later.some(r => r.l <= c1.h);
      const inverted = filled && later.some(r => r.c < c1.h);
      out.push({
        kind: 'bull', label: 'BISI', lo: r2(c1.h), hi: r2(c3.l), at: iso(c3.t), t: c3.t, i,
        sizePips: Math.round(gap / PIP), touched, filled, unmitigated: !touched,
        inverted, ifvg: inverted && later.some(r => r.l <= c3.l && r.c > c3.l),
        strength: r2(gap / a), note: 'FVG bullish (BISI) ' + r2(c1.h) + '–' + r2(c3.l) + ' — celah wick candle 1 ke candle 3.' + (inverted ? ' Sudah ditembus ke bawah; kandidat IFVG bearish.' : '')
      });
    }
    const gap2 = c1.l - c3.h;
    if (gap2 > 0) {
      const later = rows.slice(i + 1);
      const touched = later.some(r => r.h >= c3.h);
      const filled = later.some(r => r.h >= c1.l);
      const inverted = filled && later.some(r => r.c > c1.l);
      out.push({
        kind: 'bear', label: 'SIBI', lo: r2(c3.h), hi: r2(c1.l), at: iso(c3.t), t: c3.t, i,
        sizePips: Math.round(gap2 / PIP), touched, filled, unmitigated: !touched,
        inverted, ifvg: inverted && later.some(r => r.h >= c3.h && r.c < c3.h),
        strength: r2(gap2 / a), note: 'FVG bearish (SIBI) ' + r2(c3.h) + '–' + r2(c1.l) + ' — celah wick candle 1 ke candle 3.' + (inverted ? ' Sudah ditembus ke atas; kandidat IFVG bullish.' : '')
      });
    }
  }
  return out.slice(-10);
}

/* ---------------- 4. Order Block + displacement + IDM ---------------- */
function orderBlocks(rows, atrV) {
  if (!Array.isArray(rows) || rows.length < 8) return [];
  const a = atrV || 1;
  const out = [];
  for (let i = Math.max(3, rows.length - 100); i < rows.length - 1; i++) {
    const r = rows[i];
    const body = bodyOf(r);
    if (body < a * 1.1 || body < rangeOf(r) * 0.5) continue;
    const up = r.c > r.o;
    let j = -1;
    for (let x = i - 1; x >= Math.max(0, i - 3); x--) {
      if (up ? rows[x].c < rows[x].o : rows[x].c > rows[x].o) { j = x; break; }
    }
    if (j < 0) continue;
    const ob = rows[j];
    const lo = r2(Math.min(ob.o, ob.c)), hi = r2(Math.max(ob.o, ob.c));
    const later = rows.slice(i + 1);
    const touched = later.some(x => up ? x.l <= hi : x.h >= lo);
    const filled = later.some(x => up ? x.l <= lo : x.h >= hi);
    const after = rows.slice(i + 1);
    const swAfter = C.swing(after, 1);
    const idmRaw = up ? (swAfter.lo[0] && swAfter.lo[0].p) : (swAfter.hi[0] && swAfter.hi[0].p);
    const idm = idmRaw == null ? null : r2(idmRaw);
    const idmSwept = idm == null ? null : after.some(x => up ? x.l < idm : x.h > idm);
    out.push({
      dir: up ? 'BULLISH' : 'BEARISH', kind: up ? 'demand' : 'supply',
      lo, hi, at: iso(ob.t), t: ob.t, i: j, impulseAt: iso(r.t),
      strength: r2(body / a), touched, filled, unmitigated: !touched,
      idm, idmSwept, valid: !touched && idmSwept !== false,
      note: 'Order Block ' + (up ? 'demand' : 'supply') + ' ' + lo + '–' + hi + ' (candle ' + (up ? 'turun' : 'naik') + ' terakhir sebelum displacement ' + r2(body / a) + '× ATR)' + (touched ? ' — sudah mitigated' : ' — unmitigated') + (idmSwept === true ? '; IDM ' + idm + ' sudah disapu.' : idmSwept === false ? '; IDM ' + idm + ' belum disapu.' : '.')
    });
  }
  return out.slice(-8);
}
/* BPR: dua FVG berlawanan yang bertumpuk. Area ini magnet retest; bukan
   sinyal entry sendiri. */
function balancedRange(fvgRows) {
  const list = (fvgRows || []).slice(-8);
  for (let i = list.length - 1; i >= 0; i--) {
    const a = list[i];
    for (let j = i - 1; j >= 0; j--) {
      const b = list[j];
      if (!a || !b || a.kind === b.kind) continue;
      const lo = Math.max(Number(a.lo), Number(b.lo));
      const hi = Math.min(Number(a.hi), Number(b.hi));
      if (!(hi - lo >= 0.2)) continue;
      return {
        lo: r2(lo), hi: r2(hi), at: a.at, t: a.t,
        kinds: a.kind + '/' + b.kind,
        note: 'BPR ' + r2(lo) + '–' + r2(hi) + ' — dua FVG berlawanan bertumpuk; tunggu retest, jangan entry di tengah.'
      };
    }
  }
  return null;
}

/* Rejection block: wick > 2× body di swing, entry pada retest 50% wick. */
function rejectionBlock(rows, atrV) {
  if (!Array.isArray(rows) || rows.length < 8) return null;
  const a = atrV || 1;
  for (let i = rows.length - 1; i >= Math.max(1, rows.length - 20); i--) {
    const r = rows[i];
    const body = bodyOf(r), rng = rangeOf(r);
    if (!(rng >= a * 0.8)) continue;
    const upper = r.h - Math.max(r.o, r.c), lower = Math.min(r.o, r.c) - r.l;
    if (upper > body * 2 && upper > lower * 1.5) {
      const mid = r2(r.h - upper * 0.5);
      return { dir: 'BEARISH', level: r2(r.h), mid, lo: r2(r.h - upper), hi: r2(r.h), at: iso(r.t), note: 'Rejection block bearish di ' + r2(r.h) + ' — wick atas ' + Math.round(upper / PIP) + ' pip; retest 50% wick di ' + mid + '.' };
    }
    if (lower > body * 2 && lower > upper * 1.5) {
      const mid = r2(r.l + lower * 0.5);
      return { dir: 'BULLISH', level: r2(r.l), mid, lo: r2(r.l), hi: r2(r.l + lower), at: iso(r.t), note: 'Rejection block bullish di ' + r2(r.l) + ' — wick bawah ' + Math.round(lower / PIP) + ' pip; retest 50% wick di ' + mid + '.' };
    }
  }
  return null;
}

/* Breaker / mitigation block: OB yang gagal (ditembus displacement) lalu
   berbalik fungsi. Breaker = didahului sweep; mitigation = tanpa sweep. */
function breakerBlock(rows, atrV) {
  if (!Array.isArray(rows) || rows.length < 14) return null;
  const a = atrV || 1;
  for (let i = rows.length - 2; i >= Math.max(2, rows.length - 40); i--) {
    const r = rows[i];
    const body = bodyOf(r);
    if (body < a * 1.1) continue;
    const up = r.c > r.o;
    let j = -1;
    for (let x = i - 1; x >= Math.max(0, i - 3); x--) {
      if (up ? rows[x].c < rows[x].o : rows[x].c > rows[x].o) { j = x; break; }
    }
    if (j < 0) continue;
    const ob = rows[j];
    const lo = Math.min(ob.o, ob.c), hi = Math.max(ob.o, ob.c);
    if (!(up ? r.c > hi : r.c < lo)) continue;
    const before = rows.slice(Math.max(0, j - 12), j);
    if (before.length < 4) continue;
    const ref = up ? Math.max(...before.map(x => x.h)) : Math.min(...before.map(x => x.l));
    const swept = up ? ob.h > ref : ob.l < ref;
    const later = rows.slice(i + 1);
    const retested = later.some(x => up ? x.l <= hi : x.h >= lo);
    return {
      dir: up ? 'BULLISH' : 'BEARISH',
      kind: up ? 'breaker bullish' : 'breaker bearish',
      lo: r2(lo), hi: r2(hi), at: iso(ob.t), brokenAt: iso(r.t),
      retested, swept,
      note: (swept ? 'Breaker ' : 'Mitigation block ') + (up ? 'bullish' : 'bearish') + ' ' + r2(lo) + '–' + r2(hi) + ' — OB ' + (up ? 'supply' : 'demand') + ' ditembus displacement ' + Math.round(body / PIP) + ' pip' + (swept ? ' setelah menyapu likuiditas' : ' tanpa sweep') + (retested ? '; sudah retest, zona kini menahan searah tembusan.' : '; tunggu retest, jangan entry di tengah.')
    };
  }
  return null;
}

/* Pattern ABC / market flip: urutan swing menentukan arah; flip terjadi saat
   swing terakhir berbalik (HH-HL → LH-LL atau sebaliknya). */
function marketFlip(rows) {
  if (!Array.isArray(rows) || rows.length < 20) return null;
  const sw = C.swing(rows, 2);
  const hs = sw.hi.slice(-4), ls = sw.lo.slice(-4);
  if (hs.length < 3 || ls.length < 3) return null;
  const last = rows[rows.length - 1];
  const seq = (arr) => arr.slice(1).map((x, i) => x.p > arr[i].p ? 'up' : x.p < arr[i].p ? 'down' : 'eq');
  const hs2 = seq(hs.slice(-3)), ls2 = seq(ls.slice(-3));
  const bull = hs2.every(x => x === 'up') && ls2.every(x => x === 'up');
  const bear = hs2.every(x => x === 'down') && ls2.every(x => x === 'down');
  const flipLevel = hs.length && ls.length ? (bull ? r2(hs[hs.length - 1].p) : bear ? r2(ls[ls.length - 1].p) : null) : null;
  const dir = bull ? 'BULLISH' : bear ? 'BEARISH' : 'RANGE';
  return {
    dir, pattern: bull ? 'ABC bullish' : bear ? 'ABC bearish' : 'ABC belum lengkap',
    level: flipLevel,
    note: 'Pattern ' + (bull ? 'ABC bullish (HH + HL)' : bear ? 'ABC bearish (LH + LL)' : 'ABC campuran: swing high ' + hs2.join('/') + ', swing low ' + ls2.join('/') + '') + (flipLevel ? '; level flip ' + flipLevel : '') + '. Market flip hanya sah bila body M5 tembus ' + (flipLevel || 'swing terakhir') + '.'
  };
}

/* Liquidity grab: extreme ditembus lalu ditolak dalam ≤3 candle, close
   kembali kuat ke dalam range. Ini bentuk sweep paling agresif (stop hunt). */
function liquidityGrab(rows, atrV) {
  if (!Array.isArray(rows) || rows.length < 16) return null;
  const a = atrV || 1;
  const liq = liquidity(rows, atrV);
  const s = liq && liq.sweep;
  if (!s) return null;
  const idx = rows.findIndex(r => r.t === s.t);
  if (idx < 0 || rows.length - 1 - idx > 3) return null;
  const back = rows.slice(idx).find(r => r.c !== r.o);
  if (!back) return null;
  const body = bodyOf(back), rng = rangeOf(back);
  if (!(rng > 0) || body < Math.max(a * 0.5, rng * 0.45)) return null;
  const dir = s.kind === 'low' ? 'BULLISH' : 'BEARISH';
  if ((dir === 'BULLISH') !== (back.c > back.o)) return null;
  return {
    dir, level: s.level, extreme: s.extreme, at: s.at,
    bodyPips: Math.round(body / PIP),
    note: 'Liquidity grab ' + dir + ': ' + (s.pool || '') + ' ' + s.level + ' disapu ke ' + s.extreme + ' lalu ditolak body ' + Math.round(body / PIP) + ' pip — stop hunt selesai, arah berbalik.'
  };
}

/* IPDA: rentang 20/40/60 hari yang dipakai algoritma untuk memilih target
   likuiditas/imbalance berikutnya. Hanya konteks target, bukan arah baru.
   PENTING: label hari diturunkan dari cakupan candle yang benar-benar ada.
   M15 320 candle hanya ±3 hari, jadi tidak boleh disebut "20/40/60 hari".
   Pemanggil harus memberi candle D1/H4; kalau cakupannya belum 20 hari,
   mesin memakai satu rentang penuh dengan label jujur sesuai cakupan. */
function ipdaWindows(rows, price, basisLabel) {
  if (!Array.isArray(rows)) return null;
  const clean = rows.filter(r => r && r.t && isFinite(r.h) && isFinite(r.l) && isFinite(r.c));
  if (clean.length < 12) return null;
  const first = clean[0], last = clean[clean.length - 1];
  const p = price == null ? last.c : Number(price);
  if (!isFinite(p)) return null;
  const spanDays = (last.t - first.t) / 86400000;
  if (!(spanDays > 0.4)) return null;
  const basis = basisLabel || 'candle';
  const mk = (hi, lo, extra) => {
    if (!(hi > lo)) return null;
    /* pos dijepit 0–100: harga di luar rentang tetap terbaca premium/discount
       tanpa angka persen yang menyesatkan (mis. 284%). */
    const raw = (p - lo) / (hi - lo) * 100;
    return Object.assign({ hi: r2(hi), lo: r2(lo), pos: Math.max(0, Math.min(100, Math.round(raw))), outside: raw > 100 ? 'atas' : raw < 0 ? 'bawah' : null }, extra);
  };
  const list = [];
  [20, 40, 60].forEach(days => {
    if (spanDays < days - 0.5) return;
    const from = last.t - days * 86400000;
    const w = clean.filter(r => r.t >= from);
    if (w.length < 5) return;
    const hi = Math.max(...w.map(r => r.h)), lo = Math.min(...w.map(r => r.l));
    const add = mk(hi, lo, { days, label: days + ' hari', basis, candles: w.length, covered: Math.round((w[w.length - 1].t - w[0].t) / 86400000) });
    if (add) list.push(add);
  });
  /* Belum ada 20 hari data: satu rentang penuh, label sesuai cakupan nyata. */
  let partial = false;
  if (!list.length) {
    const hi = Math.max(...clean.map(r => r.h)), lo = Math.min(...clean.map(r => r.l));
    const label = spanDays < 1
      ? 'rentang ' + Math.max(1, Math.round(spanDays * 24)) + ' jam'
      : 'rentang ' + Math.round(spanDays) + ' hari';
    const add = mk(hi, lo, { days: null, label, basis, candles: clean.length, covered: Math.round(spanDays) });
    if (!add) return null;
    list.push(add);
    partial = true;
  }
  const main = list[list.length - 1];
  const zone = main.pos < 50 ? 'discount' : main.pos > 50 ? 'premium' : 'equilibrium';
  return {
    basis, spanDays: Math.round(spanDays * 10) / 10, partial: partial, windows: list,
    hi: main.hi, lo: main.lo, pos: main.pos, zone,
    label: main.label,
    note: 'IPDA basis ' + basis + ' (' + (Math.round(spanDays * 10) / 10) + ' hari candle tersedia): '
      + list.map(x => x.label + ' ' + x.lo + '–' + x.hi).join(' · ')
      + '; harga di ' + zone + ' ' + main.pos + '% dari ' + main.label + '.'
      + (partial
        ? ' Data belum mencapai 20 hari, jadi label 20/40/60 hari belum sah dan tidak dipakai.'
        : ' Target berikutnya: likuiditas di sisi seberang rentang.')
  };
}

/* PD Array: urutan zona unmitigated dari harga saat ini. */
function pdArray(smc, price) {
  if (!smc || !smc.ok || price == null) return [];
  const list = [];
  const push = (type, z) => {
    if (!z || z.lo == null || z.hi == null) return;
    const mid = (Number(z.lo) + Number(z.hi)) / 2;
    list.push({
      type, lo: r2(z.lo), hi: r2(z.hi), at: z.at || null,
      distPips: Math.round(Math.abs(price - mid) / PIP),
      pd: price < mid ? 'discount' : price > mid ? 'premium' : 'equilibrium'
    });
  };
  (smc.obs && smc.obs.m5 || []).filter(z => z.unmitigated).forEach(z => push('OB M5 ' + z.dir.toLowerCase(), z));
  (smc.fvg && smc.fvg.m5 || []).filter(z => z.unmitigated).forEach(z => push('FVG M5 ' + (z.kind === 'bull' ? 'bullish' : 'bearish'), z));
  (smc.obs && smc.obs.m15 || []).filter(z => z.unmitigated).forEach(z => push('OB M15 ' + z.dir.toLowerCase(), z));
  (smc.fvg && smc.fvg.m15 || []).filter(z => z.unmitigated).forEach(z => push('FVG M15 ' + (z.kind === 'bull' ? 'bullish' : 'bearish'), z));
  return list.sort((a, b) => a.distPips - b.distPips).slice(0, 8);
}

/* IRL/ERL: zona internal terdekat vs swing eksternal berikutnya. */
function irlErl(smc, price) {
  if (!smc || !smc.ok || price == null) return null;
  const bsl = smc.liq && smc.liq.bsl && smc.liq.bsl[0];
  const ssl = smc.liq && smc.liq.ssl && smc.liq.ssl[0];
  const internal = pdArray(smc, price).filter(z => z.distPips <= 35).slice(0, 3);
  return {
    erlHigh: bsl ? bsl.price : null, erlLow: ssl ? ssl.price : null,
    irl: internal,
    note: 'IRL ' + (internal.length ? internal.map(z => z.type + ' ' + z.lo + '–' + z.hi).join(', ') : 'belum ada zona internal dekat') + '; ERL atas ' + (bsl ? bsl.price : '—') + ' / bawah ' + (ssl ? ssl.price : '—') + '.'
  };
}

/* Engulfing: body candle sekarang menelan body candle sebelumnya dan
   membalik arah. Dipakai sebagai trigger M15/M5 tambahan. */
function engulfing(rows) {
  if (!Array.isArray(rows) || rows.length < 3) return null;
  for (let i = rows.length - 1; i >= Math.max(1, rows.length - 12); i--) {
    const r = rows[i], p = rows[i - 1];
    const rb = bodyOf(r), pb = bodyOf(p);
    if (rb < pb * 1.05 || rb < rangeOf(r) * 0.5) continue;
    const bull = r.c > r.o;
    if (bull && p.c < p.o && r.o <= p.c && r.c >= p.o) {
      return { dir: 'BULLISH', at: iso(r.t), level: r2(r.c), bodyPips: Math.round(rb / PIP), note: 'Engulfing bullish: body candle menelan candle turun sebelumnya.' };
    }
    if (!bull && p.c > p.o && r.o >= p.c && r.c <= p.o) {
      return { dir: 'BEARISH', at: iso(r.t), level: r2(r.c), bodyPips: Math.round(rb / PIP), note: 'Engulfing bearish: body candle menelan candle naik sebelumnya.' };
    }
  }
  return null;
}

function displacement(rows, atrV) {
  if (!Array.isArray(rows) || rows.length < 5) return null;
  const a = atrV || 1;
  for (let i = rows.length - 1; i >= Math.max(2, rows.length - 12); i--) {
    const r = rows[i], p = rows[i - 1];
    const body = bodyOf(r);
    if (body < a * 1.15 || body < rangeOf(r) * 0.6) continue;
    const dir = r.c > r.o ? 'BULLISH' : 'BEARISH';
    const same = signOf(r) === signOf(p) && bodyOf(p) > a * 0.45;
    const bullGap = r.l > rows[i - 2].h;
    const bearGap = r.h < rows[i - 2].l;
    const fvg = dir === 'BULLISH' ? bullGap : bearGap;
    return {
      dir, at: iso(r.t), t: r.t, bodyPips: Math.round(body / PIP), strength: r2(body / a),
      consecutive: same, fvg,
      note: 'Displacement ' + dir + ': body ' + Math.round(body / PIP) + ' pip (' + r2(body / a) + '× ATR)' + (same ? ', candle sebelumnya searah' : '') + (fvg ? ', meninggalkan FVG.' : ', tanpa FVG.')
    };
  }
  return null;
}

/* ---------------- 5. Likuiditas: EQH/EQL, BSL/SSL, sweep ---------------- */
function liquidity(rows, atrV) {
  if (!Array.isArray(rows) || rows.length < 12) return { eqh: [], eql: [], sweep: null, bsl: [], ssl: [], note: 'candle tidak cukup' };
  const a = atrV || 1;
  const sw = C.swing(rows, 2);
  const tol = Math.max(0.6, a * 0.15);
  const group = (arr, kind) => {
    const src = arr.filter(x => x.i >= rows.length - 80).slice(-10);
    const out = [];
    for (let i = 0; i < src.length; i++) {
      const near = src.filter((x, j) => j !== i && Math.abs(x.p - src[i].p) <= tol);
      if (!near.length) continue;
      const price = r2((src[i].p + near[0].p) / 2);
      if (out.some(x => Math.abs(x.price - price) < tol * 0.6)) continue;
      out.push({
        kind, price, touches: 1 + near.length,
        at: iso(Math.max(src[i].t, near[0].t)),
        note: (kind === 'EQH' ? 'Equal highs' : 'Equal lows') + ' di ' + price + ' — tumpukan ' + (kind === 'EQH' ? 'BSL (stop buy)' : 'SSL (stop sell)') + '.'
      });
    }
    return out.slice(-3);
  };
  const eqh = group(sw.hi, 'EQH'), eql = group(sw.lo, 'EQL');
  let sweep = null;
  /* Sweep bisa terjadi dalam satu candle (wick keluar, close balik) atau dua–
     tiga candle (tembus lalu reclaim). Yang dinilai: level swing tertembus,
     extreme terbaru, dan close terakhir sudah kembali ke dalam range. */
  const lastRow = rows[rows.length - 1];
  const last = lastRow.c;
  const start = rows.length - 5;
  let hiRow = rows[start], loRow = rows[start], hiIdx = start, loIdx = start;
  for (let i = start + 1; i < rows.length; i++) {
    if (rows[i].h > hiRow.h) { hiRow = rows[i]; hiIdx = i; }
    if (rows[i].l < loRow.l) { loRow = rows[i]; loIdx = i; }
  }
  /* Level acuan harus swing yang terbentuk SEBELUM candle extreme, bukan
     swing yang baru lahir sesudah sweep. */
  const hi = sw.hi.filter(x => x.i < hiIdx - 1 && x.i >= rows.length - 70).slice(-1)[0];
  const lo = sw.lo.filter(x => x.i < loIdx - 1 && x.i >= rows.length - 70).slice(-1)[0];
  const hiOk = !!(hi && hiRow.h > hi.p && last < hi.p);
  const loOk = !!(lo && loRow.l < lo.p && last > lo.p);
  if (hiOk && (!loOk || hiRow.t >= loRow.t)) {
    sweep = {
      kind: 'high', pool: 'BSL', level: r2(hi.p), extreme: r2(hiRow.h), at: iso(hiRow.t), t: hiRow.t,
      reclaimedPips: Math.round((hiRow.h - last) / PIP), dir: 'BEARISH',
      note: 'Sapuan BSL: high ' + r2(hi.p) + ' ditembus ke ' + r2(hiRow.h) + ' lalu close kembali di bawah — stop buy retail diambil, bias sell.'
    };
  } else if (loOk) {
    sweep = {
      kind: 'low', pool: 'SSL', level: r2(lo.p), extreme: r2(loRow.l), at: iso(loRow.t), t: loRow.t,
      reclaimedPips: Math.round((last - loRow.l) / PIP), dir: 'BULLISH',
      note: 'Sapuan SSL: low ' + r2(lo.p) + ' ditembus ke ' + r2(loRow.l) + ' lalu close kembali di atas — stop sell retail diambil, bias buy.'
    };
  }
  const bsl = sw.hi.filter(x => x.p > last && x.i >= rows.length - 90).slice(-4).map(x => ({ price: r2(x.p), at: iso(x.t) }));
  const ssl = sw.lo.filter(x => x.p < last && x.i >= rows.length - 90).slice(-4).map(x => ({ price: r2(x.p), at: iso(x.t) }));
  return {
    eqh, eql, sweep, bsl, ssl,
    note: (eqh.length + eql.length ? (eqh.length + ' EQH · ' + eql.length + ' EQL. ') : '') + (sweep ? sweep.note : 'Belum ada sweep terbaru yang valid.')
  };
}

/* ---------------- 6. Dealing range / premium-discount / OTE ---------------- */
function dealingRange(rows, price, lookback) {
  if (!Array.isArray(rows) || rows.length < 10) return null;
  const w = rows.slice(-(lookback || 80));
  const hi = Math.max(...w.map(r => r.h)), lo = Math.min(...w.map(r => r.l));
  const rng = hi - lo;
  if (!(rng > 0)) return null;
  const p = price == null ? w[w.length - 1].c : price;
  const pos = C.clip(Math.round((p - lo) / rng * 100), 0, 100);
  const zone = pos < 50 ? 'discount' : pos > 50 ? 'premium' : 'equilibrium';
  return {
    hi: r2(hi), lo: r2(lo), pos, zone, equilibrium: r2(lo + rng * 0.5),
    oteLong: [r2(hi - rng * 0.786), r2(hi - rng * 0.618)],
    oteShort: [r2(lo + rng * 0.618), r2(lo + rng * 0.786)],
    sweetLong: r2(hi - rng * 0.705), sweetShort: r2(lo + rng * 0.705),
    note: 'Harga di ' + zone + ' (' + pos + '% dari dealing range ' + r2(lo) + '–' + r2(hi) + '). BUY hanya di bawah 50%, SELL hanya di atas 50%.'
  };
}

/* ---------------- 7. AMD per sesi Asia → London/New York ---------------- */
function amdPhase(rows, atrV, now) {
  if (!Array.isArray(rows) || rows.length < 10) return null;
  const t = now == null ? Date.now() : Number(now);
  const day = new Date(t).toISOString().slice(0, 10);
  const dayRows = rows.filter(r => new Date(r.t).toISOString().slice(0, 10) === day);
  const asia = dayRows.filter(r => new Date(r.t).getUTCHours() < 7);
  if (asia.length < 4) return { ok: false, phase: 'tidak jelas', bias: 0, note: 'Range Asia hari ini belum terbentuk.' };
  const hi = Math.max(...asia.map(r => r.h)), lo = Math.min(...asia.map(r => r.l));
  const hiAt = asia.find(r => r.h === hi), loAt = asia.find(r => r.l === lo);
  const after = dayRows.filter(r => r.t > asia[asia.length - 1].t);
  const nowH = new Date(t).getUTCHours() + new Date(t).getUTCMinutes() / 60;
  const sweepHigh = after.filter(r => r.h > hi && r.c < hi).slice(-1)[0] || null;
  const sweepLow = after.filter(r => r.l < lo && r.c > lo).slice(-1)[0] || null;
  const a = atrV || 1;
  const disp = after.slice().reverse().find(r => bodyOf(r) >= a * 0.9 && bodyOf(r) >= rangeOf(r) * 0.55) || null;
  const dispDir = disp ? (disp.c > disp.o ? 'BULLISH' : 'BEARISH') : null;
  const brokeUp = after.some(r => r.c > hi), brokeDown = after.some(r => r.c < lo);
  const phase = nowH < 7
    ? 'akumulasi'
    : (sweepHigh || sweepLow) && (brokeUp || brokeDown || disp)
      ? 'distribusi'
      : (sweepHigh || sweepLow) ? 'manipulasi' : after.length < 4 ? 'akumulasi' : 'transisi';
  const bias = (() => {
    if (dispDir === 'BULLISH') return sweepLow ? 1 : 0.7;
    if (dispDir === 'BEARISH') return sweepHigh ? -1 : -0.7;
    if (sweepLow) return 0.6;
    if (sweepHigh) return -0.6;
    if (brokeUp) return 0.4;
    if (brokeDown) return -0.4;
    return 0;
  })();
  return {
    ok: true, phase, bias,
    asia: { hi: r2(hi), lo: r2(lo), widthPips: Math.round((hi - lo) / PIP), hiAt: hiAt ? iso(hiAt.t) : null, loAt: loAt ? iso(loAt.t) : null },
    sweep: sweepHigh
      ? { side: 'high', level: r2(hi), extreme: r2(sweepHigh.h), at: iso(sweepHigh.t), note: 'Manipulasi ke atas high Asia lalu kembali masuk range (Judas swing).' }
      : sweepLow
        ? { side: 'low', level: r2(lo), extreme: r2(sweepLow.l), at: iso(sweepLow.t), note: 'Manipulasi ke bawah low Asia lalu kembali masuk range (Judas swing).' }
        : null,
    displacement: disp ? { dir: dispDir, at: iso(disp.t), bodyPips: Math.round(bodyOf(disp) / PIP) } : null,
    note: 'AMD fase ' + phase + '. Range Asia ' + r2(lo) + '–' + r2(hi) + ' (' + Math.round((hi - lo) / PIP) + ' pip)' + (sweepHigh ? '; high disapu ke ' + r2(sweepHigh.h) : sweepLow ? '; low disapu ke ' + r2(sweepLow.l) : '') + (disp ? '; displacement ' + dispDir + ' ' + Math.round(bodyOf(disp) / PIP) + ' pip' : '') + '.'
  };
}

/* ---------------- 8. Fib golden ratio + candle momentum ---------------- */
function nearestLevel(rows, dir, ref, maxPips) {
  const sw = C.swing(rows, 2);
  const arr = dir === 'BULLISH' ? sw.lo : sw.hi;
  const cand = arr.filter(x => dir === 'BULLISH' ? x.p <= ref : x.p >= ref)
    .filter(x => Math.abs(x.p - ref) / PIP <= (maxPips || 80))
    .sort((a, b) => Math.abs(a.p - ref) - Math.abs(b.p - ref))[0];
  return cand ? { price: r2(cand.p), at: iso(cand.t), distPips: Math.round(Math.abs(cand.p - ref) / PIP) } : null;
}
function fibMomentum(h1, h4, m5, atr5, price) {
  if (!Array.isArray(m5) || m5.length < 20 || (!Array.isArray(h1) || h1.length < 20) && (!Array.isArray(h4) || h4.length < 20)) return null;
  const pick = (rows, tf) => {
    const a = C.atr(rows, 14) || 1;
    /* Hanya candle terbaru: H1 maksimal 24 jam, H4 maksimal 2 hari. Candle
       momentum lama tidak boleh dipakai sebagai zona entry hari ini. */
    const look = tf === 'H4' ? 12 : 24;
    const cand = rows.slice(-look).map(r => ({ r, tf, a, score: bodyOf(r) / a })).sort((x, y) => y.score - x.score)[0];
    return cand && cand.score >= 1.2 ? cand : null;
  };
  const c1 = pick(h1 || [], 'H1'), c4 = pick(h4 || [], 'H4');
  const best = !c1 ? c4 : !c4 ? c1 : c1.score >= c4.score ? c1 : c4;
  if (!best) return null;
  const r = best.r, bull = r.c > r.o;
  const dir = bull ? 'BULLISH' : 'BEARISH';
  const rng = rangeOf(r);
  if (!(rng > 0)) return null;
  const golden = bull
    ? [r2(r.h - rng * 0.786), r2(r.h - rng * 0.618)]
    : [r2(r.l + rng * 0.618), r2(r.l + rng * 0.786)];
  const sweet = bull ? r2(r.h - rng * 0.705) : r2(r.l + rng * 0.705);
  const mid = (golden[0] + golden[1]) / 2;
  const obs = orderBlocks(m5, C.atr(m5, 14) || 1).filter(z => z.dir === dir && !z.touched);
  const fvgs = fairValueGaps(m5, C.atr(m5, 14) || 1).filter(z => (bull ? z.kind === 'bull' : z.kind === 'bear') && z.unmitigated);
  const zones = [
    ...obs.map(z => ({ lo: z.lo, hi: z.hi, src: 'OB M5', at: z.at })),
    ...fvgs.map(z => ({ lo: z.lo, hi: z.hi, src: 'FVG M5 ' + z.label, at: z.at }))
  ].filter(z => z.lo != null && z.hi != null)
    .map(z => ({ ...z, dist: Math.min(Math.abs(z.lo - mid), Math.abs(z.hi - mid)) / PIP }))
    .sort((a, b) => a.dist - b.dist);
  let m5zone = zones[0] && zones[0].dist <= 45 ? zones[0] : null;
  if (!m5zone) {
    const sw = C.swing(m5, 2);
    const arr = bull ? sw.lo : sw.hi;
    const lvl = arr.filter(x => Math.abs(x.p - mid) / PIP <= 45).sort((a, b) => Math.abs(a.p - mid) - Math.abs(b.p - mid))[0];
    if (lvl) m5zone = { lo: bull ? r2(lvl.p - 0.2) : r2(lvl.p - 0.2), hi: bull ? r2(lvl.p + 0.2) : r2(lvl.p + 0.2), src: bull ? 'SNR demand M5' : 'SNR supply M5', at: iso(lvl.t) };
  }
  const entry = m5zone ? (bull ? m5zone.hi : m5zone.lo) : sweet;
  const htfRows = best.tf === 'H4' ? (h4 || []) : (h1 || []);
  const sweep = nearestLevel(htfRows, dir, entry, 90);
  const atr5v = atr5 || C.atr(m5, 14) || 1;
  const distPips = Math.round(Math.abs((price == null ? m5[m5.length - 1].c : price) - entry) / PIP);
  const ok = !!m5zone && distPips <= Math.round(atr5v * 3 / PIP);
  return {
    ok, tf: best.tf, dir, candle: { o: r2(r.o), h: r2(r.h), l: r2(r.l), c: r2(r.c), at: iso(r.t), bodyPips: Math.round(bodyOf(r) / PIP), strength: r2(best.score) },
    golden, sweet, m5zone, entry: r2(entry), distPips,
    sweepLevel: sweep ? sweep.price : null, sweepAt: sweep ? sweep.at : null,
    slPips: sweep && entry != null ? pipsOf(entry, sweep.price) : null,
    steps: [
      'Tarik Fibonacci di 1 candle terpanjang ' + best.tf + ' (' + iso(r.t) + ', body ' + Math.round(bodyOf(r) / PIP) + ' pip).',
      'Ambil golden ratio 61.8–78.6%: ' + golden[0] + '–' + golden[1] + ' (sweet spot 70.5% = ' + sweet + ').',
      'Perkecil ke M5: ' + (m5zone ? m5zone.src + ' ' + m5zone.lo + '–' + m5zone.hi + ' (buffer 10–20 pip)' : 'belum ada SND M5 dekat golden ratio — tunggu.'),
      'Tutup garis ke liquidity sweep ' + best.tf + ': ' + (sweep ? sweep.price + ' (' + sweep.distPips + ' pip dari entry)' : 'belum ada swing likuiditas terdekat') + '.',
      'Entry LIMIT di ' + (m5zone ? (bull ? 'tepi atas ' : 'tepi bawah ') + 'zona M5 ' : 'golden ratio ') + r2(entry) + '; SL di luar struktur sweep + buffer ATR (jarak sweep ' + (sweep ? Math.round(Math.abs((sweep.price - entry) / PIP)) + ' pip' : '—') + ').',
      'Batal jika M5 close di luar zona atau harga menembus sweep ' + (sweep ? sweep.price : '—') + '.'
    ],
    note: 'Fib + momentum: candle ' + best.tf + ' ' + dir + ' ' + Math.round(bodyOf(r) / PIP) + ' pip; golden ' + golden[0] + '–' + golden[1] + '; zona M5 ' + (m5zone ? m5zone.lo + '–' + m5zone.hi : '—') + '; sweep ' + (sweep ? sweep.price : '—') + '.'
  };
}

/* ---------------- 9. Ringkasan + checklist eksekusi ---------------- */
function build(o) {
  const opts = o || {};
  const now = opts.now || Date.now();
  const m5 = (opts.m5 || []).filter(r => r && isFinite(r.c));
  const m15 = (opts.m15 || []).filter(r => r && isFinite(r.c));
  const h1 = (opts.h1 || []).filter(r => r && isFinite(r.c));
  const h4 = (opts.h4 || []).filter(r => r && isFinite(r.c));
  const d1 = (opts.d1 || []).filter(r => r && isFinite(r.c));
  if (m5.length < 20 && m15.length < 20) return { ok: false, at: new Date(now).toISOString(), note: 'Candle M5/M15 tidak cukup untuk mesin SMC.' };
  const atr5 = opts.atr5 || C.atr(m5, 14) || 1;
  const atr15 = opts.atr15 || C.atr(m15, 14) || 1;
  const atr1 = opts.atr1 || C.atr(h1, 14) || 1;
  const atr4 = opts.atr4 || C.atr(h4, 14) || 1;
  const atrD1 = C.atr(d1, 14) || 1;
  const price = opts.price != null ? Number(opts.price) : (m5.length ? m5[m5.length - 1].c : m15[m15.length - 1].c);
  const flow = {
    m5: structureFlow(m5, atr5), m15: structureFlow(m15, atr15),
    h1: structureFlow(h1, atr1), h4: structureFlow(h4, atr4), d1: structureFlow(d1, atrD1)
  };
  const fvg = { m5: fairValueGaps(m5, atr5), m15: fairValueGaps(m15, atr15), h1: fairValueGaps(h1, atr1), h4: fairValueGaps(h4, atr4), d1: fairValueGaps(d1, atrD1) };
  const obs = { m5: orderBlocks(m5, atr5), m15: orderBlocks(m15, atr15), h1: orderBlocks(h1, atr1), h4: orderBlocks(h4, atr4), d1: orderBlocks(d1, atrD1) };
  const liq = liquidity(m15.length >= 30 ? m15 : m5, m15.length >= 30 ? atr15 : atr5);
  const pd = dealingRange(m15.length >= 20 ? m15 : m5, price);
  const amd = amdPhase(m15.length >= 20 ? m15 : m5, atr15, now);
  const disp = displacement(m5, atr5) || displacement(m15, atr15);
  const engulf = { m5: engulfing(m5), m15: engulfing(m15) };
  const fib = fibMomentum(h1, h4, m5, atr5, price);
  const kz = killZone(now);
  const htfScore = C.clip((flow.d1.bias || 0) * 1.2 + (flow.h4.bias || 0) * 1.2 + (flow.h1.bias || 0) * 0.8, -3, 3);
  const bias = Math.abs(htfScore) > 0.15
    ? htfScore
    : flow.h4.trend === 'BULLISH' || flow.h1.trend === 'BULLISH' ? 0.6
      : flow.h4.trend === 'BEARISH' || flow.h1.trend === 'BEARISH' ? -0.6 : 0;
  const idm = [...obs.m15, ...obs.m5].filter(z => z.idm != null).slice(-1)[0] || null;
  const bpr = balancedRange(fvg.m5) || balancedRange(fvg.m15);
  const rejection = rejectionBlock(m15, atr15) || rejectionBlock(m5, atr5);
  const pdA = pdArray({ ok: true, obs, fvg, liq }, price);
  const irl = irlErl({ ok: true, obs, fvg, liq }, price);
  const breaker = breakerBlock(m15.length >= 20 ? m15 : m5, atr15) || breakerBlock(m5, atr5);
  const flip = marketFlip(m5) || marketFlip(m15);
  const grab = liquidityGrab(m5, atr5) || liquidityGrab(m15, atr15);
  /* IPDA wajib dari D1/H4: cakupan harian nyata, bukan 320 candle M15 (~3 hari). */
  const ipda = ipdaWindows(
    d1.length >= 12 ? d1 : h4.length >= 24 ? h4 : m15.length >= 80 ? m15 : m5,
    price,
    d1.length >= 12 ? 'D1' : h4.length >= 24 ? 'H4' : m15.length >= 80 ? 'M15' : 'M5'
  );
  return {
    ok: true, at: new Date(now).toISOString(), price: r2(price),
    killzone: kz, htf: {
      d1: flow.d1.trend, h4: flow.h4.trend, h1: flow.h1.trend, m15: flow.m15.trend, m5: flow.m5.trend,
      bias: bias > 0.15 ? 'BULLISH' : bias < -0.15 ? 'BEARISH' : 'RANGE', score: r2(bias),
      note: 'D1 ' + flow.d1.trend + ' · H4 ' + flow.h4.trend + ' · H1 ' + flow.h1.trend + ' · M15 ' + flow.m15.trend + ' · M5 ' + flow.m5.trend
        + ' · sinyal ' + [flow.d1.last, flow.h4.last, flow.h1.last].map(e => e ? e.kind.slice(0, 2) + ' ' + e.dir[0] : '—').join('/')
    },
    flow, fvg, obs, liq, pd, amd, displacement: disp, engulf, fib, idm,
    bpr, rejection, pdArray: pdA, irlErl: irl,
    breaker, flip, grab, ipda, playbook: PLAYBOOK,
    patterns: termScan(m5.length >= 20 ? m5 : m15, m5.length >= 20 ? atr5 : atr15, { flow, liq, obs, fvg, pd, breaker, ifvg: [...fvg.m5, ...fvg.m15].filter(z => z.ifvg).slice(-3), external: flow.h4 && flow.h4.trend !== 'RANGE' ? flow.h4.trend : (flow.d1 && flow.d1.trend), internal: flow.m15 && flow.m15.trend !== 'RANGE' ? flow.m15.trend : null }),
    terms: SMC_TERMS,
    ifvg: [...fvg.m5, ...fvg.m15].filter(z => z.ifvg).slice(-3),
    bias: bias > 0.15 ? 1 : bias < -0.15 ? -1 : 0,
    note: 'SMC: ' + (kz.active ? kz.name : 'di luar kill zone') + ' · PD ' + (pd ? pd.zone + ' ' + pd.pos + '%' : '—') + ' · AMD ' + (amd ? amd.phase : '—') + ' · ' + (liq.sweep ? 'sweep ' + liq.sweep.pool : 'belum ada sweep') + (engulf.m15 ? ' · engulf M15 ' + engulf.m15.dir : '') + (fib && fib.ok ? ' · fib ' + fib.tf + ' ' + fib.dir : '') + (bpr ? ' · BPR' : '') + (rejection ? ' · rejection ' + rejection.dir : '') + (breaker ? ' · ' + breaker.kind : '') + (flip && flip.dir !== 'RANGE' ? ' · ' + flip.pattern : '') + (grab ? ' · grab ' + grab.dir : '') + (ipda ? ' · IPDA ' + ipda.zone : '') + (pdA.length ? ' · PD array ' + pdA.length : '')
  };
}

/* ---------------- 10. Istilah wajib SMC/LIT/Price Action --------------
   Definisi dan aturan entry mengikuti daftar istilah pengguna. Semua
   deteksi di bawah dihitung dari candle nyata (deterministik). ---------- */
const SMC_TERMS = [
  { n: 1, key: 'BOS', name: 'BOS (Break of Structure)', rule: 'Tren naik: body close di atas High terakhir setelah pullback/Inducement dan Higher Low baru. Tren turun: body close di bawah Low terakhir setelah Lower High. Entry: retest level BOS/POI searah tren; SL di balik HL/LH; batal bila close kembali melewati level.' },
  { n: 2, key: 'CHoCH', name: 'CHoCH / MSS (Market Structure Shift)', rule: 'Perubahan karakter pertama kali: tembus Lower High saat tren turun (bullish) atau Higher Low saat tren naik (bearish). MSS = versi ICT lebih awal pada struktur minor dengan displacement; CHoCH = swing dominan. Entry setelah body close menembus struktur + retest FVG/OB; SL di balik swing yang ditembus.' },
  { n: 3, key: 'SHWL', name: 'Strong vs Weak High/Low', rule: 'Strong High (SH) mendorong harga menembus low sebelumnya (BOS turun) dan terlindungi; Weak Low (WL) gagal membuat puncak baru dan mudah ditembus. Kebalikannya: Strong Low (SL) terlindungi, Weak High (WH) target tembus. Entry: beli di SL saat tren naik, jual di SH saat tren turun; target WH/WL.' },
  { n: 4, key: 'INTEXT', name: 'Internal vs External Structure', rule: 'External = tren utama timeframe besar (dibatasi SL dan WH); Internal = koreksi kecil di dalamnya. Entry hanya setelah internal break searah external (mis. koreksi bearish internal berbalik menembus LH terakhir saat external bullish). Jangan mengira koreksi internal sebagai pembalikan tren.' },
  { n: 5, key: 'OB', name: 'Order Block (OB)', rule: 'Candle berlawanan arah terakhir sebelum displacement yang memecahkan struktur (BOS). Valid bila unmitigated dan didahului sapuan Inducement. Entry LIMIT di tepi zona OB (retest), SL di balik zona + buffer ATR; batal bila body close menembus zona.' },
  { n: 6, key: 'MB_BB', name: 'Mitigation Block vs Breaker Block', rule: 'Keduanya OB gagal yang ditembus lalu berbalik fungsi. Mitigation Block: gagal mencetak puncak/lembah baru sebelum ditembus (tanpa sweep). Breaker Block: sempat mencetak puncak/lembah baru / menyapu likuiditas lalu ditembus balik (probabilitas lebih tinggi). Entry: retest zona setelah penembusan; SL di balik zona.' },
  { n: 7, key: 'FVG', name: 'FVG & Inversion FVG (IFVG)', rule: 'FVG = celah antara wick candle ke-1 dan ke-3 pada rangkaian 3 candle; menjadi magnet retrace. IFVG = FVG yang ditembus penuh oleh body close ke sisi seberang sehingga berbalik fungsi. Entry: retest FVG searah tren atau retest IFVG searah penembusan; SL di balik sisi zona + buffer ATR.' },
  { n: 8, key: 'VOID', name: 'Liquidity Void', rule: 'Rentang satu arah yang sangat cepat dan panjang tanpa koreksi berarti (sering beberapa FVG). Berfungsi magnet pengisian sebagian. Entry: tunggu harga kembali mengisi 50-70% void lalu cari konfirmasi CHoCH/engulfing di timeframe kecil; jangan chase di ujung void.' },
  { n: 9, key: 'PD', name: 'Premium & Discount (Equilibrium 50%)', rule: 'Bagi rentang Swing Low-Swing High di 50%. BUY hanya di Discount (di bawah 50%), SELL hanya di Premium (di atas 50%). Entry di OTE 61.8-78.6% (sweet spot 70.5%); jangan beli di premium atau jual di discount.' },
  { n: 10, key: 'LIT', name: 'Likuiditas & LIT (BSL/SSL, EQH/EQL, Sweep, IDM, ERL/IRL)', rule: 'BSL = stop buy di atas high/EQH/trendline turun; SSL = stop sell di bawah low/EQL/trendline naik. Liquidity sweep: tembus level lalu close kembali ke dalam range (tanpa reclaim = breakout). IDM = swing/pullback minor di depan POI; OB tanpa sapuan IDM rawan jebol. Siklus ERL -> IRL -> ERL. Entry: tunggu sweep + reclaim + MSS di POI, target likuiditas berikutnya.' },
  { n: 11, key: 'SND', name: 'Supply & Demand (DBR/RBR/RBD/DBD)', rule: 'Zona dari Leg-in, Base (1-5 candle kecil), Leg-out. Proximal = tepi terdekat harga (entry), Distal = tepi terjauh (SL). DBR/RBR = demand; RBD/DBD = supply; zona yang ditembus penuh menjadi Flip Zone. Entry LIMIT di proximal setelah retest, SL di balik distal + buffer ATR.' },
  { n: 12, key: 'SNR', name: 'Support & Resistance (SnR)', rule: 'Area lantai/atap horizontal atau diagonal (trendline) tempat harga berulang kali ditahan. Entry: reaksi (pin bar/engulfing) di area SnR yang segar dan konfluen dengan OB/FVG; SL di balik area + buffer; batal bila body close menembus area.' },
  { n: 13, key: 'BREAKOUT', name: 'Breakout', rule: 'Body close penuh di luar Support/Resistance disertai momentum kuat. Entry: breakout close atau retest level yang ditembus (lebih aman); hindari entry saat candle masih di dalam zona. SL di balik level/struktur + buffer ATR.' },
  { n: 14, key: 'RETEST', name: 'Retest / Pullback (RBS/SBR)', rule: 'Harga kembali menguji level yang baru ditembus: bekas Resistance menjadi Support (RBS) atau bekas Support menjadi Resistance (SBR). Entry LIMIT di retest dengan konfirmasi rejection; SL di balik level + buffer; ini titik entry berisiko lebih kecil daripada mengejar breakout.' },
  { n: 15, key: 'FAKEOUT', name: 'Fakeout (False Breakout)', rule: 'Harga sempat keluar dari Support/Resistance untuk menjebak breakout tetapi gagal bertahan dan close kembali ke dalam range. Entry: ambil arah berlawanan fakeout setelah close balik ke range, SL di balik wick fakeout; target sisi seberang range.' },
  { n: 16, key: 'PINBAR', name: 'Pin Bar / Hammer / Shooting Star / Hanging Man', rule: 'Badan kecil di satu ujung, wick minimal 2x badan. Hammer = wick bawah panjang di dasar tren/support (BUY), Shooting Star = wick atas panjang di puncak/resistance (SELL), Hanging Man = bentuk Hammer di puncak tren naik (peringatan awal). Entry: close candle konfirmasi atau retest 50% wick; SL di balik ujung wick.' },
  { n: 17, key: 'ENGULF', name: 'Engulfing (Bullish & Bearish)', rule: 'Badan candle kedua menelan penuh badan candle pertama yang berlawanan arah; bullish di dasar tren, bearish di puncak tren. Entry: saat candle engulfing close (atau retest 50% badan); SL di balik ujung wick pola.' },
  { n: 18, key: 'DOJI_IB', name: 'Doji & Inside Bar', rule: 'Doji = open-close hampir sama (keraguan); konfirmasi setelah candle berlawanan arah (Morning/Evening Doji Star). Inside Bar = seluruh High-Low candle kedua di dalam Mother Bar (kompresi volatilitas). Entry: menunggu breakout batas Mother Bar searah tren/konfluensi; SL di balik batas yang ditembus.' },
  { n: 19, key: 'CHART', name: 'Chart Patterns', rule: 'Reversal: Double Top/Bottom (M/W), Head & Shoulders (neckline ditembus), Rising/Falling Wedge. Continuation: Bullish/Bearish Flag, Pennant, Triangle (Ascending/Descending/Symmetrical). Entry: breakout + retest garis pola/neckline; SL di balik pola; target proyeksi tinggi pola atau likuiditas berikutnya.' }
];

function termScan(rows, atrV, extra) {
  const out = { ok: false, at: null, signals: [], detected: [], note: 'candle tidak cukup' };
  if (!Array.isArray(rows) || rows.length < 12) return out;
  const ex = extra || {};
  const atr = Number(atrV) || C.atr(rows, 14) || 1;
  const n = rows.length, last = rows[n - 1], prev = rows[n - 2], prev2 = rows[n - 3];
  const sig = (term, dir, note, level) => {
    const o = { term, dir: dir || null, level: level == null ? null : r2(level), at: iso(last.t), note };
    out.signals.push(o);
    if (out.detected.indexOf(term) < 0) out.detected.push(term);
    return o;
  };
  const body = bodyOf(last), rng = rangeOf(last);
  const upW = last.h - Math.max(last.o, last.c), dnW = Math.min(last.o, last.c) - last.l;
  if (rng > 0) {
    if (dnW >= Math.max(body * 2, rng * 0.55) && body <= rng * 0.4) sig('PINBAR', 'BULLISH', 'Hammer/pin bar bullish: wick bawah ' + Math.round(dnW / PIP) + ' pip, badan ' + Math.round(body / PIP) + ' pip. Entry di close konfirmasi/retest 50% wick; SL di balik wick ' + r2(last.l) + '.', last.l);
    else if (upW >= Math.max(body * 2, rng * 0.55) && body <= rng * 0.4) sig('PINBAR', 'BEARISH', 'Shooting star/pin bar bearish: wick atas ' + Math.round(upW / PIP) + ' pip, badan ' + Math.round(body / PIP) + ' pip. Entry di close konfirmasi/retest 50% wick; SL di balik wick ' + r2(last.h) + '.', last.h);
    if (body <= rng * 0.1) sig('DOJI_IB', null, 'Doji di ' + r2(last.c) + ' — keraguan; tunggu candle konfirmasi (Morning/Evening Doji Star).', last.c);
  }
  if (prev && last.h <= prev.h && last.l >= prev.l) sig('DOJI_IB', null, 'Inside Bar di dalam Mother Bar ' + r2(prev.l) + '–' + r2(prev.h) + ' — kompresi; entry setelah breakout batas Mother Bar searah konfluensi.', last.c);
  if (prev) {
    const pb = bodyOf(prev), pUp = prev.c > prev.o, lUp = last.c > last.o;
    if (lUp && !pUp && last.c >= prev.o && last.o <= prev.c && body > pb) sig('ENGULF', 'BULLISH', 'Bullish engulfing: badan hijau menelan badan merah sebelumnya. Entry saat close ' + r2(last.c) + '; SL di balik wick ' + r2(Math.min(prev.l, last.l)) + '.', last.c);
    if (!lUp && pUp && last.c <= prev.o && last.o >= prev.c && body > pb) sig('ENGULF', 'BEARISH', 'Bearish engulfing: badan merah menelan badan hijau sebelumnya. Entry saat close ' + r2(last.c) + '; SL di balik wick ' + r2(Math.max(prev.h, last.h)) + '.', last.c);
  }
  const sw = C.swing(rows, 2);
  const hi = sw.hi.filter(x => x.i < n - 1), lo = sw.lo.filter(x => x.i < n - 1);
  const h1 = hi.slice(-1)[0], h0 = hi.slice(-2)[0], l1 = lo.slice(-1)[0], l0 = lo.slice(-2)[0];
  /* Strong/Weak High-Low: swing yang kemudian ditembus close = weak; yang bertahan = strong. */
  if (h1 && h0) {
    const brokeDown = rows.slice(h1.i + 1).some(r => r.c < l1.p) || (l1 && l1.i > h0.i && l1.p < l0.p);
    if (brokeDown) sig('SHWL', 'BEARISH', 'Strong High ' + r2(h1.p) + ' (menolak harga, memicu BOS turun) dan Weak Low ' + (l1 ? r2(l1.p) : '—') + '. Sell di retest SH, target WL berikutnya.', h1.p);
    else sig('SHWL', 'BULLISH', 'Weak High ' + r2(h1.p) + ' (belum ditembus turun) dan Strong Low ' + (l1 ? r2(l1.p) : '—') + '. Buy di retest SL, target WH berikutnya.', l1 && l1.p);
  }
  const extTrend = ex.external || (ex.flow && ex.flow.h4 && ex.flow.h4.trend) || null;
  const intTrend = ex.internal || (ex.flow && ex.flow.m15 && ex.flow.m15.trend) || null;
  if (extTrend && intTrend) sig('INTEXT', extTrend === intTrend ? (extTrend === 'BULLISH' ? 'BULLISH' : 'BEARISH') : null, 'External (H4/D1) ' + extTrend + ' · Internal (M15) ' + intTrend + '. Entry hanya setelah internal break searah external; koreksi internal bukan pembalikan tren.', null);
  /* Liquidity void: body sangat besar >= 2 ATR dan satu arah. */
  for (let i = n - 1; i >= Math.max(1, n - 24); i--) {
    const r = rows[i], b = bodyOf(r), g = rangeOf(r);
    if (g > 0 && b >= atr * 2 && b / g >= 0.7) {
      const bull = r.c > r.o;
      sig('VOID', bull ? 'BULLISH' : 'BEARISH', 'Liquidity void ' + (bull ? 'bullish' : 'bearish') + ' ' + r2(Math.min(r.o, r.c)) + '–' + r2(Math.max(r.o, r.c)) + ' (body ' + Math.round(b / PIP) + ' pip). Tunggu pengisian 50-70% + konfirmasi CHoCH/engulfing sebelum entry.', bull ? r.l : r.h);
      break;
    }
  }
  /* SnR, breakout, retest, fakeout dari range 20 candle sebelum 3 candle terakhir. */
  const look = rows.slice(Math.max(0, n - 23), n - 3);
  if (look.length >= 8) {
    const rh = Math.max(...look.map(r => r.h)), rl = Math.min(...look.map(r => r.l));
    const recent = rows.slice(n - 3);
    const lastC = rows[n - 1];
    const brokeUp = recent.some(r => r.c > rh), brokeDn = recent.some(r => r.c < rl);
    if (brokeUp) {
      const retest = lastC.l <= rh + atr * 0.35 && lastC.c > rh;
      sig('SNR', 'BULLISH', 'Resistance ' + r2(rh) + ' ditembus (breakout).' + (retest ? ' Retest RBS ' + r2(rh) + ' — entry LIMIT di level ini, SL di balik ' + r2(rh - atr * 0.5) + '.' : ' Entry di retest level ' + r2(rh) + ' atau setelah close breakout; jangan chase.'), rh);
      sig('BREAKOUT', 'BULLISH', 'Breakout bullish: body close di atas resistance ' + r2(rh) + '. Entry close/retest; SL di balik ' + r2(rh) + ' + buffer ATR.', rh);
      if (retest) sig('RETEST', 'BULLISH', 'Retest RBS ' + r2(rh) + ': bekas resistance jadi support. Entry LIMIT di sini lebih aman dari mengejar breakout.', rh);
    } else if (brokeDn) {
      const retest = lastC.h >= rl - atr * 0.35 && lastC.c < rl;
      sig('SNR', 'BEARISH', 'Support ' + r2(rl) + ' ditembus (breakout).' + (retest ? ' Retest SBR ' + r2(rl) + ' — entry LIMIT di level ini, SL di balik ' + r2(rl + atr * 0.5) + '.' : ' Entry di retest level ' + r2(rl) + ' atau setelah close breakout; jangan chase.'), rl);
      sig('BREAKOUT', 'BEARISH', 'Breakout bearish: body close di bawah support ' + r2(rl) + '. Entry close/retest; SL di balik ' + r2(rl) + ' + buffer ATR.', rl);
      if (retest) sig('RETEST', 'BEARISH', 'Retest SBR ' + r2(rl) + ': bekas support jadi resistance. Entry LIMIT di sini lebih aman dari mengejar breakout.', rl);
    } else {
      const wickUp = recent.some(r => r.h > rh && r.c < rh), wickDn = recent.some(r => r.l < rl && r.c > rl);
      if (wickUp) sig('FAKEOUT', 'BEARISH', 'Fakeout di atas resistance ' + r2(rh) + ': wick menembus lalu close kembali ke range. Entry SELL setelah close balik; SL di balik wick ' + r2(Math.max(...recent.map(r => r.h))) + '.', rh);
      if (wickDn) sig('FAKEOUT', 'BULLISH', 'Fakeout di bawah support ' + r2(rl) + ': wick menembus lalu close kembali ke range. Entry BUY setelah close balik; SL di balik wick ' + r2(Math.min(...recent.map(r => r.l))) + '.', rl);
      if (!wickUp && !wickDn) sig('SNR', null, 'Area SnR aktif: resistance ' + r2(rh) + ' / support ' + r2(rl) + '. Tunggu reaksi (pin bar/engulfing) atau breakout body close.', null);
    }
  }
  /* Chart patterns dari swing: double top/bottom, head & shoulders, triangle/flag. */
  const sh = hi.slice(-3), sl = lo.slice(-3);
  if (sh.length === 2 && Math.abs(sh[1].p - sh[0].p) <= atr * 0.5) sig('CHART', 'BEARISH', 'Double Top di ' + r2((sh[0].p + sh[1].p) / 2) + ' (M). Entry SELL setelah neckline ditembus/retest; SL di balik puncak; target tinggi pola.', Math.max(sh[0].p, sh[1].p));
  if (sl.length === 2 && Math.abs(sl[1].p - sl[0].p) <= atr * 0.5) sig('CHART', 'BULLISH', 'Double Bottom di ' + r2((sl[0].p + sl[1].p) / 2) + ' (W). Entry BUY setelah neckline ditembus/retest; SL di balik lembah; target tinggi pola.', Math.min(sl[0].p, sl[1].p));
  if (sh.length === 3 && sh[1].p > sh[0].p && sh[1].p > sh[2].p && Math.abs(sh[0].p - sh[2].p) <= atr * 0.8) sig('CHART', 'BEARISH', 'Head & Shoulders: kepala ' + r2(sh[1].p) + ', bahu ' + r2(sh[0].p) + '/' + r2(sh[2].p) + '. Entry SELL setelah neckline ditembus; SL di balik bahu kanan.', sh[1].p);
  if (sh.length === 3 && sl.length === 3 && sh[2].p < sh[1].p && sl[2].p > sl[1].p) sig('CHART', null, 'Kompresi triangle/symmetrical: high turun, low naik. Entry setelah breakout body close salah satu sisi; SL di balik sisi seberang.', null);
  /* SnD pola dari 3 candle terakhir: leg-in / base / leg-out. */
  if (prev2 && prev && last) {
    const b0 = bodyOf(prev2), b1 = bodyOf(prev), b2 = bodyOf(last);
    const base = b1 <= atr * 0.6;
    if (base && b0 > atr * 0.8 && b2 > atr * 0.8) {
      const d0 = prev2.c > prev2.o, d2 = last.c > last.o;
      const key = d0 ? (d2 ? 'RBR' : 'RBD') : (d2 ? 'DBR' : 'DBD');
      const bull = key === 'DBR' || key === 'RBR';
      sig('SND', bull ? 'BULLISH' : 'BEARISH', key + ' zone (' + (bull ? 'demand' : 'supply') + ') di ' + r2(prev.l) + '–' + r2(prev.h) + '. Proximal ' + r2(bull ? prev.h : prev.l) + ' = entry; distal ' + r2(bull ? prev.l : prev.h) + ' = SL + buffer ATR.', bull ? prev.h : prev.l);
    }
  }
  /* Konteks dari mesin yang sudah ada: BOS/CHoCH, OB, FVG/IFVG, MB/BB, PD, likuiditas, IDM. */
  const flow = ex.flow || {};
  ['m5', 'm15', 'h1', 'h4'].forEach(tf => {
    const f = flow[tf];
    if (!f) return;
    if (f.bos) sig('BOS', f.bos.dir === 'BULLISH' ? 'BULLISH' : 'BEARISH', 'BOS ' + tf.toUpperCase() + ' ' + r2(f.bos.level || 0) + ' (body close melewati swing). Entry retest level/POI searah; SL di balik HL/LH.', f.bos.level);
    if (f.choch) sig('CHoCH', f.choch.dir === 'BULLISH' ? 'BULLISH' : 'BEARISH', 'CHoCH/MSS ' + tf.toUpperCase() + ' ' + r2(f.choch.level || 0) + ' (body close menembus struktur lawan). Entry setelah retest FVG/OB; SL di balik swing.', f.choch.level);
  });
  if (ex.liq) {
    if ((ex.liq.eqh || []).length || (ex.liq.bsl || []).length) sig('LIT', 'BEARISH', 'BSL/EQH di atas harga: ' + (ex.liq.eqh || []).slice(0, 2).map(x => r2(x.price || x.p || x)).join(', ') + ' — target likuiditas / area sell setelah sweep.', null);
    if ((ex.liq.eql || []).length || (ex.liq.ssl || []).length) sig('LIT', 'BULLISH', 'SSL/EQL di bawah harga: ' + (ex.liq.eql || []).slice(0, 2).map(x => r2(x.price || x.p || x)).join(', ') + ' — target likuiditas / area buy setelah sweep.', null);
    if (ex.liq.sweep) sig('LIT', ex.liq.sweep.kind === 'low' ? 'BULLISH' : 'BEARISH', 'Liquidity sweep ' + ex.liq.sweep.pool + ' (' + ex.liq.sweep.kind + '): ' + (ex.liq.sweep.note || 'sapu likuiditas lalu reclaim') + '. Entry setelah reclaim + MSS di POI; SL di balik extreme sweep.', ex.liq.sweep.extreme || ex.liq.sweep.level);
  }
  if (ex.pd) sig('PD', ex.pd.pos < 50 ? 'BULLISH' : ex.pd.pos > 50 ? 'BEARISH' : null, 'Premium/Discount: posisi ' + ex.pd.pos + '% (' + ex.pd.zone + '). ' + (ex.pd.pos < 50 ? 'BUY hanya di discount/OTE; jangan jual di discount.' : ex.pd.pos > 50 ? 'SELL hanya di premium/OTE; jangan beli di premium.' : 'Equilibrium 50% — tunggu tarikan ke premium/discount.'), ex.pd.mid || null);
  if (ex.breaker) sig('MB_BB', ex.breaker.kind.indexOf('bullish') >= 0 ? 'BULLISH' : 'BEARISH', ex.breaker.note || ('Breaker/Mitigation ' + ex.breaker.kind), ex.breaker.lo);
  if ((ex.obs && ex.obs.m5 || []).length) sig('OB', null, (ex.obs.m5 || []).filter(z => z.unmitigated).slice(-2).map(z => (z.dir === 'BULLISH' ? 'OB demand' : 'OB supply') + ' ' + r2(z.lo) + '–' + r2(z.hi)).join(' · ') || 'OB M5 belum unmitigated', null);
  if ((ex.fvg && ex.fvg.m5 || []).some(z => z.unmitigated)) sig('FVG', null, (ex.fvg.m5 || []).filter(z => z.unmitigated).slice(-2).map(z => 'FVG ' + (z.kind === 'bull' ? 'BULLISH ' : 'BEARISH ') + r2(z.lo) + '–' + r2(z.hi)).join(' · '), null);
  if ((ex.ifvg || []).length) sig('FVG', ex.ifvg[0].kind === 'bull' ? 'BULLISH' : 'BEARISH', 'IFVG ' + ex.ifvg[0].kind + ' ' + r2(ex.ifvg[0].lo) + '–' + r2(ex.ifvg[0].hi) + ': FVG ditembus body close, berbalik fungsi. Entry retest searah tembusan.', ex.ifvg[0].lo);
  out.ok = true;
  out.at = iso(last.t);
  out.note = out.signals.length ? 'Istilah terdeteksi: ' + out.detected.join(', ') + '. Semua level dari candle nyata; entry menunggu konfirmasi close sesuai aturan tiap istilah.' : 'Belum ada pola istilah yang valid pada candle terakhir; tunggu konfirmasi.';
  return out;
}

function assess(smc, dir, ctx) {
  const buy = dir === 'BUY';
  const sign = buy ? 1 : -1;
  const empty = {
    grade: 'D', ready: false, executable: false, requiredOk: false, optional: 0, optionalTotal: 0, score: 0,
    checks: [], missing: ['mesin SMC tidak tersedia'], blockers: ['mesin SMC tidak tersedia'], note: 'SMC tidak dapat dihitung.'
  };
  if (!smc || !smc.ok) return empty;
  const flow = smc.flow || {};
  const m5 = flow.m5 || {}, m15 = flow.m15 || {}, h1 = flow.h1 || {}, h4 = flow.h4 || {}, d1 = flow.d1 || {};
  const aligned = (e) => !!e && ((buy && e.dir === 'BULLISH') || (!buy && e.dir === 'BEARISH'));
  /* Sweep + displacement searah adalah MSS versi likuiditas: harga menyapu
     stop lalu bergerak impulsif. Ini melengkapi CHoCH/BOS, bukan arah baru. */
  const shift = aligned(m5.choch) || aligned(m5.bos) || aligned(m15.choch) || aligned(m15.bos)
    || (!!(smc.liq && smc.liq.sweep) && aligned(smc.displacement));
  const htfOk = !!smc.htf && smc.htf.score * sign > 0.15;
  const poiOk = !!(ctx && ctx.zone) && ((buy && ctx.zone.kind === 'demand') || (!buy && ctx.zone.kind === 'supply'));
  const pdOk = !!smc.pd && (buy ? smc.pd.pos < 50 : smc.pd.pos > 50);
  const sweepOk = !!smc.liq && !!smc.liq.sweep && ((buy && smc.liq.sweep.kind === 'low') || (!buy && smc.liq.sweep.kind === 'high'));
  const dispOk = !!smc.displacement && ((buy && smc.displacement.dir === 'BULLISH') || (!buy && smc.displacement.dir === 'BEARISH'));
  const engulfOk = !!(smc.engulf && smc.engulf.m15 && ((buy && smc.engulf.m15.dir === 'BULLISH') || (!buy && smc.engulf.m15.dir === 'BEARISH')));
  const idmOk = !!(smc.idm && smc.idm.idmSwept === true && ((buy && smc.idm.dir === 'BULLISH') || (!buy && smc.idm.dir === 'BEARISH')));
  const amdOk = !!smc.amd && ((buy && smc.amd.bias > 0) || (!buy && smc.amd.bias < 0));
  const killOk = !!(smc.killzone && smc.killzone.active);
  /* Stop harus lebih lebar dari jarak sweep/struktur ke entry. SL mesin kini
     mengikuti struktur + ATR, jadi ambangnya memakai slPips dari rencana. */
  const stopLimit = ctx && isFinite(Number(ctx.slPips)) ? Number(ctx.slPips) : 60;
  const stopOk = !!(ctx && ctx.stopPips != null && ctx.stopPips > 0 && ctx.stopPips < stopLimit);
  const newsOk = !ctx || !ctx.eventRisk || ctx.eventRisk.level !== 'TINGGI';
  const freshOk = !ctx || ctx.fresh !== false;
  const fibOk = !!(smc.fib && smc.fib.ok && ((buy && smc.fib.dir === 'BULLISH') || (!buy && smc.fib.dir === 'BEARISH')));
  /* POI FVG/OB M5 searah. Dipakai sebagai jalur entry alternatif: materi
     pengguna juga entry di FVG/OB setelah MSS, tidak selalu harus ada sweep. */
  const fvgObOk = !!(poiOk && (((smc.fvg && smc.fvg.m5) || []).length || ((smc.obs && smc.obs.m5) || []).length));
  const checks = [
    { k: 'bias', label: 'Bias HTF D1/H4/H1 searah', ok: htfOk, need: true, d: smc.htf ? smc.htf.note : '—' },
    { k: 'poi', label: 'POI ' + (buy ? 'demand' : 'supply') + ' unmitigated', ok: poiOk, need: true, d: ctx && ctx.zone ? ctx.zone.src + ' ' + ctx.zone.lo + '–' + ctx.zone.hi : 'belum ada zona' },
    { k: 'shift', label: 'CHoCH/BOS M5–M15 searah', ok: shift, need: true, d: [m5.choch && m5.choch.kind + ' M5 ' + m5.choch.dir, m5.bos && 'BOS M5 ' + m5.bos.dir, m15.choch && 'CHoCH M15 ' + m15.choch.dir].filter(Boolean).join(' · ') || 'belum ada shift' },
    { k: 'pd', label: 'Premium/Discount 50%', ok: pdOk, need: true, d: smc.pd ? smc.pd.note : '—' },
    { k: 'sweep', label: 'Sapuan likuiditas BSL/SSL', ok: sweepOk, need: false, d: smc.liq && smc.liq.sweep ? smc.liq.sweep.note : 'belum ada sweep searah' },
    { k: 'displacement', label: 'Displacement + FVG', ok: dispOk, need: false, d: smc.displacement ? smc.displacement.note : 'belum ada displacement' },
    { k: 'engulf', label: 'Engulfing M15 searah', ok: engulfOk, need: false, d: smc.engulf && smc.engulf.m15 ? smc.engulf.m15.note : 'belum ada engulfing M15' },
    { k: 'idm', label: 'IDM sudah disapu', ok: idmOk, need: false, d: smc.idm ? smc.idm.note : 'IDM belum terbaca' },
    { k: 'amd', label: 'AMD fase manipulasi/distribusi', ok: amdOk, need: false, d: smc.amd ? smc.amd.note : '—' },
    { k: 'kill', label: 'Kill zone London/New York', ok: killOk, need: false, d: smc.killzone ? smc.killzone.note : '—' },
    { k: 'stop', label: 'Sweep struktur di dalam jarak SL', ok: stopOk, need: false, d: ctx && ctx.stopPips != null ? 'jarak sweep ' + ctx.stopPips + ' pip dari entry; SL ' + stopLimit + ' pip' : 'sweep belum terukur' },
    { k: 'fib', label: 'Fib golden ratio + momentum', ok: fibOk, need: false, d: smc.fib ? smc.fib.note : 'belum ada candle momentum' },
    { k: 'news', label: 'Tidak ada rilis high-impact dekat', ok: newsOk, need: false, d: ctx && ctx.eventRisk ? ctx.eventRisk.note : 'kalender tidak tersedia' },
    { k: 'fresh', label: 'Candle M5 segar', ok: freshOk, need: false, d: ctx && ctx.fresh != null ? (ctx.fresh ? 'candle baru' : 'candle tertunda') : '—' }
  ];
  const required = checks.filter(x => x.need);
  const requiredOk = required.every(x => x.ok);
  const optional = checks.filter(x => !x.need && x.ok).length;
  const optionalTotal = checks.filter(x => !x.need).length;
  /* Dua jalur waktu yang sama-sama sah menurut materi: jam institusi (kill
     zone) atau fib golden ratio + candle momentum yang lengkap. Salah satu
     cukup untuk eksekusi; keduanya bersama menaikkan grade ke A+. */
  const timingOk = killOk || fibOk;
  const stackOk = sweepOk && (dispOk || engulfOk);
  /* Tiga jalur eksekusi yang semuanya ada di materi pengguna:
     A. likuiditas: sweep BSL/SSL + displacement/engulfing;
     B. FVG/OB + MSS: CHoCH/BOS + displacement + POI FVG/OB (tanpa sweep);
     C. fib candle momentum: golden ratio + salah satu konfirmasi struktur.
     SL tetap 30 pip; sweep yang lebih jauh dari 30 pip tidak lagi menahan
     entry, tetapi dicatat sebagai peringatan karena invalidasinya lebih lebar. */
  const pathA = sweepOk && (dispOk || engulfOk);
  const pathB = shift && (dispOk || engulfOk) && fvgObOk;
  const pathC = fibOk && (shift || dispOk || engulfOk);
  const grade = requiredOk ? (optional >= optionalTotal - 1 && killOk && fibOk && stackOk ? 'A+' : optional >= 5 ? 'A' : optional >= 3 ? 'B' : 'C') : 'D';
  const ready = requiredOk && optional >= 2;
  const blockers = checks.filter(x => !x.ok && ['news', 'fresh'].includes(x.k)).map(x => x.label);
  if (!timingOk) blockers.push('Kill zone London/New York atau fib OTE lengkap');
  if (!(pathA || pathB || pathC)) blockers.push('Butuh sweep+displacement, MSS+FVG/OB, atau fib golden yang lengkap');
  const missing = checks.filter(x => !x.ok).map(x => x.label);
  const path = pathA ? 'A likuiditas (sweep + displacement)' : pathB ? 'B FVG/OB + MSS' : pathC ? 'C fib golden + momentum' : '—';
  return {
    /* Eksekusi butuh struktur wajib, salah satu dari tiga jalur materi,
       salah satu jalur waktu (kill zone atau fib OTE), dan tidak ada rilis
       high-impact dekat. Sweep >30 pip hanya peringatan; SL tetap 30 pip. */
    grade, ready, timingOk, executable: ready && timingOk && (pathA || pathB || pathC) && newsOk && freshOk,
    requiredOk, optional, optionalTotal, path, stopWide: !stopOk,
    score: Math.round((required.filter(x => x.ok).length / Math.max(1, required.length)) * 60 + (optional / Math.max(1, optionalTotal)) * 40),
    checks, missing, blockers, timingOk,
    note: 'SMC ' + grade + ': ' + required.filter(x => x.ok).length + '/' + required.length + ' syarat wajib, ' + optional + '/' + optionalTotal + ' konfirmasi tambahan; jalur ' + path + (stopOk ? '' : '; jarak sweep lebih jauh dari SL ' + stopLimit + ' pip — risiko sweep sebelum invalidasi') + (missing.length ? '; kurang: ' + missing.slice(0, 4).join(', ') : '') + '.'
  };
}

function refineZone(smc, dir, zone) {
  if (!smc || !smc.ok || !zone) return null;
  const buy = dir === 'BUY';
  const a = Math.abs(zone.hi - zone.lo) || 0.3;
  const pad = a * 0.5;
  const cand = [
    ...(smc.obs.m5 || []).filter(z => z.dir === (buy ? 'BULLISH' : 'BEARISH') && z.lo <= zone.hi + pad && z.hi >= zone.lo - pad),
    ...(smc.fvg.m5 || []).filter(z => (buy ? z.kind === 'bull' : z.kind === 'bear') && z.lo <= zone.hi + pad && z.hi >= zone.lo - pad)
  ];
  /* Zona yang terlalu tipis (< 2 pip) bukan POI yang bisa dieksekusi. */
  const best = cand.filter(z => z.hi - z.lo >= 0.2).sort((x, y) => (x.hi - x.lo) - (y.hi - y.lo))[0];
  if (!best) return null;
  return {
    tf: 'M5', src: best.kind ? 'FVG M5 ' + (best.label || '') : 'OB M5',
    lo: r2(best.lo), hi: r2(best.hi), entry: r2(buy ? best.hi : best.lo),
    note: 'Refine ' + (best.kind ? 'FVG' : 'OB') + ' M5 ' + best.lo + '–' + best.hi + ' di dalam zona ' + zone.tf + '.'
  };
}

function stopReference(smc, dir, entry) {
  if (!smc || !smc.ok || entry == null) return null;
  const buy = dir === 'BUY';
  const list = [];
  const push = (p, src) => {
    const n = Number(p);
    if (!isFinite(n)) return;
    if (buy ? n >= entry : n <= entry) return;
    const pips = Math.round(Math.abs(entry - n) / PIP);
    if (pips < 3 || pips > 80) return;
    list.push({ level: r2(n), pips, src });
  };
  if (smc.liq) {
    (buy ? smc.liq.ssl : smc.liq.bsl || []).forEach(x => push(x.price, buy ? 'SSL M15' : 'BSL M15'));
    if (smc.liq.sweep) push(smc.liq.sweep.extreme, 'sweep ' + smc.liq.sweep.pool);
  }
  const flow = smc.flow || {};
  (buy ? (flow.m5 && flow.m5.lo || []) : (flow.m5 && flow.m5.hi || [])).forEach(p => push(p, buy ? 'swing low M5' : 'swing high M5'));
  const srcRows = buy ? (flow.m15 && flow.m15.lo || []) : (flow.m15 && flow.m15.hi || []);
  srcRows.forEach(p => push(p, buy ? 'swing low M15' : 'swing high M15'));
  if (smc.fib && smc.fib.sweepLevel != null) push(smc.fib.sweepLevel, 'sweep ' + smc.fib.tf);
  const prio = (x) => /sweep/i.test(x.src) ? 0 : /SSL|BSL/.test(x.src) ? 1 : /fib/i.test(x.src) ? 1 : 2;
  list.sort((a, b) => prio(a) - prio(b) || a.pips - b.pips);
  return list[0] || null;
}

function summary(smc) {
  if (!smc || !smc.ok) return { ok: false, note: smc && smc.note || 'SMC tidak tersedia' };
  const pick = (e) => e ? { kind: e.kind, dir: e.dir, level: e.level, at: e.at, note: e.note } : null;
  const z = (o) => ({
    lo: o.lo, hi: o.hi, at: o.at,
    src: (o.kind === 'bull' || o.kind === 'bear')
      ? (o.kind === 'bull' ? 'FVG bullish' : 'FVG bearish')
      : (o.dir === 'BULLISH' ? 'OB demand' : 'OB supply'),
    unmitigated: o.unmitigated, idm: o.idm, idmSwept: o.idmSwept
  });
  return {
    ok: true, at: smc.at, price: smc.price, bias: smc.bias, note: smc.note,
    killzone: smc.killzone, htf: smc.htf, pd: smc.pd, amd: smc.amd,
    flow: { m5: pick(smc.flow && smc.flow.m5 && smc.flow.m5.last), m15: pick(smc.flow && smc.flow.m15 && smc.flow.m15.last), h1: pick(smc.flow && smc.flow.h1 && smc.flow.h1.last), h4: pick(smc.flow && smc.flow.h4 && smc.flow.h4.last), d1: pick(smc.flow && smc.flow.d1 && smc.flow.d1.last) },
    sweep: smc.liq ? smc.liq.sweep : null,
    eq: smc.liq ? { highs: (smc.liq.eqh || []).slice(0, 3), lows: (smc.liq.eql || []).slice(0, 3) } : { highs: [], lows: [] },
    fvg: { m5: (smc.fvg.m5 || []).filter(x => x.unmitigated).slice(-3).map(z), m15: (smc.fvg.m15 || []).filter(x => x.unmitigated).slice(-3).map(z) },
    ob: { m5: (smc.obs.m5 || []).filter(x => x.unmitigated).slice(-3).map(z), m15: (smc.obs.m15 || []).filter(x => x.unmitigated).slice(-3).map(z) },
    displacement: smc.displacement, engulf: smc.engulf || null, idm: smc.idm,
    bpr: smc.bpr || null, rejection: smc.rejection || null,
    pdArray: (smc.pdArray || []).slice(0, 6),
    irlErl: smc.irlErl || null,
    breaker: smc.breaker || null, flip: smc.flip || null, grab: smc.grab || null, ipda: smc.ipda || null,
    patterns: smc.patterns || null,
    playbook: smc.playbook || PLAYBOOK,
    ifvg: [...((smc.fvg && smc.fvg.m5) || []), ...((smc.fvg && smc.fvg.m15) || [])].filter(z => z.ifvg).slice(-3).map(z => ({ kind: z.kind, lo: z.lo, hi: z.hi, at: z.at, note: z.note })),
    fib: smc.fib && (smc.fib.ok || (smc.fib.distPips != null && smc.fib.distPips <= 400)) ? smc.fib : null
  };
}

module.exports = {
  DOCTRINE, PLAYBOOK, KILL_ZONES, SMC_TERMS, termScan, killZone, structureFlow, fairValueGaps, orderBlocks, balancedRange, rejectionBlock, pdArray, irlErl, displacement, engulfing,
  breakerBlock, marketFlip, liquidityGrab, ipdaWindows,
  liquidity, dealingRange, amdPhase, fibMomentum, build, assess, refineZone,
  stopReference, summary
};
