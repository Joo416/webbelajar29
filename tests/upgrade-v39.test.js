'use strict';
/* ==========================================================================
   Tes upgrade 2026-12-03: latar Arang Lembut, SL struktur + ATR, target
   radar, fokus data per rilis, dan snapshot dampak Wartaeconomi.
   ========================================================================== */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\r\n/g, '\n');

test('Latar Arang Lembut: tanpa tekstur titik dan dimuat setelah v38', () => {
  const css = read('rb-v39.css');
  const index = read('index.html');
  assert.match(css, /--bg:\s*#14181d/);
  assert.match(css, /--tx:\s*#e6e8ec/);
  assert.doesNotMatch(css, /26px 26px/);
  assert.doesNotMatch(css, /radial-gradient\(rgba\(255, 255, 255, \.045\) 1px/);
  assert.ok(index.indexOf('rb-v39.css') > index.indexOf('rb-v38.css'), 'v39 harus dimuat setelah v38');
  assert.match(index, /rb-v39\.css\?v=2026/);
});

test('SL: mengikuti ATR dan berada di luar struktur invalidasi', () => {
  const S = require(path.join(ROOT, 'lib/signal.js'));
  const noStruct = S.stopPlanOf({ atr5Pips: 30 }, 'BUY', { entry: 3600 }, null);
  assert.equal(noStruct.ok, true);
  assert.equal(noStruct.slPips, 36, '1,2×ATR M5 = 36 pip, bukan 30 pip tetap');
  assert.ok(noStruct.slPips > 30, 'SL tidak boleh lebih rapat dari noise');

  const withStruct = S.stopPlanOf({ atr5Pips: 30 }, 'SELL', { entry: 3600 }, { pips: 50, level: 3605 });
  assert.equal(withStruct.ok, true);
  assert.ok(withStruct.slPips > 50, 'SL harus di luar level struktur (' + withStruct.slPips + ' pip)');
  assert.equal(withStruct.slPips, 58, '50 pip struktur + buffer 8 pip');

  const tooFar = S.stopPlanOf({ atr5Pips: 30 }, 'BUY', { entry: 3600 }, { pips: 200, level: 3580 });
  assert.equal(tooFar.ok, false, 'invalidasi > 2,5×ATR harus melewati setup, bukan SL di dalam struktur');
  assert.match(tooFar.note, /dilewati/);
});

function series(base) {
  const rows = [];
  for (let i = 0; i < 80; i++) rows.push({ t: i * 300000, o: base, h: base + 1, l: base - 1, c: base });
  rows[20].h = base + 5;
  rows[45].l = base - 5;
  return rows;
}

test('Radar: target searah dan level batal dari swing nyata', () => {
  const R = require(path.join(ROOT, 'lib/radar.js'));
  const rows = series(3600);
  const plan = R.planOf({ direction: 'BUY', price: 3600, atr15: 2, rows15: rows, rows60: rows, rowsD1: rows });
  assert.equal(plan.ok, true);
  assert.ok(plan.target.level > 3600, 'target BUY harus di atas harga');
  assert.ok(plan.target.pips >= 10);
  assert.ok(plan.invalidation.level < 3600, 'batal BUY harus di bawah harga');
  assert.ok(plan.rr > 0);
  assert.equal(plan.target.projected, undefined, 'target harus level swing nyata, bukan proyeksi');
});

test('Radar: arah WAIT tidak memberi target palsu', () => {
  const R = require(path.join(ROOT, 'lib/radar.js'));
  const plan = R.planOf({ direction: 'WAIT', price: 3600, atr15: 2, rows15: series(3600), rows60: [], rowsD1: [] });
  assert.equal(plan.ok, false);
  assert.match(plan.note, /WAIT/);
});

test('News per rilis: tidak memakai data rilis lain sebagai pengganti', () => {
  const news = read('lib/news.js');
  assert.doesNotMatch(news, /REFERENCE\.latest\.slice\(0, 4\)/);
  assert.match(news, /const mine = REFERENCE\.latest\.filter\(x => x\.tag === focus\)/);
  assert.match(news, /latest: mine/);
  assert.match(news, /Angka rilis lain tidak dipakai sebagai pengganti/);
});

test('Wartaeconomi: snapshot dampak dikirim ke AI', () => {
  const api = read('api/news.js');
  const warta = read('rb-warta.js');
  assert.match(api, /req\.query\.impact/);
  assert.match(api, /impactSnapshot/);
  assert.match(api, /DFII10\|DTWEXBGS\|T10YIE\|DGS10/);
  assert.match(warta, /\/api\/news\?impact=1/);
  assert.match(warta, /DATA PASAR TERBARU/);
  assert.match(warta, /impactText\(\)/);
  assert.match(warta, /Dampak terukur/);
});
