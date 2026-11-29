'use strict';
/* ==========================================================================
   Tes pembacaan angka dari kalender/berita trading.
   Sumber berbeda memakai format berbeda ("0.3%", "4,08", "1,234.5").
   Salah membaca koma membuat angka rilis meleset 100x, jadi kasus ini diuji.
   ========================================================================== */
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const N = require(path.resolve(__dirname, '..', 'lib', 'news.js'));

test('angka desimal titik dan persen', () => {
  assert.equal(N.numOf('0.3%'), 0.3);
  assert.equal(N.numOf('-0.2'), -0.2);
  assert.equal(N.numOf(175), 175);
});

test('angka desimal koma tidak dibaca sebagai ratusan', () => {
  assert.equal(N.numOf('4,08'), 4.08);
  assert.equal(N.numOf('1,5'), 1.5);
  assert.equal(N.numOf('-0,4'), -0.4);
});

test('pemisah ribuan dan desimal campuran', () => {
  assert.equal(N.numOf('1,234.5'), 1234.5);
  assert.equal(N.numOf('1.234,5'), 1234.5);
  assert.equal(N.numOf('1,234'), 1234);
});

test('nilai kosong atau bukan angka menghasilkan null', () => {
  assert.equal(N.numOf(''), null);
  assert.equal(N.numOf(null), null);
  assert.equal(N.numOf('—'), null);
});

test('parseNum mengambil angka dari kalimat rilis', () => {
  assert.equal(N.parseNum('CPI 3,2% YoY'), 3.2);
  assert.equal(N.parseNum('Payrolls +175K'), 175);
  assert.equal(N.parseNum('tidak ada angka'), null);
});
