/* Kolom tanya tutor (textarea auto-grow), pelajaran spesial yang tampil dengan
   kunci + permintaan izin, dan urutan model AI dari yang paling pintar. */
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const read = f => fs.readFileSync(path.resolve(__dirname, '..', f), 'utf8');
const CORE = read('rb-core.js');
const INDEX = read('index.html');
const RULES = read('firestore.rules');
const ADMIN = read('rb-admin.js');

test('Kolom tanya tutor berupa textarea yang memanjang ke bawah', () => {
  assert.match(CORE, /<textarea id="ci" rows="1"/, 'kolom tanya harus textarea');
  assert.doesNotMatch(CORE, /<input id="ci"/, 'input satu baris lama harus hilang');
  assert.match(CORE, /function rbChatGrow\(el\)/, 'textarea harus tumbuh mengikuti isi');
  assert.match(CORE, /el\.style\.height = Math\.min\(el\.scrollHeight, max\)/, 'tinggi mengikuti scrollHeight');
  assert.match(CORE, /event\.key===\\'Enter\\'&&!event\.shiftKey/, 'Enter kirim, Shift+Enter baris baru');
  assert.match(CORE, /\.rb-chatbar textarea\{[^}]*max-height/, 'textarea dibatasi tinggi layar');
  assert.match(INDEX, /\$\('ci'\)\.value=t;send2\(\)/, 'starter tetap mengisi kolom tanya');
});

test('Teks panjang: klien mengirim utuh dan server menyusun prompt agar muat', () => {
  const CHAT = read('api/chat.js');
  assert.match(CHAT, /function clipSmart\(text, n\)/, 'pemotongan cerdas awal+akhir harus ada');
  assert.match(CHAT, /function fitPrompt\(system, messages, limit\)/, 'prompt harus disesuaikan batas penyedia');
  assert.match(CHAT, /content: clipSmart\(m\.content, 14000\)/, 'batas per pesan dinaikkan (bukan 4000)');
  assert.match(CHAT, /const fit = fitPrompt\(system, messages, p\.maxChars\)/, 'penyedia dengan batas karakter tidak boleh langsung gagal');
  assert.match(CHAT, /PERTANYAAN TERAKHIR: \$\{qShort\}/, 'router memakai versi ringkas pertanyaan');
});

test('Pelajaran spesial tampil untuk semua akun dengan kunci dan permintaan izin', () => {
  assert.match(INDEX, /function rbSpecialAll\(\)\{ return SPECIAL_MAPEL\.slice\(\); \}/);
  assert.match(INDEX, /function rbSpecialLocked\(m\)/);
  assert.match(INDEX, /async function rbRequestSpecial\(m\)/);
  assert.match(INDEX, /collection\('izin_pelajaran'\)\.doc\(mail\)/, 'permintaan disimpan ke Firestore');
  assert.match(INDEX, /id="rbLockMsg"/);
  assert.match(INDEX, /function pLatihan\(\)\{\s*if\(rbSpecialLocked/, 'tab Latihan menampilkan kartu izin');
  assert.match(CORE, /async function pTutor\(\) \{\s*if \(typeof rbSpecialLocked/, 'tab Tutor menampilkan kartu izin');
  assert.match(INDEX, /if\(rbSpecialLocked\(S\.mapel\)\)\{alert\('Pelajaran '/, 'buat soal dikunci');
  assert.match(RULES, /match \/izin_pelajaran\/\{id\}/, 'aturan Firestore untuk permintaan izin');
  assert.match(RULES, /request\.resource\.data\.status == 'menunggu'/, 'pengguna hanya bisa mengajukan');
  assert.match(ADMIN, /function rbAdPspCard\(\)/, 'admin melihat daftar permintaan');
  assert.match(ADMIN, /async function adPspApprove\(el, st\)/, 'admin bisa menyetujui');
});

test('Model AI diurutkan dari versi paling pintar di urutan pertama', () => {
  const chat = require(path.resolve(__dirname, '..', 'api', 'chat.js'));
  const o = chat.__test.orderModels(['gemini-3.5-flash-lite', 'gemini-3.8-flash']);
  assert.equal(o[0], 'gemini-3.8-flash', 'flash 3.8 lebih pintar dari flash-lite 3.5');
  const o2 = chat.__test.orderModels(['gpt-4.1-mini', 'gpt-5', 'gpt-5.2']);
  assert.equal(o2[0], 'gpt-5.2');
  assert.ok(chat.__test.modelPower('gemini-3.8-pro') > chat.__test.modelPower('gemini-3.8-flash'));
});
