'use strict';
/* ==========================================================================
   ALUR PENGGUNA DARI AWAL SAMPAI AKHIR (tanpa jaringan)
   1. Cek izin login: akun baru, menunggu, aktif, diblokir, admin, error server.
   2. Kerjakan latihan 3 soal benar -> skor, riwayat, XP, streak.
   3. Selesaikan ganda (tombol + timer) tidak mencatat dua kali.
   4. Buka Trading: kartu statistik jurnal terisi dan ikut berubah.
   5. Beranda: kartu insight tampil dan parameter tombol aman.
   6. Admin: daftar pengguna tampil dengan aksi, tanpa undefined/NaN.
   7. Musik: menu ⋮ tertutup oleh klik luar, Esc, dan membersihkan listener.
   8. Tampilan: breakpoint mobile & desktop tersedia untuk panel utama.
   ========================================================================== */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');

/* Satu baris definisi dari sumber (mis. "const isOK=..."), diubah ke var. */
function oneLine(src, prefix) {
  const at = src.indexOf(prefix);
  assert.ok(at >= 0, 'definisi ' + prefix + ' harus ada');
  const end = src.indexOf('\n', at);
  const line = src.slice(at, end < 0 ? src.length : end);
  return 'var ' + line.slice(prefix.indexOf('const ') === 0 ? 6 : 0);
}
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\r\n/g, '\n');
const INDEX = read('index.html');
const AUTH = read('rb-auth.js');
const MUSIC = read('rb-music.js');
const CSS = read('rb-v36.css');

/* Ambil fungsi utuh (body bersarang) dari sumber, untuk dijalankan apa adanya. */
function extractFn(src, name) {
  let start = src.indexOf('function ' + name + '(');
  assert.ok(start >= 0, 'fungsi ' + name + ' harus ada');
  if (src.slice(start - 6, start) === 'async ') start -= 6;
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

function memStore() {
  const data = {};
  return {
    data,
    getItem: k => (k in data ? data[k] : null),
    setItem: (k, v) => { data[k] = String(v); },
    removeItem: k => { delete data[k]; },
    clear: () => { for (const k of Object.keys(data)) delete data[k]; }
  };
}

/* ---------------- 1. LOGIN ---------------- */
function authDb(opts) {
  const o = opts || {};
  const doc = o.doc || null;
  const writes = [];
  return {
    writes,
    collection: () => ({
      doc: () => ({
        get: async () => {
          if (o.throwGet) throw new Error(o.throwGet);
          return { exists: !!doc, data: () => (doc || {}) };
        },
        set: async (v) => { writes.push(v); return {}; }
      })
    })
  };
}

function authCtx(db) {
  const ctx = {
    console, Promise, setTimeout, clearTimeout, Date, String, Object, Array, JSON, Number,
    window: null
  };
  ctx.window = ctx;
  ctx.globalThis = ctx;
  ctx.window.firebase = { firestore: { FieldValue: { serverTimestamp: () => 'srv' } } };
  vm.createContext(ctx);
  vm.runInContext(AUTH, ctx, { filename: 'rb-auth.js' });
  return { ctx, RBAuth: ctx.window.RBAuth, db };
}

test('login: akun baru terdaftar sebagai menunggu, bukan langsung masuk', async () => {
  const db = authDb({ doc: null });
  const { RBAuth } = authCtx(db);
  const r = await RBAuth.check({ email: 'Baru@Example.com', displayName: 'Baru', uid: 'u1' }, { db });
  assert.equal(r.ok, false);
  assert.equal(r.status, 'menunggu');
  assert.equal(db.writes.length, 1, 'akun baru harus dibuatkan dokumen status');
  assert.equal(db.writes[0].status, 'menunggu');
  assert.equal(db.writes[0].email, 'baru@example.com', 'email harus dinormalkan');
});

test('login: akun aktif boleh masuk, akun diblokir ditolak', async () => {
  const aktif = authCtx(authDb({ doc: { status: 'aktif' } }));
  const a = await aktif.RBAuth.check({ email: 'aktif@example.com', uid: 'u2' }, { db: aktif.db });
  assert.equal(a.ok, true);
  assert.equal(a.admin, false);

  const blok = authCtx(authDb({ doc: { status: 'diblokir' } }));
  const b = await blok.RBAuth.check({ email: 'blok@example.com', uid: 'u3' }, { db: blok.db });
  assert.equal(b.ok, false);
  assert.equal(b.status, 'diblokir');
});

test('login: admin resmi selalu boleh masuk dan statusnya ditulis aktif', async () => {
  const db = authDb({ doc: { status: 'menunggu' } });
  const { RBAuth } = authCtx(db);
  const r = await RBAuth.check({ email: RBAuth.ADMIN_EMAIL, displayName: 'Admin', uid: 'u4' }, { db });
  assert.equal(r.ok, true);
  assert.equal(r.admin, true);
  assert.equal(db.writes[0].status, 'aktif');
  assert.equal(db.writes[0].admin, true);
});

test('login: Firestore gagal memberi pesan yang bisa dibaca, bukan crash', async () => {
  const db = authDb({ throwGet: 'permission denied' });
  const { RBAuth } = authCtx(db);
  const r = await RBAuth.check({ email: 'x@example.com', uid: 'u5' }, { db });
  assert.equal(r.ok, false);
  assert.equal(r.status, 'error');
  assert.match(r.message, /Izin Firestore menolak|Hubungi admin/);
  assert.doesNotMatch(r.message, /undefined/);

  const noDb = authCtx(null);
  const r2 = await noDb.RBAuth.check({ email: 'y@example.com', uid: 'u6' }, { db: null });
  assert.equal(r2.ok, false);
  assert.match(r2.message, /Database belum siap/);
});

/* ---------------- 2. LATIHAN -> XP ---------------- */
function practiceCtx() {
  const store = memStore();
  const added = [];
  const els = {
    app: {
      innerHTML: '', id: 'app', lastInsert: '',
      querySelector: () => null,
      insertAdjacentHTML: (pos, html) => { els.app.lastInsert = html; }
    },
    msg: { innerHTML: '', textContent: '' },
    tmr: { textContent: '' }
  };
  let modalHtml = '';
  const db = {
    collection: () => ({
      add: async (doc) => { added.push(doc); return { id: 'hasil1' }; },
      doc: () => ({ update: async () => ({}), get: async () => ({ exists: false, data: () => ({}) }) })
    }),
    runTransaction: async fn => fn({
      get: async () => ({ exists: false, data: () => ({}) }),
      set: () => { }
    })
  };
  const ctx = {
    console, Promise, setTimeout, clearTimeout, setInterval: () => 0, clearInterval: () => { },
    Date, Math, JSON, Number, String, Object, Array, Boolean, isFinite, parseInt, parseFloat,
    Intl, RegExp, Error, encodeURIComponent, decodeURIComponent,
    localStorage: store,
    $: id => els[id] || null,
    document: {
      readyState: 'complete',
      getElementById: id => els[id] || null,
      querySelector: () => null, querySelectorAll: () => [],
      addEventListener: () => { },
      body: { appendChild: () => { }, insertAdjacentHTML: (pos, html) => { modalHtml += html; } },
      documentElement: { classList: { add: () => { }, remove: () => { } } }
    },
    modalHtml: () => modalHtml,
    db, user: { uid: 'uid-test', email: 'siswa@example.com', displayName: 'Siswa' },
    firebase: { firestore: { FieldValue: { serverTimestamp: () => 'srv' } } },
    S: { mapel: 'Matematika', sec: 'sekolah', tab: 'latihan', admin: false, trading: true },
    RV: {},
    alert: () => { }, confirm: () => true,
    fmt: x => String(x == null ? '' : x), srcLinks: () => '', isEng: () => false,
    optL: k => 'ABCD'[k], esc: s => String(s == null ? '' : s),
    qCard: () => '', explainAuto: () => { }, gradeNow: () => { },
    gradeEssay: async () => ({ sc: 100 }), essayFb: () => '',
    v21Kind: () => 's', ai: async () => ''
  };
  ctx.window = ctx;
  ctx.globalThis = ctx;

  /* Fungsi produksi apa adanya, diambil satu per satu supaya tidak menyeberangi
     batas </script> di index.html. `const` diubah ke `var` agar tetap terlihat
     oleh fungsi lain dalam konteks vm yang sama. */
  vm.createContext(ctx);
  const run = (code, name) => vm.runInContext(code, ctx, { filename: name });
  ['fmtT=', 'progKey=', 'clearProg=', 'unans=', 'isOK=', 'answered='].forEach(k => run(oneLine(INDEX, 'const ' + k), k + '.js'));
  ['entry', 'saveProg', 'startTimer', 'fbHtml', 'initRun', 'pick', 'show', 'confirmFinish'].forEach(n => run(extractFn(INDEX, n), n + '.js'));
  run(extractFnAt(INDEX, 'finish', 1), 'finish-base.js');
  ['v21Day=', 'v21ActKey='].forEach(k => run(oneLine(INDEX, 'const ' + k), k + '.js'));
  ['v21Act', 'v21SaveAct', 'v21Today', 'v21Streak', 'v21Week', 'v21WeekSum', 'v21Target', 'v21Record', 'v21WriteBoard'].forEach(n => run(extractFn(INDEX, n), n + '.js'));
  ctx.seenAdd = () => { };
  ctx.v21Toast = () => { };
  ctx.v21Kind = () => 's';
  return { ctx, store, added, els };
}

const QUESTIONS = [
  { q: '2 + 2 = ?', o: ['3', '4'], a: 1, tipe: 'pg', sub: 'Penjumlahan', e: 'Dua tambah dua empat.' },
  { q: '3 x 3 = ?', o: ['6', '9'], a: 1, tipe: 'pg', sub: 'Perkalian', e: 'Tiga kali tiga sembilan.' },
  { q: 'Ibu kota Jepang?', o: ['Osaka', 'Tokyo'], a: 1, tipe: 'pg', sub: 'Geografi', e: 'Tokyo ibu kota Jepang.' }
];

test('latihan: 3 soal benar menaikkan XP, streak, dan riwayat', async () => {
  const { ctx, added, store } = practiceCtx();
  /* Pasang pembungkus V21 seperti di halaman asli (finish dasar + pencatat XP). */
  ctx.window.__v20 = { finish: ctx.finish };
  vm.runInContext(extractFnAt(INDEX, 'finish', 2), ctx, { filename: 'finish-v21.js' });
  ctx.initRun(QUESTIONS.map(q => ({ ...q })), false, false);
  assert.equal(ctx.S.qs.length, 3);
  assert.equal(ctx.S.i, 0);

  for (let i = 0; i < QUESTIONS.length; i++) {
    ctx.S.i = i;
    ctx.pick(QUESTIONS[i].a);
    assert.equal(ctx.S.sel[i], QUESTIONS[i].a, 'jawaban harus tersimpan');
  }
  assert.match(ctx.document.getElementById('app').innerHTML, /4/, 'layar soal merender opsi');

  await ctx.finish();
  assert.equal(ctx.S.score, 3, 'tiga jawaban benar harus diskor 3');
  const a = ctx.v21Act();
  const today = ctx.v21Today(a);
  assert.equal(today.n, 3, 'tiga soal tercatat hari ini');
  assert.equal(today.ok, 3);
  assert.ok(a.xp >= 35, 'XP harus naik minimal 3x10+5, dapat ' + a.xp);
  assert.ok(ctx.v21Streak(a) >= 1, 'streak minimal satu hari');
  assert.equal(added.length, 1, 'satu sesi = satu dokumen hasil');
  assert.equal(added[0].skor, 3);
  assert.equal(added[0].total, 3);
  assert.equal(added[0].mapel, 'Matematika');
  assert.equal(added[0].detail.length, 3);
  assert.ok(store.getItem('rb21_act_uid-test'), 'aktivitas disimpan per akun');
  assert.equal(store.getItem('prog_uid-test'), null, 'progres sesi dibersihkan setelah selesai');
});

test('latihan: XP bertambah lagi pada sesi kedua dan tidak dobel saat finish ganda', async () => {
  const { ctx, added } = practiceCtx();
  const base = ctx.finish;
  ctx.window.__v20 = { finish: base };
  const wrapped = extractFnAt(INDEX, 'finish', 2);
  vm.runInContext(wrapped, ctx, { filename: 'finish-v21.js' });

  ctx.initRun(QUESTIONS.map(q => ({ ...q })), false, false);
  for (let i = 0; i < 3; i++) { ctx.S.i = i; ctx.pick(QUESTIONS[i].a); }
  await Promise.all([ctx.finish(), ctx.finish(), ctx.finish()]);
  const a = ctx.v21Act();
  assert.equal(ctx.v21Today(a).n, 3, 'finish ganda tidak boleh mencatat 9 soal');
  assert.equal(a.xp, 35, 'XP hanya sekali: 3 benar -> 35');
  assert.equal(added.length, 1, 'riwayat hanya satu dokumen');

  ctx.initRun(QUESTIONS.map(q => ({ ...q })), false, false);
  for (let i = 0; i < 2; i++) { ctx.S.i = i; ctx.pick(QUESTIONS[i].a); }
  await ctx.finish();
  assert.equal(ctx.v21Act().xp, 35 + 25, 'sesi kedua menambah 2x10+5');
  assert.equal(added.length, 2);
});

test('latihan: alur nyata periksa -> kumpulkan tetap menaikkan XP sekali dan menampilkan ringkasan', async () => {
  const { ctx, added } = practiceCtx();
  ctx.window.__v20 = { finish: ctx.finish };
  vm.runInContext(extractFnAt(INDEX, 'finish', 2), ctx, { filename: 'finish-v21.js' });
  /* Modul evaluasi asli dipasang setelah V21, seperti urutan di index.html. */
  vm.runInContext(read('rb-learn-eval.js'), ctx, { filename: 'rb-learn-eval.js' });
  assert.equal(typeof ctx.window.RBL.openReview, 'function', 'modul evaluasi harus terpasang');

  ctx.initRun(QUESTIONS.map(q => ({ ...q })), false, false);
  for (let i = 0; i < 3; i++) { ctx.S.i = i; ctx.pick(QUESTIONS[i].a); }
  ctx.confirmFinish();
  const modal = ctx.modalHtml();
  assert.match(modal, /Periksa dulu/, 'layar periksa harus terbuka, bukan langsung mengumpulkan');
  assert.match(modal, /Kumpulkan 3\/3/);
  assert.equal(added.length, 0, 'belum ada riwayat sebelum dikumpulkan');

  ctx.window.RBL.submit();
  ctx.window.RBL.submit();
  /* submit() tidak mengembalikan promise; beri satu putaran mikro/makro tugas. */
  for (let i = 0; i < 5; i++) await new Promise(r => setTimeout(r, 5));
  assert.equal(ctx.v21Act().xp, 35, 'XP naik sekali lewat alur periksa');
  assert.equal(ctx.v21Today(ctx.v21Act()).n, 3);
  assert.equal(added.length, 1, 'riwayat tetap satu dokumen');
  const sum = elsSummary(ctx);
  assert.match(sum, /Analisis sesi/, 'ringkasan sesi harus dipasang');
  assert.match(sum, /Penjumlahan/, 'tabel topik harus memakai subtopik soal, bukan "Umum"');
  assert.doesNotMatch(sum, /Umum/, 'subtopik tidak boleh hilang dari riwayat');
  assert.doesNotMatch(sum, /Rencana 15 menit/, 'sesi sempurna tidak butuh rencana perbaikan');
  assert.match(added[0].detail[0].sub, /Penjumlahan/, 'subtopik harus tersimpan di riwayat');
});

function elsSummary(ctx) {
  return ctx.document.getElementById('app').lastInsert || '';
}

function extractFnAt(src, name, occurrence) {
  let from = 0;
  for (let n = 1; n < occurrence; n++) {
    const at = src.indexOf('function ' + name + '(', from);
    assert.ok(at >= 0, 'kemunculan ' + n + ' fungsi ' + name + ' tidak ada');
    from = at + 1;
  }
  let start = src.indexOf('function ' + name + '(', from);
  if (src.slice(start - 6, start) === 'async ') start -= 6;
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

/* ---------------- 3. TRADING ---------------- */
function toolsCtx() {
  const els = {};
  const node = id => {
    const n = {
      id, innerHTML: '', textContent: '',
      closest: () => null,
      querySelector: () => null,
      querySelectorAll: () => [],
      insertAdjacentHTML: () => { },
      classList: { add: () => { }, remove: () => { }, toggle: () => { }, contains: () => false },
      setAttribute: () => { }, removeAttribute: () => { }, addEventListener: () => { }
    };
    els[id] = n;
    return n;
  };
  const ctx = {
    console, Promise, setTimeout, clearTimeout, Date, Math, JSON, Number, String, Array, Object,
    Boolean, isFinite, Intl, RegExp, Error, Blob: function () { }, URL: { createObjectURL: () => 'blob:', revokeObjectURL: () => { } },
    confirm: () => true, alert: () => { },
    localStorage: memStore(),
    document: {
      getElementById: id => els[id] || null,
      querySelector: () => null,
      querySelectorAll: () => [],
      createElement: () => node('tmp'),
      body: { appendChild: () => { } },
      addEventListener: () => { },
      readyState: 'complete'
    },
    window: null
  };
  ctx.window = ctx;
  ctx.globalThis = ctx;
  ctx.window.user = { uid: 'uid-test' };
  ctx.window.db = null;
  ctx.window.rb26Safe = s => String(s == null ? '' : s);
  vm.createContext(ctx);
  vm.runInContext(read('rb-trade-tools.js'), ctx, { filename: 'rb-trade-tools.js' });
  return { ctx, RTT: ctx.window.RTT, els, node };
}

const TRADES = [
  { id: 'j1', pair: 'XAUUSD', arah: 'BUY', setup: 'FVG', r: 2, waktu: Date.parse('2026-11-01T09:00:00'), catatan: 'sesuai rencana' },
  { id: 'j2', pair: 'EURUSD', arah: 'SELL', setup: 'OB', r: -1, waktu: Date.parse('2026-11-02T09:00:00'), catatan: '' },
  { id: 'j3', pair: 'GBPUSD', arah: 'BUY', setup: 'BOS', r: null, waktu: Date.parse('2026-11-03T09:00:00'), catatan: '' }
];

test('trading: jurnal merender statistik dan kurva dari data nyata', () => {
  const { ctx, RTT } = toolsCtx();
  const list = ctx.document.createElement('div');
  list.closest = () => ({
    insertAdjacentHTML: (pos, html) => { RTT._statsHtml = html; },
    querySelector: () => null
  });
  const stat = ctx.document.createElement('div');
  const head = ctx.document.createElement('div');
  head.insertAdjacentHTML = () => { };
  stat.querySelector = sel => (sel === '.rtt-facts' ? head : null);
  /* Daftarkan #jlist dan #rttStats seperti setelah pJurnal merender. */
  ctx.document.getElementById = id => (id === 'jlist' ? list : id === 'rttStats' ? stat : null);

  RTT.items = TRADES.slice();
  RTT.render();
  assert.ok(stat.innerHTML.includes('50%'), 'winrate 1 menang dari 2 tertutup = 50%');
  assert.ok(stat.innerHTML.includes('+1R'), 'total R = +1');
  assert.ok(stat.innerHTML.includes('kurva ekuitas R'), 'kurva ekuitas harus muncul');
  assert.ok(stat.innerHTML.includes('3 trade'), 'jumlah trade harus benar');
  assert.ok(stat.innerHTML.includes('profit factor'));
  assert.doesNotMatch(stat.innerHTML, /undefined|NaN|\[object Object\]/);
  assert.match(list.innerHTML, /XAUUSD/);
  assert.match(list.innerHTML, /terbuka/);

  /* Filter dan data baru: kartu harus ikut berubah, bukan menyisakan angka lama. */
  RTT.items = TRADES.slice(0, 1);
  RTT.setView('menang');
  assert.ok(stat.innerHTML.includes('1 trade'), 'jumlah trade harus diperbarui: ' + stat.innerHTML.slice(0, 80));
  assert.ok(stat.innerHTML.includes('100%'), 'winrate ikut berubah');
});

/* ---------------- 4. BERANDA ---------------- */
function homeCtx() {
  let inserted = '';
  const hero = { insertAdjacentHTML: (pos, html) => { inserted = html; } };
  const ctx = {
    console, Promise, setTimeout, clearTimeout, Date, Math, JSON, Number, String, Array, Object,
    Boolean, isFinite, Intl, RegExp, Error, encodeURIComponent, decodeURIComponent,
    localStorage: memStore(),
    document: {
      readyState: 'complete',
      querySelector: sel => (sel === '#pane .rb-hero' ? hero : null),
      querySelectorAll: () => [],
      getElementById: () => null,
      addEventListener: () => { }
    },
    window: null
  };
  ctx.window = ctx;
  ctx.globalThis = ctx;
  ctx.window.rb26Safe = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  ctx.window.rb26Act = () => ({ days: { [new Date().toISOString().slice(0, 10).replace(/-/g, '-')]: { n: 5, ok: 4 } }, xp: 45 });
  ctx.window.v21Target = () => 20;
  ctx.window.pBeranda = function () { return ''; };
  vm.createContext(ctx);
  vm.runInContext(read('rb-home-insight.js'), ctx, { filename: 'rb-home-insight.js' });
  return { ctx, RBH: ctx.window.RBH, getInserted: () => inserted };
}

test('beranda: kartu insight merender riwayat tanpa undefined dan aman dari kutip', () => {
  const { ctx, RBH, getInserted } = homeCtx();
  const items = [{
    id: 'h1', mapel: "Matematika", kategori: "sekolah", mode: 'latihan', skor: 2, total: 3,
    waktu: Date.parse('2026-12-01T09:00:00'),
    detail: [
      { q: 'a', tipe: 'pg', pick: 1, a: 1, sub: "don't panic" },
      { q: 'b', tipe: 'pg', pick: 0, a: 1, sub: "don't panic" },
      { q: 'c', tipe: 'pg', pick: 1, a: 1, sub: 'Pecahan' }
    ]
  }];
  RBH.cache = items;
  RBH.offline = false;
  RBH.mount();
  const html = getInserted();
  assert.ok(html.length > 100, 'kartu insight harus terisi');
  assert.match(html, /Yang perlu dikerjakan/);
  assert.match(html, /Fokus berikutnya/);
  assert.match(html, /don%27t%20panic/, 'topik berkutip harus di-encode, bukan memutus onclick');
  assert.doesNotMatch(html, /onclick="[^"]*don't/, 'kutip mentah tidak boleh masuk atribut onclick');
  assert.doesNotMatch(html, /undefined|NaN/);
  assert.match(html, /Latih topik ini/);
});

/* ---------------- 5. ADMIN ---------------- */
function adminCtx() {
  const els = { app: { innerHTML: '' }, adlist: { innerHTML: '' } };
  const ctx = {
    console, Promise, setTimeout, clearTimeout, Date, Math, JSON, Number, String, Array, Object,
    Boolean, isFinite, Intl, RegExp, Error, encodeURIComponent, decodeURIComponent,
    localStorage: memStore(), alert: () => { },
    document: {
      getElementById: id => els[id] || null,
      querySelector: () => null, querySelectorAll: () => [], addEventListener: () => { }
    },
    $: id => els[id] || null,
    db: { collection: () => ({ doc: () => ({ get: async () => ({ exists: false, data: () => ({}) }), set: async () => ({}) }) }) },
    user: { email: 'admin@example.com' },
    S: { admin: true, sec: 'admin' },
    AD: {
      list: [
        { id: 'a@example.com', email: 'a@example.com', nama: 'Ani', status: 'aktif', pelajaran: [] },
        { id: 'b@example.com', email: 'b@example.com', nama: 'Budi', status: 'menunggu', pelajaran: ['Psikologi'] },
        { id: 'c@example.com', email: 'c@example.com', nama: 'Cici', status: 'diblokir', pelajaran: [], admin: true }
      ],
      tr: { 'b@example.com': { status: 'disetujui', email: 'b@example.com' } },
      psp: [{ id: 'd@example.com', email: 'd@example.com', mapel: ['Sosiologi'] }],
      f: 'semua', q: '', trErr: null, pspErr: null
    },
    SPECIAL_MAPEL: ['Psikologi', 'Sosiologi'],
    ST_ORD: { menunggu: 0, aktif: 1, diblokir: 2 },
    esc: s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
  };
  ctx.window = ctx;
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  vm.runInContext(read('rb-admin.js'), ctx, { filename: 'rb-admin.js' });
  return { ctx, els };
}

test('admin: daftar pengguna, izin, dan permintaan tampil lengkap tanpa undefined', () => {
  const { ctx, els } = adminCtx();
  ctx.drawAdmin();
  const app = els.app.innerHTML;
  assert.match(app, /Kelola pengguna/);
  assert.match(app, /3 akun/);
  assert.match(app, /Izin Trading/);
  assert.match(app, /Permintaan akses pelajaran/);
  assert.match(app, /Uji key AI/, 'kartu AI harus tetap muncul di admin');

  const list = els.adlist.innerHTML;
  assert.match(list, /Ani/);
  assert.match(list, /Budi/);
  assert.match(list, /Cici/);
  assert.match(list, /3 dari 3 akun/);
  assert.match(list, /Blokir/, 'aksi blokir harus ada');
  assert.match(list, /Beri Trading/, 'aksi trading harus ada');
  assert.match(list, /Admin/, 'badge admin harus muncul');
  assert.match(list, /Psikologi/);
  assert.doesNotMatch(app + list, /undefined|NaN|\[object Object\]/);
});

/* ---------------- 6. MUSIK ---------------- */
function musicMenuCtx(hasMenu) {
  const removed = [];
  let menu = hasMenu ? { parentNode: { removeChild: () => { menu = null; } } } : null;
  let inside = false;
  if (menu) menu.contains = el => el && el.inMenu === true;
  const docListeners = [];
  const ctx = {
    console, setTimeout, clearTimeout, Date, Math, JSON, String, Object, Array, Number, Boolean,
    $: id => (id === 'rbm-menu' ? menu : null),
    document: {
      removeEventListener: (ev) => removed.push('document:' + ev),
      addEventListener: () => { }
    },
    window: { removeEventListener: ev => removed.push('window:' + ev) }
  };
  ctx.window.window = ctx.window;
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  vm.runInContext(extractFn(MUSIC, 'menuClose'), ctx, { filename: 'menuClose.js' });
  vm.runInContext(extractFn(MUSIC, 'menuOutside'), ctx, { filename: 'menuOutside.js' });
  vm.runInContext(extractFn(MUSIC, 'menuKey'), ctx, { filename: 'menuKey.js' });
  return { ctx, removed };
}

test('musik: klik luar dan Esc menutup menu ⋮ serta melepas listener', () => {
  const outside = musicMenuCtx(true);
  outside.ctx.menuOutside({ target: { inMenu: false } });
  assert.match(outside.removed.join(','), /document:pointerdown/, 'listener pointerdown harus dilepas');
  assert.match(outside.removed.join(','), /window:scroll/, 'listener scroll harus dilepas');

  const inside = musicMenuCtx(true);
  inside.ctx.menuOutside({ target: { inMenu: true } });
  assert.equal(inside.removed.length, 0, 'klik di dalam menu tidak menutup');

  const esc = musicMenuCtx(true);
  let prevented = false, stopped = false;
  esc.ctx.menuKey({ key: 'Escape', preventDefault: () => { prevented = true; }, stopPropagation: () => { stopped = true; } });
  assert.equal(prevented, true);
  assert.equal(stopped, true, 'Esc menu tidak boleh ikut memicu aksi lain');
  assert.match(esc.removed.join(','), /document:keydown/);

  const other = musicMenuCtx(true);
  other.ctx.menuKey({ key: 'a', preventDefault: () => { }, stopPropagation: () => { } });
  assert.equal(other.removed.length, 0, 'tombol lain tidak menutup menu');
});

/* ---------------- 7. TAMPILAN MOBILE & PC ---------------- */
test('tampilan: breakpoint mobile dan desktop tersedia untuk semua panel', () => {
  assert.match(CSS, /@media \(max-width: 640px\)[\s\S]*?\.wrap\s*\{[^}]*width:\s*calc\(100% - 20px\)/, 'shell menyesuaikan lebar HP');
  assert.match(CSS, /\.rbk-kpis|\.rb-kpis\s*\{[^}]*grid-template-columns:\s*repeat\(2, 1fr\)/);
  assert.match(CSS, /@media \(max-width: 640px\)[\s\S]*?\.rbh-grid\s*\{\s*grid-template-columns:\s*1fr/, 'kartu Beranda jadi satu kolom');
  assert.match(CSS, /@media \(max-width: 640px\)[\s\S]*?\.rtt-facts\s*\{\s*grid-template-columns:\s*repeat\(2, 1fr\)/, 'statistik jurnal menyesuaikan HP');
  assert.match(CSS, /@media \(max-width: 640px\)[\s\S]*?\.rbm-frame\s*\{\s*max-height:\s*30vh/, 'pemutar musik tidak memenuhi layar HP');
  assert.match(CSS, /@media \(max-width: 420px\)[\s\S]*?\.rb-clocks\s*\{\s*grid-template-columns:\s*repeat\(2, 1fr\)/, 'jam dunia dua kolom di HP kecil');
  assert.match(CSS, /@media \(min-width: 900px\)[\s\S]*?\.rbh-grid|@media \(min-width: 900px\)/, 'ada tata letak desktop');
  assert.match(CSS, /@media \(max-width: 640px\)[\s\S]*?\.stabs\s*\{\s*top:\s*50px/, 'tab lengket tidak menutupi header di HP');
});
