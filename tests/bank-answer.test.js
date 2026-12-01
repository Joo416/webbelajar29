'use strict';
/* ==========================================================================
   BANK SOAL: kunci jawaban tersembunyi sampai tombol "Tampilkan jawaban".
   Diuji dari kode produksi rb-content.js (bsoItemHtml + bsoKeyHtml).
   ========================================================================== */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const SRC = fs.readFileSync(path.join(ROOT, 'rb-content.js'), 'utf8').replace(/\r\n/g, '\n');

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

const sandbox = {};
sandbox.window = sandbox;
vm.createContext(sandbox);
vm.runInContext(
  'var BSO = { open: {}, sel: {}, reveal: {} };\n'
  + 'function rb26Safe(v){ return String(v == null ? "" : v).replace(/[&<>"]/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;","\\"":"&quot;"}[c]; }); }\n'
  + 'function fmt(t){ return String(t == null ? "" : t); }\n'
  + 'function bsoTag(){ return "Pilihan ganda"; }\n'
  + extractFn(SRC, 'bsoKeyHtml') + '\n'
  + extractFn(SRC, 'bsoItemHtml') + '\n'
  + 'window.__item = bsoItemHtml;\n',
  sandbox, { filename: 'rb-content.js' }
);

const item = { id: 'x1', q: 'Berapa 2 + 2?', o: ['3', '4', '5', '6'], a: 1, e: 'Dua ditambah dua sama dengan empat.', tipe: 'pg' };

test('soal yang dibuka belum menampilkan kunci jawaban', () => {
  sandbox.BSO.open = { x1: true };
  sandbox.BSO.reveal = {};
  const html = sandbox.__item(item);
  assert.match(html, /Tampilkan jawaban/, 'harus ada tombol untuk membuka jawaban');
  assert.ok(!/Kunci:/.test(html), 'kunci tidak boleh tampil sebelum diminta');
  assert.ok(html.indexOf('sama dengan empat') < 0, 'pembahasan tidak boleh bocor');
});

test('tombol tampilkan jawaban menampilkan kunci dan pembahasan', () => {
  sandbox.BSO.open = { x1: true };
  sandbox.BSO.reveal = { x1: true };
  const html = sandbox.__item(item);
  assert.match(html, /Kunci:/);
  assert.match(html, /sama dengan empat/);
  assert.match(html, /Sembunyikan jawaban/);
});

test('soal tertutup tidak memuat jawaban sama sekali', () => {
  sandbox.BSO.open = {};
  sandbox.BSO.reveal = { x1: true };
  const html = sandbox.__item(item);
  assert.ok(html.indexOf('Kunci:') < 0);
});
