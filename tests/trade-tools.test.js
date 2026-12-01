'use strict';
/* ==========================================================================
   Tes statistik jurnal trading (rb-trade-tools.js). Fungsi murni saja.
   ========================================================================== */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const SRC = fs.readFileSync(path.join(ROOT, 'rb-trade-tools.js'), 'utf8').replace(/\r\n/g, '\n');
const RTT = require(path.join(ROOT, 'rb-trade-tools.js'));

const trades = [
  { id: '1', pair: 'XAUUSD', arah: 'BUY', r: 2, waktu: Date.parse('2026-11-01T09:00:00') },
  { id: '2', pair: 'XAUUSD', arah: 'SELL', r: -1, waktu: Date.parse('2026-11-02T09:00:00') },
  { id: '3', pair: 'EURUSD', arah: 'BUY', r: 1, waktu: Date.parse('2026-11-03T09:00:00') },
  { id: '4', pair: 'EURUSD', arah: 'BUY', r: -0.5, waktu: Date.parse('2026-11-04T09:00:00') },
  { id: '5', pair: 'GBPUSD', arah: 'SELL', r: null, waktu: Date.parse('2026-11-05T09:00:00') }
];

test('Statistik jurnal: winrate, total R, expectancy, dan profit factor', () => {
  const s = RTT.stats(trades);
  assert.equal(s.n, 5);
  assert.equal(s.closed, 4);
  assert.equal(s.wins, 2);
  assert.equal(s.losses, 2);
  assert.equal(s.winrate, 50);
  assert.equal(s.totalR, 1.5);
  assert.equal(s.avgR, 0.38);
  assert.equal(s.profitFactor, 2);
  assert.equal(s.best, 2);
  assert.equal(s.worst, -1);
});

test('Statistik tetap aman saat jurnal kosong', () => {
  const s = RTT.stats([]);
  assert.equal(s.n, 0);
  assert.equal(s.winrate, 0);
  assert.equal(s.totalR, 0);
  assert.equal(s.profitFactor, 0);
  assert.equal(s.best, 0);
});

test('Kurva ekuitas kumulatif mengikuti urutan waktu', () => {
  const eq = RTT.equity(trades);
  assert.deepEqual(eq.map(x => x.r), [2, 1, 2, 1.5]);
  assert.deepEqual(eq.map(x => x.id), ['1', '2', '3', '4']);
});

test('Titik SVG dibuat dari kurva dan tidak NaN saat datar', () => {
  const pts = RTT.polyline(RTT.equity(trades), 100, 30);
  assert.match(pts, /^\d+(\.\d+)?,\d+(\.\d+)?( \d+(\.\d+)?,\d+(\.\d+)?)+$/);
  const flat = RTT.polyline(RTT.equity([{ id: 'x', r: 0, waktu: 1 }, { id: 'y', r: 0, waktu: 2 }]), 100, 30);
  assert.doesNotMatch(flat, /NaN/);
});

test('Ekspor CSV mengutip koma dan tanda kutip', () => {
  const csv = RTT.csv([{ id: '1', pair: 'XAUUSD', arah: 'BUY', setup: 'FVG, OB', r: 1.5, catatan: 'kata "kunci"', waktu: Date.parse('2026-11-01T09:00:00') }]);
  const lines = csv.split('\n');
  assert.equal(lines[0], 'waktu,pair,arah,setup,r,catatan');
  assert.match(lines[1], /"FVG, OB"/);
  assert.match(lines[1], /"kata ""kunci"""/);
});

test('Filter jurnal memisahkan menang, kalah, dan belum ditutup', () => {
  assert.equal(RTT.filter(trades, 'menang').length, 2);
  assert.equal(RTT.filter(trades, 'kalah').length, 2);
  assert.equal(RTT.filter(trades, 'terbuka').length, 1);
  assert.equal(RTT.filter(trades, 'semua').length, 5);
});

test('Modul jurnal membaca koleksi jurnal milik sendiri dan tidak menulis otomatis', () => {
  assert.match(SRC, /collection\('jurnal'\)/);
  assert.match(SRC, /where\('uid',\s*'==',\s*uid\)/);
  assert.match(SRC, /jlist/);
  assert.match(SRC, /RTT\.render/);
  assert.doesNotMatch(SRC, /setInterval/);
});
