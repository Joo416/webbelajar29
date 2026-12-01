'use strict';
/* ==========================================================================
   Tes kalkulator trading murni (rb-calc.js). Tidak menyentuh DOM.
   ========================================================================== */
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const RBCalc = require(path.resolve(__dirname, '..', 'rb-calc.js'));

test('XAUUSD: risiko 1% dari $1000 dengan SL 30 pip = 0,03 lot', () => {
  const r = RBCalc.positionSize({ balance: 1000, riskPct: 1, slPips: 30, pair: 'XAUUSD' });
  assert.equal(r.riskUsd, 10);
  assert.equal(r.pipValue, 10);
  assert.equal(r.lot, 0.03);
  assert.equal(r.riskAtLot, 9);
});

test('EURUSD: nilai pip $10 per lot standar', () => {
  const r = RBCalc.positionSize({ balance: 500, riskPct: 2, slPips: 20, pair: 'EURUSD' });
  assert.equal(r.pipValue, 10);
  assert.equal(r.lot, 0.05);
  assert.equal(r.riskAtLot, 10);
});

test('USDJPY: nilai pip menyesuaikan harga', () => {
  const r = RBCalc.positionSize({ balance: 1000, riskPct: 1, slPips: 25, pair: 'USDJPY', price: 150 });
  assert.ok(Math.abs(r.pipValue - 1000 / 150) < 0.01);
  assert.ok(r.lot > 0.05 && r.lot < 0.07);
});

test('Nilai pip manual dipakai apa adanya', () => {
  const r = RBCalc.positionSize({ balance: 200, riskPct: 1, slPips: 10, pipValue: 2 });
  assert.equal(r.pipValue, 2);
  assert.equal(r.lot, 0.1);
});

test('Lot dibulatkan ke 0,01 dan tidak pernah nol', () => {
  const r = RBCalc.positionSize({ balance: 10, riskPct: 0.1, slPips: 500, pair: 'XAUUSD' });
  assert.equal(r.lot, 0.01);
  assert.ok(r.lot > 0);
});

test('Mode balik: lot dan risiko menghasilkan SL dalam pip', () => {
  const r = RBCalc.reverseSl({ balance: 1000, riskPct: 1, lot: 0.5, pair: 'XAUUSD' });
  assert.equal(r.riskUsd, 10);
  assert.equal(r.slPips, 2);
});

test('Peringatan muncul saat risiko melewati 5%', () => {
  const ok = RBCalc.positionSize({ balance: 1000, riskPct: 5, slPips: 20, pair: 'XAUUSD' });
  assert.equal(ok.warn, false);
  const high = RBCalc.positionSize({ balance: 1000, riskPct: 8, slPips: 20, pair: 'XAUUSD' });
  assert.equal(high.warn, true);
});

test('Masukan tidak valid ditolak dengan pesan, bukan NaN', () => {
  assert.throws(() => RBCalc.positionSize({ balance: 0, riskPct: 1, slPips: 10 }), /balance/i);
  assert.throws(() => RBCalc.positionSize({ balance: 100, riskPct: 0, slPips: 10 }), /risiko/i);
  assert.throws(() => RBCalc.positionSize({ balance: 100, riskPct: 1, slPips: 0 }), /SL/i);
  assert.throws(() => RBCalc.reverseSl({ balance: 100, riskPct: 1, lot: 0 }), /lot/i);
});
