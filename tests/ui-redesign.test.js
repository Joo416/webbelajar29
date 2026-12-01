'use strict';
/* ==========================================================================
   Tes lapisan visual v36 + susunan panel musik baru.
   Mengunci keputusan desain: satu aksen, permukaan datar, dua zona musik,
   mode bioskop, dan urutan pemuatan aset.
   ========================================================================== */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\r\n/g, '\n');
const CSS36 = read('rb-v36.css');
const CSS35 = read('rb-v35.css');
const MUSIC = read('rb-music.js');
const INDEX = read('index.html');

test('Satu aksen: warna aksi mengikuti aksen, bukan biru lama', () => {
  assert.match(CSS36, /--action:\s*var\(--accent\)/);
  assert.doesNotMatch(CSS36, /139,\s*157,\s*255|94,\s*234,\s*212|#5563e8|#7c4de0/);
  assert.match(CSS35, /--accent:\s*#e0a172/);
});

test('Permukaan datar: tanpa gradient dekoratif atau blur baru', () => {
  assert.doesNotMatch(CSS36, /backdrop-filter:\s*blur/);
  assert.doesNotMatch(CSS36, /linear-gradient\(1[0-9]{2}deg,\s*var\(--accent\)/);
  assert.match(CSS36, /\.card\s*\{[^}]*border-radius:\s*12px/s);
  assert.match(CSS36, /body\s*\{[^}]*background-image:\s*none/s);
  assert.match(CSS36, /\.rb-hero:after\s*\{\s*display:\s*none/);
});

test('Kalender memakai aksen amber, bukan level biru hardcode', () => {
  assert.match(CSS36, /\.rb-day\.l1\s*\{[^}]*color-mix\(in srgb,\s*var\(--accent\)/s);
  assert.match(CSS36, /\.rb-day\.l4\s*\{[^}]*border-color:\s*var\(--accent\)/s);
});

test('Panel musik punya dua zona: pemutar dan pustaka', () => {
  assert.match(MUSIC, /class="rbm-body"[\s\S]{0,200}class="rbm-player-zone"/);
  assert.match(MUSIC, /class="rbm-library"/);
  assert.match(MUSIC, /rbm-player-zone[\s\S]*rbm-library[\s\S]*rbm-find/);
  assert.match(CSS36, /\.rbm-library\s*\{[^}]*flex:\s*1/s);
  assert.match(CSS36, /\.rbm-find\s*\{[^}]*position:\s*sticky/s);
  assert.match(CSS36, /\.rbm-list\s*\{[^}]*max-height:\s*none/s);
});

test('Pemutar bisa diciutkan dan pilihan diingat', () => {
  assert.match(MUSIC, /id="rbm-fold"/);
  assert.match(MUSIC, /window\.rbMusicPlayer\s*=/);
  assert.match(MUSIC, /store\('player_open'/);
  assert.match(MUSIC, /setPlayerOpen\(store\('player_open'\) !== '0'\)/);
  assert.match(CSS36, /\.rbm\.fold \.rbm-stage/);
});

test('Baris hasil punya aksi ⋮ tanpa tombol bersarang', () => {
  const render = MUSIC.slice(MUSIC.indexOf('box.innerHTML = RBM.results.map'), MUSIC.indexOf('RBM.kbIdx = -1;'));
  assert.match(render, /class="rbm-row/);
  assert.match(render, /class="rbm-item"/);
  assert.match(render, /class="rbm-more"/);
  assert.ok(render.indexOf('</button>') < render.indexOf('class="rbm-more"'), 'tombol aksi harus saudara, bukan di dalam tombol putar');
  assert.match(MUSIC, /window\.rbMusicMenu\s*=/);
  assert.match(MUSIC, /rbMusicQueueAdd/);
  assert.match(MUSIC, /rbMusicCopyIdx/);
});

test('Mode bioskop: layar penuh, kontrol mengapung, keluar lewat Esc', () => {
  assert.match(MUSIC, /window\.rbMusicCinema\s*=/);
  assert.match(MUSIC, /classList\.toggle\('cinema'/);
  assert.match(MUSIC, /rbm-cinema-on/);
  assert.match(MUSIC, /if \(RBM\.cinema\) \{ e\.preventDefault\(\); setCinema\(false\); return; \}/);
  assert.match(CSS36, /\.rbm\.cinema \.rbm-win\s*\{[^}]*position:\s*fixed[^}]*inset:\s*0/s);
  assert.match(CSS36, /\.rbm\.cinema \.rbm-controls\s*\{[^}]*position:\s*absolute/s);
  assert.match(CSS36, /\.rbm\.cinema\.hideui \.rbm-controls/);
  assert.match(MUSIC, /RBM\.cinema && RBM\.full/);
});

test('Pintasan papan ketik: cari dan navigasi hasil', () => {
  assert.match(MUSIC, /e\.key === '\/'/);
  assert.match(MUSIC, /ArrowDown/);
  assert.match(MUSIC, /RBM\.kbIdx/);
  assert.match(MUSIC, /f0\.focus\(\)/);
});

test('Urutan aset: v36 terakhir, modul logika setelah mesin inti', () => {
  const v35 = INDEX.indexOf('rb-v35.css');
  const v36 = INDEX.indexOf('rb-v36.css');
  const music = INDEX.indexOf('rb-music.js');
  const calc = INDEX.indexOf('rb-calc.js');
  const tools = INDEX.indexOf('rb-trade-tools.js');
  assert.ok(v35 > 0 && v36 > v35, 'rb-v36.css harus dimuat setelah rb-v35.css');
  assert.ok(calc > music, 'rb-calc.js setelah pemutar');
  assert.ok(tools > calc, 'rb-trade-tools.js setelah kalkulator');
  assert.match(INDEX, /rb-v36\.css\?v=2026/);
  /* Versi build berubah setiap kali berkas disentuh; yang penting skema ?v=
     dipakai supaya cache peramban ikut diperbarui. */
  assert.match(INDEX, /rb-music\.js\?v=2026/);
});
