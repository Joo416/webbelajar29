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

/* ------------------------------------------------------------------
   Akurasi arah News Analisis.
   Insiden NFP: rilis jauh lebih dingin (BUY emas) tetapi panel menulis
   SELL karena (a) fokus bisa tertukar dengan komponen payrolls dan
   (b) reaksi 15 menit yang berisik membalik arah data. Tes ini mengunci
   perbaikannya.
   ------------------------------------------------------------------ */

function candlePack() {
  const step = 5 * 60000, t0 = Date.now() - 4 * 3600000, rows = [];
  for (let i = 0; i < 48; i++) {
    const c = i < 30 ? 3600 + i * 0.2 : 3606 - (i - 29) * 3;
    rows.push({ t: t0 + i * step, o: c, h: c + 0.4, l: c - 0.4, c: c });
  }
  return { m5: { rows }, m15: { rows }, d1: { rows }, dxy: null, tnx: null, dxyTv: null, us10Tv: null, source: 'test' };
}

function nfpPack(over) {
  const t0 = candlePack().m5.rows[0].t;
  const ev = {
    tag: 'NFP', title: 'Non Farm Payrolls', ts: t0 + 30 * 5 * 60000, released: true,
    actual: '-6', forecast: '90', previous: '144', unit: '', impact: 'High'
  };
  return Object.assign({
    ev, official: { ok: true, value: -6, prev: 144, period: '2026-11-01', source: 'FRED · PAYEMS' },
    cal: [], d: candlePack(), tv: { ok: false }, smc: { ok: false }, fundamental: null,
    verify: {
      ok: true, agree: true, verified: 2, officialUsed: true, actual: -6, forecast: 90, unit: 'ribu',
      sources: ['BLS/FRED (resmi)', 'TradingView Economic Calendar'], conflict: [], note: 'Aktual -6 ribu disepakati 2 sumber.'
    }
  }, over || {});
}

test('ralis NFP: nama rilis utama tidak boleh kalah dari komponen payrolls', () => {
  assert.equal(N.HEAD_SCORE('NFP', 'Non Farm Payrolls'), 3);
  assert.equal(N.HEAD_SCORE('NFP', 'Non-Farm Employment Change'), 3);
  assert.equal(N.HEAD_SCORE('NFP', 'ADP Non-Farm Employment Change'), 0);
  assert.equal(N.HEAD_SCORE('NFP', 'Nonfarm Payrolls Private'), 0);
  assert.equal(N.HEAD_SCORE('NFP', 'Government Payrolls'), 0);
});

test('verifikasi angka: dua sumber sepakat pada arah data', () => {
  const ts = Date.now() - 3600000;
  const ev = { tag: 'NFP', ts, actual: '-6', forecast: '90', previous: '144', title: 'Non Farm Payrolls' };
  const v = N.verifyOf('NFP', ev, { ok: true, value: -6 }, [
    { cur: 'USD', title: 'Non-Farm Employment Change', ts, actual: '-6K', forecast: '90K', previous: '144K' }
  ], true);
  assert.equal(v.ok, true);
  assert.equal(v.actual, -6);
  assert.equal(v.agree, true, 'sumber yang sepakat harus ditandai agree');
  assert.equal(v.verified, 3, 'TradingView + FairEconomy + BLS/FRED');
});

test('verifikasi angka: sumber tidak sepakat tidak boleh dipakai untuk arah', () => {
  const ts = Date.now() - 3600000;
  const ev = { tag: 'NFP', ts, actual: '-6', forecast: '90', previous: '144', title: 'Non Farm Payrolls' };
  const v = N.verifyOf('NFP', ev, { ok: true, value: 50 }, [], true);
  assert.equal(v.agree, false, 'selisih 56 ribu harus dianggap tidak sepakat');
  assert.ok(v.conflict.length > 0);
});

test('arah rilis terverifikasi menang atas reaksi 15 menit yang berlawanan', () => {
  const a = N.analyse('NFP', nfpPack());
  assert.equal(a.dir, 'BUY', 'NFP dingin (-6 vs 90) harus BUY walau candle 15 menit turun');
  assert.match(String(a.source), /terverifikasi/i);
});

test('verifikasi angka memakai BLS API sebagai sumber resmi tambahan', () => {
  const ts = Date.now() - 3600000;
  const ev = { tag: 'NFP', ts, actual: '-6', forecast: '90', previous: '144', title: 'Non Farm Payrolls' };
  const v = N.verifyOf('NFP', ev, { ok: true, value: -6 }, [
    { cur: 'USD', title: 'Non-Farm Employment Change', ts, actual: '-6K', forecast: '90K', previous: '144K' }
  ], true, { series: [{ k: 'Payrolls total (BLS)', unit: 'ribu', value: -6, prev: 144, period: '2026-11' }] });
  assert.ok(v.sources.includes('BLS API (resmi)'), 'BLS API harus jadi baris verifikasi');
  assert.equal(v.verified, 4, 'TradingView + FairEconomy + FRED + BLS');
  assert.equal(v.agree, true);
});

function fomcPack(over) {
  const p = nfpPack();
  p.ev = { tag: 'FOMC', title: 'Interest Rate', ts: p.ev.ts, released: true, actual: '4.25', forecast: '4.25', previous: '4', unit: '%', impact: 'High' };
  p.official = { ok: true, value: 4.25, prev: 4.25, period: '2026-12-09', source: 'FRED · DFEDTARU' };
  p.verify = { ok: true, agree: true, verified: 2, officialUsed: true, actual: 4.25, forecast: 4.25, unit: '%', sources: ['a', 'b'], conflict: [], note: '' };
  p.officialDocs = {
    ok: true,
    fed: {
      statement: {
        at: new Date().toISOString(), url: 'https://www.federalreserve.gov/x', text: 'Inflation remains elevated. The Committee will deliver price stability.',
        rate: 'maintain the target range at 4-1/4 to 4-1/2 percent',
        stance: { hawkish: 4, dovish: 0, label: 'CENDERUNG HAWKISH', hawk: [], dove: [] },
        diff: { added: ['Inflation remains elevated.'], removed: [], kept: 3 }
      },
      minutes: null, relevant: [], feeds: []
    },
    bls: { ok: false, series: [] },
    note: 'dokumen resmi uji'
  };
  return Object.assign(p, over || {});
}

test('FOMC: nada statement resmi menentukan arah saat rate sesuai konsensus', () => {
  const a = N.analyse('FOMC', fomcPack());
  assert.equal(a.dir, 'SELL', 'statement hawkish → tekanan turun emas');
  assert.match(String(a.source), /statement resmi FOMC/i);
  assert.ok(a.officialSignal && a.officialSignal.used.includes('statement-fomc'));
});

test('FOMC: statement dovish menghasilkan BUY', () => {
  const p = fomcPack();
  p.officialDocs.fed.statement.stance = { hawkish: 0, dovish: 4, label: 'CENDERUNG DOVISH', hawk: [], dove: [] };
  const a = N.analyse('FOMC', p);
  assert.equal(a.dir, 'BUY');
});

test('angka rilis yang tidak disepakati sumber tidak dipakai untuk arah', () => {
  const p = nfpPack();
  p.verify = { ok: true, agree: false, verified: 2, actual: -6, forecast: 90, unit: 'ribu', sources: ['A', 'B'], conflict: ['A: -6 ≠ B: 50'], note: 'tidak sepakat' };
  const a = N.analyse('NFP', p);
  assert.notEqual(a.source, 'data rilis terverifikasi 2 sumber (aktual vs konsensus)');
  assert.equal(a.surprise, null, 'angka yang tidak disepakati tidak menjadi kejutan');
});

test('sebelum rilis panel tidak mengklaim arah berita', () => {
  const p = nfpPack();
  p.ev = Object.assign({}, p.ev, { ts: Date.now() + 3600000, released: false, actual: '' });
  p.d = candlePack();
  const a = N.analyse('NFP', p);
  assert.equal(a.dir, 'NETRAL', 'pra-rilis tidak boleh ada arah BUY/SELL dari berita');
  assert.ok(['BUY', 'SELL'].includes(a.timing.preDir), 'bias posisi pra-rilis tetap disimpan terpisah');
});
