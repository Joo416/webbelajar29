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
        /* Sinyal arah kini dari PERUBAHAN kalimat, bukan hitungan absolut. */
        shift: { score: 1, changed: 3, added: 2, removed: 1, basis: 'perubahan kalimat', addedHawkish: 2, addedDovish: 0, removedHawkish: 0, removedDovish: 1, label: 'CENDERUNG HAWKISH', note: 'uji' },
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
  assert.ok(a.officialSignal && a.officialSignal.used.includes('statement-shift'));
});

test('FOMC: statement dovish menghasilkan BUY', () => {
  const p = fomcPack();
  p.officialDocs.fed.statement.shift = { score: -1, changed: 3, added: 1, removed: 2, basis: 'perubahan kalimat', addedHawkish: 0, addedDovish: 1, removedHawkish: 2, removedDovish: 0, label: 'CENDERUNG DOVISH', note: 'uji' };
  const a = N.analyse('FOMC', p);
  assert.equal(a.dir, 'BUY');
});

test('FOMC: nada absolut hawkish tanpa perubahan kalimat TIDAK menghasilkan SELL', () => {
  /* Regresi: dulu hitungan absolut selalu hawkish sehingga FOMC selalu SELL. */
  const p = fomcPack();
  p.officialDocs.fed.statement.shift = { score: 0, changed: 0, added: 0, removed: 0, basis: 'perubahan kalimat', addedHawkish: 0, addedDovish: 0, removedHawkish: 0, removedDovish: 0, label: 'NETRAL (tanpa perubahan)', note: 'uji' };
  p.verify = { ok: false, agree: null, verified: 0, actual: null, forecast: 4.25, unit: '%', sources: [], conflict: [], note: '' };
  const a = N.analyse('FOMC', p);
  assert.ok(!(a.officialSignal.used || []).includes('statement-shift'), 'statement tanpa perubahan tidak boleh jadi sumber arah');
  assert.ok(!/statement/i.test(String(a.source)), 'arah tidak boleh diklaim dari statement: ' + a.source);
});

test('prakiraan T-5 jam tersedia sebelum rilis dan tetap berlabel prakiraan', () => {
  const p = nfpPack();
  p.ev = { ...p.ev, ts: Date.now() + 4 * 3600000, released: false, actual: null };
  const a = N.analyse('NFP', p);
  assert.ok(['BUY', 'SELL'].includes(a.dir), 'arah selalu BUY/SELL, tanpa NETRAL');
  assert.ok(a.preRelease, 'satu objek prakiraan pra-rilis harus ada');
  assert.ok(['BUY', 'SELL'].includes(a.preRelease.dir));
  assert.equal(a.preRelease.withinFiveHours, true);
  assert.match(a.preRelease.window, /^T-\d+ jam$/);
  assert.match(a.preRelease.note, /prakiraan/i);
  /* field lama sudah dilebur ke satu objek */
  assert.equal(a.preForecast, undefined);
  assert.equal(a.timing.preForecast, undefined);
  assert.equal(a.timing.preDir, undefined);
  assert.equal(a.timing.preConfidence, undefined);
  assert.equal(a.timing.preScore, undefined);
  assert.equal(a.timing.dir, undefined);
  assert.ok(a.preRelease.confidence != null && a.preRelease.score != null);
  assert.ok(Array.isArray(a.preRelease.basis));
});

test('payload panel selalu memuat blok verifikasi & dokumen resmi walau terpotong', () => {
  const brief = { verifikasiAngka: { ok: true }, dokumenResmi: { ok: true }, preRelease: { dir: 'BUY' }, sinyalResmi: { score: 1 }, ekor: 'x'.repeat(40000) };
  const p = N.panelPayload({ focus: 'NFP' }, brief);
  assert.equal(p.truncated, true);
  assert.ok(p.cutChars > 0);
  assert.equal(p.hasVerify, true);
  assert.equal(p.hasDocs, true);
  assert.equal(p.hasPre, true);
  assert.equal(p.hasOfficialSignal, true);
  assert.ok(p.payload.length <= 20100);
});

test('payload kelebihan membuang konteks video dulu, bukan memotong blok angka', () => {
  const brief = {
    verifikasiAngka: { ok: true, note: 'x'.repeat(200) },
    dokumenResmi: { ok: true, note: 'y'.repeat(200) },
    transkripYouTube: [{ teks: 'z'.repeat(12000) }, { teks: 'z'.repeat(12000) }],
    youtube: Array.from({ length: 8 }, () => ({ judul: 'v'.repeat(200) })),
    mediaAS: Array.from({ length: 8 }, () => ({ judul: 'm'.repeat(200) }))
  };
  const p = N.panelPayload({ focus: 'NFP' }, brief);
  assert.equal(p.fit, true, 'payload harus muat setelah konteks video dibuang');
  assert.equal(p.truncated, false, 'tidak ada JSON yang terpotong');
  assert.equal(p.dropped[0], 'transkripYouTube', 'konteks video dibuang lebih dulu');
  assert.ok(p.dropped.every(k => k !== 'verifikasiAngka' && k !== 'dokumenResmi'), 'blok angka & dokumen tidak pernah dibuang');
  assert.equal(p.hasVerify, true);
  assert.equal(p.hasDocs, true);
});

test('angka rilis yang tidak disepakati sumber tidak dipakai untuk arah', () => {
  const p = nfpPack();
  p.verify = { ok: true, agree: false, verified: 2, actual: -6, forecast: 90, unit: 'ribu', sources: ['A', 'B'], conflict: ['A: -6 ≠ B: 50'], note: 'tidak sepakat' };
  const a = N.analyse('NFP', p);
  assert.notEqual(a.source, 'data rilis terverifikasi 2 sumber (aktual vs konsensus)');
  assert.equal(a.surprise, null, 'angka yang tidak disepakati tidak menjadi kejutan');
});

test('sebelum rilis arah news tetap BUY/SELL dari data + prakiraan, tanpa NETRAL', () => {
  const p = nfpPack();
  p.ev = Object.assign({}, p.ev, { ts: Date.now() + 3600000, released: false, actual: '' });
  p.d = candlePack();
  const a = N.analyse('NFP', p);
  assert.ok(['BUY', 'SELL'].includes(a.dir), 'arah news tidak boleh NETRAL');
  assert.equal(a.dir, a.preRelease.dir, 'arah pra-rilis memakai objek preRelease yang sama');
  assert.match(String(a.source), /prakiraan pra-rilis/i);
});

test('setelah rilis tanpa data terverifikasi: arah final menunggu, prakiraan tetap di preRelease', () => {
  const p = nfpPack();
  p.ev = Object.assign({}, p.ev, { ts: Date.now() - 2000, released: true, actual: '', forecast: '90' });
  p.verify = { ok: false, agree: null, verified: 0, actual: null, forecast: 90, unit: 'ribu', sources: [], conflict: [], note: 'belum terverifikasi' };
  p.official = { ok: false, value: null, period: '' };
  p.officialDocs = { ok: false, note: 'tidak tersedia' };
  const a = N.analyse('NFP', p);
  assert.equal(a.dir, null, 'arah rilis tidak boleh diisi dari prakiraan pra-rilis');
  assert.equal(a.finalDir, false);
  assert.equal(a.surprise, null);
  assert.ok(['BUY', 'SELL'].includes(a.preRelease.dir), 'prakiraan pra-rilis tetap ada dan terpisah');
  assert.match(String(a.source), /menunggu rilis terverifikasi|reaksi kuat/i);
  assert.match(String(a.timing.caveat), /prakiraan pra-rilis tetap terpisah/i);
  assert.equal(a.timing.confidence, null, 'keyakinan arah final belum ada');
});

test('setelah rilis terverifikasi: arah final dari rilis, bukan dari prakiraan', () => {
  const p = nfpPack();
  const a = N.analyse('NFP', p);
  assert.equal(a.finalDir, true);
  assert.equal(a.directionPhase, 'rilis-final');
  assert.equal(a.dir, 'BUY');
  assert.ok(a.preRelease && ['BUY', 'SELL'].includes(a.preRelease.dir));
});

test('sumber verifikasi yang gagal terbaca dicatat dengan alasannya', () => {
  const ts = Date.now() - 3600000;
  const ev = { tag: 'NFP', ts, actual: '-6', forecast: '90', previous: '144', title: 'Non Farm Payrolls' };
  const v = N.verifyOf('NFP', ev, { ok: false, error: 'FRED membalas 503' }, [], false, { ok: false, series: [], errors: ['CES0000000001: daily limit exceeded'], note: 'BLS gagal' });
  const src = v.unreadable.map(x => x.source).join(' | ');
  assert.match(src, /BLS API/);
  assert.match(src, /FRED/);
  assert.ok(v.unreadable.some(x => /daily limit exceeded/.test(x.reason)), 'alasan BLS ikut tercatat');
  assert.ok(v.unreadable.some(x => /503/.test(x.reason)), 'alasan FRED ikut tercatat');
});
