'use strict';
/* ==========================================================================
   Tes modul analitik Beranda (rb-home-insight.js).
   Fungsi agregat diuji langsung di Node; bagian DOM diuji lewat isi berkas
   karena modul ini hanya berjalan di browser.
   ========================================================================== */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const SRC = fs.readFileSync(path.join(ROOT, 'rb-home-insight.js'), 'utf8').replace(/\r\n/g, '\n');
const INDEX = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').replace(/\r\n/g, '\n');
const RBH = require(path.join(ROOT, 'rb-home-insight.js'));

const doc = (id, mapel, skor, total, iso, detail, mode) => ({
  id, mapel, skor, total, mode: mode || 'latihan',
  waktu: Date.parse(iso), detail: detail || []
});

test('Day key memakai tanggal lokal, bukan UTC', () => {
  assert.equal(RBH.dayKey(new Date(2026, 11, 1, 23, 30)), '2026-12-01');
  assert.equal(RBH.dayKey(new Date(2026, 0, 5, 0, 5)), '2026-01-05');
});

test('Sesi per tanggal hanya mengambil hari itu dan urut jam', () => {
  const items = [
    doc('a', 'Matematika', 7, 10, '2026-12-01T09:15:00', [], 'ujian'),
    doc('b', 'Fisika', 5, 5, '2026-12-01T14:40:00'),
    doc('c', 'Biologi', 3, 10, '2026-12-02T08:00:00')
  ];
  const list = RBH.daySessions(items, '2026-12-01');
  assert.equal(list.length, 2);
  assert.deepEqual(list.map(x => x.id), ['a', 'b']);
  assert.equal(list[0].pct, 70);
  assert.equal(list[0].mode, 'ujian');
  assert.match(list[1].jam, /^\d{2}[.:]\d{2}$/);
});

test('Topik terlemah dihitung dari detail jawaban, bukan tebakan', () => {
  const items = [
    doc('a', 'Matematika', 1, 4, '2026-12-01T09:00:00', [
      { q: 'Pecahan senilai', sub: 'Pecahan', pick: 1, a: 0, o: ['a', 'b'], tipe: 'pg' },
      { q: 'Operasi pecahan', sub: 'Pecahan', pick: 2, a: 1, o: ['a', 'b', 'c'], tipe: 'pg' },
      { q: 'Persamaan linear', sub: 'Aljabar', pick: 0, a: 0, o: ['a', 'b'], tipe: 'pg' }
    ]),
    doc('b', 'Matematika', 0, 2, '2026-12-02T09:00:00', [
      { q: 'Pecahan campuran', sub: 'Pecahan', pick: 1, a: 0, o: ['a', 'b'], tipe: 'pg' },
      { q: 'Aljabar dasar', sub: 'Aljabar', pick: 1, a: 0, o: ['a', 'b'], tipe: 'pg' }
    ])
  ];
  const weak = RBH.weakTopics(items, 3);
  assert.equal(weak[0].topic, 'Pecahan');
  assert.equal(weak[0].salah, 3);
  assert.equal(weak[0].total, 3);
  assert.equal(weak[0].akurasi, 0);
  assert.equal(weak[1].topic, 'Aljabar');
  assert.equal(weak[1].akurasi, 50);
});

test('Topik tanpa subtopik memakai mapel sebagai nama topik', () => {
  const weak = RBH.weakTopics([doc('a', 'Kimia', 0, 1, '2026-12-01T09:00:00', [
    { q: 'Ikatan ion', pick: 1, a: 0, o: ['a', 'b'], tipe: 'pg' }
  ])], 4);
  assert.equal(weak.length, 1);
  assert.equal(weak[0].topic, 'Kimia');
});

test('Jam belajar: bucket 24 jam dan jendela terbaik', () => {
  const items = [
    doc('a', 'A', 1, 1, '2026-12-01T19:10:00'),
    doc('b', 'A', 1, 1, '2026-12-02T19:50:00'),
    doc('c', 'A', 1, 1, '2026-12-03T09:00:00')
  ];
  const buckets = RBH.hourBuckets(items);
  assert.equal(buckets.length, 24);
  assert.equal(buckets[19].n, 2);
  assert.equal(buckets[9].n, 1);
  const best = RBH.bestWindow(buckets, 2);
  assert.equal(best.from, 19);
  assert.equal(best.to, 20);
  assert.equal(best.n, 2);
});

test('Status pasar: akhir pekan tutup, sesi memakai jam lokal zona', () => {
  const sabtu = new Date('2026-12-05T12:00:00Z');
  assert.equal(RBH.marketState(sabtu).closed, true);
  const rabu = new Date('2026-12-02T12:00:00Z');
  const st = RBH.marketState(rabu);
  assert.equal(st.closed, false);
  assert.equal(st.zones.length, 4);
  assert.ok(st.zones.every(z => typeof z.open === 'boolean' && z.tz));
  assert.ok(Array.isArray(st.open));
});

test('Pasar buka lagi Minggu 17:00 New York, bukan Senin pagi', () => {
  /* 2026-12-06 23:00 UTC = Minggu 18:00 EST (musim dingin). */
  assert.equal(RBH.marketState(new Date('2026-12-06T23:00:00Z')).closed, false);
  /* Minggu 12:00 EST masih tutup sampai 17:00. */
  assert.equal(RBH.marketState(new Date('2026-12-06T17:00:00Z')).closed, true);
  /* Jumat 18:00 EST sudah tutup untuk akhir pekan. */
  assert.equal(RBH.marketState(new Date('2026-12-05T23:00:00Z')).closed, true);
});

test('Rincian tanggal memakai Firestore lebih dulu, agregat lokal sebagai cadangan', () => {
  const model = RBH.detailModel({
    key: '2026-12-01',
    items: [doc('a', 'Matematika', 7, 10, '2026-12-01T09:15:00', [
      { q: 'x', sub: 'Pecahan', pick: 1, a: 0, o: ['a', 'b'], tipe: 'pg' }
    ])],
    aggregate: { n: 40, ok: 30 },
    loading: false
  });
  assert.equal(model.source, 'firestore');
  assert.equal(model.sessions.length, 1);
  assert.equal(model.total.n, 7);
  assert.equal(model.total.total, 10);
  assert.equal(model.wrong, 1);
  const fallback = RBH.detailModel({ key: '2026-12-02', items: [], aggregate: { n: 12, ok: 9 } });
  assert.equal(fallback.source, 'lokal');
  assert.equal(fallback.total.n, 9);
  assert.equal(fallback.total.total, 12);
});

test('Tanggal tanpa data dan tanpa agregat bukan dianggap sesi', () => {
  const model = RBH.detailModel({ key: '2026-12-09', items: [], aggregate: { n: 0, ok: 0 } });
  assert.equal(model.sessions.length, 0);
  assert.equal(model.empty, true);
});

test('Modul dimuat setelah mesin inti dan memakai query pemilik saja', () => {
  const core = INDEX.indexOf('<script src="rb-core.js');
  const insight = INDEX.indexOf('<script src="rb-home-insight.js');
  assert.ok(core > 0 && insight > core, 'rb-home-insight.js harus dimuat setelah rb-core.js');
  assert.match(INDEX, /rb-home-insight\.js\?v=2026/);
  assert.match(SRC, /where\('uid',\s*'==',\s*uid\)/);
  assert.match(SRC, /limit\(120\)/);
  assert.match(SRC, /localStorage/);
  assert.match(SRC, /rb26CalDetailHtml/);
  assert.match(SRC, /RBH\.mount/);
});
