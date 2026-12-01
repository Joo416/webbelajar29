'use strict';
/* ==========================================================================
   FORMAT MATEMATIKA + TIMER FOKUS
   Dua modul baru diuji sebagai kode produksi (bukan tiruan):
   1. rbMathFmt() merapikan rumus gaya LaTeX/AI menjadi teks yang terbaca.
   2. RBFO menghitung fase fokus/istirahat dan format waktu.
   ========================================================================== */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\r\n/g, '\n');

function load(file, name) {
  const src = read(file);
  const sandbox = { document: { readyState: 'complete', addEventListener() { }, getElementById() { return null; }, querySelector() { return null; }, body: { appendChild() { } }, createElement() { return { style: {}, setAttribute() { }, appendChild() { }, classList: { add() { }, remove() { }, toggle() { } } }; }, addEventListener() { } }, localStorage: { getItem() { return null; }, setItem() { } }, setInterval() { return 1; }, clearInterval() { }, setTimeout() { return 1; }, clearTimeout() { }, console };
  sandbox.window = sandbox; /* di peramban window === globalThis */
  vm.createContext(sandbox);
  vm.runInContext(src, sandbox, { filename: file });
  const mod = sandbox.window[name] || sandbox[name];
  assert.ok(mod, name + ' harus diekspor ke window');
  return mod;
}

const math = load('rb-math.js', 'rbMathFmt');
const fo = load('rb-focus.js', 'RBFO');

/* ---------------- format matematika ---------------- */
test('pecahan LaTeX menjadi bentuk linear yang terbaca', () => {
  assert.equal(math('\\frac{1}{2}'), '(1)/(2)');
  assert.equal(math('\\frac{a+b}{c}'), '(a+b)/(c)');
});

test('pangkat dan indeks memakai sup/sub', () => {
  assert.equal(math('x^{2}+y^{2}'), 'x<sup>2</sup>+y<sup>2</sup>');
  assert.equal(math('H_{2}O'), 'H<sub>2</sub>O');
  assert.equal(math('x^2'), 'x<sup>2</sup>');
});

test('akar, simbol, dan pembatas dibersihkan', () => {
  assert.equal(math('\\sqrt{16}=4'), '√(16)=4');
  assert.equal(math('a \\times b \\div c'), 'a × b ÷ c');
  assert.equal(math('x \\le 5 \\neq 6 \\ge 2'), 'x ≤ 5 ≠ 6 ≥ 2');
  assert.equal(math('\\pi r^{2}'), 'π r<sup>2</sup>');
  assert.equal(math('\\(a+b\\)'), 'a+b');
  assert.equal(math('$x$'), 'x');
  assert.equal(math('\\left(a\\right)'), '(a)');
});

test('perintah LaTeX yang tidak dikenal tidak bocor ke layar', () => {
  const out = math('\\text{luas} = \\mathrm{panjang} \\, \\cdot \\, \\text{lebar}');
  assert.equal(out, 'luas = panjang · lebar');
  assert.ok(!/\\[a-zA-Z]/.test(out), 'tidak boleh ada backslash tersisa');
});

test('teks biasa tidak diubah', () => {
  assert.equal(math('Harga naik 5% hari ini.'), 'Harga naik 5% hari ini.');
  assert.equal(math('snake_case tetap utuh'), 'snake_case tetap utuh');
});

/* ---------------- timer fokus ---------------- */
const CFG = { study: 25, rest: 5, long: 15, cycles: 4 };

test('format waktu menit:detik', () => {
  assert.equal(fo.mmss(1500), '25:00');
  assert.equal(fo.mmss(65), '01:05');
  assert.equal(fo.mmss(0), '00:00');
  assert.equal(fo.mmss(-5), '00:00');
});

test('fase belajar bergantian dengan istirahat dan istirahat panjang tiap 4 sesi', () => {
  let phase = 'study', cycle = 0;
  const seen = [];
  for (let i = 0; i < 6; i++) {
    const r = fo.nextPhase(phase, cycle, CFG);
    phase = r.phase; cycle = r.cycle;
    seen.push(phase + ':' + cycle);
  }
  assert.deepEqual(seen, ['rest:1', 'study:1', 'rest:2', 'study:2', 'rest:3', 'study:3']);
  assert.equal(fo.nextPhase('study', 3, CFG).phase, 'long');
  assert.equal(fo.nextPhase('long', 4, CFG).phase, 'study');
});

test('durasi fase mengikuti pengaturan', () => {
  assert.equal(fo.phaseMinutes('study', CFG), 25);
  assert.equal(fo.phaseMinutes('rest', CFG), 5);
  assert.equal(fo.phaseMinutes('long', CFG), 15);
  assert.equal(fo.phaseLabel('study'), 'Fokus belajar');
  assert.equal(fo.phaseLabel('rest'), 'Istirahat');
});
