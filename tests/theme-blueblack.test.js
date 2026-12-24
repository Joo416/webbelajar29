'use strict';
/* ==========================================================================
   Tes tema "Biru Kehitaman" + panel musik tiga kolom.
   Mengunci keputusan putaran ini:
   - Latar biru kehitaman (bukan oranye), tema lama v37–v39 sudah dihapus.
   - Tidak ada hiasan bergaya AI (orb/scan/log).
   - Musik: Pencarian, Favorit (A–Z + cari sebagian judul), Antrean terpisah.
   - Pencarian lagu mengambil sampai 20 kandidat.
   - Animasi musik hanya berjalan saat lagu diputar.
   ========================================================================== */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\r\n/g, '\n');
const CSS = read('rb-v40.css');
const MUSIC = read('rb-music.js');
const YT = read('api/yt.js');
const INDEX = read('index.html');
const LOGIN = read('login.html');

test('Tema biru kehitaman: latar gelap biru, bukan oranye', () => {
  assert.match(CSS, /--bg:\s*#040810/);
  assert.match(CSS, /--card:\s*#0a1524/);
  assert.match(CSS, /--accent:\s*#3d8ef0/);
  assert.doesNotMatch(CSS, /--accent:\s*#(e6a97c|e0a172|d8a657)/i);
  assert.match(LOGIN, /--bg:#040810/);
  assert.match(LOGIN, /--accent:#3d8ef0/);
  assert.match(INDEX, /rb-v40\.css\?v=2026/);
});

test('Lapisan tema lama v37–v39 dihapus dan tidak dimuat lagi', () => {
  for (const f of ['rb-v37.css', 'rb-v38.css', 'rb-v39.css']) {
    assert.equal(fs.existsSync(path.join(ROOT, f)), false, f + ' harus dihapus');
    assert.doesNotMatch(INDEX, new RegExp(f.replace('.', '\\.')));
  }
  const urutan = ['rb-modern.css', 'rb-v33.css', 'rb-v34.css', 'rb-v35.css', 'rb-v36.css', 'rb-v40.css']
    .map(f => INDEX.indexOf(f));
  for (let i = 1; i < urutan.length; i++) assert.ok(urutan[i] > urutan[i - 1], 'urutan CSS harus naik');
});

test('Tidak ada hiasan AI (orb/scan/log) di tema', () => {
  assert.doesNotMatch(CSS, /rb-ai-orb|rb-ai-scan|rb-ai-log|rb-ai-bar/);
  assert.doesNotMatch(INDEX, /rb-ai-orb|rb-ai-scan/);
});

test('Musik: tiga kolom terpisah — Pencarian, Favorit, Antrean', () => {
  assert.match(MUSIC, /class="rbm-col rbm-col-search"/);
  assert.match(MUSIC, /class="rbm-col rbm-col-fav"/);
  assert.match(MUSIC, /class="rbm-col rbm-col-queue"/);
  assert.match(MUSIC, /id="rbm-results"/);
  assert.match(MUSIC, /id="rbm-favlist"/);
  assert.match(MUSIC, /id="rbm-queue"/);
  assert.match(CSS, /grid-template-columns:\s*repeat\(3,\s*minmax\(0,\s*1fr\)\)/);
  assert.match(CSS, /@container rbmwin \(min-width:\s*980px\)/);
});

test('Favorit diurutkan A–Z dan bisa dicari sebagian judul', () => {
  assert.match(MUSIC, /function favSort\(a, b\)/);
  assert.match(MUSIC, /localeCompare\(tb, 'id'/);
  assert.match(MUSIC, /FV\.active\(list\)\.slice\(\)\.sort\(favSort\)/);
  assert.match(MUSIC, /function favMatch\(x, q\)/);
  assert.match(MUSIC, /function fuzzyWord\(word, hay, compact\)/);
  assert.match(MUSIC, /id="rbm-favq"/);
  assert.match(MUSIC, /oninput="rbMusicFavFilter\(\)"/);
  assert.match(MUSIC, /window\.rbMusicFavFilter\s*=/);
  assert.match(MUSIC, /window\.rbMusicFavClear\s*=/);
});

test('Pencarian lagu: 20 kandidat', () => {
  assert.match(YT, /maxResults=20/);
  assert.match(YT, /out\.length >= 20/);
  assert.match(YT, /out\.length < 20/);
  assert.match(YT, /items\.slice\(0, 20\)/);
  assert.match(MUSIC, /sampai 20 kandidat/);
});

test('Animasi musik: berjalan saat lagu diputar, berhenti saat dijeda/tersembunyi', () => {
  assert.match(CSS, /\.rbm\.playing \.rbm-3d-disc[\s\S]*?animation-play-state:\s*running/);
  assert.match(CSS, /\.rbm\.playing \.rbm-viz i\s*\{\s*animation-play-state:\s*running/);
  assert.match(CSS, /\.rbm-mini\.playing \.rbm-eq i\s*\{\s*animation-play-state:\s*running/);
  assert.match(CSS, /html\.rbm-bg \.rbm \*/);
  assert.match(CSS, /\.rbm\.swap \.rbm-now/);
  assert.match(MUSIC, /function swapAnim\(\)/);
  assert.match(MUSIC, /swapAnim\(\);/);
  assert.match(CSS, /@media \(prefers-reduced-motion: reduce\)/);
});
