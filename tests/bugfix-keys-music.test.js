'use strict';
/* ==========================================================================
   Regresi perbaikan bug 2026-12-01:
   - semua key AI/YouTube dari env terbaca (bukan hanya _1.._5);
   - status AI membedakan "belum diuji" dari "rusak";
   - mode bioskop tidak tertutup saat lagu berganti;
   - menu ⋮ musik bisa ditutup (klik luar / Esc / gulir);
   - nilai dari riwayat tidak masuk atribut onclick tanpa encoding;
   - kartu statistik jurnal diperbarui setiap render.
   ========================================================================== */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\r\n/g, '\n');
const MUSIC = read('rb-music.js');
const HOME = read('rb-home-insight.js');
const TOOLS = read('rb-trade-tools.js');
const INDEX = read('index.html');
const CHAT = read('api/chat.js');
const YT = read('api/yt.js');

test('chat: key ke-6 dan seterusnya ikut terbaca', () => {
  const saved = { ...process.env };
  try {
    for (const n of ['GEMINI_API_KEY_1', 'GEMINI_API_KEY_2', 'GEMINI_API_KEY_3', 'GEMINI_API_KEY_4', 'GEMINI_API_KEY_5', 'GEMINI_API_KEY_6', 'GEMINI_API_KEY_12']) delete process.env[n];
    process.env.GEMINI_API_KEY_1 = 'A';
    process.env.GEMINI_API_KEY_6 = 'F';
    process.env.GEMINI_API_KEY_12 = 'L';
    const T = require(path.join(ROOT, 'api', 'chat.js')).__test;
    assert.deepEqual(T.keysOf('GEMINI'), ['A', 'F', 'L'], 'key 6 dan 12 harus terpakai dan urut');
  } finally {
    for (const k of Object.keys(process.env)) if (!(k in saved)) delete process.env[k];
    Object.assign(process.env, saved);
  }
});

test('chat: status AI menandai key yang belum diuji, bukan gagal', () => {
  assert.match(CHAT, /skipped:\s*true/, 'pingKey harus punya status skipped');
  assert.match(CHAT, /dl - t < 3500/, 'pengujian berhenti sebelum batas waktu habis');
  assert.match(CHAT, /tested:\s*results\.filter/, 'handler melaporkan jumlah key yang benar-benar diuji');
  assert.match(INDEX, /belum diuji/, 'tampilan admin menyebut key yang belum diuji');
  assert.match(INDEX, /x\.tested!=null/, 'penyebutan key memakai jumlah yang diuji');
});

test('youtube: key ke-6 juga dipakai untuk rotasi', () => {
  const saved = { ...process.env };
  try {
    for (const n of Object.keys(process.env)) if (/^YOUTUBE_API_KEY(_\d+)?$/.test(n)) delete process.env[n];
    process.env.YOUTUBE_API_KEY_1 = 'K1';
    process.env.YOUTUBE_API_KEY_6 = 'K6';
    const T = require(path.join(ROOT, 'api', 'yt.js')).__test;
    T.resetYtKeys();
    assert.deepEqual(T.ytKeys(), ['K1', 'K6']);
  } finally {
    for (const k of Object.keys(process.env)) if (!(k in saved)) delete process.env[k];
    Object.assign(process.env, saved);
  }
});

test('chat: cooldown key juga berlaku untuk kredit habis (402/credit)', () => {
  assert.match(CHAT, /e\.status === 402/);
  assert.match(CHAT, /credit\|billing\|payment/);
});

test('musik: ganti lagu tidak menutup mode bioskop', () => {
  const open = MUSIC.slice(MUSIC.indexOf('  function open() {'), MUSIC.indexOf('  function close() {'));
  assert.doesNotMatch(open, /setCinema\(false\)/, 'open() tidak boleh mematikan bioskop');
  assert.match(MUSIC, /if \(RBM\.cinema\) \{ e\.preventDefault\(\); setCinema\(false\); return; \}/, 'Esc tetap keluar dari bioskop');
});

test('musik: menu ⋮ bisa ditutup klik luar, Esc, dan gulir', () => {
  assert.match(MUSIC, /function menuOutside\(e\)/);
  assert.match(MUSIC, /function menuKey\(e\)/);
  assert.match(MUSIC, /addEventListener\('pointerdown', menuOutside, true\)/);
  assert.match(MUSIC, /addEventListener\('keydown', menuKey, true\)/);
  assert.match(MUSIC, /addEventListener\('scroll', menuClose, true\)/);
  assert.match(MUSIC, /removeEventListener\('pointerdown', menuOutside, true\)/);
});

test('beranda: topik dari riwayat di-encode sebelum masuk onclick', () => {
  const RBH = require(path.join(ROOT, 'rb-home-insight.js'));
  assert.equal(RBH.enc("don't"), 'don%27t');
  assert.equal(RBH.enc('a(b)'), 'a%28b%29');
  assert.equal(RBH.enc('x&y'), 'x%26y');
  assert.doesNotMatch(HOME, /RBH\.practice\('" \+ encodeURIComponent/, 'tidak boleh memakai encodeURIComponent mentah');
  assert.match(HOME, /RBH\.practice\(\\'' \+ enc\(/);
  assert.match(HOME, /RBH\.redo\(\\'' \+ enc\(/);
  assert.match(HOME, /id = decodeURIComponent\(id\)/);
});

test('trading: kartu statistik ditulis ulang setiap render', () => {
  const render = TOOLS.slice(TOOLS.indexOf('  function render() {'), TOOLS.indexOf('  function setView('));
  assert.match(render, /statBox\.innerHTML =/, 'isi kartu harus diperbarui, bukan hanya saat pertama dipasang');
  assert.match(render, /rtt-eq/, 'kurva ekuitas ikut dibuat ulang');
  assert.match(render, /s\.n \+ ' trade/, 'jumlah trade ikut diperbarui');
});
