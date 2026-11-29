'use strict';
/* ==========================================================================
   Tes regresi perbaikan tampilan:
   - Menu dan Musik berada dalam satu grup di sisi kanan header.
   - Panel musik yang diperkecil tidak lagi memburamkan/menutup halaman.
   - Tab Bahasa tidak punya baris tombol ganda (lb-quick).
   - Pelajaran spesial (Psikologi/Sosiologi) tidak menawarkan Kurikulum
     Indonesia dan memakai materi spesial mendalam.
   ========================================================================== */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const INDEX = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').replace(/\r\n/g, '\n');
const UI = fs.readFileSync(path.join(ROOT, 'rb-ui.js'), 'utf8');
const CSS35 = fs.readFileSync(path.join(ROOT, 'rb-v35.css'), 'utf8');
const BAHASA = fs.readFileSync(path.join(ROOT, 'bahasa.js'), 'utf8');

test('Header: Menu dan Musik satu grup di sisi kanan', () => {
  assert.match(INDEX, /<div class="rb-topact">\s*<button id="rbMenuBtn"/);
  assert.match(INDEX, /id="rbMusicBtn"[\s\S]{0,200}<\/div>/);
  assert.match(UI, /\.rb-topact\{display:flex;align-items:center;gap:8px/);
  assert.match(UI, /\.rb-topact \.rb-topmenu\{margin-left:0\}/);
});

test('Tab utama memakai latar solid agar header tidak tembus saat menggulir', () => {
  const tabsRule = (UI.match(/'\.tabs\{position:sticky;top:0[^']+\'/) || [''])[0];
  assert.match(tabsRule, /background:var\(--card\)/);
  assert.doesNotMatch(tabsRule, /backdrop-filter/);
});

test('Panel musik diperkecil tidak memburamkan atau menghalangi halaman', () => {
  /* panel digeser keluar layar (tetap dirender agar audio jalan) dan bilah mini
     berdiri sendiri di luar overlay */
  assert.doesNotMatch(CSS35, /html\.rbm-mini-on \.rbm-scrim/);
  assert.match(CSS35, /html\.rbm-mini-on body\{padding-bottom:/);
  assert.match(CSS35, /\.rbm-mini\{[^}]*position:fixed/s);
  assert.match(CSS35, /\.rbm\.min\{[^}]*transform:translateX/s);
});

test('Tab Bahasa tidak lagi punya baris tombol ganda', () => {
  assert.doesNotMatch(BAHASA, /lb-quick/);
  assert.doesNotMatch(BAHASA, /Tata bahasa<\/button>/);
});

test('Materi spesial: data mendalam untuk Psikologi dan Sosiologi', () => {
  assert.match(INDEX, /const SPECIAL_DEEP=\{/);
  const fn = INDEX.slice(INDEX.indexOf('const SPECIAL_DEEP='), INDEX.indexOf('const SAMPLE='));
  for (const mapel of ['Psikologi', 'Sosiologi']) {
    const start = fn.indexOf(mapel + ':[');
    assert.ok(start >= 0, mapel + ' harus punya materi spesial');
    const body = fn.slice(start, start + 9000);
    const bidang = (body.match(/\{t:'/g) || []).length;
    assert.ok(bidang >= 12, mapel + ' butuh minimal 12 bidang, ada ' + bidang);
    assert.match(body, /d:'/);
  }
});

test('Buat Soal pelajaran spesial tanpa pilihan Kurikulum Indonesia', () => {
  const pBuat = INDEX.slice(INDEX.indexOf('function pBuat()'), INDEX.indexOf('function gen()'));
  assert.match(INDEX, /function specialDeepHtml/);
  assert.match(INDEX, /Materi spesial mendalam/);
  assert.match(pBuat, /spesial\?specialDeepHtml\(S\.mapel\)/);
  const tanpaSpesial = pBuat.slice(pBuat.indexOf('specialDeepHtml(S.mapel)'));
  const cabangUmum = tanpaSpesial.indexOf('<div class="stabs" id="gmodes">');
  assert.ok(cabangUmum > 0, 'opsi kurikulum hanya dirender untuk pelajaran non-spesial');
});

test('Prompt soal spesial memakai materi mendalam, bukan kurikulum sekolah', () => {
  const gen = INDEX.slice(INDEX.indexOf('async function genBase()'), INDEX.indexOf('const vs=`'));
  assert.match(gen, /MATERI SPESIAL MENDALAM/);
  assert.match(gen, /SPECIAL_DEEP\[S\.mapel\]/);
  assert.match(gen, /bukan kurikulum sekolah/);
});
