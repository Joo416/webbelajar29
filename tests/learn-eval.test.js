'use strict';
/* ==========================================================================
   Tes evaluasi Latihan/Tryout (rb-learn-eval.js).
   ========================================================================== */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const SRC = fs.readFileSync(path.join(ROOT, 'rb-learn-eval.js'), 'utf8').replace(/\r\n/g, '\n');
const INDEX = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').replace(/\r\n/g, '\n');
const RBL = require(path.join(ROOT, 'rb-learn-eval.js'));

const q = (extra) => Object.assign({ q: 'Soal', o: ['a', 'b'], a: 0, tipe: 'pg' }, extra || {});

test('Ringkasan review menghitung terjawab, ragu, dan kosong', () => {
  const m = RBL.reviewModel({
    qs: [q(), q(), q(), q()],
    sel: [0, null, [1], ''],
    flag: [false, true, false, false]
  });
  assert.equal(m.total, 4);
  assert.equal(m.answered, 2);
  assert.equal(m.blank, 2);
  assert.equal(m.flagged, 1);
  assert.deepEqual(m.nums.map(n => n.state), ['done', 'flagged', 'done', 'blank']);
});

test('Ringkasan review aman saat data belum ada', () => {
  const m = RBL.reviewModel({});
  assert.equal(m.total, 0);
  assert.equal(m.answered, 0);
  assert.deepEqual(m.nums, []);
});

test('Analitik hasil: rata-rata waktu, soal terlama, dan tabel topik', () => {
  const qs = [
    q({ sub: 'Pecahan' }),
    q({ sub: 'Pecahan' }),
    q({ sub: 'Aljabar' })
  ];
  const ans = [
    { ...qs[0], pick: 0, sub: 'Pecahan' },
    { ...qs[1], pick: 1, sub: 'Pecahan' },
    { ...qs[2], pick: 0, sub: 'Aljabar' }
  ];
  const s = RBL.summarize({ ans, qs, spent: [12000, 48000, 30000] });
  assert.equal(s.n, 3);
  assert.equal(s.avg, 30);
  assert.equal(s.slowest.i, 1);
  assert.equal(s.slowest.sec, 48);
  const pecahan = s.topics.find(t => t.topic === 'Pecahan');
  assert.equal(pecahan.total, 2);
  assert.equal(pecahan.ok, 1);
  assert.equal(pecahan.pct, 50);
  assert.equal(s.weakest[0].topic, 'Pecahan');
  assert.equal(s.weakest[0].pct, 50);
});

test('Analitik hasil tidak membagi nol saat waktu belum tercatat', () => {
  const s = RBL.summarize({ ans: [{ ...q(), pick: 0 }], qs: [q()], spent: [] });
  assert.equal(s.avg, 0);
  assert.equal(s.slowest, null);
  assert.deepEqual(s.weakest, []);
});

test('Modul memakai penjaga pencatatan dan tidak membuat timer kedua', () => {
  assert.match(SRC, /S\.spent/);
  assert.match(SRC, /S\.finishing/);
  assert.match(SRC, /rblReview/);
  assert.match(SRC, /reviewModel/);
  assert.match(SRC, /summarize/);
  assert.doesNotMatch(SRC, /setInterval/);
  assert.match(SRC, /localStorage/);
  assert.match(SRC, /window\.initRun/, 'waktu per soal harus direset saat sesi baru dimulai');
});

test('Modul evaluasi dimuat setelah mesin utama dan sebelum lapisan visual', () => {
  const core = INDEX.indexOf('<script src="rb-core.js');
  const evalMod = INDEX.indexOf('<script src="rb-learn-eval.js');
  const css = INDEX.indexOf('rb-v36.css');
  assert.ok(core > 0 && evalMod > core, 'rb-learn-eval.js harus dimuat setelah rb-core.js');
  assert.ok(css > evalMod, 'lapisan visual dimuat setelah modul logika');
  assert.match(INDEX, /rb-learn-eval\.js\?v=2026/);
});
