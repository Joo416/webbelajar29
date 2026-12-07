'use strict';
/* ==========================================================================
   Tes pembacaan dokumen resmi (federalreserve.gov + BLS API).
   Yang diuji adalah pengurai teks: statement FOMC harus terpotong tepat
   (tanpa menu/share), perubahan kalimat antarrapat harus terdeteksi, nada
   hawkish/dovish harus mengikuti kalimat yang benar-benar ada, dan angka BLS
   harus dihitung dari seri resmi (bukan dikarang).
   ========================================================================== */
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const O = require(path.resolve(__dirname, '..', 'lib', 'official.js'));

const HTML = `
<html><body>
<nav><a href="/">Home</a><a href="/monetarypolicy">Monetary Policy</a></nav>
<div id="article">
  <div class="heading"><p class="article__time">October 28, 2026</p>
  <h3 class="title">Federal Reserve issues FOMC statement</h3>
  <ul class="list-unstyled"><li>Share</li><li>Twitter</li></ul></div>
  <div class="col-xs-12 col-sm-8 col-md-8">
    <p>The Federal Open Market Committee approved the following statement for release by a 10 – 2 vote:</p>
    <p>The Committee decided to maintain the target range for the federal funds rate at 3-3/4 to 4 percent, in support of the Federal Reserve's dual mandate.</p>
    <p>Economic activity is expanding at a strong pace. While uncertainty remains elevated, domestic spending has been resilient.</p>
    <p>Inflation remains elevated. The Committee will deliver price stability.</p>
    <p>Voting for the monetary policy action were the following members.</p>
  </div>
</div>
<div class="footer">Board of Governors of the Federal Reserve System</div>
</body></html>`;

test('statement FOMC dipotong dari kalimat pembuka sampai sebelum voting', () => {
  const t = O.sliceStatement(O.plain(HTML));
  assert.match(t, /maintain the target range/i);
  assert.match(t, /Inflation remains elevated/i);
  assert.ok(!/Voting for the monetary policy action/i.test(t), 'daftar voting tidak ikut');
  assert.ok(!/Monetary Policy<\/a>|Share/.test(t), 'menu navigasi tidak ikut');
});

test('keputusan suku bunga diekstrak apa adanya', () => {
  const t = O.sliceStatement(O.plain(HTML));
  assert.match(O.rateLine(t), /maintain the target range for the federal funds rate at 3-3\/4 to 4 percent/i);
});

test('perubahan kalimat antarrapat terdeteksi (inti sinyal hawkish/dovish)', () => {
  const prev = 'Inflation remains elevated. The Committee decided to maintain the target range. Job gains have moderated.';
  const next = 'Inflation remains elevated. The Committee decided to maintain the target range. Job gains have kept pace with the workforce.';
  const d = O.sentenceDiff(prev, next);
  assert.ok(d.added.some(s => /kept pace/i.test(s)), 'kalimat baru harus muncul');
  assert.ok(d.removed.some(s => /moderated/i.test(s)), 'kalimat yang hilang harus muncul');
});

test('nada statement mengikuti kata yang tertulis', () => {
  const hawk = O.stanceOf('Inflation remains elevated and the Committee will deliver price stability. Economic activity is expanding at a strong pace.');
  assert.ok(hawk.hawkish >= 1);
  assert.match(hawk.label, /HAWKISH/);
  const dove = O.stanceOf('Inflation is cooling and the labor market is softening. The Committee noted downside risks.');
  assert.ok(dove.dovish >= 1);
  assert.match(dove.label, /DOVISH/);
  assert.equal(O.stanceOf('The meeting was held on Tuesday.').label, 'NETRAL');
});

test('nada diukur dari perubahan kalimat, bukan hitungan absolut', () => {
  /* Statement FOMC hampir selalu memuat "Inflation remains elevated" dan
     "price stability". Hitungan absolut karena itu selalu hawkish — itu bias
     alat, bukan sinyal rapat. Tanpa perubahan kalimat, skor harus 0. */
  const base = 'Inflation remains elevated. The Committee will deliver price stability. Job gains have kept pace with the workforce.';
  const same = O.stanceShift(base, base);
  assert.equal(same.changed, 0, 'tidak ada kalimat berubah');
  assert.equal(same.score, 0, 'statement tanpa perubahan tidak boleh memberi arah');
  assert.match(same.label, /NETRAL/);

  const hawkAdded = O.stanceShift(base, base + ' The Committee will tighten policy further to restore price stability over time.');
  assert.ok(hawkAdded.score > 0.4, 'menambah kalimat hawkish = pergeseran hawkish, skor ' + hawkAdded.score);
  assert.match(hawkAdded.label, /HAWKISH/);

  const hawkRemoved = O.stanceShift('Inflation remains elevated. The Committee will tighten policy further to restore price stability over time.', 'Inflation remains elevated. Job gains have kept pace with the workforce this year.');
  assert.ok(hawkRemoved.score < -0.4, 'menghapus kalimat hawkish = pergeseran dovish, skor ' + hawkRemoved.score);
  assert.match(hawkRemoved.label, /DOVISH/);
});

test('tanpa pembanding, nada tidak dihitung (tidak menebak arah)', () => {
  const s = O.stanceShift('', 'Inflation remains elevated. The Committee will tighten policy further.');
  assert.equal(s.score, 0);
  assert.equal(s.label, 'TANPA PEMBANDING');
});

test('angka BLS: payrolls dihitung sebagai perubahan bulanan', () => {
  const rows = [
    { year: '2026', period: 'M11', value: '159100' },
    { year: '2026', period: 'M10', value: '159106' },
    { year: '2026', period: 'M09', value: '159050' }
  ];
  const r = O.blsCalc(rows, 'diff');
  assert.equal(r.value, -6, 'payrolls = bulan terakhir − bulan sebelumnya');
  assert.equal(r.prev, 56);
  assert.equal(r.period, '2026-11');
});

test('angka BLS: YoY memakai 12 bulan sebelumnya, MoM memakai bulan sebelumnya', () => {
  const yoyRows = [];
  for (let i = 1; i <= 13; i++) yoyRows.push({ year: '2026', period: 'M' + String(i).padStart(2, '0'), value: String(100 + i) });
  const yoy = O.blsCalc(yoyRows, 'yoy');
  assert.equal(yoy.value, 11.88, '(113/101 - 1) * 100 ≈ 11,88%');

  const mom = O.blsCalc([{ year: '2026', period: 'M01', value: '100' }, { year: '2026', period: 'M02', value: '100.4' }], 'mom');
  assert.equal(mom.value, 0.4);
});

test('angka BLS kurang dari dua observasi tidak menghasilkan angka', () => {
  assert.equal(O.blsCalc([{ year: '2026', period: 'M11', value: '100' }], 'diff'), null);
  assert.equal(O.blsCalc([], 'level'), null);
});
