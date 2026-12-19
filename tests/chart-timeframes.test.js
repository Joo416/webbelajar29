'use strict';
/* ==========================================================================
   Tes TF chart: M3 dan M30 harus didukung server, tombol, dan widget.
   Sebelumnya daftar TF berhenti di M1/M5/M15/H1/H4/D1/W1 sehingga pilihan
   M30/M3 yang diminta tidak pernah muncul di UI maupun handler candle.
   ========================================================================== */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\r\n/g, '\n');
const SIG = read('lib/signal.js');
const XAU = read('rb-xau.js');

test('Handler candle menerima M3, M30, dan W1', () => {
  const block = SIG.slice(SIG.indexOf('const TFS = {'), SIG.indexOf('};', SIG.indexOf('const TFS = {')));
  for (const tf of ["M3: '3'", "M30: '30'", "W1: 'W'"]) {
    assert.ok(block.includes(tf), `TFS harus memuat ${tf}`);
  }
});

test('UI chart memakai satu daftar TF yang memuat M3 dan M30', () => {
  const list = XAU.slice(XAU.indexOf('const CHART_TFS ='), XAU.indexOf('];', XAU.indexOf('const CHART_TFS =')));
  for (const tf of ["'M3'", "'M30'"]) assert.ok(list.includes(tf), `CHART_TFS harus memuat ${tf}`);
  assert.match(XAU, /CHART_TFS\.map\(tf => `.*pChartTF/);
  assert.match(XAU, /M3: 'm3'/);
  assert.match(XAU, /M30: 'm30'/);
});

test('Widget TradingView mengikuti TF yang dipilih, bukan selalu M5', () => {
  assert.match(XAU, /const TV_INTERVAL = \{[^}]*M30: '30'/s);
  assert.match(XAU, /interval=' \+ \(TV_INTERVAL\[chartTF\] \|\| '5'\)/);
  assert.match(XAU, /frame\.src = tvWidgetSrc\(\)/);
});
