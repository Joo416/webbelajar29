'use strict';
/* ==========================================================================
   Tes regresi perbaikan hasil review & uji browser:
   - Tutor Bahasa: onkeydown Enter memanggil lbSend('en') / lbSend('jp') yang valid.
   - lbSay: speak() dipanggil langsung (tanpa setTimeout yang diblokir Chrome ponsel).
   - Panel musik: .rbm-progress nowrap, .rbm-times boleh menyusut; hitungan favorit
     mengikuti filter pencarian.
   - Bank Soal: kunci jawaban tersembunyi sampai tombol "Tampilkan jawaban".
   - Tryout: durasi otomatis dihitung ulang saat jumlah soal berubah, dan angka
     dibatasi (1–500 soal, 1–720 menit) saat kolom ditinggalkan.
   - Login: tombol sekunder/ghost tidak mewarisi teks gelap di tema gelap.
   - Panduan: tabel dibungkus .rb-scroll; tab utama muat di layar 360px ke bawah.
   ========================================================================== */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\r\n/g, '\n');
const BAHASA = read('bahasa.js');
const INDEX = read('index.html');
const LOGIN = read('login.html');
const CORE = read('rb-core.js');
const MUSIC = read('rb-music.js');
const CSS40 = read('rb-v40.css');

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

function cssRule(css, selector) {
  const i = css.indexOf(selector);
  assert.ok(i >= 0, 'aturan CSS ' + selector + ' harus ada');
  const a = css.indexOf('{', i), b = css.indexOf('}', a);
  assert.ok(a >= 0 && b > a, 'aturan CSS ' + selector + ' tidak lengkap');
  return css.slice(a + 1, b);
}

/* ---------- Tutor Bahasa ---------- */
test('Tutor Bahasa: Enter mengirim dengan kutip yang benar (en & jp)', () => {
  const sb = { lbChatHtml: () => '<div id="lbchat"></div>', lbEsc: s => String(s), lbQuick: () => { } };
  sb.window = sb;
  vm.createContext(sb);
  /* lbChatView memuat regex /\"/g sehingga dipotong sampai fungsi berikutnya. */
  const from = BAHASA.indexOf('function lbChatView(');
  const to = BAHASA.indexOf('\nfunction lbEnAI()', from);
  assert.ok(from >= 0 && to > from, 'fungsi lbChatView harus ada');
  vm.runInContext(BAHASA.slice(from, to), sb, { filename: 'bahasa.js' });
  ['en', 'jp'].forEach(lang => {
    const html = sb.lbChatView(lang, 'T', 'S', ['halo']);
    assert.ok(html.indexOf("lbSend('" + lang + "')") >= 0, 'onkeydown harus memanggil lbSend(\'' + lang + '\')');
    assert.ok(html.indexOf(lang + "''") < 0, 'tidak boleh ada kutip ganda ' + lang + "''");
    const m = html.match(/onkeydown="([^"]+)"/);
    assert.ok(m, 'textarea harus punya onkeydown');
    /* Jalankan handler yang dihasilkan: harus valid dan memanggil lbSend(lang). */
    sb.__calls = [];
    sb.lbSend = l => { sb.__calls.push(l); return { then: () => { } }; };
    sb.document = { getElementById: () => null };
    new Function('event', 'lbSend', 'document', m[1])({ key: 'Enter', shiftKey: false, preventDefault: () => { } }, sb.lbSend, sb.document);
    assert.deepEqual(sb.__calls, [lang]);
  });
});

test('lbSay memanggil speak langsung tanpa setTimeout', () => {
  const said = [];
  const sb = {
    SpeechSynthesisUtterance: function (t) { this.text = t; },
    lbToast: () => { },
    lbPickVoice: () => null,
    speechSynthesis: { cancel: () => { }, speak: u => said.push(u) }
  };
  sb.window = sb;
  vm.createContext(sb);
  vm.runInContext(extractFn(BAHASA, 'lbSay'), sb, { filename: 'bahasa.js' });
  sb.lbSay('hello', 'en');
  assert.equal(said.length, 1, 'speak harus dipanggil segera');
  assert.equal(said[0].lang, 'en-US');
  sb.lbSay('こんにちは', 'jp', true);
  assert.equal(said.length, 2);
  assert.equal(said[1].lang, 'ja-JP');
  assert.ok(said[1].rate < said[0].rate, 'mode lambat harus lebih pelan');
  const code = extractFn(BAHASA, 'lbSay').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.ok(!/setTimeout/.test(code), 'lbSay tidak boleh memakai setTimeout');
});

test('Riwayat tutor menyaring pesan status (⚠️ / ⏳)', () => {
  assert.match(BAHASA, /filter\(function \(m\) \{ return !\/\^\(⚠️\|⏳\)\/\.test\(lbText\(m\.content\)\); \}\)/);
});

/* ---------- Panel musik ---------- */
test('Panel musik: progres nowrap dan waktu boleh menyusut', () => {
  const prog = cssRule(CSS40, '.rbm .rbm-progress {');
  assert.match(prog, /flex-wrap:\s*nowrap/);
  assert.match(prog, /align-items:\s*stretch/);
  const times = cssRule(CSS40, '.rbm-times {');
  assert.match(times, /min-width:\s*0/);
  assert.match(cssRule(CSS40, '.rbm .rbm-progress input {'), /flex:\s*0 0 auto/);
});

test('Panel musik: jumlah favorit mengikuti filter pencarian', () => {
  const src = extractFn(MUSIC, 'paintFav');
  assert.match(src, /FAV\.q \? favVisible\(\)\.length \+ '\/' \+ FAV\.list\.length : String\(FAV\.list\.length\)/);
});

test('Panel musik: tombol mini bar & tab utama tetap diberi aturan layar sempit', () => {
  assert.match(CSS40, /@media \(max-width: 360px\) \{/);
  const i = CSS40.indexOf('@media (max-width: 360px) {');
  const block = CSS40.slice(i, CSS40.indexOf('\n}', i) + 2);
  assert.match(block, /\.tabs button[^{]*\{[^}]*padding:\s*7px 3px/);
});

/* ---------- Bank Soal ---------- */
test('Bank Soal: bkKeyCell menyembunyikan kunci lalu menampilkannya', () => {
  const sb = {
    esc: s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])),
    ansTxt: () => '2',
    drawBank: () => { }
  };
  sb.window = sb;
  vm.createContext(sb);
  vm.runInContext('const BK_REV = {};\n' + extractFn(INDEX, 'bkReveal') + '\n' + extractFn(INDEX, 'bkKeyCell'),
    sb, { filename: 'index.html' });
  const q = { id: 'q1', e: 'Penjelasan '.repeat(40) };
  const hidden = sb.bkKeyCell(q);
  assert.match(hidden, /Tampilkan jawaban/);
  assert.ok(hidden.indexOf('✅') < 0, 'kunci tidak boleh tampil sebelum diminta');
  sb.bkReveal('q1');
  const shown = sb.bkKeyCell(q);
  assert.match(shown, /✅ <b>2<\/b>/);
  assert.match(shown, /Sembunyikan jawaban/);
  assert.match(shown, /Penjelasan/);
  assert.ok(shown.indexOf('Penjelasan '.repeat(40)) < 0, 'pembahasan dipotong 240 karakter');
  sb.bkReveal('q1');
  assert.match(sb.bkKeyCell(q), /Tampilkan jawaban/, 'klik kedua menutup lagi');
});

test('Bank Soal: drawBank memakai bkKeyCell, bukan jawaban langsung', () => {
  const draw = extractFn(INDEX, 'drawBank');
  assert.match(draw, /bkKeyCell\(x\)/);
  assert.ok(draw.indexOf('✅ ${esc(ansTxt(x))}') < 0, 'jawaban tidak boleh dirender langsung di drawBank');
  assert.match(INDEX, /const BK_REV=\{\};/);
});

/* ---------- Tryout ---------- */
test('Tryout: durasi otomatis dihitung ulang dan input dibatasi', () => {
  const els = { tn: { value: '20' }, td: { value: '30' }, thint: { textContent: '' } };
  const sb = { $: id => els[id] || null };
  sb.window = sb;
  vm.createContext(sb);
  vm.runInContext('let rbTryoutManual = false;\n'
    + ['rbTryoutDurFor', 'rbTryoutReset', 'rbTryoutDurEdit', 'rbTryoutDurSync', 'rbTryoutClamp'].map(n => extractFn(INDEX, n)).join('\n'),
    sb, { filename: 'index.html' });

  sb.rbTryoutReset(); sb.rbTryoutDurSync();
  assert.equal(els.td.value, '30');
  assert.match(els.thint.textContent, /otomatis mengikuti jumlah soal/);

  els.tn.value = '7'; sb.rbTryoutReset(); sb.rbTryoutDurSync();
  assert.equal(els.td.value, '11');

  els.td.value = '17'; sb.rbTryoutDurEdit();
  assert.equal(els.td.value, '17');
  assert.match(els.thint.textContent, /durasi diatur manual/);

  els.tn.value = '4'; sb.rbTryoutReset(); sb.rbTryoutDurSync();
  assert.equal(els.td.value, '6', 'mengubah jumlah soal menghitung ulang durasi meski sebelumnya manual');

  els.tn.value = '999'; els.td.value = '9999'; sb.rbTryoutClamp();
  assert.equal(els.tn.value, '500');
  assert.equal(els.td.value, '720');

  els.tn.value = '0'; els.td.value = '-3'; sb.rbTryoutReset(); sb.rbTryoutClamp();
  assert.equal(els.tn.value, '20');
  assert.equal(els.td.value, '30');
});

test('Tryout: kolom jumlah & durasi memanggil reset, sinkron, dan clamp', () => {
  const tn = INDEX.match(/<input id="tn"[^>]*>/);
  const td = INDEX.match(/<input id="td"[^>]*>/);
  assert.ok(tn && td);
  assert.match(tn[0], /oninput="rbTryoutReset\(\);rbTryoutDurSync\(\)"/);
  assert.match(tn[0], /onblur="rbTryoutClamp\(\)"/);
  assert.match(td[0], /oninput="rbTryoutDurEdit\(\)"/);
  assert.match(td[0], /onblur="rbTryoutClamp\(\)"/);
  const fn = extractFn(INDEX, 'startTryout');
  assert.match(fn, /Math\.min\(500/);
  assert.match(fn, /Math\.min\(720/);
});

/* ---------- Login ---------- */
test('Login: tombol alt/ghost tidak kena warna teks gelap di tema gelap', () => {
  assert.ok(!/html\[data-theme=dark\]\s*\.auth-btn\{[^}]*color:#04182a/.test(LOGIN),
    'aturan lama tanpa :not menimpa .auth-btn.alt/.ghost');
  assert.match(LOGIN, /html\[data-theme=dark\] \.auth-btn:not\(\.alt\):not\(\.ghost\)\{color:#04182a\}/);
});

/* ---------- Panduan ---------- */
test('Panduan: tabel daftar tab dibungkus .rb-scroll agar tidak melebar', () => {
  assert.match(CORE, /'<div class="rb-scroll"><table class="rb-table"><thead><tr><th>Tab<\/th><th>Dipakai untuk<\/th><\/tr><\/thead><tbody>'/);
});
