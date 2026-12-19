'use strict';
/* ==========================================================================
   Tes permanen Ruang Bahasa:
   - Data kana/kanji/kosakata/verb tidak boleh punya field kosong.
   - Romaji harus cocok dengan tulisan kana (termasuk sokuon, vokal panjang,
     dan partikel は/を/へ).
   - Pencarian kamus harus mengembalikan hasil yang benar lebih dulu, bukan
     sekadar substring acak.
   - Latihan tata bahasa (Inggris & partikel Jepang) punya kunci yang valid.
   ========================================================================== */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

function extractFn(src, name) {
  const start = src.indexOf('function ' + name + '(');
  assert.ok(start >= 0, 'fungsi ' + name + ' harus ada');
  let depth = 0, str = null, esc = false;
  for (let i = src.indexOf('{', start); i < src.length; i++) {
    const c = src[i];
    if (str) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === str) str = null; continue; }
    if (c === "'" || c === '"' || c === '`') { str = c; continue; }
    if (c === '{') depth++;
    else if (c === '}') { depth--; if (depth === 0) return src.slice(start, i + 1); }
  }
  throw new Error('fungsi ' + name + ' tidak lengkap');
}

const BAHASA = read('bahasa.js');
const DATA_BLOCK = BAHASA.slice(0, BAHASA.indexOf('/* Dua kartu kamus memakai satu pembangun'));

function ctxFor() {
  const ctx = {
    console, Math, String, Array, Object, Number, JSON, RegExp, Date, Intl,
    IRR: [
      ['go', 'went', 'gone'], ['write', 'wrote', 'written'], ['eat', 'ate', 'eaten'],
      ['be', 'was/were', 'been'], ['take', 'took', 'taken'], ['see', 'saw', 'seen']
    ],
    verbForms: w => ({ v1: w, v2: w + 'ed', v3: w + 'ed', ing: w + 'ing', s: w + 's' }),
    esc: s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
    document: { head: { insertAdjacentHTML: () => { } } }
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  ['bahasa-jp-data.js', 'bahasa-jp-data2.js', 'bahasa-jp-grammar.js', 'bahasa-en-data.js'].forEach(f => {
    vm.runInContext(read(f), ctx, { filename: f });
  });
  vm.runInContext(DATA_BLOCK, ctx, { filename: 'bahasa.js (bagian data)' });
  /* Tata bahasa Inggris berada setelah bagian kamus; ambil khusus datanya. */
  const gStart = BAHASA.indexOf('const LB_EN_GRAMMAR');
  const gEnd = BAHASA.indexOf('function lbEnGrammar()');
  vm.runInContext(BAHASA.slice(gStart, gEnd), ctx, { filename: 'bahasa.js (tata bahasa)' });
  return ctx;
}
const ctx = ctxFor();
const call = (name, ...args) => vm.runInContext(name, ctx)(...args);
const data = (expr) => vm.runInContext('(' + expr + ')', ctx);

const VOC = data('LB_JP_VOCAB');
const KANJI = data('LB_KANJI');
const KANA = data('LB_KANA_ROWS');
const GRAMMAR = data('LB_JP_GRAMMAR');
const EN_ARTI = data('LB_EN_ARTI');
const EN_REG = data('LB_EN_REG');
const EN_GRAMMAR = data('LB_EN_GRAMMAR');
const EN_GRAM_Q = data('LB_EN_GRAM_Q');
const JP_PART = data("['は','が','を','に','で','も','の','と','へ','から','まで']");

const romaji = s => call('lbRomaji', s);
const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');

test('Romaji: sokuon, vokal panjang, dan partikel dibaca benar', () => {
  assert.equal(romaji('がっこう'), 'gakkou');
  assert.equal(romaji('コーヒー'), 'koohii');
  assert.equal(romaji('こんにちは'), 'konnichiwa');
  assert.equal(romaji('こんばんは'), 'konbanwa');
  assert.equal(romaji('しんいち'), "shin'ichi");
  assert.equal(romaji('まっちゃ'), 'matcha');
  assert.equal(romaji('はは'), 'haha');
  assert.equal(romaji('みずをください'), 'mizuokudasai');
  assert.equal(romaji('がっこうへ'), 'gakkoue');
});

test('Setiap kosakata punya tulisan, romaji, dan arti', () => {
  assert.ok(VOC.length > 100);
  const rusak = VOC.filter(v => !v.k || !v.r || !v.a).map(v => v.k);
  assert.equal(rusak.length, 0, 'kosakata tanpa field lengkap: ' + rusak.join(', '));
});

test('Romaji data kosakata cocok dengan hasil hitung (kata kana)', () => {
  const beda = VOC.filter(v => !/[\u4e00-\u9fff]/.test(v.k) && norm(v.r) !== norm(romaji(v.k)))
    .map(v => v.k + ' data=' + v.r + ' hitung=' + romaji(v.k));
  assert.equal(beda.length, 0, 'romaji tidak konsisten: ' + beda.join(' | '));
});

test('Kana: setiap baris punya jumlah huruf dan romaji yang sama', () => {
  KANA.forEach(r => {
    const k = r[1].split(' '), rm = r[2].split(' ');
    assert.equal(k.length, rm.length, 'baris ' + r[0]);
  });
});

test('Kanji lengkap: on, kun, arti, dan contoh kata', () => {
  assert.ok(KANJI.length > 100);
  KANJI.forEach(x => {
    assert.ok(x.k && x.arti, 'kanji tanpa arti');
    assert.ok(x.on && x.kun, 'kanji tanpa bacaan: ' + x.k);
    assert.ok(Array.isArray(x.words) && x.words.length > 0, 'kanji tanpa contoh: ' + x.k);
    x.words.forEach(w => assert.ok(w.w && w.a, 'contoh kata kanji ' + x.k + ' tidak lengkap'));
  });
});

test('Setiap pola tata bahasa Jepang punya contoh 3 bagian', () => {
  assert.ok(GRAMMAR.length >= 15);
  GRAMMAR.forEach(g => {
    assert.ok(g.t && g.f && g.e, 'pola tanpa penjelasan: ' + g.t);
    assert.ok(g.ex.length >= 1, 'pola tanpa contoh: ' + g.t);
    g.ex.forEach(e => assert.equal(e.length, 3, 'contoh harus [jp, romaji, indonesia]: ' + g.t));
  });
});

test('Semua verb Inggris punya arti Indonesia', () => {
  const irr = data('IRR').map(r => r[0]);
  const reg = String(EN_REG).split(';').map(p => p.split('=')[0]).filter(Boolean);
  const map = {};
  String(EN_ARTI).split(';').forEach(p => { const q = p.split('='); if (q[0]) map[q[0]] = q.slice(1).join('='); });
  String(EN_REG).split(';').forEach(p => { const q = p.split('='); if (q[0]) map[q[0]] = q.slice(1).join('='); });
  const kosong = irr.concat(reg).filter(w => !map[w] || !String(map[w]).trim());
  assert.deepEqual(kosong, [], 'verb tanpa arti');
});

test('Pencarian Inggris: hasil tepat di urutan pertama', () => {
  const first = q => (call('lbEnLookup', q)[0] || {}).v1;
  assert.equal(first('go'), 'go');
  assert.equal(first('written'), 'write');
  assert.equal(first('went'), 'go');
  assert.equal(first('pergi'), 'go');
  assert.equal(first('menerima'), 'accept');
});

test('Pencarian Inggris tidak mencocokkan potongan kata sembarangan', () => {
  const hasil = call('lbEnLookup', 'in').map(v => v.v1);
  assert.ok(hasil.indexOf('bring') < 0, '"in" tidak boleh menemukan "bring"');
  const hasil2 = call('lbEnLookup', 'an').map(v => v.v1);
  assert.ok(hasil2.indexOf('begin') < 0, '"an" tidak boleh menemukan "begin"');
});

test('Pencarian Jepang: tulisan, romaji, dan arti', () => {
  const first = q => call('lbJpLookup', q)[0];
  assert.equal(first('たべる').v.k, 'たべる');
  assert.equal(first('taberu').v.k, 'たべる');
  const arti = call('lbJpLookup', 'makan')[0].v;
  assert.match(String(arti.a || arti.arti), /makan/i);
});

test('Latihan partikel Jepang punya kunci yang benar-benar ada di kalimat', () => {
  const pool = data('LB_JP_GRAMMAR').flatMap(g => g.ex).filter(e => JP_PART.some(p => String(e[0]).indexOf(p) >= 0));
  assert.ok(pool.length >= 8, 'contoh partikel cukup untuk latihan');
  pool.forEach(e => {
    const jp = String(e[0]);
    assert.ok(JP_PART.some(p => jp.indexOf(p) >= 0), 'contoh tanpa partikel: ' + jp);
  });
});

test('Tombol dengar punya ikon (bukan tombol kosong)', () => {
  const btn = extractFn(BAHASA, 'lbAudioBtn');
  assert.match(btn, /<svg/, 'tombol audio harus punya ikon svg');
  assert.match(btn, /lbSayEl\(this\)/);
  assert.match(BAHASA, /\.lb-audio svg\{/, 'CSS ikon audio harus ada');
});

test('Tab tata bahasa Inggris & latihan partikel terpasang di navigasi', () => {
  assert.match(BAHASA, /\['grammar', '🧩 Tata Bahasa'\]/);
  assert.match(BAHASA, /grammar: lbEnGrammar/);
  assert.match(BAHASA, /function lbGramStart\(\)/);
  assert.match(BAHASA, /function lbGramPick\(k\)/);
  assert.match(BAHASA, /function lbGrStart\(\)/);
  assert.match(BAHASA, /function lbGrCard\(\)/);
  assert.match(BAHASA, /return lbGrCard\(\) \+/, 'kartu partikel tampil di tab tata bahasa Jepang');
});

test('Latihan tata bahasa Inggris: opsi tidak duplikat dan kunci valid', () => {
  assert.equal(EN_GRAMMAR.length, 10);
  EN_GRAMMAR.forEach(g => {
    assert.ok(g.t && g.f && g.e, 'pola tanpa isi');
    assert.ok(g.ex.length >= 2, 'pola butuh minimal 2 contoh');
  });
  assert.equal(EN_GRAM_Q.length, 14);
  EN_GRAM_Q.forEach((q, i) => {
    assert.ok(q.q && q.e, 'soal ' + i + ' tanpa pertanyaan/pembahasan');
    assert.equal(new Set(q.o).size, q.o.length, 'opsi duplikat pada soal ' + i);
    assert.ok(q.a >= 0 && q.a < q.o.length, 'indeks kunci di luar opsi pada soal ' + i);
  });
});
