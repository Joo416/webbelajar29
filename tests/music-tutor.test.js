'use strict';
/* ==========================================================================
   Tes regresi putaran ini:
   - Panel musik yang diperkecil benar-benar meneruskan klik ke halaman.
   - Ikon putar/jeda di bilah mini ikut keadaan pemutar.
   - Lagu favorit disimpan ke Firestore (bukan hanya localStorage).
   - Animasi lagu (equalizer) hanya berjalan saat lagu diputar.
   - Tutor tidak lagi punya mode "Cepat": selalu teliti & diperiksa silang.
   - Data trading tidak membuat halaman error saat sebagian data kosong.
   ========================================================================== */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\r\n/g, '\n');
const MUSIC = read('rb-music.js');
const CSS35 = read('rb-v35.css');
const INDEX = read('index.html');
const RULES = read('firestore.rules');
const CHAT = read('api/chat.js');
const BAHASA = read('bahasa.js');
const CORE = read('rb-core.js');
const FAV = read('rb-fav.js');

test('Musik: tutup menghentikan lagu, kecilkan tidak (audio harus tetap jalan)', () => {
  const i = MUSIC.indexOf('function close()');
  assert.ok(i > 0, 'fungsi close() harus ada');
  const closeFn = MUSIC.slice(i, i + 700);
  assert.match(closeFn, /RBM\.player\.pauseVideo\(\)/, 'close harus menjeda pemutar');
  assert.match(closeFn, /RBM\.playing = false/);
  const j = MUSIC.indexOf("classList.add('on', 'min')");
  assert.ok(j > 0);
  assert.doesNotMatch(MUSIC.slice(j - 600, j + 600), /pauseVideo|stopVideo/, 'minimize tidak boleh menghentikan lagu');
});

test('Musik diperkecil: panel keluar layar tanpa display:none, bilah mini terpisah', () => {
  /* Panel tidak boleh display:none saat dikecilkan: iframe pemutar harus tetap
     dirender agar audio YouTube tidak dijeda browser. */
  assert.match(CSS35, /\.rbm\.min\{[^}]*pointer-events:none[^}]*transform:translateX/s);
  assert.doesNotMatch(CSS35, /\.rbm\.min\{[^}]*display:none/s, 'panel dikecilkan tidak boleh display:none');
  assert.match(CSS35, /\.rbm\.min \.rbm-scrim\{display:none/);
  assert.match(CSS35, /\.rbm-mini\{[^}]*position:fixed[^}]*pointer-events:auto/s);
  assert.match(CSS35, /\.rbm-mini\.on\{display:flex/);
  assert.match(MUSIC, /mini\.id = 'rbMusicMini'/);
  assert.match(MUSIC, /document\.body\.appendChild\(mini\)/);
  assert.match(MUSIC, /RBM\.panel\.classList\.add\('on', 'min'\)/);
  assert.match(MUSIC, /aria-hidden', 'true'/);
});

test('Musik diperkecil tidak merebut pintasan keyboard halaman', () => {
  /* Panel dikecilkan tetap berkelas .on agar iframe hidup; tanpa penjaga,
     Esc/Spasi menutup atau menjeda musik saat pengguna menekan Esc di halaman. */
  assert.match(MUSIC, /classList\.contains\('on'\) \|\| RBM\.minimized\) return;/);
  const closeFn = MUSIC.slice(MUSIC.indexOf('function close()'), MUSIC.indexOf('function close()') + 400);
  assert.match(closeFn, /document\.title = 'Ruang Belajar'/, 'judul tab kembali normal saat musik ditutup');
});

test('Posisi lagu terlihat di bilah geser (bukan selalu penuh)', () => {
  assert.match(MUSIC, /function paintSeek\(pct\)/);
  assert.match(MUSIC, /setProperty\('--rbm-p'/);
  assert.match(CSS35, /var\(--rbm-p,0%\)/);
});

test('Tombol putar tidak diam saat pemutar siap tetapi belum ada video', () => {
  assert.match(MUSIC, /pState\(\) === -1/);
});

test('Ikon putar/jeda mengikuti keadaan pemutar, bukan tebakan', () => {
  assert.match(MUSIC, /st === 1 \|\| st === 3/, 'buffering tetap dihitung sedang berjalan');
  assert.match(MUSIC, /syncPlaying\(\);/);
  const timer = MUSIC.slice(MUSIC.indexOf('function startTimer'), MUSIC.indexOf('function stopTimer'));
  assert.match(timer, /syncPlaying\(\)/, 'timer ikut menyelaraskan ikon');
});

test('Animasi lagu berjalan hanya saat diputar, termasuk di bilah mini', () => {
  assert.match(CSS35, /\.rbm-mini\.playing \.rbm-eq i/);
  assert.match(CSS35, /\.rbm\.playing \.rbm-viz i\{animation-play-state:running\}/);
  assert.match(MUSIC, /RBM\.mini\.classList\.toggle\('playing'/);
});

test('Ikon putar/jeda seragam di header, bilah mini, dan tombol utama', () => {
  assert.match(MUSIC, /id="rbm-miniplay2"/);
  assert.match(MUSIC, /setText\('rbm-miniplay2', label\)/);
  assert.match(MUSIC, /function syncPlaying\(\)/);
  assert.match(MUSIC, /getPlayerState\(\)/);
});

test('Favorit lagu disimpan ke Firestore lewat tombstone + antrean unggah', () => {
  assert.match(MUSIC, /collection\('favorit'\)/);
  assert.match(MUSIC, /function favToggle\(/);
  assert.match(MUSIC, /function favLoad\(/);
  assert.match(MUSIC, /function favFlush\(/);
  assert.match(MUSIC, /window\.rbMusicFav = function/);
  /* penghapusan memakai tombstone deleted:true, bukan delete() dokumen */
  assert.match(MUSIC, /deleted: !!r\.deleted/);
  assert.match(MUSIC, /updatedAt: window\.firebase\.firestore\.FieldValue\.serverTimestamp\(\)/);
  assert.match(MUSIC, /FV\.merge\(list, server\)/);
  assert.match(MUSIC, /FV\.migrateGuest\(guest, list/);
  /* cache favorit harus terikat akun, supaya favorit tamu ikut terunggah
     ketika sesi login terbaca setelah halaman dimuat */
  assert.match(MUSIC, /FAV\.uid === uid/);
  assert.match(MUSIC, /onAuthStateChanged\(function \(u\)/);
  assert.match(RULES, /'kata', 'favorit'\]/);
});

test('Modul sinkronisasi favorit dimuat sebelum pemutar musik', () => {
  assert.match(FAV, /function merge\(/);
  assert.match(FAV, /function migrateGuest\(/);
  const fav = INDEX.indexOf('<script src="rb-fav.js');
  const music = INDEX.indexOf('<script src="rb-music.js');
  assert.ok(fav > 0 && music > fav, 'rb-fav.js harus dimuat sebelum rb-music.js');
});

test('Tab Favorit tersedia di panel musik', () => {
  assert.match(MUSIC, /id="rbm-tabfav"/);
  assert.match(MUSIC, /function renderFav\(\)/);
  assert.match(MUSIC, /RBM\.view === 'fav'/);
});

test('Animasi lagu berjalan hanya saat diputar', () => {
  assert.match(MUSIC, /classList\.toggle\('playing'/);
  assert.match(MUSIC, /class="rbm-viz"/);
  assert.match(CSS35, /\.rbm\.playing \.rbm-viz i\{animation-play-state:running\}/);
  assert.match(CSS35, /@keyframes rbmWave/);
});

test('Tutor selalu teliti: tidak ada pilihan mode cepat', () => {
  /* pTutor() yang benar-benar dipakai ada di rb-core.js (dimuat terakhir). */
  const pTutor = CORE.slice(CORE.indexOf('async function pTutor()'), CORE.indexOf('function rb26Quick('));
  assert.doesNotMatch(CORE, />Cepat<\/option>/);
  assert.match(pTutor, /Selalu teliti/);
  assert.doesNotMatch(INDEX, /async function pTutor\(\)/);
  assert.match(INDEX, /const tutorVerify18=\(\)=>true/);
  assert.match(CHAT, /verify = true, question = msgs\[msgs\.length - 1\]\.content/);
  assert.match(CHAT, /\[\'chat\', \'study\'\]\.includes\(an\.kind\) \? text\.length > 120 : text\.length > 25/);
});

test('Tutor pelajaran spesial dikenali server dan punya materi cadangan', () => {
  const tut = CHAT.slice(CHAT.indexOf('const TUT = {'), CHAT.indexOf('const SMK_MAPEL'));
  for (const mapel of ['Psikologi', 'Sosiologi']) {
    assert.match(tut, new RegExp("'" + mapel + "': \\{ cat: 'spesial'"));
  }
  assert.match(CHAT, /spesial: \['apa\.org'/);
  assert.match(CHAT, /spesial: 'social'/);
  assert.match(INDEX, /'Psikologi':\['Apa beda pengondisian klasik/);
  assert.match(INDEX, /'Sosiologi':\['Apa itu fakta sosial/);
  assert.match(CORE, /'Psikologi': \[/);
  assert.match(CORE, /'Sosiologi': \[/);
});

test('Server benar-benar memuat profil tutor Psikologi & Sosiologi (bukan 400)', () => {
  const chat = require(path.resolve(__dirname, '..', 'api', 'chat.js'));
  for (const mapel of ['Psikologi', 'Sosiologi']) {
    const cfg = chat.__test.TUT[mapel];
    assert.ok(cfg, mapel + ' harus ada di TUT server');
    assert.equal(cfg.cat, 'spesial');
    assert.ok(String(cfg.persona || '').length > 20, 'persona tutor ' + mapel + ' harus terisi');
    assert.ok(Array.isArray(cfg.rules) && cfg.rules.length >= 3, 'aturan tutor ' + mapel + ' harus terisi');
  }
});

test('Bahasa: mode latihan tak dikenal tidak membuat halaman error', () => {
  assert.match(BAHASA, /if \(\['v2', 'v3', 'arti', 'dengar'\]\.indexOf\(mode\) < 0\) mode = 'arti'/);
  assert.match(BAHASA, /\(q\.options \|\| \[\]\)\.map/);
});

test('Trading: data kosong tidak membuat analisis gagal dirender', () => {
  assert.match(CHAT, /ok: !!\(g\.px && g\.px\.pairs && Object\.keys\(g\.px\.pairs\)\.length\)/);
  assert.match(CHAT, /if \(!e \|\| !e\.usd\) return '\(mesin skor tidak tersedia\)'/);
  assert.match(INDEX, /const box=\$\('pres'\);if\(!box\)return;/);
  assert.match(INDEX, /const daysTo=iso=>\{const a=Date\.parse/);
});
