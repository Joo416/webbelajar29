'use strict';
/* ==========================================================================
   Tes permanen untuk tab Belajar:
   - Panduan menulis ke #pane dan hanya berisi panduan (tanpa kartu tombol).
   - Tab "Kurikulum" sudah dihapus; kurikulum dipakai di Buat Soal.
   - Pencarian pelajaran/topik tersedia di Latihan.
   - Kunci jawaban disembunyikan saat membuat soal dan muncul di hasil akhir.
   - Pelajaran spesial (Psikologi/Sosiologi) hanya terbuka bagi admin/akun
     yang diizinkan, dan tidak muncul di menu pelajaran bila terkunci.
   ========================================================================== */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const CORE = fs.readFileSync(path.join(ROOT, 'rb-core.js'), 'utf8');
const INDEX = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').replace(/\r\n/g, '\n');

function extractFn(src, name) {
  const start = src.indexOf('function ' + name + '(');
  assert.ok(start >= 0, 'fungsi ' + name + ' harus ada di sumber');
  let depth = 0, str = null, esc = false;
  for (let i = src.indexOf('{', start); i < src.length; i++) {
    const c = src[i];
    if (str) {
      if (esc) esc = false;
      else if (c === '\\') esc = true;
      else if (c === str) str = null;
      continue;
    }
    if (c === "'" || c === '"' || c === '`') { str = c; continue; }
    if (c === '{') depth++;
    else if (c === '}') { depth--; if (depth === 0) return src.slice(start, i + 1); }
  }
  throw new Error('fungsi ' + name + ' tidak lengkap');
}

function coreSandbox() {
  const pane = { innerHTML: '' };
  const app = { innerHTML: '' };
  const store = {};
  const sandbox = {
    console, Math, Date, Intl, JSON, Number, String, Array, Object, Boolean, isFinite,
    parseInt, parseFloat, setTimeout, clearTimeout, setInterval, clearInterval, Promise, RegExp, Error,
    $: id => (id === 'pane' ? pane : id === 'app' ? app : null),
    localStorage: {
      getItem: k => (k in store ? store[k] : null),
      setItem: (k, v) => { store[k] = String(v); },
      removeItem: k => { delete store[k]; }
    },
    document: {
      getElementById: id => (id === 'pane' ? pane : id === 'app' ? app : null),
      querySelector: () => null,
      querySelectorAll: () => [],
      addEventListener: () => { },
      head: { insertAdjacentHTML: () => { }, appendChild: () => { } },
      body: { appendChild: () => { }, insertAdjacentHTML: () => { } },
      createElement: () => ({ style: {}, setAttribute: () => { }, appendChild: () => { } })
    }
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(CORE, sandbox, { filename: 'rb-core.js' });
  return { sandbox, pane, app };
}

test('Panduan menulis ke #pane dan hanya berisi panduan', () => {
  const { sandbox, pane } = coreSandbox();
  sandbox.S = { sec: 'sekolah', tab: 'panduan', mapel: 'Matematika' };
  const html = sandbox.pPanduan();
  assert.ok(html.length > 900);
  assert.ok(pane.innerHTML.length > 900, '#pane harus diisi langsung oleh pPanduan');
  assert.match(pane.innerHTML, /Alur 7 langkah/);
  assert.match(pane.innerHTML, /Cukup 3 langkah/);
  assert.match(pane.innerHTML, /Cara progres dihitung/);
  assert.match(pane.innerHTML, /Data hilang setelah ganti perangkat/);
  assert.match(pane.innerHTML, /Pertanyaan yang sering muncul/);
});

test('Kartu tombol di puncak panduan sudah dihapus', () => {
  const { sandbox, pane } = coreSandbox();
  sandbox.S = { sec: 'sekolah', tab: 'panduan', mapel: 'IPA' };
  sandbox.pPanduan();
  assert.doesNotMatch(pane.innerHTML, /Cara memakai Ruang Belajar dari awal sampai akhir/);
  assert.doesNotMatch(pane.innerHTML, /Mulai latihan<\/button>/);
  assert.doesNotMatch(pane.innerHTML, /Belajar Soal/);
});

test('Tab Belajar tanpa "Belajar Soal" dan tanpa tab Kurikulum', () => {
  const { sandbox, app } = coreSandbox();
  sandbox.MAPEL = { sekolah: ['Matematika', 'IPA'] };
  sandbox.SMK_FIELD = {};
  sandbox.S = { sec: 'sekolah', tab: 'latihan', mapel: 'Matematika' };
  sandbox.mapelOptions = () => '<option>Matematika</option>';
  sandbox.pane = () => { };
  sandbox.rbCanSpecial = () => true;
  sandbox.home = () => { };
  sandbox.homeBase();
  const html = app.innerHTML;
  assert.doesNotMatch(html, /Belajar Soal/);
  assert.doesNotMatch(html, /S\.tab='kurikulum'/);
  assert.doesNotMatch(html, /S\.tab='soal'/);
  assert.ok(html.length > 100, 'homeBase harus merender tab Belajar');
});

test('Panduan merujuk Buat Soal, bukan tab kurikulum', () => {
  const { sandbox, pane } = coreSandbox();
  sandbox.S = { sec: 'sekolah', tab: 'panduan', mapel: 'IPA' };
  sandbox.pPanduan();
  assert.match(pane.innerHTML, /Buat Soal/);
  assert.doesNotMatch(pane.innerHTML, /S\.tab='kurikulum'/);
});

test('index.html tidak lagi punya pKurikulum atau tab kurikulum', () => {
  assert.doesNotMatch(INDEX, /function pKurikulum\(/);
  assert.doesNotMatch(INDEX, /S\.tab='kurikulum'/);
});

test('Latihan punya pencarian pelajaran/topik', () => {
  const latihan = extractFn(INDEX, 'pLatihan');
  assert.match(latihan, /id="tsearch"/);
  assert.match(latihan, /topicSearch\(/);
  const fn = extractFn(INDEX, 'topicSearch');
  assert.match(fn, /rbSubStart/);
  assert.match(fn, /rbTopicCreate/);
});

test('Kunci jawaban disembunyikan saat membuat soal', () => {
  const draw = extractFn(INDEX, 'drawGen');
  assert.match(draw, /S\.genShow/, 'harus ada pilihan tampilkan kunci');
  assert.match(draw, /Tampilkan kunci/);
  assert.match(draw, /disembunyikan saat pembuatan/);
});

test('Hasil akhir menampilkan semua soal, bukan hanya yang salah', () => {
  const fin = extractFn(INDEX, 'finish');
  assert.match(fin, /\$\{ans\.map\(/, 'semua jawaban harus dirangkum');
  assert.doesNotMatch(fin, /\$\{w\.map\(/);
  assert.match(fin, /Rincian semua soal/);
  assert.match(fin, /Jelaskan semua soal dengan AI/);
});

/* ---------------- pelajaran spesial ---------------- */
function specialCtx(opts) {
  const o = opts || {};
  const ctx = {
    console, Math, Date, Intl, JSON, Number, String, Array, Object, Boolean, Set,
    encodeURIComponent, decodeURIComponent,
    S: { mapel: o.mapel || 'Matematika', admin: !!o.admin, akses: o.akses || [] },
    SPECIAL_MAPEL: ['Psikologi', 'Sosiologi'],
    TOPICS: { Matematika: ['pecahan'], Psikologi: ['persepsi'], Sosiologi: ['interaksi'] },
    MAPEL: { sekolah: ['Matematika', 'Psikologi', 'Sosiologi'] },
    SMK_FIELD: {}, SMK_GROUPS: [],
    esc: s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])),
    home: () => { }
  };
  vm.createContext(ctx);
  ['rbCanSpecial', 'rbSpecialAll', 'rbSpecialLocked', 'rbSubStart', 'mapelOptions'].forEach(name => {
    vm.runInContext(extractFn(INDEX, name), ctx, { filename: name });
  });
  return ctx;
}

test('Admin membuka kedua pelajaran spesial; akun biasa terkunci', () => {
  const admin = specialCtx({ admin: true });
  assert.equal(admin.rbCanSpecial('Psikologi'), true);
  assert.equal(admin.rbCanSpecial('Sosiologi'), true);
  assert.match(admin.mapelOptions(), /Psikologi/);

  const biasa = specialCtx({ admin: false, akses: [] });
  assert.equal(biasa.rbCanSpecial('Psikologi'), false);
  /* Pelajaran spesial tampil untuk semua akun, tetapi ditandai terkunci. */
  assert.match(biasa.mapelOptions(), /Psikologi/, 'pelajaran spesial harus tampil di menu');
  assert.match(biasa.mapelOptions(), /Psikologi 🔒/, 'pelajaran tanpa izin ditandai kunci');
  assert.equal(biasa.rbSpecialLocked('Psikologi'), true);
  assert.match(biasa.mapelOptions(), /Matematika/);
});

test('Izin per pelajaran hanya membuka yang diberikan', () => {
  const ctx = specialCtx({ admin: false, akses: ['Psikologi'] });
  assert.equal(ctx.rbCanSpecial('Psikologi'), true);
  assert.equal(ctx.rbCanSpecial('Sosiologi'), false);
  const opts = ctx.mapelOptions();
  assert.match(opts, /Psikologi/);
  assert.doesNotMatch(opts, /Psikologi 🔒/, 'yang sudah diizinkan tidak ditandai kunci');
  assert.match(opts, /Sosiologi 🔒/, 'yang belum diizinkan tampil dengan tanda kunci');
  assert.equal(ctx.rbSpecialLocked('Sosiologi'), true);
});

test('Akses "semua" membuka kedua pelajaran spesial', () => {
  const ctx = specialCtx({ admin: false, akses: ['semua'] });
  assert.deepEqual(ctx.rbSpecialAll(), ['Psikologi', 'Sosiologi']);
});

test('rbSubStart menerima topik ter-encode dan membuka latihan', () => {
  const ctx = specialCtx({});
  const sub = 'pecahan & desimal';
  ctx.rbSubStart(encodeURIComponent(sub), 'latihan');
  assert.equal(ctx.S.sub, sub);
  assert.equal(ctx.S.tab, 'latihan');
});

test('Pelajaran spesial memakai ilmu sendiri, bukan kurikulum sekolah', () => {
  const gen = extractFn(INDEX, 'genBase');
  assert.match(gen, /PELAJARAN SPESIAL/);
  assert.match(gen, /kehidupan sehari-hari/);
  assert.match(gen, /bukan kurikulum sekolah/);
});
